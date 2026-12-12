/** Limite da listagem do launchpad CRM — amostra ≠ universo. */
export const CRM_OPORTUNIDADES_LIST_LIMIT = 100;

/**
 * KPIs do launchpad CRM.
 * - total canônico só via countEntities (ou página completa sob o limite).
 * - métricas de funil/conversão derivadas da amostra; se a amostra estiver
 *   truncada ou a contagem falhar no limite, conversão/total ficam indisponíveis
 *   (nunca fabricar 0% / total = page.length).
 */
export function deriveCrmLaunchpadKpis({
  oportunidades = [],
  totalCount = null,
  countStatus = 'unknown',
  listLimit = CRM_OPORTUNIDADES_LIST_LIMIT,
} = {}) {
  const sample = Array.isArray(oportunidades) ? oportunidades : [];
  const sampleSize = sample.length;
  const limit = Number.isFinite(listLimit) && listLimit > 0 ? listLimit : CRM_OPORTUNIDADES_LIST_LIMIT;

  const countOk =
    countStatus === 'ok'
    && typeof totalCount === 'number'
    && Number.isSafeInteger(totalCount)
    && totalCount >= 0;

  const hitListLimit = sampleSize >= limit;
  // Completude: count oficial maior que a página, ou página no teto sem count confiável.
  const amostraLimitada = countOk ? sampleSize < totalCount : hitListLimit;

  let totalOportunidades = null;
  if (countOk) {
    totalOportunidades = totalCount;
  } else if (!hitListLimit && countStatus !== 'error' && countStatus !== 'loading') {
    // Página abaixo do limite prova universo local sem depender do count.
    totalOportunidades = sampleSize;
  }

  const abertas = sample.filter((o) => o.status === 'Aberto' || o.status === 'Em Andamento');
  const oportunidadesAbertas = abertas.length;
  const valorPipeline = abertas.reduce((sum, o) => sum + (o.valor_estimado || 0), 0);
  const valorPonderado = abertas.reduce(
    (sum, o) => sum + ((o.valor_estimado || 0) * (o.probabilidade || 0) / 100),
    0,
  );

  const ganhosNaAmostra = sample.filter((o) => o.status === 'Ganho').length;
  // Conversão oficial exige universo conhecido e amostra sem truncamento.
  // Com amostra truncada, Ganho fora da página vira 0% falso — indisponível.
  let taxaConversao = null;
  if (!amostraLimitada && typeof totalOportunidades === 'number' && totalOportunidades > 0) {
    taxaConversao = Number(((ganhosNaAmostra / totalOportunidades) * 100).toFixed(1));
  } else if (!amostraLimitada && totalOportunidades === 0) {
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
    kpisParciais: amostraLimitada || totalOportunidades === null,
  };
}
