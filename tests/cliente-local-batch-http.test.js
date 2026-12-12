import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttpApiClient } from '../src/api/httpApiClient.js';

const clienteId = '11111111-1111-4111-8111-111111111111';
const localId = '22222222-2222-4222-8222-222222222222';
const version = 'a'.repeat(64), reviewVersion = 'b'.repeat(64);
const scope = { groupId: 'synthetic-group', empresaId: undefined, actorId: 'synthetic-actor', token: 'synthetic-token' };
const row = { id: localId, cliente_id: clienteId, group_id: scope.groupId, ativo: true, endereco_incompleto: false };
const response = body => new Response(JSON.stringify(body), { status: 200 });
const payload = { version, review_version: reviewVersion, operations: [{ op: 'review', id: localId, data: {}, activate: false }] };

test('local snapshot and review sync use canonical routes, fixed scope and distinct tokens', async () => {
  const calls = [];
  const api = createHttpApiClient({ baseUrl: 'https://synthetic.invalid', getScope: () => scope,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return response(options.method === 'POST' ? { version, reviewVersion, batchAtomic: true, data: [row] }
        : { version, reviewVersion, data: [row] });
    } });
  const before = await api.clientes.snapshotLocais(clienteId, { includeReview: true });
  assert.equal(before.reviewVersion, reviewVersion);
  assert.match(calls[0].url, /\/locais\/snapshot\?include_review=true$/);
  const result = await api.clientes.syncLocais(clienteId, payload);
  assert.equal(result.batchAtomic, true);
  assert.match(calls[1].url, /\/locais\/sync$/);
  assert.equal(JSON.parse(calls[1].options.body).operations[0].id, localId);
  assert.equal(calls[1].options.headers['X-Group-Id'], scope.groupId);
});

test('local sync matches each update ID in order for two locations of the same client', async () => {
  const second = { ...row, id: '33333333-3333-4333-8333-333333333333' };
  const operations = [
    { op: 'update', id: localId, data: { nome: 'Local A' } },
    { op: 'update', id: second.id, data: { nome: 'Local B' } },
  ];
  const sync = data => {
    const api = createHttpApiClient({ baseUrl: 'https://synthetic.invalid', getScope: () => scope,
      fetchImpl: async (_url, options) => {
        assert.deepEqual(JSON.parse(options.body).operations.map(op => op.id), [localId, second.id]);
        return response({ version, batchAtomic: true, data });
      } });
    return api.clientes.syncLocais(clienteId, { version, operations });
  };
  assert.deepEqual((await sync([row, second])).data, [row, second]);
  await assert.rejects(sync([second, row]), { message: 'CLIENTE_LOCAIS_SYNC_INVALID' });
  await assert.rejects(sync([row, row]), { message: 'CLIENTE_LOCAIS_SYNC_INVALID' });
});

test('syncLocais rejeita duas criações com o mesmo UUID (e variante de maiúsculas); preserva criações distintas e update+purposes', async () => {
  const createdA = { ...row, id: '44444444-4444-4444-8444-444444444444' };
  const createdB = { ...row, id: '55555555-5555-4555-8555-555555555555' };
  const createOps = [
    { op: 'create', data: { nome: 'Novo A' } },
    { op: 'create', data: { nome: 'Novo B' } },
  ];
  const syncCreates = (data) => {
    const api = createHttpApiClient({
      baseUrl: 'https://synthetic.invalid',
      getScope: () => scope,
      fetchImpl: async () => response({ version, batchAtomic: true, data }),
    });
    return api.clientes.syncLocais(clienteId, { version, operations: createOps });
  };

  // Duas criações distintas — ok.
  assert.deepEqual((await syncCreates([createdA, createdB])).data, [createdA, createdB]);

  // Mesmo UUID nas duas linhas da resposta — inválido.
  await assert.rejects(syncCreates([createdA, createdA]), { message: 'CLIENTE_LOCAIS_SYNC_INVALID' });

  // Mesmo UUID só diferindo em maiúsculas — inválido.
  const upper = { ...createdA, id: createdA.id.toUpperCase() };
  await assert.rejects(syncCreates([createdA, upper]), { message: 'CLIENTE_LOCAIS_SYNC_INVALID' });

  // update + purposes no mesmo ID — ok (duas ops, duas linhas com o mesmo id).
  const purposeOps = [
    { op: 'update', id: localId, data: { nome: 'Local A' } },
    { op: 'purposes', id: localId, finalidades: ['ENTREGA'] },
  ];
  const api = createHttpApiClient({
    baseUrl: 'https://synthetic.invalid',
    getScope: () => scope,
    fetchImpl: async () => response({ version, batchAtomic: true, data: [row, row] }),
  });
  assert.deepEqual(
    (await api.clientes.syncLocais(clienteId, { version, operations: purposeOps })).data,
    [row, row],
  );
});

test('local snapshot/sync reject partial, cross-tenant, skipped and missing review version without fake success', async () => {
  for (const body of [{}, { version, data: [] }, { version, reviewVersion, data: [{ ...row, group_id: 'other' }] },
    { version, reviewVersion, data: [], partial: true }, { version, reviewVersion, data: [row, row] },
    { version, reviewVersion, data: [{ ...row, endereco_incompleto: undefined }] }]) {
    const api = createHttpApiClient({ baseUrl: 'https://synthetic.invalid', getScope: () => scope, fetchImpl: async () => response(body) });
    await assert.rejects(api.clientes.snapshotLocais(clienteId, { includeReview: true }), /SNAPSHOT_INVALID/);
  }
  for (const body of [{ skipped: true }, { version, reviewVersion, batchAtomic: true, data: [] },
    { version, reviewVersion, batchAtomic: true, data: [{ ...row, cliente_id: 'other' }] }]) {
    const api = createHttpApiClient({ baseUrl: 'https://synthetic.invalid', getScope: () => scope, fetchImpl: async () => response(body) });
    await assert.rejects(api.clientes.syncLocais(clienteId, payload), /SYNC_INVALID/);
    await assert.rejects(api.clientes.syncLocais(clienteId, { ...payload, review_version: undefined }), /REVIEW_VERSION_REQUIRED/);
  }
});

test('old local snapshot and save response cannot be accepted after actor/session/group/company changes', async () => {
  for (const method of ['snapshotLocais', 'syncLocais']) for (const key of ['actorId', 'token', 'groupId', 'empresaId']) {
    let current = { ...scope }, reply;
    const api = createHttpApiClient({ baseUrl: 'https://synthetic.invalid', getScope: () => current,
      fetchImpl: () => new Promise(resolve => { reply = resolve; }) });
    const pending = method === 'snapshotLocais' ? api.clientes.snapshotLocais(clienteId) : api.clientes.syncLocais(clienteId, payload);
    current = { ...scope, [key]: 'other' };
    reply(response({ version, reviewVersion, batchAtomic: true, data: [row] }));
    await assert.rejects(pending, { code: 'CONTEXT_CHANGED' });
  }
});
