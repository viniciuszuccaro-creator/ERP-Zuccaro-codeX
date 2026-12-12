/** Limite da listagem do launchpad CRM — amostra ≠ universo. */
export const CRM_OPORTUNIDADES_LIST_LIMIT = 100;

/**
 * KPIs do launchpad CRM.
 * - total canônico via count coerente com a amostra (nunca count < page.length).
 * - conversão só com lista+count ok, estáveis e coerentes (ganhos/sample ≤ total).
 * - página curta (< limite) prova universo local mesmo se o count falhar.
 * - lista em erro ≠ amostra vazia zerada.
 */
export function deriveCrmLaunchpadKpis({
  oportunidades = [],
  totalCount = null,
  countStatus = 'unknown',
  listStatus = 'ok',
  listLimit = CRM_OPORTUNIDADES_LIST_LIMIT,
  listUpdatedAt = null,
  countUpdatedAt = null,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : CRM_OPORTUNIDADES_LIST_LIMIT;
  const listReady = listStatus === 'ok';
  const listFailed = listStatus === 'error';
  const listBusy = listStatus === 'loading';
  // Durante refetch mantém a amostra anterior para abertas/pipeline; conversão exige lista estável.
  const listUsable = listReady || listBusy;
  // Count mais novo que a lista (ex.: status Aberto→Ganho noutra sessão) → amostra de status atrasada.
  const listLaggingBehindCount =
    typeof listUpdatedAt === 'number'
    && typeof countUpdatedAt === 'number'
    && countUpdatedAt > listUpdatedAt
    && listReady
    && !listBusy;

  const sample = listUsable && Array.isArray(oportunidades) ? oportunidades : [];
  const sampleSize = sample.length;

  const countOk =
    countStatus === 'ok'
    && typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;

  // Count menor que a página carregada = escopos divergentes / stale — não é universo.
  const countIncoherent = countOk && totalCount < sampleSize;
  const hitListLimit = sampleSize >= limit;
  // Página no teto com count === sample pode ser universo exato OU count atrasado (ex.: 45s).
  // Fail-closed: teto cheio nunca publica conversão oficial.
  const pageFullAmbiguous = hitListLimit && countOk && !countIncoherent && sampleSize === totalCount;
  const amostraLimitada = countOk && !countIncoherent
    ? sampleSize < totalCount || pageFullAmbiguous || listLaggingBehindCount
    : (listUsable && hitListLimit) || listLaggingBehindCount;

  let totalOportunidades = null;
  if (countIncoherent) {
    // Count < amostra: escopos/stale divergentes — não publicar total.
    totalOportunidades = null;
  } else if (countOk) {
    totalOportunidades = totalCount;
  } else if (listUsable && !hitListLimit && !listBusy) {
    // Página estável abaixo do limite prova o universo local (inclusive com count em erro).
    totalOportunidades = sampleSize;
  }

  if (listFailed) {
    return {
      totalOportunidades: countOk && !countIncoherent ? totalCount : null,
      oportunidadesAbertas: null,
      valorPipeline: null,
      valorPonderado: null,
      taxaConversao: null,
      amostraLimitada: true,
      sampleSize: 0,
      kpisParciais: true,
      incoerente: countIncoherent,
    };
  }

  const abertas = sample.filter((o) => o.status === 'Aberto' || o.status === 'Em Andamento');
  // Lista atrasada vs count: não publicar abertas/pipeline/conversão da amostra velha.
  const sampleTrusted = listUsable && !listLaggingBehindCount;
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

  // Conversão oficial: lista e count estáveis, coerentes e amostra completa.
  // Cobre o caso lista 2 ganhos + count stale 1 → 200%.
  const coherentForConversion =
    listReady
    && !listBusy
    && !listLaggingBehindCount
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
    && !listLaggingBehindCount
    && !amostraLimitada
    && !countOk
    && countStatus !== 'loading'
    && typeof totalOportunidades === 'number'
    && totalOportunidades > 0
    && ganhosNaAmostra <= totalOportunidades
  ) {
    // Página curta sem count estável: universo local = sampleSize.
    taxaConversao = Number(((ganhosNaAmostra / totalOportunidades) * 100).toFixed(1));
  } else if (
    listReady
    && !listLaggingBehindCount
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
    kpisParciais: amostraLimitada || totalOportunidades === null || listBusy || countStatus === 'loading' || countIncoherent || listLaggingBehindCount,
    incoerente: countIncoherent,
    listLaggingBehindCount,
  };
}
