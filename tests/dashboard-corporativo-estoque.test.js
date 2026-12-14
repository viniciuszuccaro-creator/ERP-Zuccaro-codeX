import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../src/pages/DashboardCorporativo.jsx', import.meta.url), 'utf8');
const expression = source.match(/const estoqueCompleto = ([^;]+);/)?.[1];
assert.ok(expression, 'A completude deve ser verificada antes de exibir totais');
const complete = new Function('produtos', 'carregandoProdutos', 'erroProdutos', 'isHttpBackendMode', `return ${expression};`);

test('Estoque corporativo omite totais quando a consulta chega ao limite', () => {
  assert.equal(complete(Array(9998), false, false), true);
  assert.equal(complete(Array(9999), false, false), false);
  assert.equal(complete(Array(10000), false, false), false);
  assert.equal(complete([], true, false), false);
  assert.equal(complete([], false, true), false);
  assert.equal(complete([], false, false), true);
  assert.equal(complete([], false, false, true), false);
  assert.equal(complete(Array(9998), false, false, true), false);
  assert.equal((source.match(/estoqueCompleto \?/g) ?? []).length, 4);
});
