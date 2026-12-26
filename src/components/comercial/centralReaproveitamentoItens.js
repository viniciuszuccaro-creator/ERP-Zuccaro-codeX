// Reaproveitamento de itens de pedido anterior na Central 360
// (recuperado do Base44: useAcoesOrcamento.importarItens + negociacaoUtils.pedidoParaNegociacao).
// Lógica pura, sem acesso a rede: exige produtos oficiais já filtrados pelo escopo
// (group_id + empresa_id ou empresas_compartilhadas_ids). Nunca reaproveita preço
// histórico silenciosamente quando o produto está ausente ou sem preço vigente.

const num = (v) => {
  const n = Number(String(v ?? 0).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

const normalizarItemOrigem = (item, tipoPadrao, indice, chaveSaldo) => {
  const quantidade = num(item?.quantidade);
  const valorUnitario = num(item?.valor_unitario ?? item?.preco_unitario);
  const desconto = item?.desconto_percentual != null
    ? num(item.desconto_percentual)
    : quantidade * valorUnitario > 0 && item?.valor_total != null
      ? Math.max(0, (1 - num(item.valor_total) / (quantidade * valorUnitario)) * 100)
      : 0;
  return {
    id: item?.id || `${tipoPadrao}-${indice}`,
    produto_id: item?.produto_id || null,
    descricao: item?.produto_descricao || item?.descricao || 'Item',
    quantidade,
    unidade: item?.unidade || 'UN',
    valor_unitario: valorUnitario,
    desconto_percentual: desconto,
    valor_total: item?.valor_total != null
      ? num(item.valor_total)
      : Number((quantidade * valorUnitario * (1 - desconto / 100)).toFixed(2)),
    tipo: ['servico', 'fabricacao'].includes(item?.tipo) ? item.tipo : tipoPadrao,
    chave_saldo: chaveSaldo,
  };
};

/** Extrai e normaliza itens de revenda, armado e corte/dobra de um pedido.
 * @param {any} [pedido]
 */
export function extrairItensPedidoParaReaproveitamento(pedido = {}) {
  if (!pedido || typeof pedido !== 'object') return [];
  const revenda = (pedido.itens_revenda || []).map((it, i) => normalizarItemOrigem(it, 'revenda', `r${i}`, `revenda-${i}`));
  const armado = (pedido.itens_armado_padrao || []).map((it, i) => normalizarItemOrigem(it, 'fabricacao', `a${i}`, `armado-${i}`));
  const corte = (pedido.itens_corte_dobra || []).map((it, i) => normalizarItemOrigem(it, 'fabricacao', `c${i}`, `corte-${i}`));
  const extras = !revenda.length && !armado.length && !corte.length && Array.isArray(pedido.itens)
    ? pedido.itens.map((it, i) => normalizarItemOrigem(it, 'revenda', `i${i}`, `item-${i}`))
    : [];
  return [...revenda, ...armado, ...corte, ...extras];
}

export function produtoVisivelNoEscopo(produto, { groupId = null, empresaId = null } = {}) {
  if (!produto || !groupId || !empresaId) return false;
  if (produto.group_id !== groupId) return false;
  if (produto.empresa_id === empresaId) return true;
  return Array.isArray(produto.empresas_compartilhadas_ids)
    && produto.empresas_compartilhadas_ids.includes(empresaId);
}

/**
 * Reaproveita itens de um pedido anterior recalculando preços pelo cadastro oficial de Produto.
 * @param {object} p
 * @param {object} [p.pedido]
 * @param {Record<string, object>|null} [p.produtosPorId] mapa oficial; null = catálogo indisponível
 * @param {string|null} [p.groupId]
 * @param {string|null} [p.empresaId]
 * @param {number} [p.timestamp]
 */
export function reaproveitarItensPedido({
  pedido = {},
  produtosPorId = null,
  groupId = null,
  empresaId = null,
  timestamp = Date.now(),
} = {}) {
  if (!groupId || !empresaId) {
    return { ok: false, motivo: 'Contexto de grupo e empresa obrigatório.', itens: [], itensSemPreco: 0 };
  }
  const originais = extrairItensPedidoParaReaproveitamento(pedido);
  if (!originais.length) {
    return { ok: false, motivo: 'Pedido selecionado não possui itens.', itens: [], itensSemPreco: 0 };
  }
  if (!produtosPorId) {
    return { ok: false, motivo: 'Catálogo oficial de produtos indisponível.', itens: [], itensSemPreco: originais.length };
  }

  let itensSemPreco = 0;
  const itens = originais.map((item, indice) => {
    const bruto = item.produto_id ? produtosPorId[item.produto_id] : null;
    const produto = produtoVisivelNoEscopo(bruto, { groupId, empresaId }) ? bruto : null;
    const precoAtual = num(produto?.preco_venda);
    const precoValido = Boolean(produto && precoAtual > 0);
    if (!precoValido) itensSemPreco += 1;
    const quantidade = num(item.quantidade);
    const valorUnitario = precoValido ? precoAtual : 0;
    return {
      id: `imp-${timestamp}-${indice}`,
      produto_id: item.produto_id || null,
      descricao: produto?.descricao || item.descricao || 'Item',
      quantidade,
      unidade: item.unidade || 'UN',
      valor_unitario: valorUnitario,
      desconto_percentual: 0,
      valor_total: Number((quantidade * valorUnitario).toFixed(2)),
      tipo: item.tipo || 'revenda',
      preco_recalculado: precoValido,
    };
  });

  return { ok: true, motivo: null, itens, itensSemPreco };
}

export function totalizarItensNegociacao(itens = []) {
  return (Array.isArray(itens) ? itens : []).reduce(
    (acc, item) => {
      const bruto = num(item?.quantidade) * num(item?.valor_unitario);
      const desconto = (bruto * num(item?.desconto_percentual)) / 100;
      acc.produtos += bruto;
      acc.desconto += desconto;
      acc.total += bruto - desconto;
      return acc;
    },
    { produtos: 0, desconto: 0, frete: 0, total: 0 }
  );
}
