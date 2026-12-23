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

function validarDestinoPedido({ pedido, destinoId, empresaId, groupId, permitido }) {
  if (permitido !== true) {
    return { ok: false, motivo: 'Sem permissão para direcionar o destino operacional deste pedido.', codigo: 'bloqueado' };
  }
  if (!empresaId || !groupId) {
    return { ok: false, motivo: 'Selecione um grupo e uma empresa antes de direcionar o pedido.', codigo: 'contexto-incompleto' };
  }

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

  if (!empPedido.ok || !grpPedido.ok) {
    return { ok: false, motivo: 'O pedido possui identificadores de grupo ou empresa contraditórios.', codigo: 'contexto-divergente' };
  }
  if (empPedido.vazio || grpPedido.vazio) {
    return { ok: false, motivo: 'Pedido sem grupo ou empresa comprovados.', codigo: 'pedido-sem-escopo' };
  }
  if (empPedido.valor !== empresaId || grpPedido.valor !== groupId) {
    return { ok: false, motivo: 'O pedido selecionado não pertence ao grupo e empresa vigentes.', codigo: 'contexto-divergente' };
  }

  const statusPedido = pedido?.status ?? reg?.status ?? '';
  if (statusPedido !== 'EM_ABERTO') {
    return { ok: false, motivo: 'Apenas pedidos em aberto podem ser direcionados.', codigo: 'pedido-nao-aberto' };
  }

  const itensArmado =
    (pedido?.itens_armado_padrao?.length || 0) + (reg?.itens_armado_padrao?.length || 0);
  const itensCorteDobra =
    (pedido?.itens_corte_dobra?.length || 0) + (reg?.itens_corte_dobra?.length || 0);
  const itensLista = [
    ...(Array.isArray(pedido?.itens) ? pedido.itens : []),
    ...(Array.isArray(reg?.itens) ? reg.itens : []),
  ];
  const temFabricacao =
    itensArmado > 0 ||
    itensCorteDobra > 0 ||
    itensLista.some((i) => i?.requer_producao === true || i?.tipo === 'fabricacao');

  if (temFabricacao && destinoId !== 'producao') {
    return {
      ok: false,
      motivo: 'Pedido com itens de fabricação deve ser direcionado primeiro para Produção (sem salto de etapas).',
      codigo: 'fabricacao-exige-producao',
    };
  }
  if (!temFabricacao && destinoId === 'producao') {
    return {
      ok: false,
      motivo: 'Produção exige item de fabricação.',
      codigo: 'producao-exige-fabricacao',
    };
  }

  return { ok: true, motivo: null, codigo: null };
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

  const validacaoGeral = validarDestinoPedido({
    pedido,
    destinoId: 'entrega',
    empresaId,
    groupId,
    permitido,
  });
  const bloqueioGeral =
    !validacaoGeral.ok &&
    ['bloqueado', 'contexto-incompleto', 'contexto-divergente', 'pedido-sem-escopo', 'pedido-nao-aberto'].includes(
      validacaoGeral.codigo
    );

  const handleSelecionar = async (destinoId) => {
    if (salvando || emEnvioRef.current || typeof onConfirmar !== 'function') return;
    const check = validarDestinoPedido({ pedido, destinoId, empresaId, groupId, permitido });
    if (!check.ok) return;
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

        {bloqueioGeral && (
          <p
            data-testid={`destino-pedido-${validacaoGeral.codigo}`}
            role={validacaoGeral.codigo === 'contexto-incompleto' ? 'status' : 'alert'}
            className={`rounded-md border px-3 py-2 text-xs ${
              validacaoGeral.codigo === 'bloqueado'
                ? 'border-slate-200 bg-slate-50 text-slate-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {validacaoGeral.motivo}
          </p>
        )}

        <div className="flex flex-col gap-2">
          {DESTINOS_PEDIDO.map((destino) => {
            const Icon = destino.icon;
            const checkOpcao = validarDestinoPedido({
              pedido,
              destinoId: destino.id,
              empresaId,
              groupId,
              permitido,
            });
            const desabilitado = salvando || typeof onConfirmar !== 'function' || !checkOpcao.ok;
            return (
              <button
                key={destino.id}
                type="button"
                data-testid={`destino-pedido-opcao-${destino.id}`}
                disabled={desabilitado}
                title={!checkOpcao.ok ? checkOpcao.motivo || '' : destino.label}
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

