/** Limite da listagem do launchpad Produção — amostra ≠ universo. */
export const PRODUCAO_OPS_LIST_LIMIT = 100;

// Chão de fábrica: legado (Armação) + colunas do Kanban/Formulário (Montagem→Pronto).
const EM_PRODUCAO_STATUSES = new Set([
  'Em Corte',
  'Em Dobra',
  'Em Armação',
  'Em Montagem',
  'Inspeção',
  'Em Conferência',
  'Pronto para Expedição',
]);

const FINALIZADAS_STATUSES = new Set(['Finalizada', 'Concluída']);

/**
 * OP ainda em fluxo (não finalizada/concluída/cancelada).
 * Alinha Kanban "OPs Ativas" com o bucket Finalizadas do launchpad.
 * @param {Record<string, unknown>} row
 */
export function isOrdemProducaoAtiva(row = {}) {
  const status = String(row?.status || '').trim();
  if (!status || status === 'Cancelada') return false;
  return !FINALIZADAS_STATUSES.has(status);
}

/**
 * Classifica status de OP para os cartões do launchpad.
 * @param {Record<string, unknown>} row
 * @returns {'liberadas'|'emProducao'|'finalizadas'|null}
 */
export function classifyOrdemProducaoStatusBucket(row = {}) {
  const status = String(row?.status || '').trim();
  if (!status) return null;
  if (status === 'Liberada') return 'liberadas';
  if (EM_PRODUCAO_STATUSES.has(status)) return 'emProducao';
  if (FINALIZADAS_STATUSES.has(status)) return 'finalizadas';
  return null;
}

/**
 * KPIs de status do launchpad Produção.
 * - Zero definitivo só com cobertura confirmada (lista sob o teto e count coerente).
 * - Página no teto: não confirmar zeros (lição Fiscal — igualdade stale no limite).
 * - Erro/loading: indisponível.
 */
export function deriveProducaoStatusCounts({
  ordens = [],
  totalCount = null,
  listStatus = 'ok',
  countStatus = 'unknown',
  countAuthoritative = true,
  listLimit = PRODUCAO_OPS_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : PRODUCAO_OPS_LIST_LIMIT;
  const empty = {
    total: null,
    liberadas: null,
    emProducao: null,
    finalizadas: null,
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
  const sample = Array.isArray(ordens) ? ordens : [];
  const sampleSize = sample.length;
  const sampleTrusted = listReady || listRefreshing || (listBusy && sampleSize > 0);

  if (!sampleTrusted) {
    return empty;
  }

  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  // Sob o teto: countOk (inclui refreshing) confirma cobertura casada — não apagar
  // zeros/totais settled só porque staleTime:0 revalidou o count em background.
  // No teto: coincidência 100/100 NÃO confirma (lista stale + count fresco).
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
    liberadas: 0,
    emProducao: 0,
    finalizadas: 0,
  };
  for (const row of sample) {
    const bucket = classifyOrdemProducaoStatusBucket(row);
    if (bucket && Object.prototype.hasOwnProperty.call(raw, bucket)) {
      raw[bucket] += 1;
    }
  }

  const publish = (n) => {
    if (coverageConfirmed) return n;
    if (amostraLimitada) return n > 0 ? n : null;
    return null;
  };

  // Total oficial (count) ≠ cobertura de status na página.
  const totalFromOfficialCount = Boolean(countOk && !countIncoherent);
  let total = null;
  if (totalFromOfficialCount) total = totalCount;
  else if (coverageConfirmed) total = sampleSize;
  else if (amostraLimitada && sampleSize > 0) total = sampleSize;

  const amostraParcial = Boolean(amostraLimitada && !coverageConfirmed);
  return {
    total,
    liberadas: publish(raw.liberadas),
    emProducao: publish(raw.emProducao),
    finalizadas: publish(raw.finalizadas),
    unavailable: !coverageConfirmed && !amostraLimitada,
    amostraLimitada: amostraParcial,
    // Selo no Total só quando o número é o tamanho da página, não o count oficial.
    totalIsSample: Boolean(amostraParcial && total != null && !totalFromOfficialCount),
    totalFromOfficialCount,
    sampleSize,
    coverageConfirmed,
  };
}

/**
 * @param {object} [input]
 * @returns {'loading'|'error'|'unavailable'|'amostra'|'ready'}
 */
export function resolveProducaoKpiDisplayState({
  listStatus = 'unknown',
  countStatus = 'unknown',
  countAuthoritative = true,
  amostraLimitada = false,
  unavailable = false,
  coverageConfirmed = false,
  queriesEnabled = true,
} = {}) {
  if (!queriesEnabled) return 'unavailable';
  if (listStatus === 'error') return 'error';
  if (listStatus === 'loading' || listStatus === 'unknown') return 'loading';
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
 * @param {object} [input]
 * @returns {string|number}
 */
export function resolveProducaoKpiLabel({
  displayState = 'unavailable',
  value = null,
} = {}) {
  if (displayState === 'loading') return '…';
  if (displayState === 'error') return 'Erro';
  if (displayState === 'unavailable') return '—';
  if (value != null && value !== '') return value;
  return '—';
}