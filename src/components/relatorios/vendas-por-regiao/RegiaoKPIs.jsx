import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Users, Package, DollarSign, TrendingUp } from 'lucide-react';

const ICON_COLOR_MAP = {
  blue: { bg: 'bg-blue-100', text: 'text-blue-600' },
  purple: { bg: 'bg-purple-100', text: 'text-purple-600' },
  green: { bg: 'bg-green-100', text: 'text-green-600' },
  orange: { bg: 'bg-orange-100', text: 'text-orange-600' },
};

export default function RegiaoKPIs({ totais = { totalClientes: 0, totalPedidos: 0, totalVendas: 0 } }) {
  const ticketMedio = totais.totalPedidos > 0 ? totais.totalVendas / totais.totalPedidos : 0;
  const kpis = [
    { icon: Users, cor: 'blue', label: 'Total Clientes', value: totais.totalClientes },
    { icon: Package, cor: 'purple', label: 'Total Pedidos', value: totais.totalPedidos },
    { icon: DollarSign, cor: 'green', label: 'Total Vendas', value: `R$ ${totais.totalVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` },
    { icon: TrendingUp, cor: 'orange', label: 'Ticket Médio', value: `R$ ${ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, i) => {
        const Icon = kpi.icon;
        const cls = ICON_COLOR_MAP[kpi.cor] || ICON_COLOR_MAP.blue;
        return (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 ${cls.bg} rounded-lg flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${cls.text}`} />
                </div>
                <div>
                  <p className="text-sm text-slate-600">{kpi.label}</p>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
