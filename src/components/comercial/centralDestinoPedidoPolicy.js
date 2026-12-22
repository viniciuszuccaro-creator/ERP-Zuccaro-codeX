// Direcionamento operacional de pedido fechado na Central 360
// (recuperado do Base44: DestinoPedidoDialog.jsx).
// Sem salto de etapas: o pedido não nasce com etapas operacionais concluídas;
// itens de fabricação exigem passagem por produção antes de entrega/retira.

export const DESTINOS_PEDIDO = Object.freeze([
  {
    id: 'producao',
    label: 'Produção',
    descricao: 'Itens fabricados seguem para a produção antes de entrega ou retirada.',
  },
  {
    id: 'entrega',
    label: 'Entrega',
    descricao: 'Mercadoria de revenda disponível segue para separação, conferência e rota.',
  },
  {
    id: 'retira',
    label: 'Retira',
    descricao: 'Cliente retira no balcão depois da separação e conferência.',
  },
]);

const IDS_VALIDOS = new Set(DESTINOS_PEDIDO.map((d) => d.id));

/**
 * Valida se um pedido pode ser direcionado ao destino escolhido no escopo atual.
 * @param {object} [p]
 * @param {any} [p.pedido]
 * @param {string} [p.destino]
 * @param {string|null} [p.groupId]
 * @param {string|null} [p.empresaId]
 * @param {boolean} [p.podeCriar]
 */
export function validarDirecionamentoPedido({
  pedido = {},
  destino = '',
  groupId = null,
  empresaId = null,
  podeCriar = false,
} = {}) {
  if (podeCriar !== true) return { ok: false, motivo: 'Sem permissão para direcionar pedido.' };
  if (!groupId || !empresaId) return { ok: false, motivo: 'Contexto de grupo e empresa obrigatório.' };
  if (!pedido?.group_id || !pedido?.empresa_id) return { ok: false, motivo: 'Pedido sem grupo ou empresa comprovados.' };
  if (pedido.group_id !== groupId) return { ok: false, motivo: 'Pedido pertence a outro grupo.' };
  if (pedido.empresa_id !== empresaId) return { ok: false, motivo: 'Pedido pertence a outra empresa.' };
  if (!IDS_VALIDOS.has(destino)) return { ok: false, motivo: 'Destino operacional inválido.' };

  const temFabricacao = (pedido?.itens_armado_padrao?.length || 0) > 0
    || (pedido?.itens_corte_dobra?.length || 0) > 0
    || (Array.isArray(pedido?.itens) && pedido.itens.some((i) => i?.requer_producao === true || i?.tipo === 'fabricacao'));

  if (temFabricacao && destino !== 'producao') {
    return {
      ok: false,
      motivo: 'Pedido com itens de fabricação deve ser direcionado primeiro para Produção (sem salto de etapas).',
    };
  }

  if (!temFabricacao && destino === 'producao') {
    return { ok: false, motivo: 'Produção exige item de fabricação.' };
  }

  if (destino === 'producao' && pedido.status !== 'EM_ABERTO') {
    return { ok: false, motivo: 'Apenas pedidos em aberto podem iniciar Produção.' };
  }

  const operacaoFinal = ['ENTREGA', 'RETIRADA'].includes(pedido?.tipo_operacao) ? pedido.tipo_operacao : null;
  return {
    ok: true,
    motivo: null,
    destino,
    etapasIniciaisConcluidas: false,
    proximaEtapa: destino === 'producao' ? 'EM_PRODUCAO' : null,
    tipoOperacaoSugerido: destino === 'producao' ? operacaoFinal : destino === 'retira' ? 'RETIRADA' : 'ENTREGA',
  };
}
