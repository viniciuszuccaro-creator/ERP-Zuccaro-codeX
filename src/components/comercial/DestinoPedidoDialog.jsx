// Fechamento -> direcionamento operacional: Produção, Entrega ou Retira (sem salto de etapas)
// (recuperado do Base44: DestinoPedidoDialog.jsx).
// Fail-closed em RBAC, contexto canônico (grupo/empresa) e proteção contra duplo clique.
import React, { useEffect, useRef } from 'react';
import { Factory, Store, Truck } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export const DESTINOS_PEDIDO = [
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
];

function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: true, vazio: true, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, vazio: false, valor: null };
  return { ok: true, vazio: false, valor: primeiro };
}

/**
 * Diálogo de escolha do destino operacional após fechamento do pedido na Central 360.
 *
 * @param {object} [props]
 * @param {boolean} [props.aberto=false]
 * @param {(open: boolean) => void} [props.onOpenChange]
 * @param {(destinoId: string, contexto: { empresa_id: string, group_id: string, pedido_id: string|null }) => (void|Promise<void>)} [props.onConfirmar]
 * @param {string} [props.numero='']
 * @param {boolean} [props.salvando=false]
 * @param {boolean} [props.permitido=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {object|null} [props.pedido]
 */
export default function DestinoPedidoDialog({
  aberto = false,
  onOpenChange,
  onConfirmar,
  numero = '',
  salvando = false,
  permitido = false,
  empresaAtual = null,
  grupoAtual = null,
  pedido = null,
} = {}) {
  const emEnvioRef = useRef(false);
  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const pedidoId = pedido?.id ? String(pedido.id) : null;
  const contextoChave = `${groupId || ''}:${empresaId || ''}:${pedidoId || ''}:${aberto}`;

  useEffect(() => {
    emEnvioRef.current = false;
  }, [contextoChave, salvando]);

  const reg = pedido?.registro && typeof pedido.registro === 'object' ? pedido.registro : null;
  const empPedido = extrairConsistente([
    pedido?.empresa_id,
    pedido?.empresaId,
    reg?.empresa_id,
    reg?.empresaId,
  ]);
  const grpPedido = extrairConsistente([
    pedido?.group_id,
    pedido?.groupId,
    reg?.group_id,
    reg?.groupId,
  ]);

  const contextoCompleto = Boolean(empresaId && groupId);
  const contextoDivergente =
    !empPedido.ok ||
    !grpPedido.ok ||
    (!empPedido.vazio && empPedido.valor !== empresaId) ||
    (!grpPedido.vazio && grpPedido.valor !== groupId);
  const bloqueado =
    permitido !== true || !contextoCompleto || contextoDivergente || typeof onConfirmar !== 'function';

  const handleSelecionar = async (destinoId) => {
    if (bloqueado || salvando || emEnvioRef.current) return;
    emEnvioRef.current = true;
    try {
      await onConfirmar(destinoId, {
        empresa_id: empresaId,
        group_id: groupId,
        pedido_id: pedidoId,
      });
    } finally {
      emEnvioRef.current = false;
    }
  };

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={onOpenChange}>
      <DialogContent data-testid="destino-pedido-dialog" className="max-w-lg border-sky-200">
        <DialogHeader>
          <DialogTitle>Direcionar o pedido {numero}</DialogTitle>
          <DialogDescription>
            Escolha o destino operacional do pedido fechado. A etapa escolhida fica registrada no pedido
            e será executada pelo módulo responsável após aprovação, separação e conferência. O pedido não nasce com etapas operacionais concluídas.
          </DialogDescription>
        </DialogHeader>

        {permitido !== true && (
          <p
            data-testid="destino-pedido-bloqueado"
            role="alert"
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
          >
            Sem permissão para direcionar o destino operacional deste pedido.
          </p>
        )}

        {permitido === true && !contextoCompleto && (
          <p
            data-testid="destino-pedido-contexto-incompleto"
            role="status"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            Selecione um grupo e uma empresa antes de direcionar o pedido.
          </p>
        )}

        {permitido === true && contextoCompleto && contextoDivergente && (
          <p
            data-testid="destino-pedido-contexto-divergente"
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            O pedido selecionado não pertence ao grupo e empresa vigentes.
          </p>
        )}

        <div className="flex flex-col gap-2">
          {DESTINOS_PEDIDO.map((destino) => {
            const Icon = destino.icon;
            return (
              <button
                key={destino.id}
                type="button"
                data-testid={`destino-pedido-opcao-${destino.id}`}
                disabled={bloqueado || salvando}
                onClick={() => handleSelecionar(destino.id)}
                className="flex items-start gap-3 rounded-lg border border-sky-200 bg-white px-3 py-2.5 text-left hover:border-sky-400 hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-md bg-sky-600 text-white shrink-0">
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-800">{destino.label}</span>
                  <span className="block text-[11px] text-slate-500">{destino.descricao}</span>
                </span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
