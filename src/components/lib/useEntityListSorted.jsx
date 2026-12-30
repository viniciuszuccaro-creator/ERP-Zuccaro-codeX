/// <reference path="./browserRuntimeContracts.d.ts" />
import { useQuery } from "@tanstack/react-query";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { readErpHttpSession } from "@/api/erpHttpSession";
import { central360SessionKey } from "@/api/httpApiClient";

// Controle de frequência e backoff para respostas 429
const __elsLastCallAt = (typeof window !== 'undefined' ? (window.__elsLastCallAt || (window.__elsLastCallAt = new Map())) : new Map());
const __elsCooldownUntil = (typeof window !== 'undefined' ? (window.__elsCooldownUntil || (window.__elsCooldownUntil = new Map())) : new Map());
const __elsEntityBusy = (typeof window !== 'undefined' ? (window.__elsEntityBusy || (window.__elsEntityBusy = new Map())) : new Map());
const __elsStrikeCount = (typeof window !== 'undefined' ? (window.__elsStrikeCount || (window.__elsStrikeCount = new Map())) : new Map());

// Stable stringify (sorted keys) to avoid cache misses when object key order changes
function stableStringify(value) {
  const seen = new WeakSet();
  const stringify = (val) => {
    if (val && typeof val === 'object') {
      if (seen.has(val)) return '"[circular]"';
      seen.add(val);
      if (Array.isArray(val)) return '[' + val.map(stringify).join(',') + ']';
      const keys = Object.keys(val).sort();
      return '{' + keys.map(k => JSON.stringify(k) + ':' + stringify(val[k])).join(',') + '}';
    }
    return JSON.stringify(val);
  };
  return stringify(value);
}

/** @param {string} entityName
 * @param {Record<string, unknown>} [criterios]
 */
