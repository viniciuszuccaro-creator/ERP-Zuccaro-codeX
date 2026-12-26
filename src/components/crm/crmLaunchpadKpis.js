/** Limite da listagem do launchpad CRM — amostra ≠ universo. */
export const CRM_OPORTUNIDADES_LIST_LIMIT = 100;

/**
 * KPIs do launchpad CRM.
 * - total canônico via count coerente com a amostra (nunca count < page.length).
 * - conversão só com lista+count ok estáveis (não em loading/refreshing).
 * - loading inicial com [] ≠ vazio confirmado.
 * - refreshing: preserva amostra (inclui zeros); suspende taxa até a lista voltar ok.
 * - erro de lista: total do count sem incoerência por cache residual.
 */
export function deriveCrmLaunchpadKpis({
  oportunidades = [],
  totalCount = null,
  countStatus = 'unknown',
  listStatus = 'ok',
  listLimit = CRM_OPORTUNIDADES_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : CRM_OPORTUNIDADES_LIST_LIMIT;
  const listReady = listStatus === 'ok';
  const listFailed = listStatus === 'error';
  const listRefreshing = listStatus === 'refreshing';
  const listBusy = listStatus === 'loading';

  const countOk =
    countStatus === 'ok'
    && typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;

  if (listFailed) {
    return {
      totalOportunidades: countOk ? totalCount : null,
      oportunidadesAbertas: null,
      valorPipeline: null,
      valorPonderado: null,
      taxaConversao: null,
      amostraLimitada: true,
      sampleSize: 0,
      kpisParciais: true,
      incoerente: false,
    };
  }

  const sample = Array.isArray(oportunidades) ? oportunidades : [];
  const sampleSize = sample.length;
  // ok ou refreshing → amostra do cache confiável (zeros confirmados inclusive).
  // loading (1ª carga) com [] → indisponível.
  const sampleTrusted = listReady || listRefreshing || (listBusy && sampleSize > 0);
  const listUsable = sampleTrusted;

  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  const pageFullAmbiguous = hitListLimit && countOk && !countIncoherent && sampleSize === totalCount;
  const amostraLimitada = countOk && !countIncoherent
    ? sampleSize < totalCount || pageFullAmbiguous
    : (listUsable && hitListLimit);

  let totalOportunidades = null;
  if (countIncoherent) {
    totalOportunidades = null;
  } else if (countOk) {
    totalOportunidades = totalCount;
  } else if (listUsable && !hitListLimit && !listBusy && !listRefreshing) {
    totalOportunidades = sampleSize;
  }

  const abertas = sample.filter((o) => o.status === 'Aberto' || o.status === 'Em Andamento');
  const oportunidadesAbertas = sampleTrusted ? abertas.length : null;
  const valorPipeline = sampleTrusted
    ? abertas.reduce((sum, o) => sum + (o.valor_estimado || 0), 0)
    : null;
  const valorPonderado = sampleTrusted
    ? abertas.reduce(
      (sum, o) => sum + ((o.valor_estimado || 0) * (o.probabilidade || 0) / 100),
      0,
    )
    : null;

  const ganhosNaAmostra = sample.filter((o) => o.status === 'Ganho').length;

  // Taxa só com lista estável (não refreshing) e count ok.
  // countOk já implica countStatus === 'ok' (sem comparar loading neste ramo).
  const coherentForConversion =
    listReady
    && !listBusy
    && !listRefreshing
    && countOk
    && !countIncoherent
    && !amostraLimitada
    && sampleSize <= totalCount
    && ganhosNaAmostra <= totalCount;

  let taxaConversao = null;
  if (coherentForConversion && totalCount > 0) {
    taxaConversao = Number(((ganhosNaAmostra / totalCount) * 100).toFixed(1));
  } else if (coherentForConversion && totalCount === 0) {
    taxaConversao = 0;
  } else if (
    listReady
    && !listRefreshing
    && !amostraLimitada
    && !countOk
    && countStatus !== 'loading'
    && typeof totalOportunidades === 'number'
    && totalOportunidades > 0
    && ganhosNaAmostra <= totalOportunidades
  ) {
    taxaConversao = Number(((ganhosNaAmostra / totalOportunidades) * 100).toFixed(1));
  } else if (
    listReady
    && !listRefreshing
    && !amostraLimitada
    && !countOk
    && countStatus !== 'loading'
    && totalOportunidades === 0
  ) {
    taxaConversao = 0;
  }

  return {
    totalOportunidades,
    oportunidadesAbertas,
    valorPipeline,
    valorPonderado,
    taxaConversao,
    amostraLimitada,
    sampleSize,
    kpisParciais: amostraLimitada || totalOportunidades === null || listBusy || listRefreshing || !sampleTrusted || countStatus === 'loading' || countIncoherent,
    incoerente: countIncoherent,
  };
}
