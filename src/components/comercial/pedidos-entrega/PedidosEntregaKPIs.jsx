import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * KPIs extraídos de PedidosEntregaTab
 */
export default function PedidosEntregaKPIs({
  pedidosParaEntrega = [],
  pedidosPorRegiao = {},
}) {
  const lista = Array.isArray(pedidosParaEntrega) ? pedidosParaEntrega : [];
  const regioes =
    pedidosPorRegiao && typeof pedidosPorRegiao === 'object'
      ? Object.keys(pedidosPorRegiao)
      : [];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6" data-testid="pedidos-entrega-kpis">
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-600">Total para Entrega</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-600" data-testid="kpi-total-entrega">
            {lista.length}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-600">Em Expedição</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-orange-600" data-testid="kpi-em-expedicao">
            {lista.filter((p) => p.status === 'Em Expedição').length}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-600">Em Trânsito</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-purple-600" data-testid="kpi-em-transito">
            {lista.filter((p) => p.status === 'Em Trânsito').length}
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-600">Regiões Atendidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-green-600" data-testid="kpi-regioes">
            {regioes.length}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
