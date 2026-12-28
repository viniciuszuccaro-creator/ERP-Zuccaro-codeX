import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CLIENTE_MASTER_EXTRA_LABELS,
  classifyClienteMasterExtra,
  isClienteMasterStorageRequired,
  pickClienteMasterExtrasForWrite,
} from "@/api/clienteMasterExtrasUi";

export const CLIENTE_ORIGEM_OPTIONS = Object.freeze([
  "ERP",
  "MIGRACAO",
  "SITE_CPA",
  "B2B",
  "PORTAL",
  "CHATBOT",
  "WHATSAPP",
  "MARKETPLACE",
  "APP",
  "API",
]);

const ADDITIONAL_EXTRA_KEYS = Object.freeze([
  "inscricao_produtor_rural",
  "numero_caixa_postal",
  "cep_caixa_postal",
  "caixa_postal_cobranca",
]);

const PROVENANCE_KEYS = Object.freeze([
  "origem",
  "source_system",
  "codigo_legado",
  "legacy_id",
  "migration_batch",
]);

function stripControlAndAngles(value) {
  let out = "";
  const str = String(value);
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) continue;
    const ch = str[i];
    if (ch === "<" || ch === ">") continue;
    out += ch;
  }
  return out.trim();
}

function cleanMasterText(value, max) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const text = stripControlAndAngles(value);
  if (!text) return null;
  return text.slice(0, max);
}

/**
 * Determina se a procedência importada do registro é imutável no backend
 * (`server/src/services/clienteService.ts`: source_system && codigo_legado).
 * @param {Record<string, unknown>|null|undefined} record
 */
export function isImportedProvenanceLocked(record) {
  if (!record || typeof record !== "object") return false;
  const sourceSystem = String(record.source_system ?? "").trim();
  const codigoLegado = String(record.codigo_legado ?? "").trim();
  return Boolean(sourceSystem && codigoLegado);
}

function hasOriginalNonEmptyValue(originalRecord, key) {
  return Boolean(
    originalRecord
    && typeof originalRecord === "object"
    && originalRecord[key] != null
    && String(originalRecord[key]).trim() !== ""
  );
}

/**
 * Normaliza e aplica ao payload HTTP os campos MASTER de clientes importados
 * sem descartar zeros à esquerda de `codigo_legado`, sem fabricar campos
 * ausentes e respeitando a imutabilidade de procedência importada.
 * @param {Record<string, unknown>} payload
 * @param {Record<string, unknown>} data
 * @param {Record<string, unknown>|null|undefined} originalRecord
 */
export function prepareClienteImportedMasterFields(payload, data, originalRecord = null) {
  if (!payload || typeof payload !== "object" || !data || typeof data !== "object") {
    return payload;
  }

  for (const [key, max] of /** @type {const} */ ([
    ["nome_social", 300],
    ["email", 180],
    ["telefone", 40],
    ["celular", 40],
  ])) {
    if (!Object.prototype.hasOwnProperty.call(data, key)) continue;
    const cleaned = cleanMasterText(data[key], max);
    if (cleaned === undefined) {
      delete payload[key];
    } else if (cleaned === null) {
      if (hasOriginalNonEmptyValue(originalRecord, key)) {
        payload[key] = null;
      } else {
        delete payload[key];
      }
    } else {
      payload[key] = cleaned;
    }
  }

  const locked = isImportedProvenanceLocked(originalRecord);
  if (locked) {
    for (const key of PROVENANCE_KEYS) {
      if (Object.prototype.hasOwnProperty.call(originalRecord, key)) {
        payload[key] = originalRecord[key];
      } else {
        delete payload[key];
      }
    }
  } else {
    if (Object.prototype.hasOwnProperty.call(data, "codigo_legado")) {
      const raw = data.codigo_legado;
      const hadOriginalLegacy = hasOriginalNonEmptyValue(originalRecord, "codigo_legado");
      if (raw === undefined) {
        delete payload.codigo_legado;
      } else if (raw === null) {
        if (hadOriginalLegacy) payload.codigo_legado = null;
        else delete payload.codigo_legado;
      } else {
        const preserved = stripControlAndAngles(raw);
        if (preserved) {
          payload.codigo_legado = preserved.slice(0, 80);
        } else if (hadOriginalLegacy) {
          payload.codigo_legado = null;
        } else {
          delete payload.codigo_legado;
        }
      }
    }
    if (Object.prototype.hasOwnProperty.call(data, "origem")) {
      const origem = String(data.origem ?? "").trim();
      if (!origem) delete payload.origem;
      else payload.origem = origem;
    }
  }

  for (const key of ADDITIONAL_EXTRA_KEYS) {
    delete payload[key];
  }
  /** @type {Record<string, unknown>} */
  const extraSubset = {};
  for (const key of ADDITIONAL_EXTRA_KEYS) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      extraSubset[key] = data[key];
    }
  }
  const extras = pickClienteMasterExtrasForWrite(extraSubset);
  for (const [key, value] of Object.entries(extras)) {
    payload[key] = value;
  }

  return payload;
}

