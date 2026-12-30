import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw, Search, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from "@/api/erpHttpSession.js";
import { central360SessionKey } from "@/api/httpApiClient";

const normalizeQuery = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const resolveRecordLabel = (record, labelFields) => {
  if (!record || typeof record !== "object") return "";
  for (const field of labelFields) {
    const val = String(record[field] || "").trim();
    if (val) return val;
  }
  return String(record.codigo || record.id || "").trim();
};

const formatOptionDisplay = (opt) => {
  if (!opt) return "";
  const base = opt.codigo ? `${opt.codigo} — ${opt.label}` : opt.label;
  return opt.inactive ? `${base} (inativo)` : base;
};

/**
 * CadastroEntitySelect — seletor reutilizável ligado à fonte mestre Cadastros Gerais.
 * - Carrega registros ativos via filterInContext (escopo Grupo/Empresa + usuário/sessão/epoch na queryKey).
 * - Quando `valueId` está fora da página carregada (ex.: >200 registros), resolve o ID pela referência
 *   oficial (`getInContext` / `filterInContext` por ID) sem jamais substituir por rótulo homônimo.
 * - Escuta `HTTP_CONTEXT_CHANGED` para invalidar/descartar retornos tardios (inclusive A→B→A) e falhar
 *   fechado quando a sessão for revogada.
 * - Exibe `código — descrição`, preserva referência por ID e mostra estado explícito para referência indisponível.
 */
