/** Limite da listagem do launchpad Expedição — amostra ≠ universo. */
export const EXPEDICAO_ENTREGAS_LIST_LIMIT = 100;

/**
 * Classifica status de entrega para os cartões.
 * Prioriza `status_code` HTTP; labels locais (com ou sem acento) como fallback.
 * @param {Record<string, unknown>} row
 * @returns {'aguardando'|'separacao'|'pronto'|'transito'|'entregue'|'frustrada'|null}
 */
export function classifyEntregaStatusBucket(row = {}) {
  const code = String(row?.status_code || '').trim().toUpperCase();
  if (code) {
    if (code === 'AGUARDANDO_SEPARACAO') return 'aguardando';
    if (code === 'EM_SEPARACAO') return 'separacao';
    if (code === 'PRONTO_EXPEDIR') return 'pronto';
    // Romaneio sem despacho ≠ Trânsito; parcial ≠ Entregue.
    if (code === 'SAIU_ENTREGA') return 'transito';
    if (code === 'ENTREGUE') return 'entregue';
    if (code === 'FRUSTRADA') return 'frustrada';
    return null;
  }

  const label = String(row?.status || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!label) return null;
  if (label.includes('frustr')) return 'frustrada';
  if (label.includes('parcial')) return null;
  if (label.includes('romane')) return null;
  if (label === 'entregue' || (label.includes('entregue') && !label.includes('parcial'))) return 'entregue';
  if (label.includes('saiu') || label === 'em transito' || label.includes('em transito')) return 'transito';
  if (label.includes('pronto') && label.includes('exped')) return 'pronto';
  if (label.includes('em separ')) return 'separacao';
  if (label.includes('aguard')) return 'aguardando';
  if (label === 'aguardando separacao') return 'aguardando';
  if (label === 'em separacao') return 'separacao';
  if (label === 'pronto para expedir') return 'pronto';
  if (label === 'saiu para entrega') return 'transito';
  if (label === 'entrega frustrada') return 'frustrada';
  return null;
}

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

  const countHasNumber =
    typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;
  // refreshing: total exibido pode permanecer; cobertura no teto exige count settled.
  const countOk = countHasNumber && (countStatus === 'ok' || countStatus === 'refreshing');
  const countSettled = countHasNumber && countStatus === 'ok';

  if (listStatus === 'error') {
    return {
      ...empty,
      total: countOk ? totalCount : null,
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

  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  // sample < total (mesmo com count refreshing) ou teto sem count settled → parcial.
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

  const raw = {
    aguardando: 0,
    separacao: 0,
    pronto: 0,
    transito: 0,
    entregue: 0,
    frustrada: 0,
  };
  for (const row of sample) {
    const bucket = classifyEntregaStatusBucket(row);
    if (bucket && Object.prototype.hasOwnProperty.call(raw, bucket)) {
      raw[bucket] += 1;
    }
  }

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
