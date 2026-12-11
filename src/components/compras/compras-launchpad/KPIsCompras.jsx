import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, ShoppingCart, Package } from 'lucide-react';
import { resolveKpiCardState } from '@/components/lib/kpiCardState';

const stateValueClass = (status, defaultClass) => {
  if (status === 'negado') return 'text-amber-700';
  if (status === 'indisponivel') return 'text-amber-700';
  if (status === 'sem_contexto') return 'text-slate-500';
  if (status === 'carregando') return 'text-slate-400 animate-pulse';
  return defaultClass;
};

export default function KPIsCompras({
  totalFornecedores,
  fornecedoresAtivos,
  totalOrdens,
  totalCompras,
  fornecedoresState,
  ordensState,
  comprasState,
}) {
  const fornecedoresKpi = fornecedoresState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalFornecedores === 'number' ? totalFornecedores : null,
    readySubtitle: typeof fornecedoresAtivos === 'number'
      ? `${fornecedoresAtivos.toLocaleString('pt-BR')} ativos`
      : 'Total confirmado',
    zeroSubtitle: '0 fornecedores (confirmado)',
    unavailableSubtitle: 'Total indisponível',
  });
  const ordensKpi = ordensState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalOrdens === 'number' ? totalOrdens : 0,
    readySubtitle: 'no sistema',
    zeroSubtitle: '0 ordens (confirmado)',
  });
  const comprasKpi = comprasState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalCompras === 'number' ? totalCompras : 0,
    format: 'currency',
    readySubtitle: '',
    zeroSubtitle: 'Sem compras no contexto',
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-h-[90px]">
      <Card className="border-0 shadow-sm" data-kpi-card="fornecedores" data-kpi-state={fornecedoresKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Fornecedores</CardTitle>
          <Users className="w-4 h-4 text-cyan-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(fornecedoresKpi.status, 'text-cyan-600')}`}>
            {fornecedoresKpi.displayValue}
          </div>
          {fornecedoresKpi.subtitle && (
            <p className="text-xs text-slate-500">{fornecedoresKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm" data-kpi-card="ordens" data-kpi-state={ordensKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Ordens</CardTitle>
          <ShoppingCart className="w-4 h-4 text-blue-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(ordensKpi.status, 'text-blue-600')}`}>
            {ordensKpi.displayValue}
          </div>
          {ordensKpi.subtitle && (
            <p className="text-xs text-slate-500">{ordensKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm" data-kpi-card="compras" data-kpi-state={comprasKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Total em Compras</CardTitle>
          <Package className="w-4 h-4 text-purple-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(comprasKpi.status, 'text-purple-600')}`}>
            {comprasKpi.displayValue}
          </div>
          {comprasKpi.subtitle && (
            <p className="text-xs text-slate-500">{comprasKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}