export function normalizarTitulosPedido(rows, pedidoId) {
  if (!Array.isArray(rows)) throw new Error('Resposta de títulos inválida.');
  return rows.map((row) => {
    const { pedido_id, parcela, valor, valor_recebido, saldo } = row || {};
    const valores = [valor, valor_recebido, saldo];
    if (pedido_id !== pedidoId || !Number.isInteger(parcela) || parcela < 1
      || !valores.every((item) => typeof item === 'string' && /^\d+(\.\d{1,2})?$/.test(item))) {
      throw new Error('Resposta de títulos inválida.');
    }
    return {
      ...row,
      id: `${pedidoId}:${parcela}`,
      numero_parcela: parcela,
      descricao: `Parcela ${parcela}`,
      status: Number(saldo) === 0 ? 'Recebido' : Number(valor_recebido) > 0 ? 'Parcial' : 'Pendente',
    };
  });
}
