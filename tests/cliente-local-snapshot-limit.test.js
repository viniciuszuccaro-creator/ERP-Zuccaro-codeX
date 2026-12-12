import test from 'node:test';
import assert from 'node:assert/strict';
import { createClienteLocalBatchHttpApi } from '../src/api/clienteLocalBatchHttp.js';

const clienteId = '11111111-1111-4111-8111-111111111111';
const scope = { groupId: 'synthetic-group', actorId: 'synthetic-actor' };
const version = 'a'.repeat(64);
const rows = Array.from({ length: 201 }, (_, i) => ({
  id: `22222222-2222-4222-8222-${String(i + 1).padStart(12, '0')}`,
  cliente_id: clienteId,
  group_id: scope.groupId,
  ativo: true,
  endereco_incompleto: false,
}));

function snapshot(count) {
  const api = createClienteLocalBatchHttpApi({
    getScope: () => scope,
    request: async () => ({ version, data: rows.slice(0, count).map(row => ({ ...row })) }),
  });
  return api.snapshotLocais(clienteId);
}

test('snapshotLocais returns all 200 active locations at the limit', async () => {
  assert.deepEqual(await snapshot(200), { version, data: rows.slice(0, 200) });
});

test('snapshotLocais rejects 201 active locations without truncating', async () => {
  await assert.rejects(snapshot(201), { message: 'CLIENTE_LOCAIS_SNAPSHOT_INVALID' });
});
