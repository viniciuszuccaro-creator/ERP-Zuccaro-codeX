import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeCatalogFilters, resolveSiteCpaAvailableStock, resolveSiteCpaCatalog,
} from '../base44/functions/_lib/security/siteCpaCatalogRead/entry.ts';

test('catálogo aplica busca pública e limite do site antes da paginação', async () => {
  const scope = { groupId: 'grupo-cpa', empresaId: 'cpa-aco', scopeType: 'empresa' };
  const base = { group_id: scope.groupId, empresa_id: scope.empresaId, exibir_no_site: true };
  const products = [
    { ...base, id: 'p1', codigo: 'ACO-10', descricao: 'Vergalhão de aço' },
    { ...base, id: 'p2', codigo: 'ACO-20', descricao: 'Chapa de aço' },
    { ...base, id: 'p3', codigo: 'FER-30', descricao: 'Ferro', observacoes: 'aço' },
    { ...base, id: 'p4', empresa_id: 'outra', descricao: 'Aço sem vínculo' },
    { ...base, id: 'p5', exibir_no_site: false, descricao: 'Aço interno' },
  ];
  const entities = Object.fromEntries(['Produto', 'CatalogoWeb', 'GrupoProduto', 'UnidadeMedida'].map(name => [
    name, { filter: async () => name === 'Produto' ? products : [] },
  ]));
  entities.AuditLog = { create: async () => ({ id: 'audit' }) };
  const list = (data) => resolveSiteCpaCatalog({ base44: { asServiceRole: { entities } }, payload: { data }, scope });
  const first = await list({ q: ' ACO ', limit: 1 });
  const second = await list({ q: 'aço', limit: 1, page: 2 });
  assert.deepEqual(first.scope, { groupId: scope.groupId, empresaId: scope.empresaId });
  assert.deepEqual(first.items.map(item => item.erpProductId), ['p1']);
  assert.deepEqual(second.items.map(item => item.erpProductId), ['p2']);
  assert.equal(first.pagination.hasMore, true);
  assert.equal(second.pagination.hasMore, false);
  assert.equal((await list({ q: 'aç.' })).items.length, 0);
});

test('limite legado permanece limitado e dados inválidos não viram estoque', () => {
  assert.equal(normalizeCatalogFilters({ data: { limit: 200 } }).pageSize, 100);
  assert.equal(normalizeCatalogFilters({ data: { pageSize: 20, limit: 200 } }).pageSize, 20);
  assert.throws(() => normalizeCatalogFilters({ data: { q: {} } }), { status: 400 });
  assert.throws(() => normalizeCatalogFilters({ data: { q: 'x'.repeat(121) } }), { status: 400 });
  assert.equal(resolveSiteCpaAvailableStock({ estoque_atual: true }), null);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_disponivel: '   ' }), null);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_atual: 12, estoque_reservado: ' ' }), null);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_atual: 12, quantidade_reservada: false }), null);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_atual: true, estoque_disponivel: 12 }), null);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_atual: 12, estoque_disponivel: 'erro' }), null);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_disponivel: '12' }), 12);
  assert.equal(resolveSiteCpaAvailableStock({ estoque_atual: '12', estoque_reservado: '3' }), 9);
});
