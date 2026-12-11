import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Box, AlertTriangle, PackageOpen, TrendingUp, ShoppingCart, Factory } from 'lucide-react';
import ProtectedField from '@/components/security/ProtectedField';
import { resolveKpiCardState } from '@/components/lib/kpiCardState';

const stateValueClass = (status, defaultClass) => {
  if (status === 'negado') return 'text-amber-700';
  if (status === 'indisponivel') return 'text-amber-700';
  if (status === 'sem_contexto') return 'text-slate-500';
  if (status === 'carregando') return 'text-slate-400 animate-pulse';
  return defaultClass;
};

export default function KPIsEstoque({
  produtosAtivos,
  produtosBaixoEstoque,
  totalReservado,
  estoqueDisponivel,
  produtosRevenda = 0,
  produtosProducao = 0,
  produtosAtivosState,
  revendaState,
  producaoState,
  estoqueBaixoState,
  reservadoState,
  disponivelState,
}) {
  const ativosKpi = produtosAtivosState || resolveKpiCardState({
    hasContext: true,
    value: typeof produtosAtivos === 'number' ? produtosAtivos : null,
    readySubtitle: 'ativos',
    zeroSubtitle: '0 ativos (confirmado)',
  });
  const revendaKpi = revendaState || resolveKpiCardState({
    hasContext: true,
    value: typeof produtosRevenda === 'number' ? produtosRevenda : null,
    readySubtitle: 'produtos',
    zeroSubtitle: '0 produtos (confirmado)',
  });
  const producaoKpi = producaoState || resolveKpiCardState({
    hasContext: true,
    value: typeof produtosProducao === 'number' ? produtosProducao : null,
    readySubtitle: 'itens',
    zeroSubtitle: '0 itens (confirmado)',
  });
  const baixoKpi = estoqueBaixoState || resolveKpiCardState({
    hasContext: true,
    value: typeof produtosBaixoEstoque === 'number' ? produtosBaixoEstoque : null,
    readySubtitle: 'críticos',
    zeroSubtitle: '0 críticos (confirmado)',
  });
  const reservadoKpi = reservadoState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalReservado === 'number' ? totalReservado : null,
    format: 'currency',
    readySubtitle: '',
    zeroSubtitle: 'Sem reserva',
  });
  const disponivelKpi = disponivelState || resolveKpiCardState({
    hasContext: true,
    value: typeof estoqueDisponivel === 'number' ? estoqueDisponivel : null,
    format: 'currency',
    readySubtitle: '',
    zeroSubtitle: 'Sem saldo',
  });

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 min-h-[90px]">
      <Card className="border-0 shadow-sm" data-kpi-card="produtos-ativos" data-kpi-state={ativosKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Total Produtos</CardTitle>
          <Box className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(ativosKpi.status, 'text-sky-600')}`}>
            {ativosKpi.displayValue}
          </div>
          {ativosKpi.subtitle && (
            <p className="text-xs text-slate-500">{ativosKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm bg-sky-50" data-kpi-card="produtos-revenda" data-kpi-state={revendaKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-sky-700">Revenda</CardTitle>
          <ShoppingCart className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(revendaKpi.status, 'text-sky-900')}`}>
            {revendaKpi.displayValue}
          </div>
          {revendaKpi.subtitle && (
            <p className="text-xs text-slate-500">{revendaKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm bg-orange-50" data-kpi-card="produtos-producao" data-kpi-state={producaoKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-orange-700">Em Produção</CardTitle>
          <Factory className="w-4 h-4 text-orange-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(producaoKpi.status, 'text-orange-900')}`}>
            {producaoKpi.displayValue}
          </div>
          {producaoKpi.subtitle && (
            <p className="text-xs text-slate-500">{producaoKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm bg-red-50" data-kpi-card="estoque-baixo" data-kpi-state={baixoKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-red-700">Estoque Baixo</CardTitle>
          <AlertTriangle className="w-4 h-4 text-red-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(baixoKpi.status, 'text-red-600')}`}>
            {baixoKpi.displayValue}
          </div>
          {baixoKpi.subtitle && (
            <p className="text-xs text-slate-500">{baixoKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-blue-50 border-0 shadow-sm" data-kpi-card="estoque-reservado" data-kpi-state={reservadoKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-blue-700">Reservado</CardTitle>
          <PackageOpen className="w-4 h-4 text-blue-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-xl font-bold ${stateValueClass(reservadoKpi.status, 'text-blue-900')}`}>
            <ProtectedField module="Estoque" submodule="KPIs" tab={null} field="valores" action="ver" asText>
              {reservadoKpi.displayValue}
            </ProtectedField>
          </div>
          {reservadoKpi.subtitle && (
            <p className="text-xs text-slate-500">{reservadoKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-green-50 border-0 shadow-sm" data-kpi-card="estoque-disponivel" data-kpi-state={disponivelKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-green-700">Disponível</CardTitle>
          <TrendingUp className="w-4 h-4 text-green-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-xl font-bold ${stateValueClass(disponivelKpi.status, 'text-green-900')}`}>
            <ProtectedField module="Estoque" submodule="KPIs" tab={null} field="valores" action="ver" asText>
              {disponivelKpi.displayValue}
            </ProtectedField>
          </div>
          {disponivelKpi.subtitle && (
            <p className="text-xs text-slate-500">{disponivelKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

