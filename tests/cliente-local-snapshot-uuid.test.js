import test from 'node:test';
import assert from 'node:assert/strict';
import { createClienteLocalBatchHttpApi } from '../src/api/clienteLocalBatchHttp.js';

const clienteId = '11111111-1111-4111-8111-111111111111';
const scope = { groupId: 'synthetic-group', actorId: 'synthetic-actor' };
const localId = 'abcdef12-3456-4789-8abc-123456789abc';

function snapshot(ids) {
  const data = ids.map(id => ({
    id, cliente_id: clienteId, group_id: scope.groupId, ativo: true, endereco_incompleto: false,
  }));
  const api = createClienteLocalBatchHttpApi({
    getScope: () => scope,
    request: async () => ({ version: 'a'.repeat(64), data }),
  });
  return api.snapshotLocais(clienteId);
}

for (const [variation, other] of [
  ['letter case', localId.toUpperCase()],
  ['surrounding spaces', ` ${localId} `],
]) {
  test(`snapshotLocais rejects duplicate UUIDs differing only in ${variation}`, async () => {
    assert.deepEqual((await snapshot([other])).data.map(row => row.id), [other]);
    await assert.rejects(snapshot([localId, other]), { message: 'CLIENTE_LOCAIS_SNAPSHOT_INVALID' });
  });
}

test('snapshotLocais preserves the order and spelling of distinct UUIDs', async () => {
  const ids = ['abcdef12-3456-4789-8abc-123456789abd', localId.toUpperCase()];
  const page = await snapshot(ids);
  assert.deepEqual(page.data.map(row => row.id), ids);
});
