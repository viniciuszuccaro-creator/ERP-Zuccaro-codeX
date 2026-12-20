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
  const digitos = BigInt(`${inteiro || '0'}${fracao}`);
  return { digitos: negativo ? -digitos : digitos, escala: fracao.length };
};

/** @typedef {{ digitos: bigint, escala: number }} Decimal */

/**
 * @param {Decimal} atual
 * @param {Decimal} reservado
 * @returns {Decimal}
 */
const diferencaDecimal = (atual, reservado) => {
  const escala = Math.max(atual.escala, reservado.escala);
  const atualNaEscala = atual.digitos * 10n ** BigInt(escala - atual.escala);
  const reservadoNaEscala = reservado.digitos * 10n ** BigInt(escala - reservado.escala);
  return { digitos: atualNaEscala - reservadoNaEscala, escala };
};

/**
 * @param {Decimal} quantidade
 * @param {Decimal} custo
 */
const linhaCentavos = (quantidade, custo) => {
  const valor = quantidade.digitos * custo.digitos;
  const negativo = valor < 0n;
  const produto = negativo ? -valor : valor;
  const escala = quantidade.escala + custo.escala;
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
    const custo = partesDecimais(custoUnitario(produto));
    const reservado = partesDecimais(produto?.estoque_reservado);
    const atual = partesDecimais(produto?.estoque_atual);
    reservadoCentavos += linhaCentavos(reservado, custo);
    disponivelCentavos += linhaCentavos(diferencaDecimal(atual, reservado), custo);
  }
  const totalReservado = reservadoCentavos / 100;
  const estoqueDisponivel = disponivelCentavos / 100;
  const recebimentos = movimentacoes.filter(m => m.tipo_movimento === 'entrada' && (m.origem_movimento === 'compra' || m.documento?.startsWith('REC-')));
  const requisicoesAlmoxarifado = movimentacoes.filter(m => m.tipo_movimento === 'saida' && m.documento?.startsWith('REQ-ALM-'));

  return { totalReservado, estoqueDisponivel, recebimentos, requisicoesAlmoxarifado };
}
