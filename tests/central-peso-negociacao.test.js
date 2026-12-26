import test from 'node:test';
import assert from 'node:assert/strict';
import { pesoDaNegociacao, pesoDoItem, formatarPesoKg } from '../src/components/comercial/centralPesoNegociacao.js';

const prods = {
  a: { unidade_principal: 'KG' },
  b: { fatores_conversao: { kg_por_peca: 12 } },
  c: { peso_bruto_kg: 3 },
};

test('peso: documento tem prioridade', () => {
  const r = pesoDaNegociacao({ registro: { peso_total_kg: '150,5' }, itens: [] }, prods);
  assert.deepEqual(r, { kg: 150.5, origem: 'documento', itensSemPeso: 0 });
});

test('peso: cálculo por cadastro com unidades', () => {
  const r = pesoDaNegociacao({ itens: [
    { produto_id: 'a', quantidade: 10, unidade: 'KG' },
    { produto_id: 'b', quantidade: 2, unidade: 'BARRA' },
    { produto_id: 'a', quantidade: 1, unidade: 'TON' },
  ] }, prods);
  assert.equal(r.kg, 10 + 24 + 1000);
  assert.equal(r.origem, 'cadastro');
});

test('peso: parcial informa itens sem peso; M2 não inventa', () => {
  const r = pesoDaNegociacao({ itens: [
    { produto_id: 'c', quantidade: 2, unidade: 'UN' },
    { produto_id: 'c', quantidade: 5, unidade: 'M2' },
    { descricao: 'sem produto', quantidade: 1 },
  ] }, prods);
  assert.equal(r.kg, 6);
  assert.equal(r.origem, 'parcial');
  assert.equal(r.itensSemPeso, 2);
  assert.match(formatarPesoKg(r), /^≥ 6 kg \(2 item/);
});

test('peso: desconhecido é null, não zero', () => {
  assert.equal(pesoDaNegociacao(null), null);
  assert.equal(pesoDaNegociacao({ itens: [] }, prods), null);
  assert.equal(pesoDaNegociacao({ itens: [{ produto_id: 'zz', quantidade: 3 }] }, prods), null);
  assert.equal(formatarPesoKg(null), 'Peso não apurado');
  assert.equal(pesoDoItem({ quantidade: 0 }, prods.c), 0);
  assert.equal(pesoDaNegociacao({ itens: [{ produto_id: 'a', quantidade: 1 }] }, null)?.kg ?? null, null);
});
