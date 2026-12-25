export function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

export function safeNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function getProdutoEstoqueDisponivel(produto) {
  if (!produto || typeof produto !== 'object') return 0;
  const estoqueDisponivel = produto.estoque_disponivel;
  if (estoqueDisponivel !== undefined && estoqueDisponivel !== null && estoqueDisponivel !== '') {
    return safeNumber(estoqueDisponivel, 0);
  }
  return safeNumber(produto.estoque_atual, 0) - safeNumber(produto.estoque_reservado, 0);
}

export function isProdutoEstoqueBaixo(produto) {
  if (!produto || typeof produto !== 'object') return false;
  return produto.status === 'Ativo' && getProdutoEstoqueDisponivel(produto) <= 0;
}
