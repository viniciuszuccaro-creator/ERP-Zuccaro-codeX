/** Limite da listagem do launchpad Expedição — amostra ≠ universo. */
export const EXPEDICAO_ENTREGAS_LIST_LIMIT = 100;

/**
 * KPIs de status do launchpad Expedição.
 * - Zero definitivo só com cobertura confirmada (lista sob o teto ou count coerente).
 * - Página no teto / count maior: cobertura parcial — zeros viram null (não 0 falso).
 * - Erro/loading: indisponível.
 */
export function deriveExpedicaoStatusCounts({
  entregas = [],
  totalCount = null,
  listStatus = 'ok',
  countStatus = 'unknown',
  listLimit = EXPEDICAO_ENTREGAS_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : EXPEDICAO_ENTREGAS_LIST_LIMIT;
  const empty = {
    total: null,
    aguardando: null,
    separacao: null,
    pronto: null,
    transito: null,
    entregue: null,
    frustrada: null,
    unavailable: true,
    amostraLimitada: false,
    sampleSize: 0,
    coverageConfirmed: false,
  };

  if (listStatus === 'error') {
    return {
      ...empty,
      total: (
        countStatus === 'ok'
        && typeof totalCount === 'number'
        && Number.isSafeInteger(totalCount)
        && totalCount >= 0
      ) ? totalCount : null,
    };
  }

  const listReady = listStatus === 'ok';
  const listRefreshing = listStatus === 'refreshing';
  const listBusy = listStatus === 'loading';
  const sample = Array.isArray(entregas) ? entregas : [];
  const sampleSize = sample.length;
  const sampleTrusted = listReady || listRefreshing || (listBusy && sampleSize > 0);

  if (!sampleTrusted) {
    return empty;
  }

  const countOk =
    countStatus === 'ok'
    && typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;
  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  const pageFullAmbiguous = hitListLimit && countOk && !countIncoherent && sampleSize === totalCount;
  const amostraLimitada = countIncoherent
    ? true
    : countOk
      ? sampleSize < totalCount || pageFullAmbiguous
      : hitListLimit;

  const coverageConfirmed = (listReady || listRefreshing)
    && !countIncoherent
    && !amostraLimitada
    && (countOk || (!hitListLimit && listReady));

  const raw = {
    aguardando: sample.filter((e) => e.status === 'Aguardando Separação').length,
    separacao: sample.filter((e) => e.status === 'Em Separação').length,
    pronto: sample.filter((e) => e.status === 'Pronto para Expedir').length,
    transito: sample.filter((e) => e.status === 'Em Trânsito' || e.status === 'Saiu para Entrega').length,
    entregue: sample.filter((e) => e.status === 'Entregue').length,
    frustrada: sample.filter((e) => e.status === 'Entrega Frustrada').length,
  };

  const publish = (n) => {
    if (coverageConfirmed) return n;
    if (amostraLimitada) return n > 0 ? n : null;
    return null;
  };

  let total = null;
  if (countOk && !countIncoherent) total = totalCount;
  else if (coverageConfirmed) total = sampleSize;

  return {
    total,
    aguardando: publish(raw.aguardando),
    separacao: publish(raw.separacao),
    pronto: publish(raw.pronto),
    transito: publish(raw.transito),
    entregue: publish(raw.entregue),
    frustrada: publish(raw.frustrada),
    unavailable: !coverageConfirmed && !amostraLimitada,
    amostraLimitada,
    sampleSize,
    coverageConfirmed,
  };
}
