import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, ShoppingCart, Package } from 'lucide-react';
import { fromCadastroStatusValue, kpiCardInteractionProps } from '@/components/lib/kpiCardState';

export default function KPIsCompras({ totalFornecedores, fornecedoresAtivos, totalOrdens, totalCompras, onCardClick = null }) {
  const fornecedoresKpi = fromCadastroStatusValue(totalFornecedores, {
    readySubtitle: typeof fornecedoresAtivos === 'number'
      ? `${fornecedoresAtivos.toLocaleString('pt-BR')} ativos`
      : 'Ativos indisponível',
    zeroSubtitle: '0 fornecedores (confirmado)',
    unavailableSubtitle: 'Total indisponível',
  });
  const ordensKpi = fromCadastroStatusValue(totalOrdens, {
    readySubtitle: 'no sistema',
    zeroSubtitle: '0 ordens (confirmado)',
  });
  const comprasKpi = fromCadastroStatusValue(totalCompras, {
    format: 'currency',
    readySubtitle: 'no período',
    zeroSubtitle: 'R$ 0,00 (confirmado)',
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-h-[90px]">
      <Card
        className="border-0 shadow-sm"
        data-kpi-card="fornecedores"
        data-kpi-state={fornecedoresKpi.status}
        {...kpiCardInteractionProps('fornecedores', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Fornecedores</CardTitle>
          <Users className="w-4 h-4 text-cyan-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-cyan-700">{fornecedoresKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{fornecedoresKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm"
        data-kpi-card="ordens"
        data-kpi-state={ordensKpi.status}
        {...kpiCardInteractionProps('ordens', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Ordens</CardTitle>
          <ShoppingCart className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-sky-700">{ordensKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{ordensKpi.subtitle}</p>
        </CardContent>
      </Card>

      <Card
        className="border-0 shadow-sm"
        data-kpi-card="compras"
        data-kpi-state={comprasKpi.status}
        {...kpiCardInteractionProps('compras', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Total em Compras</CardTitle>
          <Package className="w-4 h-4 text-purple-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-purple-700">{comprasKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{comprasKpi.subtitle}</p>
        </CardContent>
      </Card>
    </div>
  );
}