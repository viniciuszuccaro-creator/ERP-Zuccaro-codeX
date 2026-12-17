export function computeCRMDerivedData({ oportunidades = [] } = {}) {
  const lista = Array.isArray(oportunidades) ? oportunidades : [];
  const totalOportunidades = lista.length;
  const abertas = lista.filter((o) => o?.status === 'Aberto' || o?.status === 'Em Andamento');
  const oportunidadesAbertas = abertas.length;

  const valorPipelineCents = abertas.reduce((sum, o) => {
    const val = Number(o?.valor_estimado || 0);
    return sum + (Number.isFinite(val) ? Math.round(val * 100) : 0);
  }, 0);

  const valorPonderadoCents = abertas.reduce((sum, o) => {
    const val = Number(o?.valor_estimado || 0);
    const prob = Number(o?.probabilidade || 0);
    return sum + (Number.isFinite(val) && Number.isFinite(prob) ? Math.round(val * prob) : 0);
  }, 0);

  const ganhas = lista.filter((o) => o?.status === 'Ganho').length;
  const taxaConversao = totalOportunidades > 0
    ? ((ganhas / totalOportunidades) * 100).toFixed(1)
    : '0.0';

  return {
    totalOportunidades,
    oportunidadesAbertas,
    valorPipeline: valorPipelineCents / 100,
    valorPonderado: valorPonderadoCents / 100,
    taxaConversao,
  };
}

export default function useCRMDerivedData({ oportunidades = [] } = {}) {
  return computeCRMDerivedData({ oportunidades });
}