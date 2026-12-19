/**
 * Consultas da Central de Aprovações.
 * Extraído de CentralAprovacoesManager (arquivo acima do teto de linhas).
 * Falha ≠ vazio; teto 500 = amostra; invalidação cobre o cartão do Financeiro.
 */

export const CENTRAL_APROVACOES_LIST_LIMIT = 500;

/**
 * @returns {'loading'|'unavailable'|'empty'|'ready'}
 */
export function resolveCentralAprovacoesListState({
  contextoValido = false,
  isLoading = false,
  isError = false,
  isSuccess = false,
  rows = null,
} = {}) {
  if (isLoading) return 'loading';
  if (!contextoValido || isError || !isSuccess) return 'unavailable';
  const list = Array.isArray(rows) ? rows : [];
  return list.length === 0 ? 'empty' : 'ready';
}

/**
 * Histórico: loading ≠ falha. Vazio só depois das duas consultas confirmadas.
 * @returns {'loading'|'unavailable'|'empty'|'ready'}
 */
export function resolveCentralAprovacoesHistoryState({
  aprovadosState = 'unavailable',
  negadosState = 'unavailable',
  rowCount = 0,
} = {}) {
  if (aprovadosState === 'unavailable' || negadosState === 'unavailable') return 'unavailable';
  if (aprovadosState === 'loading' || negadosState === 'loading') return 'loading';
  return Number(rowCount) > 0 ? 'ready' : 'empty';
}

/** Linhas do histórico só com as duas consultas confirmadas. Cache/atraso/erro → []. */
export function resolveCentralAprovacoesHistoryRows({
  historyState = 'unavailable',
  rows = [],
} = {}) {
  if (historyState !== 'ready') return [];
  return Array.isArray(rows) ? rows : [];
}

export function resolveCentralAprovacoesCoverage({
  rowCount = 0,
  listLimit = CENTRAL_APROVACOES_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0
    ? listLimit
    : CENTRAL_APROVACOES_LIST_LIMIT;
  const count = Number.isFinite(Number(rowCount)) ? Number(rowCount) : 0;
  if (count >= limit) {
    return {
      amostraLimitada: true,
      titleCount: '—',
      badge: `amostra ≤${limit}`,
    };
  }
  return {
    amostraLimitada: false,
    titleCount: String(count),
    badge: null,
  };
}

export function formatCentralAprovacoesKpi({
  state = 'unavailable',
  rowCount = 0,
  listLimit = CENTRAL_APROVACOES_LIST_LIMIT,
} = {}) {
  if (state === 'loading') return '…';
  if (state !== 'empty' && state !== 'ready') return '—';
  return resolveCentralAprovacoesCoverage({ rowCount, listLimit }).titleCount;
}

/** Invalida a Central e o cartão Financeiro `pedidos-pendentes-aprovacao`. */
export function invalidateCentralAprovacoesQueries(queryClient) {
  if (!queryClient || typeof queryClient.invalidateQueries !== 'function') return;
  queryClient.invalidateQueries({ queryKey: ['pedidos-aprovacoes-contexto'] });
  queryClient.invalidateQueries({ queryKey: ['pedidos-pendentes-aprovacao'] });
}
