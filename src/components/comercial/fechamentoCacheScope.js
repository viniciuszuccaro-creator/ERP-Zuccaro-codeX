/** Limite da listagem do dashboard de fechamento — amostra ≠ universo. */
export const FECHAMENTO_PEDIDOS_LIST_LIMIT = 100;

/** Limite do widget resumido no Dashboard — amostra ≠ universo (≠ dashboard 100). */
export const WIDGET_FECHAMENTO_LIST_LIMIT = 50;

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
 * @param {unknown} row
 * @returns {row is Record<string, unknown>}
 */
function isPedidoRow(row) {
  return Boolean(row) && typeof row === 'object' && !Array.isArray(row);
}

/**
 * Classifica created_date da linha frente à janela.
 * @param {unknown} row
 * @param {Date} lim
 * @returns {'recent'|'older'|'undated'}
 */
export function classifyPedidoCreatedRelativeToWindow(row, lim) {
  if (!isPedidoRow(row)) return 'undated';
  const raw = row.created_date;
  if (typeof raw !== 'string' && typeof raw !== 'number' && !(raw instanceof Date)) return 'undated';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'undated';
  return d >= lim ? 'recent' : 'older';
}

/**
 * Pedidos da amostra com created_date nos últimos `days` dias.
 * @param {unknown[]} pedidos
 * @param {{ now?: Date|number|string, days?: number }} [opts]
 * @returns {Record<string, unknown>[]}
 */
export function filterPedidosRecentesJanela(pedidos, opts = {}) {
  const days = Number.isFinite(opts.days) && opts.days > 0 ? opts.days : 7;
  const now = opts.now != null ? new Date(opts.now) : new Date();
  const lim = new Date(now);
  lim.setDate(lim.getDate() - days);
  const rows = Array.isArray(pedidos) ? pedidos : [];
  /** @type {Record<string, unknown>[]} */
  const out = [];
  for (const row of rows) {
    if (!isPedidoRow(row)) continue;
    if (classifyPedidoCreatedRelativeToWindow(row, lim) === 'recent') out.push(row);
  }
  return out;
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
 *   universeMatched: boolean,
 *   windowSealedByAge: boolean,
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
  /** Contagem canônica (piloto HTTP / store confiável). Local em HTTP sem piloto ≠ oficial. */
  countAuthoritative = true,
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
    universeMatched: false,
    windowSealedByAge: false,
    unavailable: true,
    sampleSize: 0,
    recentesNaAmostra: 0,
    fechadosNaAmostra: 0,
  };

  const countHasNumber =
    Boolean(countAuthoritative)
    && typeof totalCount === 'number'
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

  const daysN = Number.isFinite(days) && days > 0 ? days : 7;
  const nowDate = now != null ? new Date(now) : new Date();
  const lim = new Date(nowDate);
  lim.setDate(lim.getDate() - daysN);

  let recentesNaAmostra = 0;
  let fechadosNaAmostra = 0;
  let olderDated = 0;
  let undated = 0;
  for (const row of sample) {
    if (!isPedidoRow(row)) {
      undated += 1;
      continue;
    }
    const bucket = classifyPedidoCreatedRelativeToWindow(row, lim);
    if (bucket === 'undated') {
      undated += 1;
      continue;
    }
    if (bucket === 'older') {
      olderDated += 1;
      continue;
    }
    recentesNaAmostra += 1;
    if (isPedidoFechadoStatus(row.status)) fechadosNaAmostra += 1;
  }

  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  // Selagem por idade: só no teto (newest-first) com lista settled + data válida antiga.
  // Página curta com total maior (ex.: 2/3) ≠ selada — pode faltar faturado na janela.
  const windowSealedByAge = listReady
    && hitListLimit
    && olderDated > 0
    && undated === 0
    && Boolean(countAuthoritative);
  // Lista e count settled no mesmo snapshot; undated nunca casa universo.
  // No teto: countSettled; abaixo: countOk (refreshing do count com lista ok).
  const universeMatched = listReady
    && !countIncoherent
    && undated === 0
    && sampleSize === totalCount
    && (
      hitListLimit
        ? countSettled
        : countOk
    );

  // Cobertura 7d só com lista settled (count novo + lista stale ≠ 0%).
  const coverageConfirmed = listReady
    && !countIncoherent
    && (universeMatched || windowSealedByAge);

  // Amostra: teto sem selagem, total > amostra, sem count, undated, ou lista ainda refreshing.
  const amostraLimitada = !coverageConfirmed && (
    countIncoherent
    || (countOk && sampleSize < totalCount)
    || (hitListLimit && !windowSealedByAge)
    || (!countOk && sampleSize > 0 && !windowSealedByAge)
    || (undated > 0 && sampleSize > 0)
    || (listRefreshing && sampleSize > 0)
  );

  const publish = (n) => {
    if (coverageConfirmed) return n;
    if (amostraLimitada) return n > 0 ? n : null;
    return null;
  };

  const fechados = publish(fechadosNaAmostra);
  let recentes = null;
  if (coverageConfirmed) {
    recentes = recentesNaAmostra;
  } else if (amostraLimitada) {
    recentes = recentesNaAmostra > 0 ? recentesNaAmostra : null;
  }

  // Percentual e taxa: só com cobertura confirmada (nunca 0% em amostra parcial).
  const percentual = coverageConfirmed
    ? (recentesNaAmostra > 0 ? (fechadosNaAmostra / recentesNaAmostra) * 100 : 0)
    : null;

  return {
    fechados,
    recentes,
    percentual,
    amostraLimitada: Boolean(amostraLimitada && !coverageConfirmed),
    coverageConfirmed,
    /** Página = universo total (≠ selagem só por idade da janela 7d). */
    universeMatched: Boolean(universeMatched),
    /** Teto com pedidos mais antigos na página — cobre 7d, não o universo de Prontos. */
    windowSealedByAge: Boolean(windowSealedByAge),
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
 * Rótulo dos KPIs do widget: `…` em loading (lista ou count pendente);
 * settled null → `—` / `Erro` / número. Distingue HTTP sem count, erro e vazio (0).
 *
 * @param {object} [input]
 * @returns {string|number}
 */
export function resolveWidgetFechamentoKpiLabel({
  kpiState = 'unavailable',
  value = null,
  dependPedidos7d = false,
  dependProntos = false,
  pedidos7dUnavailable = false,
  pedidos7dAmostra = false,
  prontosAmostra = false,
  /** Lista ok mas countEntities ainda carregando (autoritativo). */
  countPending = false,
} = {}) {
  if (kpiState === 'unavailable') return '—';
  if (kpiState === 'error') return 'Erro';
  if (kpiState === 'loading') return '…';
  // Count pendente (idle/paused incluso): … antes de qualquer número da amostra.
  if (countPending && (dependPedidos7d || dependProntos)) return '…';
  if (value != null && value !== '') return value;
  // Settled + null: nunca reticências.
  if (dependProntos && prontosAmostra) return '—';
  if (dependPedidos7d && (pedidos7dAmostra || pedidos7dUnavailable)) return '—';
  if (dependPedidos7d || dependProntos) return '—';
  return '—';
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