export default function CadastroEntitySelect(/** @type {any} */ {
  entityName,
  valueId = "",
  fallbackLabel = "",
  valueLabel = "",
  onSelect,
  placeholder = "Selecione...",
  labelField = undefined,
  codeField = "codigo",
  labelFields = ["nome", "descricao", "nome_cargo", "nome_turno", "nome_banco", "nome_grupo", "nome_marca"],
  disabled = false,
  id = undefined,
  allowLegacyFallback = true,
  limit = 200,
}) {
  const { empresaAtual, grupoAtual, contexto, filterInContext, getInContext } = useContextoVisual();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [contextEpoch, setContextEpoch] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onContextChanged = () => {
      setContextEpoch((prev) => prev + 1);
      setSearchTerm("");
    };
    window.addEventListener(HTTP_CONTEXT_CHANGED, onContextChanged);
    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, onContextChanged);
  }, []);

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const scopeType = contexto === "grupo" ? "grupo" : "empresa";
  const contextoValido = Boolean(groupId && (scopeType === "grupo" || empresaId));

  const session = readErpHttpSession();
  const hasBearerToken = Boolean(session?.token && String(session.token).trim());
  const hadHttpSessionRef = useRef(false);
  if (hasBearerToken) {
    hadHttpSessionRef.current = true;
  }
  const hadAuthenticatedUserRef = useRef(false);
  if (user?.id) {
    hadAuthenticatedUserRef.current = true;
  }
  const sessionRevoked = Boolean(
    (hadHttpSessionRef.current && !hasBearerToken)
    || (hadAuthenticatedUserRef.current && !user?.id && !hasBearerToken),
  );

  useEffect(() => {
    if (!sessionRevoked || !entityName) return;
    queryClient.removeQueries({ queryKey: ["cadastro-entity-select", entityName] });
    queryClient.removeQueries({ queryKey: ["cadastro-entity-select-ref", entityName] });
  }, [sessionRevoked, entityName, queryClient]);

  const effectiveFallbackLabel = fallbackLabel || valueLabel || "";
  const effectiveLabelFields = useMemo(
    () => (labelField ? [labelField, ...labelFields.filter((f) => f !== labelField)] : labelFields),
    [labelField, labelFields],
  );

  const actorKey = String(user?.id || session?.user?.id || "anon");
  const sessionKey = hasBearerToken ? central360SessionKey(session.token) : "local";
  const normalizedValueId = valueId ? String(valueId).trim() : "";

  const { data: records = [], isLoading, isError, refetch } = useQuery({
    queryKey: [
      "cadastro-entity-select",
      entityName,
      actorKey,
      sessionKey,
      contextEpoch,
      scopeType,
      groupId || "sem-grupo",
      scopeType === "grupo" ? "grupo" : (empresaId || "sem-empresa"),
      limit,
    ],
    queryFn: async () => {
      const list = await filterInContext(entityName, {}, "nome", limit);
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(entityName && contextoValido && !sessionRevoked),
    staleTime: 120000,
    retry: 1,
  });

  const options = useMemo(() => {
    if (sessionRevoked) return [];
    const seen = new Set();
    return (records || [])
      .filter((r) => r && r.id && r.ativo !== false && r.status !== "Inativo")
      .map((r) => ({
        id: String(r.id),
        label: resolveRecordLabel(r, effectiveLabelFields),
        codigo: r[codeField] ? String(r[codeField]) : (r.codigo ? String(r.codigo) : ""),
        inactive: false,
        record: r,
      }))
      .filter((o) => {
        if (!o.label || seen.has(o.id)) return false;
        seen.add(o.id);
        return true;
      })
      .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  }, [records, effectiveLabelFields, codeField, sessionRevoked]);

  // Com ID salvo, a identidade é só o ID: rótulo homônimo não pode substituí-lo (ex.: ID fora da página de 200)
  const pageMatchedOption = useMemo(() => {
    if (sessionRevoked) return null;
    if (valueId) {
      return options.find((o) => o.id === String(valueId)) || null;
    }
    const cleanFallback = String(effectiveFallbackLabel || "").trim().toLowerCase();
    if (cleanFallback) {
      const byLabel = options.find((o) => o.label.toLowerCase() === cleanFallback);
      if (byLabel) return byLabel;
    }
    return null;
  }, [options, valueId, effectiveFallbackLabel, sessionRevoked]);

  // Quando o ID salvo não está na página carregada, resolve oficialmente pelo ID no contexto atual
  const needsOfficialLookup = Boolean(
    normalizedValueId && !pageMatchedOption && entityName && contextoValido && !sessionRevoked && !isLoading,
  );

  const {
    data: remoteRecord = null,
    isPending: remotePending,
    isFetching: remoteFetching,
    isFetched: remoteFetched,
    isError: remoteError,
  } = useQuery({
    queryKey: [
      "cadastro-entity-select-ref",
      entityName,
      actorKey,
      sessionKey,
      contextEpoch,
      scopeType,
      groupId || "sem-grupo",
      scopeType === "grupo" ? "grupo" : (empresaId || "sem-empresa"),
      normalizedValueId,
    ],
    queryFn: async () => {
      if (!normalizedValueId) return null;
      if (typeof getInContext === "function") {
        const found = await getInContext(entityName, normalizedValueId);
        if (found && String(found.id) === normalizedValueId) {
          return found;
        }
        return null;
      }
      const list = await filterInContext(entityName, { id: normalizedValueId }, undefined, 1);
      if (!Array.isArray(list)) return null;
      return list.find((item) => item && String(item.id) === normalizedValueId) || null;
    },
    enabled: needsOfficialLookup,
    staleTime: 120000,
    retry: false,
  });

  const resolvedRemoteOption = useMemo(() => {
    if (sessionRevoked || !normalizedValueId || !remoteRecord || String(remoteRecord.id) !== normalizedValueId) {
      return null;
    }
    const label = resolveRecordLabel(remoteRecord, effectiveLabelFields);
    if (!label) return null;
    return {
      id: String(remoteRecord.id),
      label,
      codigo: remoteRecord[codeField] ? String(remoteRecord[codeField]) : (remoteRecord.codigo ? String(remoteRecord.codigo) : ""),
      inactive: remoteRecord.ativo === false || remoteRecord.status === "Inativo",
      remoteResolved: true,
      record: remoteRecord,
    };
  }, [sessionRevoked, normalizedValueId, remoteRecord, effectiveLabelFields, codeField]);

  const matchedOption = pageMatchedOption || resolvedRemoteOption;

  const allOptions = useMemo(() => {
    if (sessionRevoked) return [];
    if (!resolvedRemoteOption) return options;
    if (options.some((o) => o.id === resolvedRemoteOption.id)) return options;
    return [resolvedRemoteOption, ...options];
  }, [options, resolvedRemoteOption, sessionRevoked]);

  const normalizedSearch = normalizeQuery(searchTerm);
  const filteredOptions = useMemo(() => {
    if (!normalizedSearch) return allOptions;
    return allOptions.filter((opt) => {
      const hay = normalizeQuery(`${opt.codigo || ""} ${opt.label || ""} ${opt.id || ""}`);
      return hay.includes(normalizedSearch);
    });
  }, [allOptions, normalizedSearch]);
  const hasEmptySearchResult = Boolean(
    normalizedSearch && !sessionRevoked && !isLoading && !isError && filteredOptions.length === 0,
  );

  const isLookingUpReference = needsOfficialLookup && (remoteFetching || (remotePending && !remoteFetched && !remoteError));
  const isReferenceUnavailable = Boolean(
    normalizedValueId && !matchedOption && !isLoading && !isLookingUpReference && contextoValido && !sessionRevoked && (remoteError || remoteFetched),
  );

  const unavailableSentinel = isReferenceUnavailable
    ? `__unavailable__:${normalizedValueId}`
    : "";

  const legacySentinel = !normalizedValueId && !sessionRevoked && allowLegacyFallback && !matchedOption && String(effectiveFallbackLabel || "").trim()
    ? `__legacy__:${String(effectiveFallbackLabel).trim()}`
    : "";

  const currentSelectValue = sessionRevoked ? "" : (matchedOption?.id || unavailableSentinel || legacySentinel || "");

  const handleChange = (selectedValue) => {
    if (sessionRevoked || !selectedValue || typeof onSelect !== "function") return;
    if (selectedValue.startsWith("__unavailable__:")) {
      return;
    }
    if (selectedValue.startsWith("__legacy__:")) {
      const label = selectedValue.slice("__legacy__:".length);
      onSelect({ id: null, label, record: null });
      return;
    }
    const found = allOptions.find((o) => o.id === selectedValue);
    if (found) {
      onSelect({ id: found.id, label: found.label, codigo: found.codigo, record: found.record });
    }
  };

  const selectState = sessionRevoked
    ? "sessao_revogada"
    : !contextoValido
      ? "sem_contexto"
      : isLoading
        ? "carregando"
        : isLookingUpReference
          ? "carregando_referencia"
          : isReferenceUnavailable
            ? "referencia_indisponivel"
            : isError
              ? "erro"
              : allOptions.length === 0
                ? "vazio"
                : "ok";

  const resolvedPlaceholder = sessionRevoked
    ? "Sessão expirada ou revogada"
    : !contextoValido
      ? "Selecione grupo/empresa..."
      : isLoading
        ? "Carregando cadastro oficial..."
        : isLookingUpReference
          ? "Consultando referência oficial..."
          : isReferenceUnavailable
            ? `Referência indisponível (ID ${normalizedValueId})`
            : isError
              ? "Indisponível (erro de consulta)"
              : allOptions.length === 0
                ? `Nenhum registro em ${entityName}`
                : placeholder;

  return (
    <div className="w-full space-y-1">
      <Select
        value={currentSelectValue}
        onValueChange={handleChange}
        onOpenChange={(open) => {
          if (!open) {
            setSearchTerm("");
          }
        }}
        disabled={disabled || !contextoValido || sessionRevoked}
      >
        <SelectTrigger
          id={id}
          aria-busy={isLoading || isLookingUpReference ? "true" : undefined}
          data-cadastro-select-entity={entityName}
          data-cadastro-select-state={selectState}
          data-cadastro-select-actor={actorKey}
          data-cadastro-select-epoch={String(contextEpoch)}
          data-cadastro-select-resolved={
            sessionRevoked ? "revoked" : resolvedRemoteOption ? "remote_id" : pageMatchedOption ? "page_id" : isReferenceUnavailable ? "unavailable" : ""
          }
          className={
            sessionRevoked
              ? "border-red-300 bg-red-50/50 text-red-900"
              : isReferenceUnavailable
                ? "border-amber-400 bg-amber-50/50 text-amber-900"
                : isError
                  ? "border-red-300 bg-red-50/30"
                  : undefined
          }
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            {(isLoading || isLookingUpReference) && (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-600 shrink-0" aria-hidden data-cadastro-select-spinner="true" />
            )}
            <SelectValue placeholder={resolvedPlaceholder} />
          </span>
        </SelectTrigger>
        <SelectContent className="max-w-[calc(100vw-1rem)]">
          {!sessionRevoked && contextoValido && (
            <div
              className="sticky top-0 z-10 bg-white border-b border-slate-100 p-1.5 mb-1"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 pointer-events-none" aria-hidden />
                <input
                  ref={searchInputRef}
                  type="search"
                  autoComplete="off"
                  spellCheck={false}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value.slice(0, 80))}
                  onKeyDown={(e) => {
                    if (e.key !== "Escape" && e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Tab") {
                      e.stopPropagation();
                    }
                  }}
                  placeholder={`Buscar por código ou nome (${entityName})…`}
                  aria-label={`Buscar em ${entityName} por código ou descrição`}
                  data-cadastro-select-search={entityName}
                  className="w-full h-7 pl-7 pr-6 rounded border border-slate-200 bg-slate-50/70 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    aria-label="Limpar busca do seletor"
                    data-action="cadastro-select-clear-search-icon"
                    className="absolute right-1.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          )}
          {unavailableSentinel && (
            <SelectItem value={unavailableSentinel}>
              {effectiveFallbackLabel
                ? `Referência indisponível — ${effectiveFallbackLabel} (ID ${normalizedValueId})`
                : `Referência indisponível (ID ${normalizedValueId})`}
            </SelectItem>
          )}
          {legacySentinel && (
            <SelectItem value={legacySentinel}>
              {effectiveFallbackLabel} (legado)
            </SelectItem>
          )}
          {matchedOption && normalizedSearch && !filteredOptions.some((opt) => opt.id === matchedOption.id) && (
            <SelectItem key={matchedOption.id} value={matchedOption.id} className="hidden" aria-hidden="true">
              {formatOptionDisplay(matchedOption)}
            </SelectItem>
          )}
          {filteredOptions.map((opt) => (
            <SelectItem key={opt.id} value={opt.id}>
              {formatOptionDisplay(opt)}
            </SelectItem>
          ))}
          {hasEmptySearchResult && (
            <div
              className="px-2 py-2 text-xs text-slate-600 flex items-center justify-between gap-2"
              role="status"
              data-cadastro-select-empty-search="true"
            >
              <span>Nenhum resultado para &quot;{searchTerm.trim()}&quot;.</span>
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                data-action="cadastro-select-clear-search"
                className="text-sky-700 hover:underline font-medium shrink-0"
              >
                Limpar busca
              </button>
            </div>
          )}
          {!sessionRevoked && !isLoading && !isError && allOptions.length === 0 && !legacySentinel && !unavailableSentinel && (
            <div className="px-2 py-1.5 text-xs text-slate-500">
              Cadastre em Cadastros Gerais ({entityName})
            </div>
          )}
        </SelectContent>
      </Select>
      {sessionRevoked && (
        <p
          className="text-[11px] text-red-700"
          role="alert"
          data-cadastro-select-hint="sessao_revogada"
        >
          Sessão revogada ou expirada. Faça login novamente para consultar Cadastros Gerais.
        </p>
      )}
      {isError && !sessionRevoked && !isLoading && (
        <div
          className="flex items-center justify-between gap-2 text-[11px] text-red-700"
          role="alert"
          data-cadastro-select-hint="erro"
        >
          <span>Erro ao carregar opções de {entityName}.</span>
          <button
            type="button"
            onClick={() => void refetch()}
            data-action="cadastro-select-retry"
            className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium shrink-0"
          >
            <RefreshCw className="w-3 h-3" aria-hidden />
            Tentar novamente
          </button>
        </div>
      )}
      {isReferenceUnavailable && (
        <p
          className="text-[11px] text-amber-800"
          role="status"
          data-cadastro-select-hint="referencia_indisponivel"
        >
          Referência oficial indisponível neste escopo (ID {normalizedValueId}). O ID atual foi preservado; selecione outro item para substituir.
        </p>
      )}
    </div>
  );
}
