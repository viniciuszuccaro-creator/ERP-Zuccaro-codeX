test('DAM reconcilia somente reserva vencida no tenant e rollbacka auditoria', async (t) => {
  const { repo, service, audit, ctx } = harness();
  const produto = await service.create(ctx, { descricao: 'Reserva vencida sintetica' });
  const data = mediaFixture(produto.id);
  const scope = { groupId: GROUP, empresaId: EMPRESA };
  const expiresAt = new Date(Date.now() + 10_000).toISOString();
  const pending = await repo.reserveMidia(scope, produto.id, data, {
    id: randomUUID(), actorId: ACTOR, requestId: ctx.requestId, expiresAt,
  });
  assert.ok(pending);
  await assert.rejects(service.rejectExpiredMidia(ctx, produto.id, pending.id),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_RESERVATION_NOT_FOUND');
  await assert.rejects(service.rejectExpiredMidia({ ...ctx, empresaId: randomUUID() }, produto.id, pending.id),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH');
  t.mock.method(Date, 'now', () => Date.parse(expiresAt) + 1);
  const denied = harness(['visualizar', 'criar']);
  await assert.rejects(denied.service.rejectExpiredMidia(denied.ctx, produto.id, pending.id),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  const originalAppend = audit.append.bind(audit);
  audit.append = async (...args) => {
    if (args[0].entity === 'ProdutoMidia') throw new Error('SYNTHETIC_AUDIT_FAILURE');
    return originalAppend(...args);
  };
  await assert.rejects(service.rejectExpiredMidia(ctx, produto.id, pending.id), /SYNTHETIC_AUDIT_FAILURE/);
  assert.equal((await repo.getReservedMidia(scope, produto.id, pending.id, pending.upload_attempt_id!, ACTOR))?.status,
    'PENDENTE_UPLOAD');
  audit.append = originalAppend;
  assert.deepEqual(await service.rejectExpiredMidia(ctx, produto.id, pending.id),
    { mediaId: pending.id, status: 'REJEITADO' });
  assert.deepEqual(await service.listMidias(ctx, produto.id), []);
  await assert.rejects(repo.reserveMidia(scope, produto.id, data, {
    id: randomUUID(), actorId: ACTOR, requestId: ctx.requestId,
    expiresAt: new Date(Date.now() + 10_000).toISOString(),
  }), /unique constraint/);
  await assert.rejects(service.rejectExpiredMidia(ctx, produto.id, pending.id),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_RESERVATION_NOT_FOUND');
  const logs = await audit.listByEntity('ProdutoMidia', pending.id);
  assert.equal(logs.length, 1);
  assert.equal(logs[0]?.action, 'change_status');
  assert.equal(JSON.stringify(logs).includes(data.storage_key), false);
  assert.equal(JSON.stringify(logs).includes(data.sha256), false);
});

test('DAM reconcilia lote limitado por empresa com auditoria, rollback e retomada', async (t) => {
  const { repo, service, audit, ctx, tenant } = harness();
  const scope = { groupId: GROUP, empresaId: EMPRESA };
  const produto = await service.create(ctx, { descricao: 'Lote DAM sintetico' });
  const now = Date.now();
  const reserve = async (empresaId: string, produtoId: string, delay: number) => {
    const ownScope = { groupId: GROUP, empresaId };
    const data = { ...mediaFixture(produtoId),
      storage_key: mediaFixture(produtoId).storage_key.replace(`/companies/${EMPRESA}/`, `/companies/${empresaId}/`) };
    const row = await repo.reserveMidia(ownScope, produtoId, data, {
      id: randomUUID(), actorId: ACTOR, requestId: ctx.requestId,
      expiresAt: new Date(now + delay).toISOString(),
    });
    assert.ok(row);
    return row;
  };
  const first = await reserve(EMPRESA, produto.id, 1000);
  const second = await reserve(EMPRESA, produto.id, 2000);
  const fresh = await reserve(EMPRESA, produto.id, 60_000);
  const otherEmpresa = randomUUID();
  tenant.link(otherEmpresa, GROUP);
  const otherCtx = { ...ctx, empresaId: otherEmpresa };
  const otherProduct = await service.create(otherCtx, { descricao: 'Outro tenant sintetico' });
  const foreign = await reserve(otherEmpresa, otherProduct.id, 1000);
  t.mock.method(Date, 'now', () => now + 3000);
  await assert.rejects(service.reconcileExpiredMidias({ ...ctx, empresaId: undefined }),
    (error: unknown) => (error as { code?: string }).code === 'EMPRESA_ID_REQUIRED');
  await assert.rejects(service.reconcileExpiredMidias(ctx, 101),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR');
  const denied = harness(['visualizar', 'criar']);
  await assert.rejects(denied.service.reconcileExpiredMidias(denied.ctx),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  assert.deepEqual(await service.reconcileExpiredMidias(ctx, 1), { inspected: 1, rejected: 1, raced: 0 });
  assert.equal((await repo.getReservedMidia(scope, produto.id, second.id, second.upload_attempt_id!, ACTOR))?.status, 'PENDENTE_UPLOAD');
  const append = audit.append.bind(audit);
  audit.append = async (...args) => {
    if (args[0].entity === 'ProdutoMidia') throw new Error('SYNTHETIC_AUDIT_FAILURE');
    return append(...args);
  };
  await assert.rejects(service.reconcileExpiredMidias(ctx), /SYNTHETIC_AUDIT_FAILURE/);
  assert.equal((await repo.getReservedMidia(scope, produto.id, second.id, second.upload_attempt_id!, ACTOR))?.status, 'PENDENTE_UPLOAD');
  audit.append = append;
  assert.deepEqual(await service.reconcileExpiredMidias(ctx), { inspected: 1, rejected: 1, raced: 0 });
  assert.deepEqual(await service.reconcileExpiredMidias(ctx), { inspected: 0, rejected: 0, raced: 0 });
  assert.equal((await repo.getReservedMidia(scope, produto.id, fresh.id, fresh.upload_attempt_id!, ACTOR))?.status, 'PENDENTE_UPLOAD');
  assert.equal((await repo.getReservedMidia({ groupId: GROUP, empresaId: otherEmpresa }, otherProduct.id, foreign.id, foreign.upload_attempt_id!, ACTOR))?.status, 'PENDENTE_UPLOAD');
  const logs = await audit.listByEntity('ProdutoMidia', first.id);
  assert.equal(logs.length, 1);
  assert.equal(JSON.stringify(logs).includes(first.storage_key), false);
});

test('DAM lote contabiliza corrida sem repetir rejeicao nem ocultar outras falhas', async (t) => {
  const { repo, service, audit, ctx } = harness();
  const produto = await service.create(ctx, { descricao: 'Corrida sintetica' });
  const expiresAt = Date.now() + 1000;
  const row = await repo.reserveMidia({ groupId: GROUP, empresaId: EMPRESA }, produto.id, mediaFixture(produto.id), {
    id: randomUUID(), actorId: ACTOR, requestId: ctx.requestId, expiresAt: new Date(expiresAt).toISOString(),
  });
  assert.ok(row);
  t.mock.method(Date, 'now', () => expiresAt + 1);
  const originalList = repo.listExpiredReservedMidias.bind(repo);
  t.mock.method(repo, 'listExpiredReservedMidias', async (scope, limit, executor) => {
    const candidates = await originalList(scope, limit, executor);
    await service.rejectExpiredMidia(ctx, produto.id, row.id);
    return candidates;
  });
  assert.deepEqual(await service.reconcileExpiredMidias(ctx), { inspected: 1, rejected: 0, raced: 1 });
  assert.equal((await audit.listByEntity('ProdutoMidia', row.id)).length, 1);
});




function mediaFixture(produtoId: string) {
  return {
    storage_key: `groups/${GROUP}/companies/${EMPRESA}/products/${produtoId}/images/${randomUUID()}-synthetic.png`,
    categoria: 'IMAGEM', nome_arquivo: 'synthetic.png', mime_type: 'image/png',
    tamanho_bytes: 8, sha256: 'b'.repeat(64), versao: 1,
  };
}

function verifiedStorage(override: Partial<{ sha256: string; version: number }> = {}) {
  let calls = 0;
  const storage: StoragePort = {
    createSignedUploadUrl: async () => { throw new Error('UNUSED'); },
    confirmUpload: async (request) => {
      calls += 1;
      return {
        storageKey: request.storageKey, fileName: request.fileName, mimeType: request.mimeType,
        sizeBytes: request.sizeBytes, sha256: override.sha256 ?? request.sha256,
        version: override.version ?? 1,
      };
    },
    createSignedDownloadUrl: async () => { throw new Error('UNUSED'); },
  };
  return { storage, calls: () => calls };
}
function reservableStorage(options: { badChecksum?: boolean; failSigning?: boolean } = {}) {
  let signCalls = 0;
  let confirmCalls = 0;
  const storage: StoragePort = {
    createSignedUploadUrl: async () => {
      signCalls += 1;
      if (options.failSigning) throw new Error('SYNTHETIC_SIGN_FAILURE');
      return {
        url: 'https://public.example.test/storage/v1/object/upload/sign/private/synthetic?token=synthetic',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        requiredHeaders: { 'content-type': 'image/png' },
      };
    },
    confirmUpload: async (request) => {
      confirmCalls += 1;
      return {
        storageKey: request.storageKey, fileName: request.fileName, mimeType: request.mimeType,
        sizeBytes: request.sizeBytes, sha256: options.badChecksum ? 'c'.repeat(64) : request.sha256,
        version: request.version ?? 1,
      };
    },
    createSignedDownloadUrl: async () => { throw new Error('UNUSED'); },
  };
  return { storage, signCalls: () => signCalls, confirmCalls: () => confirmCalls };
}

test('DAM versiona reservas por produto e ignora versao escolhida pelo cliente', async () => {
  const fake = reservableStorage();
  const { service, ctx, repo } = harness(undefined, fake.storage);
  const produto = await service.create(ctx, { descricao: 'Versoes sinteticas' });
  const first = await service.reserveMidia(ctx, produto.id, { ...mediaFixture(produto.id), versao: 99 });
  await service.confirmMidia(ctx, produto.id, first.mediaId, first.attemptId);
  const second = await service.reserveMidia(ctx, produto.id, { ...mediaFixture(produto.id), versao: 1 });
  await service.confirmMidia(ctx, produto.id, second.mediaId, second.attemptId);
  const listed = await service.listMidias(ctx, produto.id);
  assert.deepEqual(listed.map((row) => row.versao).sort(), [1, 2]);
  assert.equal(await repo.nextMidiaVersion({ groupId: GROUP, empresaId: EMPRESA }, produto.id), 3);
});
test('DAM reserva e confirma com auditoria sanitizada e confirmacao unica', async () => {
  const fake = reservableStorage();
  const { service, audit, ctx, repo: harnessRepo } = harness(undefined, fake.storage);
  const produto = await service.create(ctx, { descricao: 'Reserva sintetica' });
  const data = mediaFixture(produto.id);
  const signed = await service.reserveMidia(ctx, produto.id, data);
  assert.equal(fake.signCalls(), 1);
  assert.match(signed.url, /synthetic/);
  assert.deepEqual(await service.listMidias(ctx, produto.id), []);
  const pendingLogs = await audit.listByEntity('ProdutoMidia', signed.mediaId);
  assert.equal(pendingLogs[0]?.action, 'create');
  assert.equal(JSON.stringify(pendingLogs).includes(data.storage_key), false);
  assert.equal(JSON.stringify(pendingLogs).includes(signed.url), false);
  await assert.rejects(service.confirmMidia({ ...ctx, actorId: randomUUID() }, produto.id, signed.mediaId, signed.attemptId),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  const otherActor = randomUUID();
  const tenant = new InMemoryTenantGuard(); tenant.link(EMPRESA, GROUP);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ actorId: otherActor, groupId: GROUP, permissions: { Cadastros: { produto: ['editar'] } } });
  const authorizedOther = new ProdutoService(
    harnessRepo, audit, tenant, new InMemoryProdutoRelationGuard(), rbac, fake.storage,
  );
  await assert.rejects(authorizedOther.confirmMidia(
    { ...ctx, actorId: otherActor }, produto.id, signed.mediaId, signed.attemptId,
  ), (error: unknown) => (error as { code?: string }).code === 'MEDIA_RESERVATION_NOT_FOUND');
  assert.equal(fake.confirmCalls(), 0);
  const confirmed = await service.confirmMidia(ctx, produto.id, signed.mediaId, signed.attemptId);
  assert.equal(confirmed.status, 'QUARENTENA');
  assert.equal(fake.confirmCalls(), 1);
  assert.equal((await service.listMidias(ctx, produto.id))[0]?.id, signed.mediaId);
  assert.deepEqual((await audit.listByEntity('ProdutoMidia', signed.mediaId)).map((entry) => entry.action), ['create', 'change_status']);
  await assert.rejects(service.confirmMidia(ctx, produto.id, signed.mediaId, signed.attemptId),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_RESERVATION_NOT_FOUND');
  assert.equal(fake.confirmCalls(), 1);
});

test('DAM reserva bloqueia payload, tenant, RBAC, duplicidade e adapter ausente', async () => {
  const fake = reservableStorage();
  const denied = harness(['visualizar', 'criar'], fake.storage);
  const produto = await denied.service.create(denied.ctx, { descricao: 'Reserva negada' });
  const data = mediaFixture(produto.id);
  await assert.rejects(denied.service.reserveMidia(denied.ctx, produto.id, data),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  const allowed = harness(undefined, fake.storage);
  const own = await allowed.service.create(allowed.ctx, { descricao: 'Reserva valida' });
  const ownData = mediaFixture(own.id);
  await assert.rejects(allowed.service.reserveMidia(allowed.ctx, own.id, { ...ownData, groupId: GROUP }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR');
  await assert.rejects(allowed.service.reserveMidia({ ...allowed.ctx, empresaId: ACTOR }, own.id, ownData),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH');
  await assert.rejects(allowed.service.reserveMidia(allowed.ctx, own.id, {
    ...ownData, storage_key: ownData.storage_key.replace('/images/', '/videos/'),
  }), (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR');
  const signed = await allowed.service.reserveMidia(allowed.ctx, own.id, ownData);
  await assert.rejects(allowed.service.reserveMidia(allowed.ctx, own.id, ownData),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_RESERVATION_CONFLICT');
  await assert.rejects(allowed.service.confirmMidia({ ...allowed.ctx, empresaId: ACTOR }, own.id, signed.mediaId, signed.attemptId),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH');
  await assert.rejects(allowed.service.confirmMidia(allowed.ctx, own.id, signed.mediaId, randomUUID()),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_RESERVATION_NOT_FOUND');
  const unconfigured = harness();
  const noStorage = await unconfigured.service.create(unconfigured.ctx, { descricao: 'Storage nao configurado' });
  await assert.rejects(unconfigured.service.reserveMidia(unconfigured.ctx, noStorage.id, mediaFixture(noStorage.id)),
    (error: unknown) => (error as { code?: string }).code === 'STORAGE_ADAPTER_NOT_CONFIGURED');
  const signingFailure = reservableStorage({ failSigning: true });
  const pending = harness(undefined, signingFailure.storage);
  const pendingProduct = await pending.service.create(pending.ctx, { descricao: 'Assinatura falhou' });
  const pendingData = mediaFixture(pendingProduct.id);
  await assert.rejects(pending.service.reserveMidia(pending.ctx, pendingProduct.id, pendingData), /SYNTHETIC_SIGN_FAILURE/);
  await assert.rejects(pending.service.reserveMidia(pending.ctx, pendingProduct.id, pendingData), /SYNTHETIC_SIGN_FAILURE/);
  assert.deepEqual(await pending.service.listMidias(pending.ctx, pendingProduct.id), []);
});

test('DAM reserva e confirmacao rollbackam auditoria e verificacao divergente', async () => {
  const fake = reservableStorage();
  const { service, audit, ctx } = harness(undefined, fake.storage);
  const produto = await service.create(ctx, { descricao: 'Rollback reserva' });
  const data = mediaFixture(produto.id);
  const original = audit.append.bind(audit);
  audit.append = async (...args) => {
    if (args[0].entity === 'ProdutoMidia') throw new Error('SYNTHETIC_AUDIT_FAILURE');
    return original(...args);
  };
  await assert.rejects(service.reserveMidia(ctx, produto.id, data), /SYNTHETIC_AUDIT_FAILURE/);
  assert.equal(fake.signCalls(), 0);
  audit.append = original;
  const signed = await service.reserveMidia(ctx, produto.id, data);
  audit.append = async () => { throw new Error('SYNTHETIC_AUDIT_FAILURE'); };
  await assert.rejects(service.confirmMidia(ctx, produto.id, signed.mediaId, signed.attemptId), /SYNTHETIC_AUDIT_FAILURE/);
  audit.append = original;
  const confirmed = await service.confirmMidia(ctx, produto.id, signed.mediaId, signed.attemptId);
  assert.equal(confirmed.status, 'QUARENTENA');
  const bad = reservableStorage({ badChecksum: true });
  const other = harness(undefined, bad.storage);
  const target = await other.service.create(other.ctx, { descricao: 'Checksum divergente' });
  const reserved = await other.service.reserveMidia(other.ctx, target.id, mediaFixture(target.id));
  await assert.rejects(other.service.confirmMidia(other.ctx, target.id, reserved.mediaId, reserved.attemptId),
    (error: unknown) => (error as { code?: string }).code === 'STORAGE_METADATA_MISMATCH');
  assert.deepEqual(await other.service.listMidias(other.ctx, target.id), []);
});

test('DAM Produto confirma Storage, registra quarentena e audita sem chave ou checksum', async () => {
  const fake = verifiedStorage();
  const { service, audit, ctx } = harness(undefined, fake.storage);
  const produto = await service.create(ctx, { descricao: 'Midia sintetica' });
  const data = mediaFixture(produto.id);
  const row = await service.registerMidia(ctx, produto.id, data);
  assert.equal(row.status, 'QUARENTENA');
  assert.equal(row.principal, false);
  assert.equal(fake.calls(), 1);
  assert.deepEqual((await service.listMidias(ctx, produto.id)).map((item) => item.id), [row.id]);
  const logs = await audit.listByEntity('ProdutoMidia', row.id);
  assert.equal(logs[0]?.action, 'create');
  assert.equal(JSON.stringify(logs).includes(data.storage_key), false);
  assert.equal(JSON.stringify(logs).includes(data.sha256), false);
  const inactive = await service.deactivateMidia(ctx, produto.id, row.id);
  assert.equal(inactive.status, 'INATIVO');
  assert.deepEqual(await service.listMidias(ctx, produto.id), []);
  assert.deepEqual((await audit.listByEntity('ProdutoMidia', row.id)).map((entry) => entry.action), ['create', 'soft_delete']);
});

test('DAM listagem exige empresa e nao revela midia de outra empresa do grupo', async () => {
  const fake = verifiedStorage();
  const { service, ctx, tenant } = harness(undefined, fake.storage);
  const produto = await service.create(ctx, { descricao: 'Midia isolada' });
  const row = await service.registerMidia(ctx, produto.id, mediaFixture(produto.id));
  assert.equal((await service.listMidias(ctx, produto.id))[0]?.id, row.id);
  await assert.rejects(service.listMidias({ ...ctx, empresaId: undefined }, produto.id),
    (error: unknown) => (error as { code?: string }).code === 'EMPRESA_ID_REQUIRED');
  await assert.rejects(service.listMidias({ ...ctx, actorId: undefined }, produto.id),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  const outraEmpresa = randomUUID();
  tenant.link(outraEmpresa, GROUP);
  await assert.rejects(service.listMidias({ ...ctx, empresaId: outraEmpresa }, produto.id),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_NOT_FOUND');
});

test('DAM Produto nega RBAC, tenant, payload e confirmacao divergente antes de persistir', async () => {
  const fake = verifiedStorage();
  const denied = harness(['visualizar', 'criar'], fake.storage);
  const produto = await denied.service.create(denied.ctx, { descricao: 'Midia negada' });
  const data = mediaFixture(produto.id);
  await assert.rejects(denied.service.registerMidia(denied.ctx, produto.id, data),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  assert.equal(fake.calls(), 0);
  const allowed = harness(undefined, fake.storage);
  const owner = await allowed.service.create(allowed.ctx, { descricao: 'Midia valida' });
  const ownData = mediaFixture(owner.id);
  await assert.rejects(allowed.service.registerMidia(allowed.ctx, owner.id, { ...ownData, groupId: GROUP }),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR');
  await assert.rejects(allowed.service.registerMidia({ ...allowed.ctx, empresaId: ACTOR }, owner.id, ownData),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH');
  await assert.rejects(allowed.service.registerMidia(allowed.ctx, owner.id, {
    ...ownData, storage_key: ownData.storage_key.replace('/images/', '/videos/'),
  }), (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR');
  await assert.rejects(allowed.service.registerMidia(allowed.ctx, owner.id, {
    ...ownData, categoria: 'CAD', storage_key: ownData.storage_key.replace('/images/', '/cad/'),
  }), (error: unknown) => (error as { code?: string }).code === 'MEDIA_CATEGORY_NOT_CONFIGURED');
  await assert.rejects(allowed.service.registerMidia(allowed.ctx, produto.id, data),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_NOT_FOUND');
  assert.equal(fake.calls(), 0);
  const mismatch = verifiedStorage({ sha256: 'c'.repeat(64) });
  const mismatched = harness(undefined, mismatch.storage);
  const target = await mismatched.service.create(mismatched.ctx, { descricao: 'Checksum divergente' });
  await assert.rejects(mismatched.service.registerMidia(mismatched.ctx, target.id, mediaFixture(target.id)),
    (error: unknown) => (error as { code?: string }).code === 'STORAGE_METADATA_MISMATCH');
  assert.deepEqual(await mismatched.service.listMidias(mismatched.ctx, target.id), []);
});

test('DAM Produto rollbacka registro e inativacao se auditoria falhar', async () => {
  const fake = verifiedStorage();
  const { service, audit, ctx } = harness(undefined, fake.storage);
  const produto = await service.create(ctx, { descricao: 'Rollback de midia' });
  const original = audit.append.bind(audit);
  audit.append = async (...args) => {
    if (args[0].entity === 'ProdutoMidia') throw new Error('SYNTHETIC_AUDIT_FAILURE');
    return original(...args);
  };
  await assert.rejects(service.registerMidia(ctx, produto.id, mediaFixture(produto.id)), /SYNTHETIC_AUDIT_FAILURE/);
  assert.deepEqual(await service.listMidias(ctx, produto.id), []);
  audit.append = original;
  const row = await service.registerMidia(ctx, produto.id, mediaFixture(produto.id));
  audit.append = async () => { throw new Error('SYNTHETIC_AUDIT_FAILURE'); };
  await assert.rejects(service.deactivateMidia(ctx, produto.id, row.id), /SYNTHETIC_AUDIT_FAILURE/);
  assert.equal((await service.listMidias(ctx, produto.id))[0]?.id, row.id);
});
import assert from 'node:assert/strict';
import test from 'node:test';
import { InMemoryAuditRepository } from '../src/audit/auditRepository.ts';
import { InMemoryProdutoRelationGuard } from '../src/db/produtoRelationGuard.ts';
import { InMemoryRbacGuard } from '../src/db/rbacGuard.ts';
import { createHash, randomUUID } from 'node:crypto';
import type { MalwareScanPort, StoragePort } from '../src/services/storagePort.ts';
import { InMemoryTenantGuard } from '../src/db/tenantGuard.ts';
import { createInMemoryProdutoRepo } from '../src/repositories/inMemoryProdutoRepository.ts';
import {
  produtoEquivalenteCreateSchema,
  produtoEquivalenteUpdateSchema,
  produtoVarianteCreateSchema,
  produtoVarianteUpdateSchema,
} from '../src/repositories/produtoTypes.ts';
import { SupabaseStorageAdapter } from '../src/services/supabaseStorageAdapter.ts';
import { ProdutoService } from '../src/services/produtoService.ts';
import { assertProdutoMediaContract, assertProdutoRelationsContract } from './produto-relacoes-contract.ts';

const GROUP = '11111111-1111-4111-8111-111111111111';
const EMPRESA = '22222222-2222-4222-8222-222222222222';
const ACTOR = '33333333-3333-4333-8333-333333333333';

function harness(actions = ['visualizar', 'criar', 'editar', 'inativar', 'aprovar-conteudo', 'publicar'], storage?: StoragePort, scanner?: MalwareScanPort) {
  const repo = createInMemoryProdutoRepo();
  const tenant = new InMemoryTenantGuard();
  tenant.link(EMPRESA, GROUP);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ actorId: ACTOR, groupId: GROUP, permissions: { Cadastros: { produto: actions } } });
  const audit = new InMemoryAuditRepository();
  const service = new ProdutoService(repo, audit, tenant, new InMemoryProdutoRelationGuard(), rbac, storage, scanner);
  const ctx = { requestId: 'pim-test', actorId: ACTOR, groupId: GROUP, empresaId: EMPRESA };
  return { repo, audit, service, ctx, tenant };
}

test('DAM scan persiste evidencia limpa e infectada sem liberar quarentena', async () => {
  let verdict: 'CLEAN' | 'INFECTED' = 'CLEAN';
  const scanner: MalwareScanPort = { scan: async (request) => ({
    ...request, version: request.version ?? 1, verdict, scanner: 'synthetic-scanner', scannedAt: new Date().toISOString(),
  }) };
  const { service, repo, audit, ctx } = harness(undefined, reservableStorage().storage, scanner);
  const product = await service.create(ctx, { descricao: 'Scan sintetico' });
  const reservation = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, reservation.mediaId, reservation.attemptId);
  const clean = await service.scanMidia(ctx, product.id, reservation.mediaId);
  assert.equal(clean.status, 'QUARENTENA');
  assert.equal(clean.scan_verdict, 'CLEAN');
  verdict = 'INFECTED';
  const infected = await service.scanMidia(ctx, product.id, reservation.mediaId);
  assert.equal(infected.status, 'QUARENTENA');
  assert.equal(infected.scan_verdict, 'INFECTED');
  const row = await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, reservation.mediaId);
  assert.equal(row?.scan_sha256, row?.sha256);
  assert.equal(row?.scan_scanner, 'synthetic-scanner');
  const logs = await audit.listByEntity('ProdutoMidia', reservation.mediaId);
  assert.equal(logs.filter((entry) => entry.action === 'update').length, 2);
  assert.equal(JSON.stringify(logs).includes(row!.storage_key), false);
  assert.equal(JSON.stringify(logs).includes(row!.sha256), false);
});

test('DAM scan falha fechado em RBAC, tenant, scanner ausente, resultado adulterado e auditoria', async () => {
  let scannerResult: 'VALID' | 'INVALID' | 'STALE' = 'VALID';
  const scanner: MalwareScanPort = { scan: async (request) => ({
    ...request, version: request.version ?? 1, verdict: 'CLEAN', scanner: 'synthetic-scanner',
    scannedAt: new Date(Date.now() - (scannerResult === 'STALE' ? 10 * 60_000 : 0)).toISOString(),
    sha256: scannerResult === 'INVALID' ? '0'.repeat(64) : request.sha256,
  }) };
  const storage = reservableStorage().storage;
  const { service, repo, audit, ctx } = harness(undefined, storage, scanner);
  const product = await service.create(ctx, { descricao: 'Rollback scan sintetico' });
  const reservation = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, reservation.mediaId, reservation.attemptId);
  const denied = harness(['visualizar', 'criar', 'editar'], storage, scanner);
  await assert.rejects(denied.service.scanMidia(denied.ctx, product.id, reservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  await assert.rejects(service.scanMidia({ ...ctx, empresaId: randomUUID() }, product.id, reservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH');
  const noScanner = harness(undefined, storage);
  await assert.rejects(noScanner.service.scanMidia(noScanner.ctx, product.id, reservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'MALWARE_SCANNER_NOT_CONFIGURED');
  scannerResult = 'INVALID';
  await assert.rejects(service.scanMidia(ctx, product.id, reservation.mediaId), /MALWARE_SCAN_NOT_CLEAN/);
  assert.equal((await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, reservation.mediaId))?.scan_verdict, undefined);
  scannerResult = 'STALE';
  await assert.rejects(service.scanMidia(ctx, product.id, reservation.mediaId), /MALWARE_SCAN_NOT_CLEAN/);
  assert.equal((await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, reservation.mediaId))?.scan_verdict, undefined);
  scannerResult = 'VALID';
  const original = audit.append.bind(audit);
  audit.append = async (...args) => { if (args[0].action === 'update' && args[0].entity === 'ProdutoMidia') throw new Error('SYNTHETIC_AUDIT_FAILURE'); return original(...args); };
  await assert.rejects(service.scanMidia(ctx, product.id, reservation.mediaId), /SYNTHETIC_AUDIT_FAILURE/);
  assert.equal((await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, reservation.mediaId))?.scan_verdict, undefined);
});

test('DAM liberacao aprova CLEAN e rejeita conteudo sem publicar canal externo', async () => {
  let verdict: 'CLEAN' | 'INFECTED' = 'CLEAN';
  const scanner: MalwareScanPort = { scan: async (request) => ({
    ...request, version: request.version ?? 1, verdict, scanner: 'synthetic-scanner', scannedAt: new Date().toISOString(),
  }) };
  const storage = reservableStorage().storage;
  const { service, repo, audit, ctx } = harness(undefined, storage, scanner);
  const product = await service.create(ctx, { descricao: 'Liberacao sintetica' });
  const cleanReservation = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, cleanReservation.mediaId, cleanReservation.attemptId);
  await assert.rejects(service.approveMidia(ctx, product.id, cleanReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_LIBERACAO_REQUIRES_CLEAN_SCAN');
  await service.scanMidia(ctx, product.id, cleanReservation.mediaId);
  const denied = harness(['visualizar', 'criar', 'editar'], storage, scanner);
  await assert.rejects(denied.service.approveMidia(denied.ctx, product.id, cleanReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  await assert.rejects(service.approveMidia({ ...ctx, empresaId: randomUUID() }, product.id, cleanReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH');
  const original = audit.append.bind(audit);
  audit.append = async (...args) => {
    if (args[0].action === 'approve' && args[0].entity === 'ProdutoMidia') throw new Error('SYNTHETIC_AUDIT_FAILURE');
    return original(...args);
  };
  await assert.rejects(service.approveMidia(ctx, product.id, cleanReservation.mediaId), /SYNTHETIC_AUDIT_FAILURE/);
  assert.equal((await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, cleanReservation.mediaId))?.status, 'QUARENTENA');
  audit.append = original;
  const approved = await service.approveMidia(ctx, product.id, cleanReservation.mediaId);
  assert.deepEqual(approved, { id: cleanReservation.mediaId, status: 'APROVADO', scan_verdict: 'CLEAN' });
  assert.equal((await service.listMidias(ctx, product.id)).find((row) => row.id === cleanReservation.mediaId)?.status, 'APROVADO');
  assert.equal(await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, cleanReservation.mediaId), null);
  await assert.rejects(service.approveMidia(ctx, product.id, cleanReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_MIDIA_NOT_FOUND');
  await assert.rejects(service.rejectMidiaContent(ctx, product.id, cleanReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_MIDIA_NOT_FOUND');
  assert.equal(product.workflow_status, 'RASCUNHO');
  assert.equal((await service.get(ctx, product.id)).workflow_status, 'RASCUNHO');
  assert.equal(repo.listPublicationEvents().length, 0);

  verdict = 'INFECTED';
  const infectedReservation = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, infectedReservation.mediaId, infectedReservation.attemptId);
  await service.scanMidia(ctx, product.id, infectedReservation.mediaId);
  await assert.rejects(service.approveMidia(ctx, product.id, infectedReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'MEDIA_LIBERACAO_REQUIRES_CLEAN_SCAN');
  await assert.rejects(denied.service.rejectMidiaContent(denied.ctx, product.id, infectedReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  const rejected = await service.rejectMidiaContent(ctx, product.id, infectedReservation.mediaId);
  assert.deepEqual(rejected, { id: infectedReservation.mediaId, status: 'REJEITADO' });
  assert.equal((await service.listMidias(ctx, product.id)).some((row) => row.id === infectedReservation.mediaId), false);
  await assert.rejects(service.rejectMidiaContent(ctx, product.id, infectedReservation.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_MIDIA_NOT_FOUND');
  const approveLogs = await audit.listByEntity('ProdutoMidia', cleanReservation.mediaId);
  assert.equal(approveLogs.some((entry) => entry.action === 'approve'), true);
  const rejectLogs = await audit.listByEntity('ProdutoMidia', infectedReservation.mediaId);
  assert.equal(rejectLogs.filter((entry) => entry.action === 'change_status').length >= 2, true);
  assert.equal(JSON.stringify(approveLogs).includes('groups/'), false);
  assert.equal(repo.listPublicationEvents().length, 0);
});

test('DAM define midia APROVADA como principal sem gravar URL assinada', async () => {
  const scanner: MalwareScanPort = { scan: async (request) => ({
    ...request, version: request.version ?? 1, verdict: 'CLEAN', scanner: 'synthetic-scanner', scannedAt: new Date().toISOString(),
  }) };
  const storage = reservableStorage().storage;
  const { service, repo, audit, ctx } = harness(undefined, storage, scanner);
  const product = await service.create(ctx, { descricao: 'Principal DAM' });
  const first = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, first.mediaId, first.attemptId);
  await service.scanMidia(ctx, product.id, first.mediaId);
  await service.approveMidia(ctx, product.id, first.mediaId);
  const second = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, second.mediaId, second.attemptId);
  await service.scanMidia(ctx, product.id, second.mediaId);
  await service.approveMidia(ctx, product.id, second.mediaId);
  const denied = harness(['visualizar', 'criar', 'aprovar-conteudo'], storage, scanner);
  await assert.rejects(denied.service.setMidiaPrincipal(denied.ctx, product.id, first.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  await assert.rejects(service.setMidiaPrincipal(ctx, product.id, '00000000-0000-4000-8000-000000000099'),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_MIDIA_NOT_FOUND'
      || (error as { code?: string }).code === 'VALIDATION_ERROR');
  const setFirst = await service.setMidiaPrincipal(ctx, product.id, first.mediaId);
  assert.deepEqual(setFirst, { id: first.mediaId, status: 'APROVADO', principal: true });
  const midiasAfterFirst = await service.listMidias(ctx, product.id);
  assert.equal(midiasAfterFirst.find((row) => row.id === first.mediaId)?.principal, true);
  assert.equal(midiasAfterFirst.find((row) => row.id === second.mediaId)?.principal, false);
  const setSecond = await service.setMidiaPrincipal(ctx, product.id, second.mediaId);
  assert.deepEqual(setSecond, { id: second.mediaId, status: 'APROVADO', principal: true });
  const midiasAfterSecond = await service.listMidias(ctx, product.id);
  assert.equal(midiasAfterSecond.find((row) => row.id === first.mediaId)?.principal, false);
  assert.equal(midiasAfterSecond.find((row) => row.id === second.mediaId)?.principal, true);
  assert.deepEqual(await service.setMidiaPrincipal(ctx, product.id, second.mediaId),
    { id: second.mediaId, status: 'APROVADO', principal: true });
  assert.equal((await service.get(ctx, product.id)).foto_produto_url, null);
  const logs = await audit.listByEntity('ProdutoMidia', second.mediaId);
  assert.equal(logs.some((entry) => entry.action === 'update' && (entry.afterData as { principal?: boolean } | undefined)?.principal === true), true);
  assert.equal(JSON.stringify(logs).includes('https://'), false);
  assert.equal(repo.listPublicationEvents().length, 0);
});

test('DAM download assinado exige visualizar, Storage e nao vaza chave/URL na auditoria', async () => {
  let downloadCalls = 0;
  const storage: StoragePort = {
    ...reservableStorage().storage,
    createSignedDownloadUrl: async (_context, storageKey) => {
      downloadCalls += 1;
      assert.match(storageKey, /^groups\//);
      return {
        url: 'https://public.example.test/storage/v1/object/sign/private/synthetic?token=TEMP',
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      };
    },
  };
  const { service, audit, ctx } = harness(undefined, storage);
  const product = await service.create(ctx, { descricao: 'Download DAM' });
  const reserved = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, reserved.mediaId, reserved.attemptId);
  const denied = harness(['criar', 'editar'], storage);
  await assert.rejects(denied.service.downloadMidia(denied.ctx, product.id, reserved.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  await assert.rejects(service.downloadMidia(ctx, product.id, randomUUID()),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_MIDIA_NOT_FOUND'
      || (error as { code?: string }).code === 'VALIDATION_ERROR');
  const brokenStorage: StoragePort = {
    ...reservableStorage().storage,
    createSignedDownloadUrl: async () => { throw new Error('STORAGE_ADAPTER_NOT_CONFIGURED'); },
  };
  const broken = harness(undefined, brokenStorage);
  const brokenProduct = await broken.service.create(broken.ctx, { descricao: 'Download quebrado' });
  const brokenReserved = await broken.service.reserveMidia(broken.ctx, brokenProduct.id, mediaFixture(brokenProduct.id));
  await broken.service.confirmMidia(broken.ctx, brokenProduct.id, brokenReserved.mediaId, brokenReserved.attemptId);
  await assert.rejects(broken.service.downloadMidia(broken.ctx, brokenProduct.id, brokenReserved.mediaId),
    (error: unknown) => (error as { code?: string }).code === 'STORAGE_ADAPTER_NOT_CONFIGURED');
  const downloaded = await service.downloadMidia(ctx, product.id, reserved.mediaId);
  assert.equal(downloadCalls, 1);
  assert.equal(downloaded.id, reserved.mediaId);
  assert.equal(downloaded.mime_type, 'image/png');
  assert.match(downloaded.url, /token=TEMP/);
  assert.ok(downloaded.expiresAt);
  const logs = await audit.listByEntity('ProdutoMidia', reserved.mediaId);
  assert.equal(logs.some((entry) => entry.action === 'read'), true);
  assert.equal(JSON.stringify(logs).includes('token=TEMP'), false);
  assert.equal(JSON.stringify(logs).includes('groups/'), false);
  assert.equal(JSON.stringify(logs).includes(downloaded.url), false);
});

test('DAM reconcilia orfaos infectados em QUARENTENA sem publicar', async () => {
  let verdict: 'CLEAN' | 'INFECTED' = 'INFECTED';
  const scanner: MalwareScanPort = { scan: async (request) => ({
    ...request, version: request.version ?? 1, verdict, scanner: 'synthetic-scanner', scannedAt: new Date().toISOString(),
  }) };
  const storage = reservableStorage().storage;
  const { service, repo, audit, ctx } = harness(undefined, storage, scanner);
  const product = await service.create(ctx, { descricao: 'Orfao infectado' });
  const first = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, first.mediaId, first.attemptId);
  await service.scanMidia(ctx, product.id, first.mediaId);
  const second = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, second.mediaId, second.attemptId);
  await service.scanMidia(ctx, product.id, second.mediaId);
  verdict = 'CLEAN';
  const clean = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, clean.mediaId, clean.attemptId);
  await service.scanMidia(ctx, product.id, clean.mediaId);
  const denied = harness(['visualizar', 'criar', 'editar', 'inativar'], storage, scanner);
  await assert.rejects(denied.service.reconcileInfectedMidias(denied.ctx),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED');
  await assert.rejects(service.reconcileInfectedMidias(ctx, 0),
    (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR');
  assert.deepEqual(await service.reconcileInfectedMidias(ctx, 1), { inspected: 1, rejected: 1, raced: 0 });
  const afterLimitOne = await service.listMidias(ctx, product.id);
  const remainingInfected = [first.mediaId, second.mediaId]
    .filter((id) => afterLimitOne.some((row) => row.id === id));
  assert.equal(remainingInfected.length, 1);
  const stillInfectedId = remainingInfected[0]!;
  assert.equal((await repo.getMidiaForScan({ groupId: GROUP, empresaId: EMPRESA }, product.id, stillInfectedId))?.scan_verdict, 'INFECTED');
  assert.deepEqual(await service.reconcileInfectedMidias(ctx), { inspected: 1, rejected: 1, raced: 0 });
  assert.deepEqual(await service.reconcileInfectedMidias(ctx), { inspected: 0, rejected: 0, raced: 0 });
  assert.equal((await service.listMidias(ctx, product.id)).find((row) => row.id === clean.mediaId)?.status, 'QUARENTENA');
  assert.equal((await service.listMidias(ctx, product.id)).find((row) => row.id === clean.mediaId)?.scan_verdict, 'CLEAN');
  const rejectedId = [first.mediaId, second.mediaId].find((id) => id !== stillInfectedId)!;
  const logs = await audit.listByEntity('ProdutoMidia', rejectedId);
  assert.equal(logs.some((entry) => entry.action === 'change_status'), true);
  assert.equal(repo.listPublicationEvents().length, 0);
});

test('Produto pagina por data e ID estaveis sem misturar empresas', async () => {
  const { service, repo, ctx, tenant } = harness();
  const otherEmpresa = randomUUID();
  tenant.link(otherEmpresa, GROUP);
  const marker = `PAGINA-R10-${randomUUID()}`;
  const first = await service.create(ctx, { descricao: 'Primeiro sintetico', liga: marker });
  const second = await service.create(ctx, { descricao: 'Segundo sintetico', liga: marker });
  const older = await service.create(ctx, { descricao: 'Mais antigo sintetico', liga: marker });
  const foreign = await service.create({ ...ctx, empresaId: otherEmpresa },
    { descricao: 'Outra empresa sintetico', liga: marker });
  const tied = '2026-01-02T00:00:00.000Z';
  repo.seed([{ ...first, created_at: tied }, { ...second, created_at: tied },
    { ...older, created_at: '2026-01-01T00:00:00.000Z' },
    { ...foreign, created_at: '2026-01-03T00:00:00.000Z' }]);
  const expected = [first.id, second.id].sort().reverse().concat(older.id);
  for (let offset = 0; offset < expected.length; offset += 1) {
    const page = await service.list(ctx, { search: marker, limit: 1, offset });
    assert.equal(page.meta.total, 3);
    assert.equal(page.meta.hasMore, offset < expected.length - 1);
    assert.deepEqual(page.data.map((row) => row.id), [expected[offset]]);
  }
  assert.equal((await service.list(ctx, { search: marker, limit: 1, offset: 3 })).data.length, 0);
  assert.deepEqual((await service.list({ ...ctx, empresaId: otherEmpresa }, { search: marker })).data
    .map((row) => row.id), [foreign.id]);
});

test('Busca PIM pagina e conta somente produtos ativos da empresa autorizada', async () => {
  const { service, ctx, tenant } = harness();
  const otherEmpresa = randomUUID();
  tenant.link(otherEmpresa, GROUP);
  const own = await service.create(ctx, { descricao: 'Chapa propria', material: 'Aco carbono',
    liga: 'SAE 1020', norma_tecnica: 'ASTM A36' });
  await service.create({ ...ctx, empresaId: otherEmpresa }, { descricao: 'Chapa externa',
    material: 'Aco carbono', liga: 'SAE 1020', norma_tecnica: 'ASTM A36' });
  for (const search of ['aco carbono', 'sae 1020', 'astm a36']) {
    const page = await service.list(ctx, { search, limit: 1 });
    assert.equal(page.meta.total, 1);
    assert.equal(page.meta.hasMore, false);
    assert.deepEqual(page.data.map((row) => row.id), [own.id]);
    assert.equal((await service.list(ctx, { search, limit: 1, offset: 1 })).data.length, 0);
  }
  assert.equal((await service.list(ctx, { search: '%' })).meta.total, 0);
  await service.update(ctx, own.id, { norma_tecnica: null });
  assert.equal((await service.list(ctx, { search: 'astm a36' })).meta.total, 0);
  assert.equal((await service.list({ ...ctx, empresaId: otherEmpresa }, { search: 'astm a36' })).meta.total, 1);
});

test('Produto persiste conteudo PIM, embalagem, minimo e fracionamento no agregado canonico', async () => {
  const { service, audit, ctx } = harness();
  const created = await service.create(ctx, {
    descricao: 'Produto PIM sintetico',
    material: 'Aco carbono',
    liga: 'SAE 1020',
    norma_tecnica: 'ASTM A36',
    descricao_tecnica: 'Ficha tecnica controlada',
    descricao_comercial: 'Conteudo comercial aprovado',
    titulo_seo: 'Produto PIM para teste',
    descricao_seo: 'Descricao SEO sintetica sem dados reais.',
    embalagem_tipo: 'FARDO',
    multiplo_venda: 5,
    quantidade_minima_venda: 10,
    permite_fracionamento: true,
  });
  assert.equal(created.material, 'Aco carbono');
  assert.equal(created.liga, 'SAE 1020');
  assert.equal(created.norma_tecnica, 'ASTM A36');
  assert.equal(created.descricao_tecnica, 'Ficha tecnica controlada');
  assert.equal(created.descricao_comercial, 'Conteudo comercial aprovado');
  assert.equal(created.multiplo_venda, 5);
  assert.equal(created.quantidade_minima_venda, 10);
  assert.equal(created.permite_fracionamento, true);
  assert.equal(created.workflow_status, 'RASCUNHO');

  const updated = await service.update({ ...ctx, requestId: 'pim-update' }, created.id, {
    norma_tecnica: 'ABNT NBR 7007',
    descricao_comercial: 'Conteudo comercial revisado',
    multiplo_venda: 2,
    quantidade_minima_venda: 4,
  });
  assert.equal(updated.norma_tecnica, 'ABNT NBR 7007');
  assert.equal((await service.get(ctx, created.id)).norma_tecnica, 'ABNT NBR 7007');
  const logs = await audit.listByEntity('Produto', created.id);
  assert.equal(logs[0]?.afterData?.material, 'Aco carbono');
  assert.equal(logs[1]?.beforeData?.norma_tecnica, 'ASTM A36');
  assert.equal(logs[1]?.afterData?.norma_tecnica, 'ABNT NBR 7007');
  assert.equal(updated.descricao_comercial, 'Conteudo comercial revisado');
  assert.equal(updated.multiplo_venda, 2);
  assert.equal(updated.quantidade_minima_venda, 4);
});

test('Produto limpa atributos PIM opcionais com null e audita antes/depois no mesmo tenant', async () => {
  const { service, audit, ctx } = harness();
  const created = await service.create(ctx, { descricao: 'Chapa sintetica', material: 'Aco',
    liga: 'SAE 1020', norma_tecnica: 'ASTM A36', titulo_seo: 'Chapa SEO' });
  const cleared = await service.update({ ...ctx, requestId: 'pim-clear-synthetic' }, created.id,
    { material: null, liga: null, norma_tecnica: null, titulo_seo: null });
  assert.equal(cleared.material, null);
  assert.equal(cleared.liga, null);
  assert.equal((await service.get(ctx, created.id)).norma_tecnica, null);
  assert.equal((await service.get(ctx, created.id)).titulo_seo, null);
  const logs = await audit.listByEntity('Produto', created.id);
  assert.equal(logs[1]?.beforeData?.norma_tecnica, 'ASTM A36');
  assert.equal(logs[1]?.afterData?.norma_tecnica, null);
});

test('Produto rejeita PIM invalido e workflow_status por mass assignment', async () => {
  const { service, ctx } = harness();
  for (const payload of [
    { descricao: 'Material vazio', material: '' },
    { descricao: 'Liga longa', liga: 'x'.repeat(81) },
    { descricao: 'Norma longa', norma_tecnica: 'x'.repeat(121) },
    { descricao: 'Multiplo zero', multiplo_venda: 0 },
    { descricao: 'Minimo negativo', quantidade_minima_venda: -1 },
    { descricao: 'Workflow injetado', workflow_status: 'PUBLICADO' },
  ]) {
    await assert.rejects(
      () => service.create(ctx, payload),
      (error: unknown) => (error as { code?: string }).code === 'VALIDATION_ERROR',
    );
  }
});

test('Workflow Produto exige transicoes e RBAC de aprovacao/publicacao e grava outbox', async () => {
  const { repo, audit, service, ctx } = harness();
  const created = await service.create(ctx, { descricao: 'Workflow sintetico' });
  await assert.rejects(
    () => service.changeWorkflowStatus(ctx, created.id, 'PUBLICADO'),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_WORKFLOW_CONFLICT',
  );
  assert.equal((await service.changeWorkflowStatus(ctx, created.id, 'EM_REVISAO')).workflow_status, 'EM_REVISAO');
  assert.equal((await service.changeWorkflowStatus(ctx, created.id, 'APROVADO')).workflow_status, 'APROVADO');
  assert.equal((await service.changeWorkflowStatus(ctx, created.id, 'PUBLICADO')).workflow_status, 'PUBLICADO');
  assert.equal(repo.listPublicationEventSummaries().length, 1);
  const logs = await audit.listByEntity('Produto', created.id);
  assert.ok(logs.some((entry) => entry.action === 'approve'));
  assert.ok(logs.some((entry) => entry.action === 'publish'));

  const denied = harness(['visualizar', 'criar', 'editar']);
  const deniedRow = await denied.service.create(denied.ctx, { descricao: 'RBAC sintetico' });
  await denied.service.changeWorkflowStatus(denied.ctx, deniedRow.id, 'EM_REVISAO');
  await assert.rejects(
    () => denied.service.changeWorkflowStatus(denied.ctx, deniedRow.id, 'APROVADO'),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED',
  );
});

test('Workflow PUBLICADO bloqueia midia em QUARENTENA e libera apos APROVADO ou REJEITADO', async () => {
  const scanner: MalwareScanPort = { scan: async (request) => ({
    ...request, version: request.version ?? 1, verdict: 'CLEAN', scanner: 'synthetic-scanner',
    scannedAt: new Date().toISOString(),
  }) };
  const storage = reservableStorage().storage;
  const { repo, service, ctx } = harness(undefined, storage, scanner);
  const product = await service.create(ctx, { descricao: 'Publicacao com midia' });
  await service.changeWorkflowStatus(ctx, product.id, 'EM_REVISAO');
  await service.changeWorkflowStatus(ctx, product.id, 'APROVADO');
  const reservation = await service.reserveMidia(ctx, product.id, mediaFixture(product.id));
  await service.confirmMidia(ctx, product.id, reservation.mediaId, reservation.attemptId);
  await assert.rejects(
    () => service.changeWorkflowStatus(ctx, product.id, 'PUBLICADO'),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_PUBLICACAO_REQUIRES_MEDIA_LIBERACAO',
  );
  assert.equal((await service.get(ctx, product.id)).workflow_status, 'APROVADO');
  assert.equal(repo.listPublicationEvents().length, 0);
  await service.scanMidia(ctx, product.id, reservation.mediaId);
  await assert.rejects(
    () => service.changeWorkflowStatus(ctx, product.id, 'PUBLICADO'),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_PUBLICACAO_REQUIRES_MEDIA_LIBERACAO',
  );
  await service.approveMidia(ctx, product.id, reservation.mediaId);
  assert.equal((await service.changeWorkflowStatus(ctx, product.id, 'PUBLICADO')).workflow_status, 'PUBLICADO');
  assert.equal(repo.listPublicationEvents().length, 1);

  const other = await service.create(ctx, { descricao: 'Publicacao apos rejeicao' });
  await service.changeWorkflowStatus(ctx, other.id, 'EM_REVISAO');
  await service.changeWorkflowStatus(ctx, other.id, 'APROVADO');
  const rejectReservation = await service.reserveMidia(ctx, other.id, mediaFixture(other.id));
  await service.confirmMidia(ctx, other.id, rejectReservation.mediaId, rejectReservation.attemptId);
  await assert.rejects(
    () => service.changeWorkflowStatus(ctx, other.id, 'PUBLICADO'),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_PUBLICACAO_REQUIRES_MEDIA_LIBERACAO',
  );
  await service.rejectMidiaContent(ctx, other.id, rejectReservation.mediaId);
  assert.equal((await service.changeWorkflowStatus(ctx, other.id, 'PUBLICADO')).workflow_status, 'PUBLICADO');
  assert.equal(repo.listPublicationEvents().length, 2);
});

test('Outbox Produto em memoria preserva idempotencia global e rollback', async () => {
  const { repo, service, ctx } = harness();
  const first = await service.create(ctx, { descricao: 'Outbox primeiro sintetico' });
  const second = await service.create(ctx, { descricao: 'Outbox segundo sintetico' });
  const scope = { groupId: GROUP, empresaId: EMPRESA };
  const requestId = 'outbox-idempotente-sintetico';
  await repo.withTransaction(async (executor) => {
    await repo.appendPublicationEvent(scope, first, requestId, executor);
    await repo.appendPublicationEvent(scope, first, requestId, executor);
    await repo.appendPublicationEvent(scope, second, requestId, executor);
  });
  assert.equal(repo.listPublicationEventSummaries().length, 2);
  await assert.rejects(repo.withTransaction(async (executor) => {
    await repo.appendPublicationEvent(scope, first, 'outbox-rollback-sintetico', executor);
    throw new Error('SYNTHETIC_ROLLBACK');
  }), /SYNTHETIC_ROLLBACK/);
  assert.equal(repo.listPublicationEventSummaries().length, 2);
  await repo.appendPublicationEvent(scope, first, 'outbox-rollback-sintetico');
  assert.equal(repo.listPublicationEventSummaries().length, 3);
  await assert.rejects(repo.appendPublicationEvent(
    { groupId: randomUUID(), empresaId: EMPRESA }, first, requestId,
  ), /TENANT_FK_MISMATCH/);
  assert.equal(repo.listPublicationEventSummaries().length, 3);
  await assert.rejects(repo.appendPublicationEvent(
    { groupId: GROUP, empresaId: randomUUID() }, first, requestId,
  ), /TENANT_FK_MISMATCH/);
  assert.equal(repo.listPublicationEventSummaries().length, 3);
});
test('Outbox Produto em memoria nao perde commit concorrente apos rollback', async () => {
  const { repo, service, ctx } = harness();
  const produto = await service.create(ctx, { descricao: 'Concorrencia outbox sintetica' });
  const scope = { groupId: GROUP, empresaId: EMPRESA };
  let entered!: () => void;
  let rejectFirst!: () => void;
  const firstEntered = new Promise<void>((resolve) => { entered = resolve; });
  const firstRelease = new Promise<void>((resolve) => { rejectFirst = resolve; });
  const first = repo.withTransaction(async (executor) => {
    await repo.appendPublicationEvent(scope, produto, 'outbox-primeira-sintetica', executor);
    entered();
    await firstRelease;
    throw new Error('SYNTHETIC_ROLLBACK');
  });
  await firstEntered;
  const second = repo.withTransaction((executor) =>
    repo.appendPublicationEvent(scope, produto, 'outbox-segunda-sintetica', executor));
  rejectFirst();
  await assert.rejects(first, /SYNTHETIC_ROLLBACK/);
  await second;
  assert.deepEqual(repo.listPublicationEventSummaries().map((event) => event.requestId),
    ['outbox-segunda-sintetica']);
});

test('Falha de auditoria rollbacka publicacao e evento outbox na mesma transacao', async () => {
  const { repo, service, ctx } = harness();
  const created = await service.create(ctx, { descricao: 'Rollback publicacao' });
  await service.changeWorkflowStatus(ctx, created.id, 'EM_REVISAO');
  await service.changeWorkflowStatus(ctx, created.id, 'APROVADO');
  const failingAudit = {
    append: async () => { throw new Error('AUDIT_FAILURE'); },
    listByEntity: async () => [],
  };
  const tenant = new InMemoryTenantGuard();
  tenant.link(EMPRESA, GROUP);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ actorId: ACTOR, groupId: GROUP, permissions: { Cadastros: { produto: ['publicar'] } } });
  const failingService = new ProdutoService(
    repo,
    failingAudit,
    tenant,
    new InMemoryProdutoRelationGuard(),
    rbac,
  );
  await assert.rejects(
    () => failingService.changeWorkflowStatus({ ...ctx, requestId: 'publish-rollback' }, created.id, 'PUBLICADO'),
    /AUDIT_FAILURE/,
  );
  assert.equal((await repo.getById({ groupId: GROUP, empresaId: EMPRESA }, created.id))?.workflow_status, 'APROVADO');
  assert.equal(repo.listPublicationEventSummaries().length, 0);
});

test('Variantes e equivalentes exigem Produto no tenant e RBAC visualizar', async () => {
  const { service, ctx } = harness();
  const created = await service.create(ctx, { descricao: 'Relacoes sinteticas' });
  assert.deepEqual(await service.listVariants(ctx, created.id), []);
  assert.deepEqual(await service.listEquivalents(ctx, created.id), []);

  const denied = harness(['criar']);
  const deniedRow = await denied.service.create(denied.ctx, { descricao: 'Relacoes sem leitura' });
  await assert.rejects(
    () => denied.service.listVariants(denied.ctx, deniedRow.id),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED',
  );
  await assert.rejects(() => service.listEquivalents(ctx, crypto.randomUUID()), /not found/i);
});

test('Variante usa payload estrito e bloqueia mass assignment de tenant e campos internos', () => {
  assert.equal(produtoVarianteCreateSchema.parse({ sku: ' SKU-01 ', atributos: { cor: 'Azul', peso: 2 } }).sku, 'SKU-01');
  for (const payload of [
    { sku: '' },
    { sku: 'SKU', group_id: GROUP },
    { sku: 'SKU', empresa_id: EMPRESA },
    { sku: 'SKU', produto_id: ACTOR },
    { sku: 'SKU', ativo: false },
    { sku: 'SKU', atributos: { valor: Number.POSITIVE_INFINITY } },
  ]) {
    assert.equal(produtoVarianteCreateSchema.safeParse(payload).success, false);
  }
  assert.equal(produtoVarianteUpdateSchema.safeParse({ nome: 'Revisada' }).success, true);
  assert.equal(produtoVarianteUpdateSchema.safeParse({ id: ACTOR }).success, false);
});

test('Variante cria atualiza inativa e audita atomicamente', async () => {
  const { repo, audit, service, ctx } = harness();
  const produto = await service.create(ctx, { descricao: 'Produto com variante' });
  const variante = await service.createVariant(ctx, produto.id, { sku: 'VAR-01', nome: 'Azul', atributos: { cor: 'Azul' } });
  assert.equal(variante.sku, 'VAR-01');
  assert.equal((await service.listVariants(ctx, produto.id)).length, 1);
  const updated = await service.updateVariant(ctx, produto.id, variante.id, { nome: 'Azul revisado' });
  assert.equal(updated.nome, 'Azul revisado');
  const inactive = await service.deactivateVariant(ctx, produto.id, variante.id);
  assert.equal(inactive.ativo, false);
  assert.deepEqual(await service.listVariants(ctx, produto.id), []);
  const logs = await audit.listByEntity('ProdutoVariante', variante.id);
  assert.deepEqual(logs.map((entry) => entry.action), ['create', 'update', 'soft_delete']);

  const failingAudit = { append: async () => { throw new Error('AUDIT_FAILURE'); }, listByEntity: async () => [] };
  const tenant = new InMemoryTenantGuard(); tenant.link(EMPRESA, GROUP);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ actorId: ACTOR, groupId: GROUP, permissions: { Cadastros: { produto: ['editar'] } } });
  const failing = new ProdutoService(repo, failingAudit, tenant, new InMemoryProdutoRelationGuard(), rbac);
  await assert.rejects(
    () => failing.createVariant({ ...ctx, requestId: 'variant-rollback' }, produto.id, { sku: 'ROLLBACK' }),
    /AUDIT_FAILURE/,
  );
  assert.deepEqual(await service.listVariants(ctx, produto.id), []);
});

test('Variante exige editar e permanece isolada por tenant', async () => {
  const denied = harness(['visualizar', 'criar']);
  const produto = await denied.service.create(denied.ctx, { descricao: 'Sem editar variante' });
  await assert.rejects(
    () => denied.service.createVariant(denied.ctx, produto.id, { sku: 'NEGADA' }),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED',
  );
});

test('Equivalente usa payload estrito e bloqueia self relation e mass assignment', async () => {
  assert.equal(produtoEquivalenteCreateSchema.safeParse({
    produto_equivalente_id: ACTOR,
    tipo: 'SUBSTITUTO',
    direcional: true,
    aprovado: false,
  }).success, true);
  for (const payload of [
    { produto_equivalente_id: 'invalido' },
    { produto_equivalente_id: ACTOR, group_id: GROUP },
    { produto_equivalente_id: ACTOR, empresa_id: EMPRESA },
    { produto_equivalente_id: ACTOR, ativo: false },
    { produto_equivalente_id: ACTOR, tipo: 'INVALIDO' },
  ]) {
    assert.equal(produtoEquivalenteCreateSchema.safeParse(payload).success, false);
  }
  assert.equal(produtoEquivalenteUpdateSchema.safeParse({ tipo: 'EQUIVALENTE', aprovado: true }).success, true);
  assert.equal(produtoEquivalenteUpdateSchema.safeParse({ produto_equivalente_id: ACTOR }).success, false);

  const { service, ctx } = harness();
  const produto = await service.create(ctx, { descricao: 'Produto origem equivalente' });
  await assert.rejects(
    () => service.createEquivalent(ctx, produto.id, { produto_equivalente_id: produto.id }),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_EQUIVALENTE_SELF',
  );
  await assert.rejects(
    () => service.createEquivalent(ctx, produto.id, { produto_equivalente_id: crypto.randomUUID() }),
    (error: unknown) => (error as { code?: string }).code === 'PRODUTO_EQUIVALENTE_TARGET_NOT_FOUND',
  );
});

test('Equivalente cria atualiza inativa e audita atomicamente', async () => {
  const { repo, audit, service, ctx } = harness();
  const produto = await service.create(ctx, { descricao: 'Produto origem' });
  const target = await service.create(ctx, { descricao: 'Produto substituto' });
  const relation = await service.createEquivalent(ctx, produto.id, {
    produto_equivalente_id: target.id,
    tipo: 'SUBSTITUTO',
    direcional: true,
  });
  assert.equal(relation.produto_equivalente_id, target.id);
  assert.equal((await service.listEquivalents(ctx, produto.id)).length, 1);
  const updated = await service.updateEquivalent(ctx, produto.id, relation.id, { tipo: 'EQUIVALENTE', aprovado: true });
  assert.equal(updated.tipo, 'EQUIVALENTE');
  assert.equal(updated.aprovado, true);
  assert.equal(updated.produto_equivalente_id, target.id);
  const inactive = await service.deactivateEquivalent(ctx, produto.id, relation.id);
  assert.equal(inactive.ativo, false);
  assert.deepEqual(await service.listEquivalents(ctx, produto.id), []);
  const logs = await audit.listByEntity('ProdutoEquivalente', relation.id);
  assert.deepEqual(logs.map((entry) => entry.action), ['create', 'update', 'soft_delete']);

  const failingAudit = { append: async () => { throw new Error('AUDIT_FAILURE'); }, listByEntity: async () => [] };
  const tenant = new InMemoryTenantGuard(); tenant.link(EMPRESA, GROUP);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ actorId: ACTOR, groupId: GROUP, permissions: { Cadastros: { produto: ['editar'] } } });
  const failing = new ProdutoService(repo, failingAudit, tenant, new InMemoryProdutoRelationGuard(), rbac);
  await assert.rejects(
    () => failing.createEquivalent({ ...ctx, requestId: 'equivalent-rollback' }, produto.id, {
      produto_equivalente_id: target.id,
      tipo: 'SUBSTITUTO',
    }),
    /AUDIT_FAILURE/,
  );
  assert.deepEqual(await service.listEquivalents(ctx, produto.id), []);
});

test('Equivalente exige aprovar-conteudo para mudar aprovado', async () => {
  const editor = harness(['visualizar', 'criar', 'editar', 'inativar']);
  const produto = await editor.service.create(editor.ctx, { descricao: 'Origem sem aprovar' });
  const target = await editor.service.create(editor.ctx, { descricao: 'Destino sem aprovar' });
  const relation = await editor.service.createEquivalent(editor.ctx, produto.id, {
    produto_equivalente_id: target.id,
  });
  await assert.rejects(
    () => editor.service.updateEquivalent(editor.ctx, produto.id, relation.id, { aprovado: true }),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED',
  );
  await assert.rejects(
    () => editor.service.createEquivalent(editor.ctx, produto.id, {
      produto_equivalente_id: target.id,
      aprovado: true,
    }),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED',
  );
});

test('Equivalente exige editar', async () => {
  const denied = harness(['visualizar', 'criar']);
  const produto = await denied.service.create(denied.ctx, { descricao: 'Origem sem editar' });
  const target = await denied.service.create(denied.ctx, { descricao: 'Destino sem editar' });
  await assert.rejects(
    () => denied.service.createEquivalent(denied.ctx, produto.id, { produto_equivalente_id: target.id }),
    (error: unknown) => (error as { code?: string }).code === 'PERMISSION_DENIED',
  );
});

test('Contrato compartilhado variantes e equivalentes: in-memory', async () => {
  const { repo, service, ctx } = harness();
  const source = await service.create(ctx, { descricao: 'Contrato origem sintetica' });
  const target = await service.create(ctx, { descricao: 'Contrato destino sintetico' });
  await assertProdutoRelationsContract(repo, { groupId: GROUP, empresaId: EMPRESA }, source.id, target.id, ACTOR);
  await assertProdutoMediaContract(repo, { groupId: GROUP, empresaId: EMPRESA }, source.id, ACTOR);
});

test('TenantGuard bloqueia empresa externa e destino de outra empresa', async () => {
  const { service, ctx } = harness();
  const source = await service.create(ctx, { descricao: 'Origem tenant' });
  const target = await service.create(ctx, { descricao: 'Destino tenant' });
  await assert.rejects(
    () => service.createEquivalent({ ...ctx, empresaId: ACTOR }, source.id, { produto_equivalente_id: target.id }),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH',
  );
  await assert.rejects(
    () => service.createVariant({ ...ctx, empresaId: ACTOR }, source.id, { sku: 'TENANT-NEGADO' }),
    (error: unknown) => (error as { code?: string }).code === 'TENANT_MISMATCH',
  );
});

test('Falha do repository rollbacka mutacao de equivalente em memoria', async () => {
  const { repo, service, ctx } = harness();
  const source = await service.create(ctx, { descricao: 'Rollback origem' });
  const target = await service.create(ctx, { descricao: 'Rollback destino' });
  const original = repo.createEquivalent.bind(repo);
  repo.createEquivalent = async (...args) => {
    await original(...args);
    throw new Error('REPOSITORY_FAILURE');
  };
  await assert.rejects(
    () => service.createEquivalent(ctx, source.id, { produto_equivalente_id: target.id }),
    /REPOSITORY_FAILURE/,
  );
  assert.deepEqual(await service.listEquivalents(ctx, source.id), []);
});

test('DAM Produto confirma objeto no adapter self-hosted com bytes e SHA reais sinteticos', async () => {
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/qZkAAAAASUVORK5CYII=', 'base64');
  let reads = 0;
  const storage = new SupabaseStorageAdapter({
    internalUrl: 'https://internal.example.test', publicUrl: 'https://public.example.test',
    serviceRoleKey: 'synthetic-key', privateBucket: 'private', maxBytes: 1024,
    fetchImpl: async (input, init) => {
      reads += 1;
      assert.equal(new URL(String(input)).origin, 'https://internal.example.test');
      assert.equal(init?.redirect, 'error');
      assert.equal(init?.method ?? 'GET', 'GET');
      return new Response(bytes, { headers: { 'content-type': 'image/png' } });
    },
  });
  const { service, audit, ctx } = harness(undefined, storage);
  const produto = await service.create(ctx, { descricao: 'Midia adapter sintetica' });
  const data = {
    ...mediaFixture(produto.id), nome_arquivo: 'synthetic.png',
    tamanho_bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  const row = await service.registerMidia(ctx, produto.id, data);
  assert.equal(reads, 1);
  assert.equal(row.status, 'QUARENTENA');
  assert.equal((await audit.listByEntity('ProdutoMidia', row.id))[0]?.action, 'create');
});
