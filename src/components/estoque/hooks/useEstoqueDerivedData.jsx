const custoUnitario = (produto) => {
  const medio = produto?.custo_medio;
  return medio === null || medio === undefined ? produto?.custo_aquisicao : medio;
};

const textoDecimal = (valor) => {
  if (typeof valor === 'string' && valor.trim()) {
    const texto = valor.trim();
    if (/^-?\d+(\.\d+)?$/.test(texto)) return texto;
  }
  const numero = Number(valor ?? 0);
  if (!Number.isFinite(numero)) return '0';
  const texto = numero.toString();
  if (!/[eE]/.test(texto)) return texto;
  return numero.toFixed(12).replace(/\.?0+$/, '') || '0';
};

const partesDecimais = (valor) => {
  const texto = textoDecimal(valor);
  const negativo = texto.startsWith('-');
  const absoluto = negativo ? texto.slice(1) : texto;
  const [inteiro, fracao = ''] = absoluto.split('.');
  return {
    negativo,
    digitos: BigInt(`${inteiro || '0'}${fracao}`),
    escala: fracao.length,
  };
};

const textoDaDiferenca = (esquerda, direita) => {
  const parteEsquerda = partesDecimais(esquerda ?? 0);
  const parteDireita = partesDecimais(direita ?? 0);
  const escala = Math.max(parteEsquerda.escala, parteDireita.escala);
  const alinhar = (parte) => parte.digitos * (10n ** BigInt(escala - parte.escala));
  const diferenca = (parteEsquerda.negativo ? -alinhar(parteEsquerda) : alinhar(parteEsquerda))
    - (parteDireita.negativo ? -alinhar(parteDireita) : alinhar(parteDireita));
  const negativo = diferenca < 0n;
  const absoluto = negativo ? -diferenca : diferenca;
  const bruto = absoluto.toString().padStart(escala + 1, '0');
  const inteiro = escala ? bruto.slice(0, -escala) : bruto;
  const fracao = escala ? bruto.slice(-escala) : '';
  return `${negativo && absoluto !== 0n ? '-' : ''}${inteiro}${fracao ? `.${fracao}` : ''}`;
};

const linhaCentavos = (quantidadeLinha, custo) => {
  const quantidadeParte = partesDecimais(quantidadeLinha);
  const custoParte = partesDecimais(custo);
  const negativo = quantidadeParte.negativo !== custoParte.negativo;
  const produto = quantidadeParte.digitos * custoParte.digitos;
  const escala = quantidadeParte.escala + custoParte.escala;
  let centavos;
  if (escala <= 2) {
    centavos = produto * (10n ** BigInt(2 - escala));
  } else {
    const divisor = 10n ** BigInt(escala - 2);
    const quociente = produto / divisor;
    const resto = produto % divisor;
    centavos = resto * 2n >= divisor ? quociente + 1n : quociente;
  }
  const numero = Number(centavos);
  return negativo ? -numero : numero;
};

export default function useEstoqueDerivedData({ movimentacoes = [], produtos = [] }) {
  let reservadoCentavos = 0;
  let disponivelCentavos = 0;
  for (const produto of produtos) {
    const custo = custoUnitario(produto);
    reservadoCentavos += linhaCentavos(produto?.estoque_reservado ?? 0, custo);
    disponivelCentavos += linhaCentavos(textoDaDiferenca(produto?.estoque_atual, produto?.estoque_reservado), custo);
  }
  const totalReservado = reservadoCentavos / 100;
  const estoqueDisponivel = disponivelCentavos / 100;
  const recebimentos = movimentacoes.filter(m => m.tipo_movimento === 'entrada' && (m.origem_movimento === 'compra' || m.documento?.startsWith('REC-')));
  const requisicoesAlmoxarifado = movimentacoes.filter(m => m.tipo_movimento === 'saida' && m.documento?.startsWith('REQ-ALM-'));

  return { totalReservado, estoqueDisponivel, recebimentos, requisicoesAlmoxarifado };
}
