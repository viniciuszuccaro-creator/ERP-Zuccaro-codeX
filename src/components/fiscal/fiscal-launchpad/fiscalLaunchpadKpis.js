/** Limite da listagem do launchpad Fiscal — amostra ≠ universo. */
export const FISCAL_NOTAS_LIST_LIMIT = 100;

/**
 * KPIs de status do launchpad Fiscal.
 * - Zero definitivo só com cobertura confirmada (lista sob o teto ou count coerente).
 * - Página no teto / count maior: cobertura parcial — zeros viram null.
 * - Erro/loading: indisponível.
 * - Sem fonte oficial de count (HTTP NotaFiscal fora do piloto): não confirmar zeros.
 *
 * @param {object} [input]
 */
export function deriveFiscalStatusCounts({
  notas = [],
  totalCount = null,
  listStatus = 'ok',
  countStatus = 'unknown',
  countAuthoritative = true,
  listLimit = FISCAL_NOTAS_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : FISCAL_NOTAS_LIST_LIMIT;
  const empty = {
    total: null,
    autorizadas: null,
    rascunho: null,
    rejeitadas: null,
    canceladas: null,
    unavailable: true,
    amostraLimitada: false,
    sampleSize: 0,
    coverageConfirmed: false,
  };

  const countHasNumber =
    Boolean(countAuthoritative)
    && typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;
  const countOk = countHasNumber && (countStatus === 'ok' || countStatus === 'refreshing');

  if (listStatus === 'error') {
    return empty;
  }

  const listReady = listStatus === 'ok';
  const listRefreshing = listStatus === 'refreshing';
  const listBusy = listStatus === 'loading';
  const sample = Array.isArray(notas) ? notas : [];
  const sampleSize = sample.length;
  const sampleTrusted = listReady || listRefreshing || (listBusy && sampleSize > 0);

  if (!sampleTrusted) {
    return empty;
  }

  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  // Sob o teto: countOk (inclui refreshing) confirma cobertura casada.
  // No teto: tamanho coincidente NÃO confirma — lista em cache + count fresco
  // pode igualar 100/100 e afirmar Rejeitadas 0 enquanto a página ainda é stale.
  // Cobertura parcial até a listagem revalidar (ou total cair abaixo do limite).
  const universeMatched = listReady
    && !countIncoherent
    && !hitListLimit
    && sampleSize === totalCount
    && countOk;
  const amostraLimitada = countIncoherent
    || (countOk && sampleSize < totalCount)
    || hitListLimit
    || (!countOk && sampleSize > 0)
    || (listRefreshing && sampleSize > 0 && !universeMatched);

  const coverageConfirmed = Boolean(universeMatched);

  const raw = {
    autorizadas: 0,
    rascunho: 0,
    rejeitadas: 0,
    canceladas: 0,
  };
  for (const row of sample) {
    const status = String(row?.status || '');
    if (status === 'Autorizada') raw.autorizadas += 1;
    else if (status === 'Rascunho') raw.rascunho += 1;
    else if (status === 'Rejeitada') raw.rejeitadas += 1;
    else if (status === 'Cancelada') raw.canceladas += 1;
  }

  const publish = (n) => {
    if (coverageConfirmed) return n;
    if (amostraLimitada) return n > 0 ? n : null;
    return null;
  };

  let total = null;
  if (countOk && !countIncoherent) total = totalCount;
  else if (coverageConfirmed) total = sampleSize;
  else if (amostraLimitada && sampleSize > 0) total = sampleSize;

  return {
    total,
    autorizadas: publish(raw.autorizadas),
    rascunho: publish(raw.rascunho),
    rejeitadas: publish(raw.rejeitadas),
    canceladas: publish(raw.canceladas),
    unavailable: !coverageConfirmed && !amostraLimitada,
    amostraLimitada: Boolean(amostraLimitada && !coverageConfirmed),
    sampleSize,
    coverageConfirmed,
  };
}

/**
 * Estado de exibição dos cartões fiscais.
 * Distingue loading (lista ou count pendente), erro, indisponível, amostra e ready.
 *
 * @param {object} [input]
 * @returns {'loading'|'error'|'unavailable'|'amostra'|'ready'}
 */
export function resolveFiscalKpiDisplayState({
  listStatus = 'unknown',
  countStatus = 'unknown',
  countAuthoritative = true,
  amostraLimitada = false,
  unavailable = false,
  coverageConfirmed = false,
  /** false = query desabilitada (sem contexto/permissão) → indisponível, não loading. */
  queriesEnabled = true,
} = {}) {
  if (!queriesEnabled) return 'unavailable';
  if (listStatus === 'error') return 'error';
  if (listStatus === 'loading' || listStatus === 'unknown') return 'loading';
  // Lista ok/refreshing: count autoritativo pendente ≠ indisponível settled.
  if (countAuthoritative) {
    if (countStatus === 'loading' || countStatus === 'unknown') return 'loading';
    if (countStatus === 'error') return 'error';
  }
  if (coverageConfirmed) return 'ready';
  if (amostraLimitada) return 'amostra';
  if (unavailable) return 'unavailable';
  return 'unavailable';
}

/**
 * Rótulo de um cartão: `…` / `Erro` / `—` / número (0 confirmado).
 * @param {object} [input]
 * @returns {string|number}
 */
export function resolveFiscalKpiLabel({
  displayState = 'unavailable',
  value = null,
} = {}) {
  if (displayState === 'loading') return '…';
  if (displayState === 'error') return 'Erro';
  // Indisponível (ex.: queriesEnabled=false) nunca mostra cache numérico.
  if (displayState === 'unavailable') return '—';
  if (value != null && value !== '') return value;
  // amostra / ready com null → —
  return '—';
}
