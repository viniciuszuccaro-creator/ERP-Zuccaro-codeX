import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  ExternalLink,
  Eye,
  History,
  Lock,
  RefreshCw,
  Search,
  ShoppingCart,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PaginationControls from "@/components/ui/PaginationControls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createHttpApiClient, isHttpApiError } from "@/api/httpApiClient";
import { readErpHttpSession } from "@/api/erpHttpSession";
import { resolveErpBackendMode } from "@/api/runtimeBackend";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useWindow } from "@/components/lib/useWindow";
import {
  assertHistoricoHttpScope,
  historicoSessionCacheKey,
} from "./HistoricoProdutosCliente";
import { PEDIDO_STATUS_LABELS } from "./pedidoUiPolicy";

const PedidoCanonicoPanel = React.lazy(() => import("./PedidoCanonicoPanel"));

const PAGE_SIZE_DEFAULT = 20;

const PERIODO_OPCOES = [
  { value: "todos", label: "Todo período" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
  { value: "365d", label: "Últimos 12 meses" },
];

const SITUACAO_OPCOES = [
  { value: "TODOS", label: "Todas situações" },
  ...Object.entries(PEDIDO_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

const STATUS_BADGE_CLASS = {
  RASCUNHO: "bg-slate-100 text-slate-700 border-slate-200",
  AGUARDANDO_APROVACAO: "bg-amber-100 text-amber-800 border-amber-200",
  APROVADO: "bg-blue-100 text-blue-800 border-blue-200",
  EM_PRODUCAO: "bg-indigo-100 text-indigo-800 border-indigo-200",
  PRONTO_EXPEDICAO: "bg-cyan-100 text-cyan-800 border-cyan-200",
  FINALIZADO: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELADO: "bg-rose-100 text-rose-800 border-rose-200",
};

const CIVIL_DATE_ISO_RE = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s]00:00:00(?:\.\d+)?(?:Z|[+-]00:00)?$)/i;

function parseCivilDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const text = String(value).trim();
  const civilMatch = CIVIL_DATE_ISO_RE.exec(text);
  if (civilMatch) {
    const year = Number(civilMatch[1]);
    const month = Number(civilMatch[2]);
    const day = Number(civilMatch[3]);
    const localDate = new Date(year, month - 1, day);
    if (
      localDate.getFullYear() === year
      && localDate.getMonth() === month - 1
      && localDate.getDate() === day
    ) {
      return localDate;
    }
    return null;
  }
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDatePtBr(value) {
  const parsed = parseCivilDate(value);
  if (!parsed) return "—";
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const yyyy = String(parsed.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

function formatMoneyPtBr(value) {
  if (value === null || value === undefined || value === "") return "—";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "—";
  return numeric.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function resolvePedidoCivilDayMs(pedido) {
  const raw = pedido?.data_pedido || pedido?.created_at || pedido?.data_entrega_solicitada || null;
  const parsed = parseCivilDate(raw);
  if (!parsed) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
}

function filterPedidosByPeriodo(rows, periodo) {
  if (!Array.isArray(rows) || periodo === "todos") return Array.isArray(rows) ? rows : [];
  const days = periodo === "30d" ? 30 : (periodo === "90d" ? 90 : (periodo === "365d" ? 365 : 0));
  if (!days) return rows;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cutoff = today.getTime() - days * 86_400_000;
  return rows.filter((row) => {
    const ms = resolvePedidoCivilDayMs(row);
    return ms !== null && ms >= cutoff;
  });
}

function getPedidoRowEmpresaLabel(pedido, empresaById, empresaFallback) {
  const empId = pedido?.empresa_id || empresaFallback?.id || null;
  const explicitName = pedido?.empresa_nome || pedido?.empresa_fantasia || null;
  if (explicitName) return explicitName;
  if (empId && empresaById.has(empId)) {
    const emp = empresaById.get(empId);
    return emp?.nome_fantasia || emp?.razao_social || empId;
  }
  if (empresaFallback && (!empId || empresaFallback.id === empId)) {
    return empresaFallback.nome_fantasia || empresaFallback.razao_social || empId || "—";
  }
  return empId || "—";
}

/**
 * Histórico de Compras oficial vinculado ao Cliente no detalhe existente.
 * Carrega estritamente sob demanda (isOpen=true), pagina via contrato oficial,
 * abre o detalhe oficial (PedidoCanonicoPanel) preservando filtros/posição ao voltar,
 * e distingue: restrito, carregando, indisponível, vazio e ok.
 */
export default function ClienteHistoricoPedidosSection({
  clienteId,
  clienteNome = "",
  isOpen = false,
  onOpenPedido = null,
}) {
  const {
    filterInContext,
    empresaAtual,
    empresasDoGrupo = [],
    grupoAtual,
    contexto,
  } = useContextoVisual();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();
  const windowCtx = useWindow();

  const httpMode = resolveErpBackendMode() === "http";
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const isGrupoScope = contexto === "grupo";

  const authorizedEmpresas = useMemo(
    () => (Array.isArray(empresasDoGrupo) ? empresasDoGrupo.filter((e) => e?.id) : []),
    [empresasDoGrupo],
  );
  const empresaById = useMemo(
    () => new Map(authorizedEmpresas.map((e) => [e.id, e])),
    [authorizedEmpresas],
  );

  // Filtros preservados ao abrir/fechar o detalhe do pedido.
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("TODOS");
  const [periodoFilter, setPeriodoFilter] = useState("todos");
  const [empresaFilterId, setEmpresaFilterId] = useState(() => (
    !isGrupoScope
      ? (empresaAtual?.id || "")
      : (authorizedEmpresas.length === 1 ? authorizedEmpresas[0].id : "")
  ));
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(PAGE_SIZE_DEFAULT);
  const [openedPedido, setOpenedPedido] = useState(null);
  const [reopenSeq, setReopenSeq] = useState(0);

  const listContainerRef = useRef(null);
  const savedScrollTopRef = useRef(0);
  const lastOpenedIdRef = useRef(null);
  const pendingRestoreFocusRef = useRef(false);

  // Mantém empresaFilterId coerente com troca de contexto (Empresa vs Grupo).
  useEffect(() => {
    if (!isGrupoScope) {
      setEmpresaFilterId(empresaAtual?.id || "");
    } else if (empresaFilterId && !authorizedEmpresas.some((e) => e.id === empresaFilterId)) {
      setEmpresaFilterId(authorizedEmpresas.length === 1 ? authorizedEmpresas[0].id : "");
    }
  }, [isGrupoScope, empresaAtual?.id, authorizedEmpresas, empresaFilterId]);

  // Reset de paginação e detalhe ao trocar cliente ou contexto.
  useEffect(() => {
    setCurrentPage(1);
    setOpenedPedido(null);
  }, [clienteId, groupId, empresaAtual?.id, contexto]);

  const empresaConsultaId = isGrupoScope
    ? (empresaFilterId || null)
    : (empresaAtual?.id || null);

  const sessionSnapshot = readErpHttpSession();
  const sessionActorId = sessionSnapshot?.actorId || null;
  const sessionCacheKey = historicoSessionCacheKey(sessionSnapshot);

  const podeVisualizarPedidos = !permissionsLoading && (
    hasPermission("Comercial.Pedido.visualizar")
    || hasPermission("Comercial", "Pedido", "visualizar")
    || hasPermission("comercial", "visualizar_pedido")
  );

  const contextoValido = Boolean(groupId || empresaConsultaId);
  const aguardaEmpresaEmGrupoHttp = Boolean(httpMode && isGrupoScope && !empresaConsultaId);
  const sessaoHttpAusente = Boolean(httpMode && (!sessionActorId || !sessionCacheKey));

  const queryEnabled = Boolean(
    isOpen
      && clienteId
      && contextoValido
      && podeVisualizarPedidos
      && !aguardaEmpresaEmGrupoHttp
      && !sessaoHttpAusente,
  );

  const normalizedSearch = searchInput.trim();
  const normalizedStatus = statusFilter !== "TODOS" ? statusFilter : undefined;
  const offset = (currentPage - 1) * itemsPerPage;

  const {
    data: pedidosPage,
    error: queryError,
    isError,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: [
      "cliente-historico-pedidos",
      clienteId,
      groupId,
      empresaConsultaId,
      contexto,
      sessionActorId,
      sessionCacheKey,
      httpMode ? "http" : "legado",
      currentPage,
      itemsPerPage,
      normalizedSearch,
      normalizedStatus || "TODOS",
    ],
    queryFn: async ({ signal }) => {
      if (!clienteId || !contextoValido || !podeVisualizarPedidos) {
        throw Object.assign(new Error("Acesso restrito ao histórico de compras."), {
          code: "HISTORICO_FORBIDDEN",
          status: 403,
        });
      }
      if (httpMode) {
        const sessionBefore = readErpHttpSession();
        assertHistoricoHttpScope({
          session: sessionBefore,
          groupId,
          empresaId: empresaConsultaId,
          expectedActorId: sessionActorId,
          expectedSessionKey: sessionCacheKey,
        });
        const http = createHttpApiClient({
          getScope: () => {
            const live = readErpHttpSession() || sessionBefore;
            return {
              token: live.token,
              groupId: groupId || live.groupId,
              empresaId: empresaConsultaId,
              actorId: live.actorId,
              actorEmail: live.email || null,
            };
          },
        });
        const page = await http.pedidos.list({
          clienteId,
          limit: itemsPerPage,
          offset,
          search: normalizedSearch || undefined,
          status: normalizedStatus,
          signal,
        });
        assertHistoricoHttpScope({
          session: readErpHttpSession(),
          groupId,
          empresaId: empresaConsultaId,
          expectedActorId: sessionActorId || sessionBefore.actorId,
          expectedSessionKey: sessionCacheKey || historicoSessionCacheKey(sessionBefore),
        });
        const rows = Array.isArray(page?.data) ? page.data : (Array.isArray(page) ? page : []);
        const meta = page?.meta && typeof page.meta === "object"
          ? {
              limit: Number(page.meta.limit) || itemsPerPage,
              offset: Number(page.meta.offset) || offset,
              total: Number.isFinite(Number(page.meta.total)) ? Number(page.meta.total) : rows.length,
              hasMore: Boolean(page.meta.hasMore),
            }
          : {
              limit: itemsPerPage,
              offset,
              total: rows.length,
              hasMore: false,
            };
        return { data: rows, meta };
      }

      const allRows = await filterInContext("Pedido", { cliente_id: clienteId }, "-data_pedido", 200);
      let filtered = Array.isArray(allRows) ? allRows : [];
      if (empresaConsultaId) {
        filtered = filtered.filter((p) => !p?.empresa_id || p.empresa_id === empresaConsultaId);
      }
      if (normalizedStatus) {
        filtered = filtered.filter((p) => String(p?.status || "").toUpperCase() === normalizedStatus);
      }
      if (normalizedSearch) {
        const needle = normalizedSearch.toLowerCase();
        filtered = filtered.filter((p) =>
          String(p?.numero || p?.numero_pedido || p?.id || "").toLowerCase().includes(needle),
        );
      }
      const total = filtered.length;
      const sliced = filtered.slice(offset, offset + itemsPerPage);
      return {
        data: sliced,
        meta: {
          limit: itemsPerPage,
          offset,
          total,
          hasMore: offset + sliced.length < total,
        },
      };
    },
    enabled: queryEnabled,
    staleTime: 30_000,
    retry: false,
  });

  const handleCloseDetail = useCallback(() => {
    pendingRestoreFocusRef.current = true;
    setOpenedPedido(null);
  }, []);

  useEffect(() => {
    if (openedPedido || !pendingRestoreFocusRef.current) return;
    pendingRestoreFocusRef.current = false;
    const targetId = lastOpenedIdRef.current;
    const savedScroll = savedScrollTopRef.current;
    if (listContainerRef.current) {
      listContainerRef.current.scrollTop = savedScroll;
    }
    if (targetId && typeof document !== "undefined") {
      const escaped = typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(String(targetId))
        : String(targetId).replace(/"/g, '\\"');
      const btn = document.querySelector(`[data-historico-pedido-id="${escaped}"]`);
      if (btn instanceof HTMLElement) {
        btn.focus();
      }
    }
  }, [openedPedido]);

  useEffect(() => {
    if (!openedPedido || typeof document === "undefined") return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (
        document.querySelector(
          '[data-testid="pedido-cancel-dialog"], [data-testid="pedido-status-dialog"], [data-testid="pedido-form-dialog"], [data-testid="pedido-detail-dialog"], [role="listbox"]',
        )
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      handleCloseDetail();
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [openedPedido, handleCloseDetail]);

  if (!isOpen || !clienteId) {
    return null;
  }

  const rawRows = Array.isArray(pedidosPage?.data) ? pedidosPage.data : [];
  const meta = pedidosPage?.meta || { limit: itemsPerPage, offset, total: 0, hasMore: false };
  const visibleRows = filterPedidosByPeriodo(rawRows, periodoFilter);
  const hasOtherPagesForPeriodo = periodoFilter !== "todos" && (meta.total > itemsPerPage || currentPage > 1 || meta.hasMore);
  const periodoFiltradoNaPagina = periodoFilter !== "todos" && (meta.hasMore || meta.total > rawRows.length);
  const hasActiveFilters = Boolean(normalizedSearch || normalizedStatus || periodoFilter !== "todos");

  const errorStatus = queryError && typeof queryError === "object" && "status" in queryError
    ? Number(/** @type {{ status?: unknown }} */ (queryError).status)
    : null;
  const errorCode = queryError && typeof queryError === "object" && "code" in queryError
    ? String(/** @type {{ code?: unknown }} */ (queryError).code || "")
    : "";
  const isForbiddenError = Boolean(
    isError
      && (errorStatus === 403
        || (isHttpApiError(queryError) && queryError.status === 403)
        || errorCode === "HISTORICO_FORBIDDEN"),
  );

  let estado = "ok";
  if (permissionsLoading) {
    estado = "carregando";
  } else if (!podeVisualizarPedidos || isForbiddenError) {
    estado = "restrito";
  } else if (!contextoValido || aguardaEmpresaEmGrupoHttp || sessaoHttpAusente) {
    estado = "indisponivel";
  } else if (isLoading || (isFetching && !pedidosPage)) {
    estado = "carregando";
  } else if (isError || !pedidosPage) {
    estado = "indisponivel";
  } else if (visibleRows.length === 0 && !hasOtherPagesForPeriodo) {
    estado = "vazio";
  }

  const empresaSelecionadaObj = empresaConsultaId
    ? (empresaById.get(empresaConsultaId) || (empresaAtual?.id === empresaConsultaId ? empresaAtual : null))
    : null;

  const handleOpenDetail = (pedido) => {
    if (!pedido?.id) return;
    if (typeof onOpenPedido === "function") {
      onOpenPedido(pedido);
      return;
    }
    savedScrollTopRef.current = listContainerRef.current?.scrollTop || 0;
    lastOpenedIdRef.current = pedido.id;
    setReopenSeq((seq) => seq + 1);
    setOpenedPedido(pedido);
  };

  const handleOpenInWindow = () => {
    if (!openedPedido?.id || typeof windowCtx?.openWindow !== "function") return;
    windowCtx.openWindow(
      PedidoCanonicoPanel,
      {
        groupId,
        empresaId: openedPedido.empresa_id || empresaConsultaId,
        actorId: sessionActorId,
        actorEmail: sessionSnapshot?.email || null,
        sessionToken: sessionSnapshot?.token,
        hasPermission,
        filterInContext,
        empresaAtual: empresaSelecionadaObj || empresaAtual,
        empresas: authorizedEmpresas,
        canonicalHttp: httpMode,
        initialSelectedId: openedPedido.id,
        reopenRequestId: reopenSeq + 1,
        windowMode: true,
      },
      {
        title: `Pedido ${openedPedido.numero || openedPedido.numero_pedido || openedPedido.id}`,
        width: 1400,
        height: 850,
        uniqueKey: `cliente-historico-pedido-${groupId}-${empresaConsultaId}-${openedPedido.id}`,
        refreshPropsOnReuse: true,
      },
    );
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setStatusFilter("TODOS");
    setPeriodoFilter("todos");
    setCurrentPage(1);
  };

  if (openedPedido) {
    return (
      <Card
        className="w-full border border-sky-200 shadow-sm"
        data-section="cliente-historico-compras"
        data-historico-estado="detalhe"
        data-historico-detalhe-id={openedPedido.id}
      >
        <CardHeader className="bg-sky-50 border-b border-sky-100 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCloseDetail}
                data-action="historico-voltar-lista"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                Voltar ao histórico
              </Button>
              <div className="min-w-0">
                <CardTitle className="text-sm font-semibold text-slate-900 truncate">
                  Detalhe oficial — Pedido {openedPedido.numero || openedPedido.numero_pedido || openedPedido.id}
                </CardTitle>
                <p className="text-xs text-slate-600 truncate">
                  {clienteNome ? `${clienteNome} · ` : ""}
                  Empresa: {getPedidoRowEmpresaLabel(openedPedido, empresaById, empresaSelecionadaObj)} ·
                  Pressione Esc ou clique em Voltar para preservar filtros e página.
                </p>
              </div>
            </div>
            {typeof windowCtx?.openWindow === "function" && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleOpenInWindow}
                data-action="historico-abrir-janela-oficial"
              >
                <ExternalLink className="w-4 h-4 mr-1.5" />
                Abrir em janela
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4">
          <Suspense fallback={<div className="p-6 text-sm text-slate-500" role="status" aria-live="polite" aria-busy="true">Carregando detalhe oficial do pedido…</div>}>
            <PedidoCanonicoPanel
              groupId={groupId}
              empresaId={openedPedido.empresa_id || empresaConsultaId}
              actorId={sessionActorId}
              actorEmail={sessionSnapshot?.email || null}
              sessionToken={sessionSnapshot?.token}
              hasPermission={hasPermission}
              filterInContext={filterInContext}
              empresaAtual={empresaSelecionadaObj || empresaAtual}
              empresas={authorizedEmpresas}
              initialSelectedId={openedPedido.id}
              reopenRequestId={reopenSeq}
              windowMode={false}
              detailOnly={true}
              onDetailClosed={handleCloseDetail}
            />
          </Suspense>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className="w-full border border-slate-200 shadow-sm"
      data-section="cliente-historico-compras"
      data-historico-estado={estado}
      data-permission="Comercial.Pedido.visualizar"
    >
      <CardHeader className="bg-slate-50 border-b border-slate-200 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-sky-700" />
            <CardTitle className="text-base font-semibold text-slate-900">
              Histórico de Compras (Pedidos)
            </CardTitle>
            {estado === "ok" && (
              <Badge variant="secondary" className="text-xs" data-historico-total={String(meta.total)}>
                {meta.total} {meta.total === 1 ? "pedido" : "pedidos"}
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {empresaSelecionadaObj && (
              <Badge variant="outline" className="text-xs gap-1" data-historico-empresa-ativa={empresaSelecionadaObj.id}>
                <Building2 className="w-3 h-3" />
                {empresaSelecionadaObj.nome_fantasia || empresaSelecionadaObj.razao_social}
              </Badge>
            )}
            {queryEnabled && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => refetch()}
                disabled={isFetching}
                data-action="historico-compras-recarregar"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1 ${isFetching ? "animate-spin" : ""}`} />
                Atualizar
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {estado !== "restrito" && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50/70 p-3 rounded-lg border border-slate-200"
            data-block="historico-compras-filtros"
          >
            <div>
              <Label htmlFor="hist-pedido-busca" className="text-xs text-slate-600">
                Código do pedido
              </Label>
              <div className="relative mt-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" aria-hidden />
                <Input
                  id="hist-pedido-busca"
                  type="search"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Buscar histórico de pedidos por código"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Buscar por código…"
                  className="pl-8 h-8 text-xs bg-white"
                  data-filter="historico-busca"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="clientehistorico-periodo" className="text-xs text-slate-600">Período</Label>
              <Select
                value={periodoFilter}
                onValueChange={(value) => {
                  setPeriodoFilter(value);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="mt-1 h-8 text-xs bg-white" data-filter="historico-periodo" id="clientehistorico-periodo">
                  <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERIODO_OPCOES.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="clientehistorico-situacao" className="text-xs text-slate-600">Situação</Label>
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="mt-1 h-8 text-xs bg-white" data-filter="historico-situacao" id="clientehistorico-situacao">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SITUACAO_OPCOES.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs text-slate-600">Empresa</Label>
              {isGrupoScope ? (
                <Select
                  value={empresaFilterId || "__none__"}
                  onValueChange={(value) => {
                    setEmpresaFilterId(value === "__none__" ? "" : value);
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="mt-1 h-8 text-xs bg-white" data-filter="historico-empresa" aria-label="Selecione uma empresa">
                    <SelectValue placeholder="Selecione uma empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Selecione uma empresa...</SelectItem>
                    {authorizedEmpresas.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.nome_fantasia || emp.razao_social || emp.id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div
                  className="mt-1 h-8 px-2.5 rounded-md border border-slate-200 bg-slate-100 text-xs text-slate-700 flex items-center truncate"
                  data-filter="historico-empresa-fixa"
                >
                  <Building2 className="w-3.5 h-3.5 mr-1.5 text-slate-500 shrink-0" />
                  <span className="truncate">
                    {empresaSelecionadaObj?.nome_fantasia || empresaSelecionadaObj?.razao_social || "Empresa atual"}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {periodoFiltradoNaPagina && (
          <Alert className="border-amber-200 bg-amber-50 py-2" data-periodo-aviso="pagina-atual">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <AlertDescription className="text-xs text-amber-800">
              Filtro de período aplicado sobre a página carregada ({rawRows.length} de {meta.total}). O filtro server-side de período na listagem paginada aguarda contrato do backend.
            </AlertDescription>
          </Alert>
        )}

        {estado === "restrito" && (
          <Alert className="border-rose-200 bg-rose-50" role="alert" data-historico-mensagem="restrito">
            <Lock className="w-4 h-4 text-rose-700" />
            <AlertDescription className="text-sm text-rose-900">
              Acesso restrito ao histórico de compras. Seu perfil não possui autorização para consultar pedidos deste cliente (<code className="text-xs">Comercial.Pedido.visualizar</code>).
            </AlertDescription>
          </Alert>
        )}

        {estado === "carregando" && (
          <div className="py-8 text-center text-sm text-slate-600" role="status" data-historico-mensagem="carregando">
            Carregando histórico de compras…
          </div>
        )}

        {estado === "indisponivel" && (
          <Alert className="border-amber-200 bg-amber-50" role="alert" data-historico-mensagem="indisponivel">
            <AlertCircle className="w-4 h-4 text-amber-700" />
            <AlertDescription className="text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                {aguardaEmpresaEmGrupoHttp
                  ? "Histórico de compras indisponível em visão consolidada de Grupo no contrato atual — selecione uma Empresa autorizada no filtro acima para consultar os pedidos paginados."
                  : sessaoHttpAusente
                    ? "Histórico de compras indisponível — sessão autenticada ausente ou expirada."
                    : (queryError?.message || "Histórico de compras temporariamente indisponível. Falha de leitura não significa ausência de pedidos.")}
              </span>
              {queryEnabled && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => refetch()}
                  data-action="historico-compras-tentar-novamente"
                >
                  Tentar novamente
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}

        {estado === "vazio" && (
          <div
            className="py-8 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50 space-y-2"
            role="status"
            data-historico-mensagem="vazio"
          >
            <ShoppingCart className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-700 font-medium">
              {hasActiveFilters
                ? "Nenhum pedido encontrado para os filtros aplicados."
                : "Este cliente ainda não possui pedidos registrados neste contexto."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleClearFilters}
                data-action="historico-limpar-filtros"
              >
                Limpar filtros
              </Button>
            )}
          </div>
        )}

        {estado === "ok" && (
          <div className="space-y-3">
            {visibleRows.length === 0 ? (
              <div
                className="py-6 px-4 text-center border border-dashed border-amber-200 rounded-lg bg-amber-50/60 space-y-2"
                role="status"
                data-historico-mensagem="pagina-sem-periodo"
              >
                <p className="text-sm text-amber-900 font-medium" role="status" aria-live="polite">
                  Nenhum pedido nesta página corresponde ao período selecionado.
                </p>
                <p className="text-xs text-amber-800">
                  Navegue pelas páginas abaixo para conferir outros pedidos ou limpe o filtro de período.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleClearFilters}
                  data-action="historico-limpar-filtros"
                >
                  Limpar filtros
                </Button>
              </div>
            ) : (
            <div ref={listContainerRef} className="overflow-x-auto border rounded-lg bg-white">
              <Table aria-label="Tabela cliente Histórico Pedidos seção">
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="text-xs">Data</TableHead>
                    <TableHead className="text-xs">Código</TableHead>
                    <TableHead className="text-xs">Empresa</TableHead>
                    <TableHead className="text-xs">Situação</TableHead>
                    <TableHead className="text-xs text-right">Valor</TableHead>
                    <TableHead className="text-xs text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleRows.map((pedido) => {
                    const statusKey = String(pedido?.status || "").toUpperCase();
                    const statusLabel = PEDIDO_STATUS_LABELS[statusKey] || pedido?.status || "—";
                    const badgeClass = STATUS_BADGE_CLASS[statusKey] || "bg-slate-100 text-slate-700 border-slate-200";
                    const codigoLabel = pedido?.numero || pedido?.numero_pedido || pedido?.id || "—";
                    const empresaLabel = getPedidoRowEmpresaLabel(pedido, empresaById, empresaSelecionadaObj);
                    const valorRaw = pedido?.total ?? pedido?.valor_total ?? null;
                    return (
                      <TableRow
                        key={pedido.id || codigoLabel}
                        data-historico-row-id={pedido.id || ""}
                        className="hover:bg-sky-50/40"
                      >
                        <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                          {formatDatePtBr(pedido?.data_pedido || pedido?.created_at)}
                        </TableCell>
                        <TableCell className="text-xs font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {codigoLabel}
                        </TableCell>
                        <TableCell className="text-xs text-slate-700">
                          {empresaLabel}
                        </TableCell>
                        <TableCell className="text-xs">
                          <Badge variant="outline" className={`text-[11px] ${badgeClass}`}>
                            {statusLabel}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-semibold text-slate-900 text-right whitespace-nowrap">
                          {formatMoneyPtBr(valorRaw)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => handleOpenDetail(pedido)}
                            data-action="historico-abrir-pedido"
                            data-historico-pedido-id={pedido.id || ""}
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            Abrir detalhe
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            )}

            {(meta.total > itemsPerPage || currentPage > 1) && (
              <PaginationControls
                currentPage={currentPage}
                totalItems={meta.total}
                itemsPerPage={itemsPerPage}
                onPageChange={(page) => setCurrentPage(page)}
                onItemsPerPageChange={(size) => {
                  setItemsPerPage(size);
                  setCurrentPage(1);
                }}
                isLoading={isFetching}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
