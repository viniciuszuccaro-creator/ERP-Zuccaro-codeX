// Peso da negociação da Central 360 (recuperado do Base44: central-vendas-360/pesoNegociacao.jsx).
// Lógica pura. Usa o peso gravado no documento; senão calcula pelos cadastros de Produto.
// Diferenças deliberadas: M2/M3 não "chutam" peso (sem fator oficial = desconhecido) e
// resultado parcial informa quantos itens ficaram sem peso (nunca apresentado como total).

const numero = (v) => {
  const n = Number(String(v ?? 0).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

/** Quilogramas por unidade de venda; 0 = desconhecido. */
export function kgPorUnidade(unidade, produto) {
  const f = produto?.fatores_conversao || {};
  switch (String(unidade || produto?.unidade_principal || 'UN').toUpperCase()) {
    case 'KG': return 1;
    case 'TON': return numero(f.kg_por_ton) || 1000;
    case 'MT':
    case 'METRO': return numero(f.kg_por_metro) || numero(produto?.peso_teorico_kg_m);
    case 'M2':
    case 'M3': return 0;
    case 'PÇ':
    case 'PC':
    case 'PEÇA':
    case 'BARRA': return numero(f.kg_por_peca);
    default: return numero(produto?.peso_bruto_kg) || numero(produto?.peso_liquido_kg);
  }
}

export function pesoDoItem(item, produto) {
  if (!produto) return 0;
  const q = numero(item?.quantidade);
  return q > 0 ? q * kgPorUnidade(item?.unidade, produto) : 0;
}

/**
 * @returns {{kg:number, origem:'documento'|'cadastro'|'parcial', itensSemPeso:number}|null}
 * null = peso desconhecido (não é zero).
 */
export function pesoDaNegociacao(negociacao, produtosPorId = {}) {
  if (!negociacao) return null;
  const doc = numero(negociacao.registro?.peso_total_kg) || numero(negociacao.registro?.peso_total);
  if (doc > 0) return { kg: doc, origem: 'documento', itensSemPeso: 0 };
  const itens = Array.isArray(negociacao.itens) ? negociacao.itens : [];
  if (!itens.length) return null;
  let total = 0;
  let comPeso = 0;
  for (const item of itens) {
    const p = pesoDoItem(item, item?.produto_id ? (produtosPorId || {})[item.produto_id] : null);
    if (p > 0) { total += p; comPeso += 1; }
  }
  if (total <= 0) return null;
  return { kg: total, origem: comPeso === itens.length ? 'cadastro' : 'parcial', itensSemPeso: itens.length - comPeso };
}

export const TITULO_ORIGEM_PESO = Object.freeze({
  documento: 'Peso informado no documento do pedido',
  cadastro: 'Peso calculado pelos cadastros oficiais de Produto',
  parcial: 'Peso parcial: há itens sem peso cadastrado',
});

export function formatarPesoKg(peso) {
  if (!peso) return 'Peso não apurado';
  const txt = `${peso.kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`;
  return peso.origem === 'parcial' ? `≥ ${txt} (${peso.itensSemPeso} item(ns) sem peso)` : txt;
}