/**
 * Formata erros reais de salvamento de Cliente para feedback inline claro,
 * sempre preservando o rascunho digitado.
 * @param {unknown} error
 * @param {boolean} sameScope
 * @returns {{ title: string, description: string, code: string|null }}
 */
export function formatClienteSaveError(error, sameScope = true) {
  if (!sameScope) {
    return {
      title: "Contexto alterado",
      description: "A operação anterior falhou porque o contexto mudou. Reabra o cadastro no contexto atual.",
      code: "CONTEXT_CHANGED",
    };
  }
  const err = /** @type {{ code?: string, status?: number, message?: string, fields?: string[], body?: { error?: { code?: string, message?: string } } }} */ (error || {});
  const code = String(err.code || err.body?.error?.code || "").trim() || null;
  const status = Number(err.status || 0);
  const rawMessage = String(err.message || err.body?.error?.message || error || "Falha ao salvar cliente.").trim();

  if (isClienteMasterStorageRequired(err)) {
    return {
      title: "Extensões MASTER aguardando schema revisado (503)",
      description: "As colunas de RG/caixa postal/produtor rural ainda não estão habilitadas neste ambiente. Seu rascunho foi preservado — nenhuma alteração foi descartada.",
      code: "CLIENTE_MASTER_STORAGE_REQUIRED",
    };
  }
  if (code === "LEGACY_RECONCILIATION_REQUIRED") {
    return {
      title: "Procedência importada é imutável (409)",
      description: "Código legado, origem e sistema de origem de registros importados não podem ser alterados. Seu rascunho foi preservado.",
      code,
    };
  }
  if (code === "DUPLICATE_DOCUMENT") {
    return {
      title: "Documento já cadastrado no grupo (409)",
      description: "Já existe outro cliente com este CPF/CNPJ no grupo atual. Revise o documento antes de salvar novamente — rascunho preservado.",
      code,
    };
  }
  if (code === "CLIENTE_HTTP_UNSUPPORTED_FIELDS") {
    const fieldsLabel = Array.isArray(err.fields) && err.fields.length > 0
      ? ` Campos sem contrato HTTP: ${err.fields.join(", ")}.`
      : "";
    return {
      title: "Campo sem contrato de gravação no servidor (422)",
      description: `${rawMessage}${fieldsLabel} Rascunho preservado.`,
      code,
    };
  }
  if (status === 409 || /CONFLICT|VERSION/i.test(String(code || ""))) {
    return {
      title: "Conflito de versão ao salvar (409)",
      description: `${rawMessage} Seu rascunho foi preservado — revise os dados antes de tentar novamente.`,
      code: code || "CONFLICT",
    };
  }
  if (status === 403 || code === "PERMISSION_DENIED") {
    return {
      title: "Sem permissão para salvar (403)",
      description: `${rawMessage} Seu rascunho foi preservado.`,
      code: code || "PERMISSION_DENIED",
    };
  }
  return {
    title: "Erro ao salvar cliente",
    description: /rascunho preservado/i.test(rawMessage)
      ? rawMessage
      : `${rawMessage} Seu rascunho foi preservado.`,
    code,
  };
}

