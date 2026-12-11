import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, ShoppingCart, TrendingUp, FileText } from 'lucide-react';
import { resolveKpiCardState } from '@/components/lib/kpiCardState';

const stateValueClass = (status, defaultClass) => {
  if (status === 'negado') return 'text-amber-700';
  if (status === 'indisponivel') return 'text-amber-700';
  if (status === 'sem_contexto') return 'text-slate-500';
  if (status === 'carregando') return 'text-slate-400 animate-pulse';
  return defaultClass;
};

export default function KPIsComercial({
  totalClientes,
  clientesAtivos,
  totalPedidos,
  totalVendas,
  ticketMedio,
  clientesState,
  pedidosState,
  vendasState,
  ticketState,
}) {
  const clientesKpi = clientesState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalClientes === 'number' ? totalClientes : null,
    readySubtitle: typeof clientesAtivos === 'number' ? `${clientesAtivos.toLocaleString('pt-BR')} ativos` : 'Ativos indisponível',
    zeroSubtitle: '0 clientes (confirmado)',
    unavailableSubtitle: 'Total indisponível',
  });
  const pedidosKpi = pedidosState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalPedidos === 'number' ? totalPedidos : 0,
    readySubtitle: '',
    zeroSubtitle: '0 pedidos (confirmado)',
  });
  const vendasKpi = vendasState || resolveKpiCardState({
    hasContext: true,
    value: typeof totalVendas === 'number' ? totalVendas : 0,
    format: 'currency',
    readySubtitle: '',
    zeroSubtitle: 'Sem vendas no contexto',
  });
  const ticketKpi = ticketState || resolveKpiCardState({
    hasContext: true,
    value: typeof ticketMedio === 'number' ? ticketMedio : 0,
    format: 'currency',
    readySubtitle: '',
    zeroSubtitle: 'Sem vendas no contexto',
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 min-h-[90px]">
      <Card className="border-0 shadow-sm" data-kpi-card="clientes" data-kpi-state={clientesKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Clientes</CardTitle>
          <Users className="w-4 h-4 text-blue-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(clientesKpi.status, 'text-blue-600')}`}>
            {clientesKpi.displayValue}
          </div>
          {clientesKpi.subtitle && (
            <p className="text-xs text-slate-500">{clientesKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm" data-kpi-card="pedidos" data-kpi-state={pedidosKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Pedidos</CardTitle>
          <ShoppingCart className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(pedidosKpi.status, 'text-sky-600')}`}>
            {pedidosKpi.displayValue}
          </div>
          {pedidosKpi.subtitle && (
            <p className="text-xs text-slate-500">{pedidosKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm" data-kpi-card="vendas" data-kpi-state={vendasKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Total Vendas</CardTitle>
          <TrendingUp className="w-4 h-4 text-green-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(vendasKpi.status, 'text-green-600')}`}>
            {vendasKpi.displayValue}
          </div>
          {vendasKpi.subtitle && (
            <p className="text-xs text-slate-500">{vendasKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm" data-kpi-card="ticket" data-kpi-state={ticketKpi.status}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Ticket Médio</CardTitle>
          <FileText className="w-4 h-4 text-orange-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2" aria-live="polite">
          <div className={`text-2xl font-bold ${stateValueClass(ticketKpi.status, 'text-orange-600')}`}>
            {ticketKpi.displayValue}
          </div>
          {ticketKpi.subtitle && (
            <p className="text-xs text-slate-500">{ticketKpi.subtitle}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

