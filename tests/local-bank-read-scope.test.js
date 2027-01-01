import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLocalEntityReadApi } from '../src/api/localEntityReadApi.js';

test('eventos bancários locais são reavaliados na entrega e removidos ao sair', () => {
  const listeners = new Map();
  let empresa = 'empresa-a';
  const api = createLocalEntityReadApi('CaixaMovimento', {
    scopeEvents: true,
    listeners,
    loadDb: () => ({}),
    applyReadScope: (_db, _entity, records) => records.filter(row => row.empresa_id === empresa),
  });
  const recebidos = [];
  const unsubscribe = api.subscribe(event => recebidos.push(event.data.id));
  const emit = (id, empresa_id) => {
    for (const listener of listeners.get('CaixaMovimento')) {
      listener({ type: 'update', data: { id, empresa_id } });
    }
  };
  emit('a1', 'empresa-a');
  emit('b1', 'empresa-b');
  empresa = 'empresa-b';
  emit('a2', 'empresa-a');
  emit('b2', 'empresa-b');
  unsubscribe();
  emit('b3', 'empresa-b');
  assert.deepEqual(recebidos, ['a1', 'b2']);
});

test('o adaptador local aplica a mesma restrição de leitura bancária ao get e à lista', () => {
  const source = readFileSync('src/api/localBase44Client.js', 'utf8');
  assert.match(source, /applyReadScope: applyLocalEntityReadScope/);
  assert.match(source, /scopeEvents: Boolean\(bankEntityReadSection\(entityName\)\)/);
  assert.match(source, /evaluateMfaScopeAccess\(scope, \{ user, groups, companies \}\)/);
  assert.match(source, /action: 'visualizar'[\s\S]*?action: 'dados-sensiveis.visualizar'/);
  assert.match(source, /companyIds\.has\(record\.empresa_id\)/);
});
