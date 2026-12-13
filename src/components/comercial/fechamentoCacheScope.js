/** Limite da listagem do dashboard de fechamento — amostra ≠ universo. */
export const FECHAMENTO_PEDIDOS_LIST_LIMIT = 100;

/** Status que contam como “fechado” no cartão Pedidos Fechados (7d). */
export const FECHAMENTO_PEDIDOS_FECHADOS_STATUSES = Object.freeze([
  'Pronto para Faturar',
  'Faturado',
  'Em Expedição',
]);

/**
 * @param {unknown} status
 * @returns {boolean}
 */
export function isPedidoFechadoStatus(status) {
  return FECHAMENTO_PEDIDOS_FECHADOS_STATUSES.includes(String(status || ''));
}

/**
 * Pedidos da amostra com created_date nos últimos `days` dias.
 * @param {unknown[]} pedidos
 * @param {{ now?: Date|number|string, days?: number }} [opts]
 * @returns {object[]}
 */
export function filterPedidosRecentesJanela(pedidos, opts = {}) {
  const days = Number.isFinite(opts.days) && opts.days > 0 ? opts.days : 7;
  const now = opts.now != null ? new Date(opts.now) : new Date();
  const lim = new Date(now);
  lim.setDate(lim.getDate() - days);
  const rows = Array.isArray(pedidos) ? pedidos : [];
  return rows.filter((p) => {
    const raw = p?.created_date;
    if (!raw) return false;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return false;
    return d >= lim;
  });
}

/**
 * KPI Pedidos Fechados (7d): zero/percentual só com cobertura confirmada.
 * Página no teto / count maior → cobertura parcial (não afirma 0%).
 *
 * @param {object} [input]
 * @returns {{
 *   fechados: number|null,
 *   recentes: number|null,
 *   percentual: number|null,
 *   amostraLimitada: boolean,
 *   coverageConfirmed: boolean,
 *   unavailable: boolean,
 *   sampleSize: number,
 *   recentesNaAmostra: number,
 *   fechadosNaAmostra: number,
 * }}
 */
