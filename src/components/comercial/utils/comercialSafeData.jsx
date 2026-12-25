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

export function isClienteAtivo(cliente) {
  if (!cliente || typeof cliente !== 'object') return false;
  const status = cliente.status || 'Ativo';
  return status === 'Ativo' || status === 'Prospect';
}

export function isPedidoValidoParaVenda(pedido) {
  if (!pedido || typeof pedido !== 'object') return false;
  return pedido.status !== 'Cancelado';
}