/**
 * Seção modular de campos MASTER importados / complementares do Cliente.
 * Reutiliza controles padrão do formulário existente sem criar cadastro paralelo.
 */
export default function ClienteDadosImportadosSection({
  formData,
  setFormData,
  originalRecord = null,
  readOnly = false,
  isHttpMode = false,
}) {
  const provenanceLocked = isHttpMode && isImportedProvenanceLocked(originalRecord);
  const disableProvenance = Boolean(readOnly || provenanceLocked);
  const hasCanonicalContatosArray = Array.isArray(formData?.contatos);

  const updateMasterExtra = (key, rawValue) => {
    const hadValue = originalRecord?.[key] != null && String(originalRecord[key]).trim() !== "";
    const nextValue = rawValue === "" ? (hadValue ? null : undefined) : rawValue;
    setFormData((prev) => ({
      ...prev,
      [key]: nextValue,
    }));
  };

  const updateScalarField = (key, rawValue) => {
    const hadValue = originalRecord?.[key] != null && String(originalRecord[key]).trim() !== "";
    const nextValue = rawValue === "" ? (hadValue ? null : undefined) : rawValue;
    setFormData((prev) => ({
      ...prev,
      [key]: nextValue,
    }));
  };

  const sourceSystem = String(formData?.source_system ?? originalRecord?.source_system ?? "").trim();
  const legacyId = String(formData?.legacy_id ?? originalRecord?.legacy_id ?? "").trim();
  const migrationBatch = String(formData?.migration_batch ?? originalRecord?.migration_batch ?? "").trim();
  const hasLegacyMetadata = Boolean(sourceSystem || legacyId || migrationBatch);

  return (
    <div className="col-span-2 space-y-5 pt-4 border-t" data-section="cliente-dados-importados">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-semibold text-sm text-slate-800">
            Identificação Complementar e Procedência
          </h3>
          {provenanceLocked ? (
            <Badge variant="outline" className="text-[11px] bg-amber-50 text-amber-800 border-amber-200">
              Registro importado • procedência preservada
            </Badge>
          ) : null}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="nome_social">Nome Social</Label>
            <Input
              id="nome_social"
              name="nome_social"
              value={formData?.nome_social ?? ""}
              disabled={readOnly}
              readOnly={readOnly}
              onChange={(e) => updateScalarField("nome_social", e.target.value)}
              autoComplete="nickname"
              placeholder="Opcional…"
              data-campo="nome_social"
            />
          </div>

          <div>
            <Label htmlFor="codigo_legado">Código Legado</Label>
            <Input
              id="codigo_legado"
              name="codigo_legado"
              value={formData?.codigo_legado ?? ""}
              disabled={disableProvenance}
              readOnly={disableProvenance}
              className={`font-mono tabular-nums ${disableProvenance ? "bg-slate-50" : ""}`}
              onChange={(e) => setFormData((prev) => ({ ...prev, codigo_legado: e.target.value }))}
              autoComplete="off"
              spellCheck={false}
              placeholder="Preserva zeros à esquerda (ex.: 000123)…"
              data-campo="codigo_legado"
            />
            {provenanceLocked ? (
              <p className="text-[11px] text-slate-500 mt-1">
                Código importado imutável no servidor (zeros à esquerda preservados).
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor="origem">Origem do Cadastro</Label>
            <Select
              value={formData?.origem || ""}
              onValueChange={(value) => {
                if (!value) return;
                setFormData((prev) => ({ ...prev, origem: value }));
              }}
              disabled={disableProvenance}
            >
              <SelectTrigger id="origem" disabled={disableProvenance} data-campo="origem">
                <SelectValue placeholder="Não informada (padrão ERP)" />
              </SelectTrigger>
              <SelectContent className="z-[99999]">
                {formData?.origem && !CLIENTE_ORIGEM_OPTIONS.includes(formData.origem) ? (
                  <SelectItem value={formData.origem} disabled>
                    {formData.origem}
                  </SelectItem>
                ) : null}
                {CLIENTE_ORIGEM_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {hasLegacyMetadata ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3" data-section="cliente-procedencia-importacao">
            {sourceSystem ? (
              <div>
                <Label htmlFor="source_system">Sistema de Origem</Label>
                <Input
                  id="source_system"
                  value={sourceSystem}
                  readOnly
                  disabled
                  className="bg-slate-50 font-mono text-xs"
                  data-campo="source_system"
                />
              </div>
            ) : null}
            {legacyId ? (
              <div>
                <Label htmlFor="legacy_id">ID Legado</Label>
                <Input
                  id="legacy_id"
                  value={legacyId}
                  readOnly
                  disabled
                  className="bg-slate-50 font-mono text-xs"
                  data-campo="legacy_id"
                />
              </div>
            ) : null}
            {migrationBatch ? (
              <div>
                <Label htmlFor="migration_batch">Lote de Migração</Label>
                <Input
                  id="migration_batch"
                  value={migrationBatch}
                  readOnly
                  disabled
                  className="bg-slate-50 font-mono text-xs"
                  data-campo="migration_batch"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="pt-3 border-t" data-section="cliente-contatos-escalares">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-semibold text-sm text-slate-800">
            Contatos Principais (Cadastro MASTER)
          </h3>
          <span className="text-[11px] text-slate-500">
            Celular ≠ WhatsApp • múltiplos contatos permanecem na aba Contatos
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="email">E-mail Principal</Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              value={formData?.email ?? ""}
              disabled={readOnly}
              readOnly={readOnly}
              onChange={(e) => updateScalarField("email", e.target.value)}
              autoComplete="email"
              spellCheck={false}
              placeholder="contato@empresa.com.br…"
              data-campo="email"
            />
          </div>
          <div>
            <Label htmlFor="telefone">Telefone Principal</Label>
            <Input
              id="telefone"
              name="telefone"
              type="tel"
              inputMode="tel"
              value={formData?.telefone ?? ""}
              disabled={readOnly}
              readOnly={readOnly}
              onChange={(e) => updateScalarField("telefone", e.target.value)}
              autoComplete="tel"
              spellCheck={false}
              placeholder="(00) 0000-0000…"
              data-campo="telefone"
            />
          </div>
          <div>
            <Label htmlFor="celular">Celular Principal</Label>
            <Input
              id="celular"
              name="celular"
              type="tel"
              inputMode="tel"
              value={formData?.celular ?? ""}
              disabled={readOnly}
              readOnly={readOnly}
              onChange={(e) => updateScalarField("celular", e.target.value)}
              autoComplete="tel"
              spellCheck={false}
              placeholder="(00) 90000-0000…"
              data-campo="celular"
            />
          </div>
        </div>
        {hasCanonicalContatosArray ? (
          <p className="text-[11px] text-slate-500 mt-1.5">
            Este cliente possui contatos estruturados ({formData.contatos.length}) na aba Contatos — ambos são preservados no salvamento.
          </p>
        ) : null}
      </div>

      <div className="pt-3 border-t" data-section="cliente-extensoes-master">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="font-semibold text-sm text-slate-800">
            Inscrição Rural e Caixa Postal
          </h3>
          <span className="text-[11px] text-slate-500">
            Campos ausentes na carga não são enviados até edição explícita
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ADDITIONAL_EXTRA_KEYS.map((key) => {
            const classification = classifyClienteMasterExtra(formData, key);
            const isCep = key === "cep_caixa_postal";
            return (
              <div key={key}>
                <Label htmlFor={key}>{CLIENTE_MASTER_EXTRA_LABELS[key] || key}</Label>
                <Input
                  id={key}
                  name={key}
                  value={formData?.[key] ?? ""}
                  disabled={readOnly}
                  readOnly={readOnly}
                  onChange={(e) => updateMasterExtra(key, e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={isCep ? "00000-000…" : "Não informado…"}
                  data-campo={key}
                  data-persistencia={classification.status === "absent" ? "nao-carregado" : "rascunho"}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
