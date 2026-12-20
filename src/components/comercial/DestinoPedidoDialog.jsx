// Diálogo de direcionamento operacional do pedido fechado (recuperado do Base44: DestinoPedidoDialog.jsx)
// Opções: Produção, Entrega ou Retira (sem salto de etapas: itens de fabricação exigem Produção).
import React from 'react';
import { Factory, Store, Truck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export const DESTINOS_PEDIDO_OPCOES = Object.freeze([
  {
    id: 'producao',
    label: 'Produção',
    descricao: 'Itens fabricados seguem para a produção antes de entrega ou retirada.',
    icon: Factory,
  },
  {
    id: 'entrega',
    label: 'Entrega',
    descricao: 'Mercadoria de revenda disponível segue para separação, conferência e rota.',
    icon: Truck,
  },
  {
    id: 'retira',
    label: 'Retira',
    descricao: 'Cliente retira no balcão depois da separação e conferência.',
    icon: Store,
  },
]);

export default function DestinoPedidoDialog({
  aberto = false,
  onOpenChange,
  onConfirmar,
  numero = '',
  salvando = false,
  temFabricacao = false,
}) {
  return (
    <Dialog open={Boolean(aberto)} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-lg border-sky-200 bg-white" data-testid="destino-pedido-dialog">
        <DialogHeader>
          <DialogTitle className="text-slate-900">Direcionar o pedido {numero}</DialogTitle>
          <DialogDescription className="text-slate-600">
            Escolha o destino operacional do pedido fechado. A etapa escolhida fica registrada no pedido
            e será executada pelo módulo responsável após aprovação, separação e conferência. O pedido não nasce com etapas operacionais concluídas.
          </DialogDescription>
        </DialogHeader>

        <div className="w-full flex flex-col gap-2">
          {DESTINOS_PEDIDO_OPCOES.map((destino) => {
            const Icon = destino.icon;
            const bloqueadoPorFabricacao = Boolean(temFabricacao && destino.id !== 'producao');
            const disabled = Boolean(salvando || bloqueadoPorFabricacao);
            return (
              <button
                key={destino.id}
                type="button"
                data-destino-id={destino.id}
                disabled={disabled}
                onClick={() => !disabled && onConfirmar?.(destino.id)}
                title={bloqueadoPorFabricacao ? 'Itens de fabricação devem seguir para Produção antes de entrega ou retira.' : destino.label}
                className="w-full flex items-start gap-3 rounded-lg border border-sky-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-md bg-sky-600 text-white shrink-0">
                  <Icon className="w-4 h-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-800">{destino.label}</span>
                  <span className="block text-[11px] text-slate-600">
                    {bloqueadoPorFabricacao
                      ? 'Indisponível enquanto houver itens de fabricação pendentes de produção.'
                      : destino.descricao}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
