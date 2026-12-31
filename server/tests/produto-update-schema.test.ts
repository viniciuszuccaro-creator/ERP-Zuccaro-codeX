import assert from 'node:assert/strict';
import test from 'node:test';
import {
  produtoCreateSchema,
  produtoEquivalenteUpdateSchema,
  produtoUpdateSchema,
  produtoVarianteUpdateSchema,
} from '../src/repositories/produtoTypes.ts';

test('product updates preserve omitted fields and explicit empty values', () => {
  assert.deepEqual(produtoUpdateSchema.parse({ descricao: ' Barra ' }), { descricao: 'Barra' });
  assert.deepEqual(produtoUpdateSchema.parse({
    ativo: false, unidades_secundarias: [], fatores_conversao: {}, peso_bruto_kg: 0,
  }), { ativo: false, unidades_secundarias: [], fatores_conversao: {}, peso_bruto_kg: 0 });
  assert.deepEqual(produtoVarianteUpdateSchema.parse({ nome: null }), { nome: null });
  assert.deepEqual(produtoEquivalenteUpdateSchema.parse({ aprovado: false }), { aprovado: false });
  assert.equal(produtoUpdateSchema.safeParse({ saldo: 1 }).success, false);
});

test('new products retain operational defaults', () => {
  const produto = produtoCreateSchema.parse({ descricao: 'Barra' });
  assert.equal(produto.ativo, true);
  assert.equal(produto.tipo_item, 'Revenda');
  assert.equal(produto.multiplo_venda, 1);
  assert.deepEqual(produto.unidades_secundarias, []);
  assert.deepEqual(produto.fatores_conversao, {});
});
