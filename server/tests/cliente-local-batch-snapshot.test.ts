import assert from 'node:assert/strict';
import test from 'node:test';
import { AppError } from '../src/api/errors.ts';
import { InMemoryClienteLocalRepository } from '../src/repositories/inMemoryClienteLocalRepository.ts';
import { localBatchSnapshot } from '../src/services/clienteLocalBatch.ts';

const ctx = { groupId: 'synthetic-group', actorId: 'synthetic-actor', requestId: 'snapshot-test' };
const scope = { groupId: ctx.groupId, clienteId: 'synthetic-client' };

async function addRows(repo: InMemoryClienteLocalRepository, ativo: boolean, count: number) {
  const ids: string[] = [];
  for (let i = 1; i <= count; i++) {
    const row = await repo.create(scope, {
      nome: 'Local de teste', cep: '00000000', logradouro: ativo ? 'Rua A' : 'Rua B',
      numero: String(i), bairro: 'Teste', cidade: 'Teste', uf: 'SP', pais: 'BRASIL',
      ativo, origem: ativo ? 'ERP' : 'MIGRACAO',
      finalidades: [{ finalidade: 'ENTREGA', principal: false }],
    }, ctx.actorId);
    ids.push(row.id);
  }
  const page = await repo.listPage({ ...scope, ativo, limit: 200 });
  assert.equal(page.total, count);
  assert.equal(page.rows.length, Math.min(count, 200));
  return ids;
}

function incomplete(error: unknown) {
  return error instanceof AppError && error.statusCode === 409
    && error.code === 'CLIENTE_LOCAIS_SNAPSHOT_INCOMPLETE';
}

test('localBatchSnapshot rejects a page covering only 200 of 201 active rows', async () => {
  const repo = new InMemoryClienteLocalRepository();
  await addRows(repo, true, 201);
  await assert.rejects(localBatchSnapshot(repo, ctx, scope.clienteId), incomplete);
});

test('localBatchSnapshot rejects 200 of 201 inactive rows only when review is requested', async () => {
  const repo = new InMemoryClienteLocalRepository();
  const activeIds = await addRows(repo, true, 1);
  await addRows(repo, false, 201);
  const snapshot = await localBatchSnapshot(repo, ctx, scope.clienteId);
  assert.deepEqual(snapshot.rows.map(row => row.id), activeIds);
  await assert.rejects(localBatchSnapshot(repo, ctx, scope.clienteId, undefined, true), incomplete);
});

test('localBatchSnapshot accepts two complete pages of 200 and versions review separately', async () => {
  const repo = new InMemoryClienteLocalRepository();
  const activeIds = await addRows(repo, true, 200);
  const before = await localBatchSnapshot(repo, ctx, scope.clienteId, undefined, true);
  await addRows(repo, false, 200);
  const after = await localBatchSnapshot(repo, ctx, scope.clienteId, undefined, true);
  assert.deepEqual(after.rows.map(row => row.id).sort(), activeIds.sort());
  assert.match(after.version, /^[a-f0-9]{64}$/);
  assert.match(after.reviewVersion ?? '', /^[a-f0-9]{64}$/);
  assert.equal(after.version, before.version);
  assert.notEqual(after.reviewVersion, before.reviewVersion);
});