export function deriveFechamentoPedidos7dKpis({
  pedidos = [],
  totalCount = null,
  listStatus = 'ok',
  countStatus = 'unknown',
  listLimit = FECHAMENTO_PEDIDOS_LIST_LIMIT,
  now = null,
  days = 7,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : FECHAMENTO_PEDIDOS_LIST_LIMIT;
  const empty = {
    fechados: null,
    recentes: null,
    percentual: null,
    amostraLimitada: false,
    coverageConfirmed: false,
    unavailable: true,
    sampleSize: 0,
    recentesNaAmostra: 0,
    fechadosNaAmostra: 0,
  };

  const countHasNumber =
    typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;
  const countOk = countHasNumber && (countStatus === 'ok' || countStatus === 'refreshing');
  const countSettled = countHasNumber && countStatus === 'ok';

  if (listStatus === 'error') {
    return empty;
  }

  const listReady = listStatus === 'ok';
  const listRefreshing = listStatus === 'refreshing';
  const listBusy = listStatus === 'loading';
  const sample = Array.isArray(pedidos) ? pedidos : [];
  const sampleSize = sample.length;
  const sampleTrusted = listReady || listRefreshing || (listBusy && sampleSize > 0);

  if (!sampleTrusted) {
    return empty;
  }

  const recentesRows = filterPedidosRecentesJanela(sample, { now, days });
  const fechadosRows = recentesRows.filter((p) => isPedidoFechadoStatus(p?.status));
  const recentesNaAmostra = recentesRows.length;
  const fechadosNaAmostra = fechadosRows.length;

  // Truncamento ocorre na listagem (antes do filtro 7d): teto da página manda.
  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  const amostraLimitada = countIncoherent
    ? true
    : (countOk && sampleSize < totalCount)
      ? true
      : countSettled
        ? false
        : hitListLimit;

  const coverageConfirmed = (listReady || listRefreshing)
    && !countIncoherent
    && !amostraLimitada
    && (
      countSettled
      || (!hitListLimit && !countOk && (listReady || listRefreshing))
      || (!hitListLimit && countOk && sampleSize === totalCount)
    );

  const publish = (n) => {
    if (coverageConfirmed) return n;
    if (amostraLimitada) return n > 0 ? n : null;
    return null;
  };

  const fechados = publish(fechadosNaAmostra);
  // Recentes: com count coerente, universo; senão amostra só se cobertura ok ou amostra>0.
  let recentes = null;
  if (countOk && !countIncoherent && coverageConfirmed) {
    // Count é do universo Pedido (não só 7d) — não usar como denominador 7d.
    recentes = recentesNaAmostra;
  } else if (coverageConfirmed) {
    recentes = recentesNaAmostra;
  } else if (amostraLimitada) {
    recentes = recentesNaAmostra > 0 ? recentesNaAmostra : null;
  }

  let percentual = null;
  if (coverageConfirmed) {
    percentual = recentesNaAmostra > 0
      ? (fechadosNaAmostra / recentesNaAmostra) * 100
      : 0;
  }
  // Amostra parcial: nunca afirmar 0%; se há fechados na amostra, % da amostra com caveat na UI.

  return {
    fechados,
    recentes,
    percentual,
    amostraLimitada,
    coverageConfirmed,
    unavailable: !coverageConfirmed && !amostraLimitada,
    sampleSize,
    recentesNaAmostra,
    fechadosNaAmostra,
  };
}

/** Cache key canônica: namespace + Grupo + Empresa + ator + fingerprint de sessão (sem token).
 * Namespace raiz (`pedidos`, `movimentacoes`, …) preserva invalidateQueries dos mutadores legados.
 */
export function buildFechamentoQueryKey(namespace, input) {
  const groupId = input?.groupId ?? null;
  const empresaId = input?.empresaId ?? null;
  const actorId = input?.actorId ?? null;
  const sessionKey = input?.sessionKey ?? null;
  const extra = input?.extra ?? null;
  const key = [namespace, groupId || null, empresaId || null, actorId || null, sessionKey || null];
  if (extra != null) key.push(extra);
  return key;
}

/**
 * Descarta resposta tardia quando ator/sessão/grupo/empresa mudou.
 * @returns {boolean}
 */
export function isFechamentoScopeCurrent(expected, live) {
  return (expected?.actorId || null) === (live?.actorId || null)
    && (expected?.sessionKey || null) === (live?.sessionKey || null)
    && (expected?.groupId || null) === (live?.groupId || null)
    && (expected?.empresaId || null) === (live?.empresaId || null);
}

/**
 * KPI: loading/erro/sem contexto nunca viram zero.
 * Aceita agregação de dependências (Pedido + auxiliares).
 * @param {object} [input]
 * @returns {'unavailable'|'loading'|'error'|'ready'}
 */
export function resolveFechamentoKpiState(input) {
  const contextoValido = Boolean(input?.contextoValido);
  const isLoading = Boolean(input?.isLoading);
  const isError = Boolean(input?.isError);
  const isFetching = Boolean(input?.isFetching);
  const dataDefined = Boolean(input?.dataDefined);
  if (!contextoValido) return 'unavailable';
  if (isError) return 'error';
  if (isLoading || (isFetching && !dataDefined)) return 'loading';
  return 'ready';
}

/**
 * Agrega Pedido + movimentações + contas + entregas (#545).
 * Pedido ready/vazio + auxiliar pendente → loading (Itens Baixados ≠ 0).
 */
export function resolveFechamentoDashboardKpiState(input) {
  const contextoValido = Boolean(input?.contextoValido);
  if (!contextoValido) return 'unavailable';

  const anyError = Boolean(
    input?.pedidosIsError
    || input?.movIsError
    || input?.contasIsError
    || input?.entregasIsError,
  );
  if (anyError) return 'error';

  const anyLoading = Boolean(
    input?.pedidosIsLoading
    || input?.movIsLoading
    || input?.contasIsLoading
    || input?.entregasIsLoading
    || (
      (input?.pedidosIsFetching && !input?.pedidosDataDefined)
      || (input?.movIsFetching && !input?.movDataDefined)
      || (input?.contasIsFetching && !input?.contasDataDefined)
      || (input?.entregasIsFetching && !input?.entregasDataDefined)
    ),
  );
  if (anyLoading) return 'loading';

  const allDefined = Boolean(
    input?.pedidosDataDefined
    && input?.movDataDefined
    && input?.contasDataDefined
    && input?.entregasDataDefined,
  );
  if (!allDefined) return 'loading';
  return 'ready';
}
