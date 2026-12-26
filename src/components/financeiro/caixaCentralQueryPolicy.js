/**
 * Contadores da Caixa Central (ETAPA 4).
 * Extraído de CaixaCentral (arquivo perto do teto de linhas).
 * Falha ≠ zero; teto 200 = amostra sem total confirmado.
 */

export const CAIXA_CENTRAL_LIST_LIMIT = 200;

/**
 * @returns {'loading'|'unavailable'|'empty'|'ready'}
 */
export function resolveCaixaCentralListState({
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

export function resolveCaixaCentralCoverage({
  rowCount = 0,
  listLimit = CAIXA_CENTRAL_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0
    ? listLimit
    : CAIXA_CENTRAL_LIST_LIMIT;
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

/** Contador de tipo: loading …; falha/amostra —; vazio confirmado 0. */
export function formatCaixaCentralTipoContador({
  state = 'unavailable',
  tipoCount = 0,
  rowCount = 0,
  listLimit = CAIXA_CENTRAL_LIST_LIMIT,
} = {}) {
  if (state === 'loading') return '…';
  if (state !== 'empty' && state !== 'ready') return '—';
  if (resolveCaixaCentralCoverage({ rowCount, listLimit }).amostraLimitada) return '—';
  const count = Number(tipoCount);
  return Number.isFinite(count) ? String(count) : '0';
}

export {
  executeCaixaCentralLiquidacaoPlan,
  executeCaixaOrdemCancelamento,
  executeOrdensPendentesLiquidacao,
  planCaixaCentralLiquidacao,
} from './caixaCentralLiquidacaoExec.js';