export default function useEntityListSorted(entityName, criterios = {}, options = {}) {
  const { getFiltroContexto, grupoAtual, empresaAtual } = useContextoVisual();
  const {
    sortField = undefined,
    sortDirection = undefined,
    limit = undefined,
    campo = "empresa_id",
    page = 1,
    pageSize = 100,
    enabled = true,
  } = options || {};

  const filtroContextOutside = getFiltroContexto(campo, true);

  // Best default sort: last user choice -> per-entity default -> updated_date desc
  const DEFAULT_SORTS = {
    Produto: { field: 'descricao', direction: 'asc' },
    Cliente: { field: 'nome', direction: 'asc' },
    Fornecedor: { field: 'nome', direction: 'asc' },
    Pedido: { field: 'data_pedido', direction: 'desc' },
    ContaPagar: { field: 'data_vencimento', direction: 'asc' },
    ContaReceber: { field: 'data_vencimento', direction: 'asc' },
    OrdemCompra: { field: 'data_solicitacao', direction: 'desc' },
    CentroCusto: { field: 'codigo', direction: 'asc' },
    PlanoDeContas: { field: 'codigo', direction: 'asc' },
    PlanoContas: { field: 'codigo', direction: 'asc' },
    User: { field: 'full_name', direction: 'asc' }
  };

  let finalSortField = sortField;
  let finalSortDirection = sortDirection;
  if (!finalSortField || !finalSortDirection) {
    try {
      const last = JSON.parse(localStorage.getItem(`sort_${entityName}`) || 'null');
      const sf = last?.sortField ?? last?.field;
      const sd = last?.sortDirection ?? last?.direction;
      if (sf && sd) {
        finalSortField = sf;
        finalSortDirection = sd;
      }
    } catch (error) {
      console.warn('[useEntityListSorted] Ordenacao persistida indisponivel', error);
    }
    if (!finalSortField || !finalSortDirection) {
      finalSortField = DEFAULT_SORTS[entityName]?.field || 'updated_date';
      finalSortDirection = DEFAULT_SORTS[entityName]?.direction || 'desc';
    }
  }

  // Decide filtro final sem "estreitar" o $or vindo do caller (evita AND indevido)
  const hasOr = !!(criterios && criterios.$or && Array.isArray(criterios.$or) && criterios.$or.length);
  const hasCtxInCriterios = Boolean(
    (criterios && (criterios.group_id || criterios[campo])) || hasOr
  );
  const filtroFinal = hasCtxInCriterios ? { ...criterios } : { ...criterios, ...filtroContextOutside };
  const enabledFlag = Boolean(enabled) && Boolean(
    (filtroFinal && (filtroFinal.group_id || filtroFinal[campo] || filtroFinal.$or)) ||
    (filtroContextOutside && (filtroContextOutside.group_id || filtroContextOutside[campo]))
  );

  const { user } = useUser();
  const session = readErpHttpSession();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const actorId = isHttpBackendMode ? session?.actorId : user?.id;
  const scope = [groupId, empresaId, actorId, central360SessionKey(session?.token)];
  const queryKey = ["entityListSorted", entityName, stableStringify(filtroFinal || {}), finalSortField, finalSortDirection, limit, page, pageSize, ...scope];

  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const assertCurrentScope = () => {
        const current = readErpHttpSession();
        if (signal.aborted || (isHttpBackendMode && (
          current?.token !== session?.token || current?.actorId !== actorId ||
          current?.groupId !== groupId || (current?.empresaId || null) !== empresaId
        ))) throw new Error('CONTEXT_CHANGED');
      };
      const filtro = filtroFinal;

      const effLimit = Math.max(1, Math.min((typeof limit === 'number' && limit > 0) ? limit : pageSize, 500));
      const effSkip = (typeof page === 'number' && typeof pageSize === 'number') ? Math.max(0, (Math.max(1, page) - 1) * pageSize) : 0;

      const exec = async () => {
        // Serializa por entidade para evitar bursts concorrentes
        if (__elsEntityBusy.get(entityName) === true) {
          const startWait = Date.now();
          while (__elsEntityBusy.get(entityName) === true && Date.now() - startWait < 1500) {
            await new Promise(r => setTimeout(r, 80));
          }
        }
        __elsEntityBusy.set(entityName, true);

        // Throttle por entidade
        const now = Date.now();
        const last = __elsLastCallAt.get(entityName) || 0;
        const since = now - last;
        const minGap = 600; // ms
        const cooldown = __elsCooldownUntil.get(entityName) || 0;
        const waitMs = Math.max(0, cooldown - now, since < minGap ? (minGap - since) : 0);
        if (waitMs > 0) {
          await new Promise(r => setTimeout(r, waitMs));
        }

        let attempt = 0;
        while (true) {
          try {
            assertCurrentScope();
            const res = await base44.functions.invoke("entityListSorted", {
              entityName,
              filter: filtro,
              group_id: groupId,
              empresa_id: empresaId,
              sortField: finalSortField,
              sortDirection: finalSortDirection,
              limit: effLimit,
              skip: effSkip,
              __headers: { 'Accept-Encoding': 'gzip' },
            });
            assertCurrentScope();
            const out = Array.isArray(res?.data) ? res.data : [];
            __elsLastCallAt.set(entityName, Date.now());
            __elsStrikeCount.set(entityName, 0);
            return out;
          } catch (err) {
            const status = err?.response?.status || err?.status;
            if (status === 429) {
              const strikes = (__elsStrikeCount.get(entityName) || 0) + 1;
              __elsStrikeCount.set(entityName, strikes);
              if (attempt < 5) {
                const base = 800;
                const jitter = Math.floor(Math.random() * 400);
                const sleep = base * Math.pow(2, attempt) + jitter;
                __elsCooldownUntil.set(entityName, Date.now() + Math.max(1200, sleep));
                await new Promise(r => setTimeout(r, sleep));
                attempt++;
                continue;
              }
              __elsCooldownUntil.set(entityName, Date.now() + 5000);
            }
            throw err;
          }
        }
      };

      return exec().finally(() => {
        __elsEntityBusy.set(entityName, false);
      });
    },
    staleTime: 90_000,
    gcTime: 300_000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    retry: (failureCount, error) => {
      const transportError = /** @type {Error & { status?: number, response?: { status?: number } }} */ (error);
      const status = transportError?.response?.status || transportError?.status;
      return failureCount < 3 && error?.message !== 'CONTEXT_CHANGED' && status !== 401 && status !== 403;
    },
    retryDelay: (attempt) => Math.min(800 * Math.pow(2, attempt), 6000),
    enabled: enabledFlag && Boolean(actorId) && (!isHttpBackendMode || Boolean(
      session?.token && session.groupId === groupId && (session.empresaId || null) === empresaId
    )),
  });
}
