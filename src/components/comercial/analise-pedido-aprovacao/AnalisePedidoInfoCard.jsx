import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

export default function AnalisePedidoInfoCard({ pedido = {}, totais = {} }) {
  return (
    <Card className="bg-slate-50 w-full" data-testid="analise-pedido-info-card">
      <CardContent className="p-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="block text-xs text-slate-600">Pedido</span>
            <p className="font-semibold text-lg">{pedido.numero_pedido || '-'}</p>
          </div>
          <div>
            <span className="block text-xs text-slate-600">Cliente</span>
            <p className="font-semibold">{pedido.cliente_nome || '-'}</p>
          </div>
          <div>
            <span className="block text-xs text-slate-600">Valor Original</span>
            <p className="text-xl font-bold text-slate-700" data-testid="analise-valor-original">
              {formatarMoedaBRL(totais.subtotal)}
            </p>
          </div>
          <div>
            <span className="block text-xs text-slate-600">Vendedor</span>
            <p className="font-semibold">{pedido.vendedor || '-'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
