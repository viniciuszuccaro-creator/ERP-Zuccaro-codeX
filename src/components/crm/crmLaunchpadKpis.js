/** Limite da listagem do launchpad CRM — amostra ≠ universo. */
export const CRM_OPORTUNIDADES_LIST_LIMIT = 100;

/**
 * KPIs do launchpad CRM.
 * - total canônico via count coerente com a amostra (nunca count < page.length).
 * - conversão só com lista+count ok, estáveis e coerentes (ganhos/sample ≤ total).
 * - página curta (< limite) prova universo local mesmo se o count falhar.
 * - lista em erro ≠ amostra vazia zerada; erro não usa cache residual para incoerência.
 * - loading inicial com [] ≠ vazio confirmado; refetch mantém listStatus=ok no consumidor.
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
  const listBusy = listStatus === 'loading';

  const countOk =
    countStatus === 'ok'
    && typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;

  // Erro de lista: não misturar cache residual com count (incoerência falsa).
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
  // listStatus=ok (inclui refetch com [] confirmado) → amostra confiável.
  // loading só na 1ª carga: [] ≠ zeros.
  const sampleTrusted = listReady || (listBusy && sampleSize > 0);
  const listUsable = sampleTrusted;

  // Count menor que a página carregada = escopos divergentes / stale — não é universo.
  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  // Página no teto com count === sample pode ser universo exato OU count atrasado (ex.: 45s).
  // Fail-closed: teto cheio nunca publica conversão oficial.
  const pageFullAmbiguous = hitListLimit && countOk && !countIncoherent && sampleSize === totalCount;
  const amostraLimitada = countOk && !countIncoherent
    ? sampleSize < totalCount || pageFullAmbiguous
    : (listUsable && hitListLimit);

  let totalOportunidades = null;
  if (countIncoherent) {
    totalOportunidades = null;
  } else if (countOk) {
    totalOportunidades = totalCount;
  } else if (listUsable && !hitListLimit && !listBusy) {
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

  const coherentForConversion =
    listReady
    && !listBusy
    && countOk
    && countStatus !== 'loading'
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
    kpisParciais: amostraLimitada || totalOportunidades === null || listBusy || !sampleTrusted || countStatus === 'loading' || countIncoherent,
    incoerente: countIncoherent,
  };
}
