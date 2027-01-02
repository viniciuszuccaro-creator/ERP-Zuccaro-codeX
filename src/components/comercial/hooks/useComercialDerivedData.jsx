export default function useComercialDerivedData({ pedidos = [], clientes = [], pedidosExternos = [] }) {
  const pedidosExternosPendentes = pedidosExternos.filter(p => p.status_importacao === 'A Validar').length;
  const pedidosFiltrados = pedidos;
  const pedidosValidos = pedidosFiltrados.filter(p => p.status !== 'Cancelado');
  const totalVendas = pedidosValidos.reduce((sum, pedido) => {
    const rawValue = pedido.valor_total;
    const value = typeof rawValue === 'number' || typeof rawValue === 'string' ? Number(rawValue) : 0;
    return sum + (Number.isFinite(value) ? value : 0);
  }, 0);
  const ticketMedio = pedidosValidos.length > 0 ? totalVendas / pedidosValidos.length : 0;
  const clientesAtivos = clientes.filter(c => c.status === 'Ativo').length;
  const pedidosPendentesAprovacao = pedidosFiltrados.filter(p => p.status_aprovacao === 'pendente').length;
  const pedidosEntrega = pedidosFiltrados.filter(p => (p.tipo_frete === 'CIF' || p.tipo_frete === 'FOB') && ['Aprovado', 'Pronto para Faturar', 'Faturado', 'Em Expedição', 'Em Trânsito'].includes(p.status)).length;
  const pedidosRetirada = pedidosFiltrados.filter(p => p.tipo_frete === 'Retirada' && ['Aprovado', 'Pronto para Faturar', 'Faturado', 'Pronto para Retirada'].includes(p.status)).length;

  return {
    pedidosExternosPendentes,
    totalVendas,
    ticketMedio,
    clientesAtivos,
    pedidosPendentesAprovacao,
    pedidosEntrega,
    pedidosRetirada,
  };
}
