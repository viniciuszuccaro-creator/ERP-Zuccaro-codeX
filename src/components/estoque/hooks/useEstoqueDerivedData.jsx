const custoUnitarioCentavos = (produto) => {
  const medio = produto?.custo_medio;
  const escolhido = medio === null || medio === undefined ? produto?.custo_aquisicao : medio;
  const numero = Number(escolhido ?? 0);
  if (!Number.isFinite(numero)) return 0;
  return Math.round(numero * 100);
};

const quantidade = (valor) => {
  const numero = Number(valor || 0);
  return Number.isFinite(numero) ? numero : 0;
};

export default function useEstoqueDerivedData({ movimentacoes = [], produtos = [] }) {
  let reservadoCentavos = 0;
  let disponivelCentavos = 0;
  for (const produto of produtos) {
    const custo = custoUnitarioCentavos(produto);
    const reservado = quantidade(produto?.estoque_reservado);
    const atual = quantidade(produto?.estoque_atual);
    reservadoCentavos += Math.round(reservado * custo);
    disponivelCentavos += Math.round((atual - reservado) * custo);
  }
  const totalReservado = reservadoCentavos / 100;
  const estoqueDisponivel = disponivelCentavos / 100;
  const recebimentos = movimentacoes.filter(m => m.tipo_movimento === 'entrada' && (m.origem_movimento === 'compra' || m.documento?.startsWith('REC-')));
  const requisicoesAlmoxarifado = movimentacoes.filter(m => m.tipo_movimento === 'saida' && m.documento?.startsWith('REQ-ALM-'));

  return { totalReservado, estoqueDisponivel, recebimentos, requisicoesAlmoxarifado };
}
