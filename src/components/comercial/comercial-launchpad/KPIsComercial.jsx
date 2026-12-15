import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, ShoppingCart, TrendingUp, FileText } from 'lucide-react';

import { useQuery } from '@tanstack/react-query';
import { isHttpBackendMode } from '@/api/base44Client';
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from '@/api/erpHttpSession';
import { apresentarPedidoKpi, comercialPedidoKpi, periodoComercial } from './comercialPedidoKpi.js';
import { fromCadastroStatusValue, kpiCardInteractionProps } from '@/components/lib/kpiCardState';

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default function KPIsComercial({ totalClientes, clientesAtivos, groupId, empresaId, scopeType, hasPermission, loadingPermissions, onCardClick = null }) {
  const [generation, advance] = React.useReducer(n => n + 1, 0);
  React.useEffect(() => {
    const refresh = () => advance();
    window.addEventListener(HTTP_CONTEXT_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(HTTP_CONTEXT_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  const range = periodoComercial();
  const { status, options } = comercialPedidoKpi({
    groupId, empresaId, scopeType, hasPermission, loadingPermissions,
    http: isHttpBackendMode, session: readErpHttpSession(), range, generation,
  });
  const query = useQuery(options);
  const kpi = apresentarPedidoKpi(status, query);
  const clientesKpi = fromCadastroStatusValue(totalClientes, {
    readySubtitle: typeof clientesAtivos === 'number'
      ? `${clientesAtivos.toLocaleString('pt-BR')} ativos`
      : 'Ativos indisponível',
    zeroSubtitle: '0 clientes (confirmado)',
    unavailableSubtitle: 'Total indisponível',
  });
  const periodo = range.label + ' · sem cancelados';
  const cards = [
    ['pedidos', 'Pedidos', ShoppingCart, 'text-sky-600', kpi.resumo?.quantidade],
    ['vendas', 'Valor dos pedidos', TrendingUp, 'text-green-600', kpi.resumo && brl.format(kpi.resumo.valor_total)],
    ['ticket', 'Ticket médio', FileText, 'text-orange-600', kpi.resumo && brl.format(kpi.resumo.ticket_medio)],
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 min-h-[90px]">
      <Card
        className="border-0 shadow-sm"
        data-kpi-card="clientes"
        data-kpi-state={clientesKpi.status}
        {...kpiCardInteractionProps('clientes', onCardClick)}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
          <CardTitle className="text-xs font-medium">Clientes</CardTitle>
          <Users className="w-4 h-4 text-sky-600" />
        </CardHeader>
        <CardContent className="px-3 pb-2">
          <div className="text-2xl font-bold text-sky-700">{clientesKpi.displayValue}</div>
          <p className="text-xs text-slate-500">{clientesKpi.subtitle}</p>
        </CardContent>
      </Card>
      {cards.map(([key, title, Icon, color, value]) => (
        <Card
          key={key}
          className="border-0 shadow-sm"
          data-kpi-card={String(key)}
          {...kpiCardInteractionProps(String(key), onCardClick)}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">{title}</CardTitle>
            <Icon className={`w-4 h-4 ${color}`} />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className={`font-bold break-words ${kpi.status ? 'text-sm' : 'text-xl'} ${color}`}>
              {kpi.status ?? value}
            </div>
            <p className="text-xs text-slate-500">{periodo}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
