import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Box, AlertTriangle, PackageOpen, TrendingUp, ShoppingCart, Factory } from 'lucide-react';
import ProtectedField from '@/components/security/ProtectedField';
import { isHttpBackendMode } from '@/api/base44Client';
import { fromCadastroStatusValue, kpiCardInteractionProps, resolveKpiCardState } from '@/components/lib/kpiCardState';

export default function KPIsEstoque({ 
  produtosAtivos,
  produtosTitulo = "Total Produtos",
  produtosBaixoEstoque, 
  totalReservado, 
  estoqueDisponivel,
  produtosRevenda,
  produtosProducao,
  onCardClick = null,
}) {
  const ativosKpi = fromCadastroStatusValue(produtosAtivos, {
    readySubtitle: 'no catálogo',
    zeroSubtitle: '0 produtos (confirmado)',
    unavailableSubtitle: 'Total indisponível',
  });
  const pendingHttpAgg = () => resolveKpiCardState({
    hasContext: true,
    value: null,
    unavailableSubtitle: 'Agregação pendente na API',
  });
  const revendaKpi = isHttpBackendMode && typeof produtosRevenda !== 'number'
    ? pendingHttpAgg()
    : fromCadastroStatusValue(produtosRevenda ?? 0, { readySubtitle: 'produtos', zeroSubtitle: '0 produtos (confirmado)' });
  const producaoKpi = isHttpBackendMode && typeof produtosProducao !== 'number'
    ? pendingHttpAgg()
    : fromCadastroStatusValue(produtosProducao ?? 0, { readySubtitle: 'itens', zeroSubtitle: '0 itens (confirmado)' });
  const baixoKpi = isHttpBackendMode && typeof produtosBaixoEstoque !== 'number'
    ? pendingHttpAgg()
    : fromCadastroStatusValue(produtosBaixoEstoque ?? 0, { readySubtitle: 'críticos', zeroSubtitle: '0 críticos (confirmado)' });
  const reservadoKpi = isHttpBackendMode
    ? pendingHttpAgg()
    : fromCadastroStatusValue(totalReservado ?? 0, { format: 'currency', readySubtitle: 'reservado', zeroSubtitle: 'R$ 0,00 (confirmado)' });
  const disponivelKpi = isHttpBackendMode
    ? pendingHttpAgg()
    : fromCadastroStatusValue(estoqueDisponivel ?? 0, { format: 'currency', readySubtitle: 'disponível', zeroSubtitle: 'R$ 0,00 (confirmado)' });

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 min-h-[90px]">
      <Card
        className="border-0 shadow-sm"
        data-kpi-card="produtos-ativos"
        data-kpi-state={ativosKpi.status}
        {...kpiCardInteractionProps('produtos-ativos', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">{produtosTitulo}</CardTitle>
          <Box className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-sky-700">{ativosKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{ativosKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm bg-sky-50" data-kpi-card="revenda" data-kpi-state={revendaKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-sky-700">Revenda</CardTitle>
          <ShoppingCart className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-sky-900">{revendaKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{revendaKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm bg-orange-50" data-kpi-card="producao" data-kpi-state={producaoKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-orange-700">Em Produção</CardTitle>
          <Factory className="w-4 h-4 text-orange-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-orange-900">{producaoKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{producaoKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm bg-red-50" data-kpi-card="estoque-baixo" data-kpi-state={baixoKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-red-700">Estoque Baixo</CardTitle>
          <AlertTriangle className="w-4 h-4 text-red-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-red-600">{baixoKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{baixoKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card className="bg-blue-50 border-0 shadow-sm" data-kpi-card="reservado" data-kpi-state={reservadoKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-blue-700">Reservado</CardTitle>
          <PackageOpen className="w-4 h-4 text-blue-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-xl font-bold text-blue-900">
            <ProtectedField module="Estoque" submodule="KPIs" tab={null} field="valores" action="ver" asText>
              {reservadoKpi.displayValue}
            </ProtectedField>
          </div>
          <p className="text-xs text-slate-500">{reservadoKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card className="bg-green-50 border-0 shadow-sm" data-kpi-card="disponivel" data-kpi-state={disponivelKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium text-green-700">Disponível</CardTitle>
          <TrendingUp className="w-4 h-4 text-green-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-xl font-bold text-green-900">
            <ProtectedField module="Estoque" submodule="KPIs" tab={null} field="valores" action="ver" asText>
              {disponivelKpi.displayValue}
            </ProtectedField>
          </div>
          <p className="text-xs text-slate-500">{disponivelKpi.subtitle}</p>
        </CardContent>
      </Card>
    </div>
  );
}
