import assert from "node:assert/strict";

// Reverse only the reviewed IA availability edits before checking the existing route pin.
const reviewedBlocks = [
  [`  const { data: previsoesIA = {}, isLoading: loadingPrevIA } = useQuery({
    queryKey: ['iaPrevEstoque14', ...contextQueryKey, periodo],
    queryFn: async () => {
      if (!hasContextoAtivo) return null;
      const filtros = getFiltroContexto('empresa_id', true);
      const res = await base44.functions.invoke('iaFinanceAnomalyScan', {
        filtros,
        previsao_estoque: { enabled: true, horizon_days: 14 },
        agente: 'estoque',
      });
      return res?.data ?? null;
    },
    staleTime: 120000,
    enabled: Boolean(canSeeEstoque && hasContextoAtivo)`,
   `  const { data: previsoesIA = {}, isLoading: loadingPrevIA } = useQuery({
    queryKey: ['iaPrevEstoque14', ...contextQueryKey, periodo],
    queryFn: async () => {
      if (!hasContextoAtivo) return { previsoes: [] };
      const filtros = getFiltroContexto('empresa_id', true);
      const res = await base44.functions.invoke('iaFinanceAnomalyScan', {
        filtros,
        previsao_estoque: { enabled: true, horizon_days: 14 },
        agente: 'estoque',
      });
      return res?.data || { previsoes: [] };
    },
    staleTime: 120000,
    enabled: Boolean(canSeeEstoque && hasContextoAtivo)`],
  [`  const { data: previsoesIA30 = {} } = useQuery({
    queryKey: ['iaPrevEstoque30', ...contextQueryKey, periodo],
    queryFn: async () => {
      if (!hasContextoAtivo) return null;
      const filtros = getFiltroContexto('empresa_id', true);
      const res = await base44.functions.invoke('iaFinanceAnomalyScan', {
        filtros,
        previsao_estoque: { enabled: true, horizon_days: 30 },
        agente: 'estoque',
      });
      return res?.data ?? null;
    },
    staleTime: 120000,
    enabled: Boolean(canSeeEstoque && hasContextoAtivo)`,
   `  const { data: previsoesIA30 = {} } = useQuery({
    queryKey: ['iaPrevEstoque30', ...contextQueryKey, periodo],
    queryFn: async () => {
      if (!hasContextoAtivo) return { previsoes: [] };
      const filtros = getFiltroContexto('empresa_id', true);
      const res = await base44.functions.invoke('iaFinanceAnomalyScan', {
        filtros,
        previsao_estoque: { enabled: true, horizon_days: 30 },
        agente: 'estoque',
      });
      return res?.data || { previsoes: [] };
    },
    staleTime: 120000,
    enabled: Boolean(canSeeEstoque && hasContextoAtivo)`],
  [`  const { data: anomaliasIA = {}, isLoading: loadingAnomIA } = useQuery({
    queryKey: ['iaAnomaliasFinanceiro', ...contextQueryKey],
    queryFn: async () => {
      if (!hasContextoAtivo) return null;
      const filtros = getFiltroContexto('empresa_id', true);
      const res = await base44.functions.invoke('iaFinanceAnomalyScan', { filtros, agente: 'financeiro' });
      return res?.data ?? null;
    },
    staleTime: 120000,
    enabled: Boolean(canSeeFinanceiro && hasContextoAtivo)`,
   `  const { data: anomaliasIA = {}, isLoading: loadingAnomIA } = useQuery({
    queryKey: ['iaAnomaliasFinanceiro', ...contextQueryKey],
    queryFn: async () => {
      if (!hasContextoAtivo) return { details: [] };
      const filtros = getFiltroContexto('empresa_id', true);
      const res = await base44.functions.invoke('iaFinanceAnomalyScan', { filtros, agente: 'financeiro' });
      return res?.data || { details: [] };
    },
    staleTime: 120000,
    enabled: Boolean(canSeeFinanceiro && hasContextoAtivo)`],
  [`                  <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                ) : (
                  (() => {
                    if (!Array.isArray(anomaliasIA?.details)) {
                      return <p className="text-sm text-slate-600" role="status">Dados indisponíveis.</p>;
                    }
                    const list = anomaliasIA.details;
                    const hasAnomaly = anomaliasIA?.anomaly === true || list.length > 0;
                    if (!hasAnomaly) {
                      return (`,
   `                  <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                ) : (
                  (() => {
                    const list = anomaliasIA?.details || [];
                    const hasAnomaly = anomaliasIA?.anomaly === true || list.length > 0;
                    if (!hasAnomaly) {
                      return (`],
  [`          {/* Estoque Crítico */}
          {canSeeEstoque && (
          <WidgetEstoqueCritico${" "}
            preds14Count={Array.isArray(previsoesIA?.previsoes)
              ? previsoesIA.previsoes.filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo').length
              : null}
            preds30Count={Array.isArray(previsoesIA30?.previsoes)
              ? previsoesIA30.previsoes.filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo').length
              : null}
            count={produtosBaixoEstoque}
            onNavigate={() => handleDrillDown(createPageUrl("Estoque"))}
          />`,
   `          {/* Estoque Crítico */}
          {canSeeEstoque && (
          <WidgetEstoqueCritico${" "}
            preds14Count={(previsoesIA?.previsoes || []).filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo').length}
            preds30Count={(previsoesIA30?.previsoes || []).filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo').length}
            count={produtosBaixoEstoque}
            onNavigate={() => handleDrillDown(createPageUrl("Estoque"))}
          />`],
  [`                  <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                ) : (
                  (() => {
                    if (!Array.isArray(previsoesIA?.previsoes)) {
                      return <p className="text-sm text-slate-600" role="status">Dados indisponíveis.</p>;
                    }
                    const preds = previsoesIA.previsoes
                      .filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo')
                      .sort((a, b) => (a.dias_cobertura ?? 999) - (b.dias_cobertura ?? 999))
                      .slice(0, 8);`,
   `                  <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                ) : (
                  (() => {
                    const preds = (previsoesIA?.previsoes || [])
                      .filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo')
                      .sort((a, b) => (a.dias_cobertura ?? 999) - (b.dias_cobertura ?? 999))
                      .slice(0, 8);`],
  [`                  <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                ) : (
                  (() => {
                    if (!Array.isArray(previsoesIA30?.previsoes)) {
                      return <p className="text-sm text-slate-600" role="status">Dados indisponíveis.</p>;
                    }
                    const preds = previsoesIA30.previsoes
                      .filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo')
                      .sort((a, b) => (a.dias_cobertura ?? 999) - (b.dias_cobertura ?? 999))
                      .slice(0, 8);`,
   `                  <div className="h-10 rounded-md bg-slate-100 animate-pulse" />
                ) : (
                  (() => {
                    const preds = (previsoesIA30?.previsoes || [])
                      .filter(p => p.risco_ruptura && p.risco_ruptura !== 'baixo')
                      .sort((a, b) => (a.dias_cobertura ?? 999) - (b.dias_cobertura ?? 999))
                      .slice(0, 8);`],
];

export function restoreDashboardIaAvailability(source) {
  let result = source;
  for (const [current, previous] of reviewedBlocks) {
    assert.equal(result.split(current).length, 2, "Expected exactly one reviewed IA availability block");
    result = result.replace(current, () => previous);
  }
  return result;
}
