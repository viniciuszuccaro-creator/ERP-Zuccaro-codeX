/** Limite da listagem do launchpad CRM — amostra ≠ universo. */
export const CRM_OPORTUNIDADES_LIST_LIMIT = 100;

/**
 * KPIs do launchpad CRM.
 * - total canônico via count coerente com a amostra (nunca count < page.length).
 * - conversão só com lista+count ok, estáveis e coerentes (ganhos/sample ≤ total).
 * - página curta (< limite) prova universo local mesmo se o count falhar.
 * - lista em erro ≠ amostra vazia zerada.
 * - não comparar dataUpdatedAt: o count é revalidado após a lista e termina depois
 *   mesmo com a lista já atualizada.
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
  const sample = Array.isArray(oportunidades) ? oportunidades : [];
  const sampleSize = sample.length;
  // Primeira abertura: lista loading com [] ≠ vazio confirmado.
  // Refetch: mantém amostra anterior (length > 0) enquanto loading.
  const sampleTrusted = listReady || (listBusy && sampleSize > 0);
  const listUsable = sampleTrusted;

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
    ? sampleSize < totalCount || pageFullAmbiguous
    : (listUsable && hitListLimit);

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

  // Conversão oficial: lista e count estáveis (status ok, sem fetch), coerentes e amostra completa.
  // Independente de qual dataUpdatedAt é maior — o count costuma terminar depois da lista.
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
    // Página curta sem count estável: universo local = sampleSize.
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
