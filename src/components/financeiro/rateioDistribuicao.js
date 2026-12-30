import { valorEmCentavos } from './relatorioFinanceiroCalculo.js';

const ESCALA_PERCENTUAL = 1_000_000;
const PESO_TOTAL = 100n * BigInt(ESCALA_PERCENTUAL);

/**
 * @param {number} valorTotal
 * @param {number[]} percentuais
 * @returns {number[] | null} Valores em reais, na ordem das empresas.
 */
export function calcularRateio(valorTotal, percentuais) {
  if (!percentuais.length || percentuais.some(valor => !Number.isFinite(valor) || valor < 0 || valor > 100)) return null;

  const centavos = valorEmCentavos(valorTotal);
  if (centavos <= 0n || centavos > BigInt(Math.floor(Number.MAX_SAFE_INTEGER / 2))) return null;
  const pesos = percentuais.map(valor => BigInt(Math.round(valor * ESCALA_PERCENTUAL)));
  const soma = pesos.reduce((total, peso) => total + peso, 0n);
  if (soma < PESO_TOTAL - 10_000n || soma > PESO_TOTAL + 10_000n) return null;

  const parcelas = pesos.map((peso, indice) => {
    const produto = centavos * peso;
    return { indice, valor: produto / soma, resto: produto % soma };
  });
  const faltam = Number(centavos - parcelas.reduce((total, parcela) => total + parcela.valor, 0n));
  const prioridade = [...parcelas].sort((a, b) => a.resto === b.resto ? a.indice - b.indice : a.resto > b.resto ? -1 : 1);
  for (const parcela of prioridade.slice(0, faltam)) parcela.valor += 1n;
  return parcelas.map(parcela => Number(parcela.valor) / 100);
}
