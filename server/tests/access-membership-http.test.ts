import { createOpenAiAccessReviewProvider } from '../src/services/openAiAccessReviewProvider.js';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { AsyncLocalStorage } from 'node:async_hooks';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { provisionCompanyMembership } from '../src/services/accessMembershipProvisioning.js';
import express from 'express';
import { PGlite } from '@electric-sql/pglite';
import type { QueryResultRow } from 'pg';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { mountAccessMembershipRoutes } from '../src/api/accessMembershipRoutes.js';
import { createErrorHandler } from '../src/middleware/errorHandler.js';
import { PostgresRbacGuard } from '../src/db/rbacGuard.js';
import type { DbClient } from '../src/db/client.js';

test('access membership changes, history and AI review enforce company scope', async t => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const group = id(1);
  const company = id(2);
  const secondCompany = id(3);
  const actor = id(10);
  await pg.exec(`
    CREATE TABLE profiles (
      id uuid, group_id uuid, empresa_id uuid, full_name text, role text, ativo boolean, permissoes jsonb
    );
    CREATE TABLE audit_logs (
      group_id uuid, empresa_id uuid, actor_id uuid, actor_email text, entity text, entity_id text,
      action text CHECK (action <> 'inactivate'), before_data jsonb, after_data jsonb,
      request_id text, ip_address text, id uuid DEFAULT gen_random_uuid(), created_at timestamptz DEFAULT now()
    );
    INSERT INTO profiles VALUES
      ('${actor}', '${group}', '${company}', 'Actor', 'user', true, '{"Sistema":{"Controle de Acesso":["visualizar","editar","inativar","restaurar"]}}'),
      ('${id(11)}', '${group}', NULL, 'Group', 'user', true, '{}'),
      ('${id(12)}', '${group}', '${secondCompany}', 'Other company', 'admin', false, '{"Sistema":{"Controle de Acesso":["editar"]}}'),
      ('${id(13)}', '${id(4)}', NULL, 'Other group', 'admin', true, '{}'),
      ('${id(14)}', '${group}', '${company}', 'Denied', 'user', true, '{"*":["visualizar"]}'),
      ('${id(15)}', '${group}', NULL, 'Group administrator', 'admin', true, '{"Sistema":{"Controle de Acesso":["visualizar"]}}');
    ALTER TABLE profiles ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
  `);
  const adaptQuery = (engine: Pick<PGlite, 'query'>): DbClient['query'] =>
    async <T extends QueryResultRow>(sql: string, params?: unknown[]) => {
      const { rows } = await engine.query<T>(sql, params);
      return { rows, rowCount: rows.length, fields: [], command: 'SELECT', oid: 0 };
    };
  const db: DbClient = {
    query: adaptQuery(pg),
    withTransaction: (work, options) => pg.transaction(async transaction => {
      if (options?.readOnlySnapshot) await transaction.exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
      return work({ query: adaptQuery(transaction) });
    }),
    async checkConnection() { return true; },
    async end() {},
    pool: null,
  };
  const app = express();
  app.use(express.json());
  let activeCompany: string | undefined = company;
  let activeActor = actor;
  app.use((req, _res, next) => {
    req.groupId = group;
    req.empresaId = activeCompany;
    req.scopeType = activeCompany ? 'empresa' : 'grupo';
    req.actorId = req.header('x-test-denied') ? id(14) : activeActor;
    req.authVerified = req.header('x-test-verified') === 'yes';
    next();
  });
  mountAccessMembershipRoutes(app, db, new PostgresRbacGuard(db));
  app.use(createErrorHandler({ erpEnv: 'hml' } as Parameters<typeof createErrorHandler>[0]));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const address = server.address();
  assert(address && typeof address !== 'string');
  const endpoint = `http://127.0.0.1:${address.port}/api/v1/gestao-acessos/vinculos`;
  const headers = { 'x-test-verified': 'yes' };

  assert.equal((await fetch(endpoint)).status, 401);
  assert.equal((await fetch(endpoint, { headers: { ...headers, 'x-test-denied': 'yes' } })).status, 403);
  const first = await fetch(endpoint + '?limit=1', { headers });
  assert.equal(first.status, 200);
  assert.match(first.headers.get('cache-control') ?? '', /no-store/);
  const page = await first.json();
  assert.deepEqual(page.data.map((row: { id: string }) => row.id), [actor]);
  assert.equal(page.meta.nextCursor, actor);
  assert.equal(page.data[0].temPermissaoEditarAcessos, true);
  assert.equal(page.data[0].permissoes, undefined);
  assert.deepEqual(page.meta.summary, { ativos: 4, inativos: 0, administradoresAtivos: 1 });
  const next = await fetch(endpoint + '?after=' + page.meta.nextCursor, { headers });
  const remainder = await next.json();
  assert.deepEqual(remainder.data.map((row: { id: string }) => row.id), [id(11), id(14), id(15)]);
  assert.equal(remainder.meta.nextCursor, null);
  assert.equal(remainder.data.find((row: { id: string }) => row.id === id(15)).temPermissaoEditarAcessos, false);
  assert.equal(remainder.meta.summary, undefined);
  assert.equal(remainder.meta.activity, undefined);

  activeCompany = secondCompany;
  assert.equal((await fetch(endpoint, { headers })).status, 403);
  activeCompany = undefined;
  assert.equal((await fetch(endpoint, { headers })).status, 403);

  activeActor = id(15);
  const groupResponse = await fetch(endpoint, { headers });
  assert.equal(groupResponse.status, 200);
  const groupPage = await groupResponse.json();
  assert.equal(groupPage.data.find((row: { id: string }) => row.id === id(12)).temPermissaoEditarAcessos, false);
  assert.deepEqual(groupPage.meta.summary, { ativos: 4, inativos: 1, administradoresAtivos: 1 });
  assert.deepEqual(groupPage.data.map((row: { id: string }) => row.id),
    [actor, id(11), id(12), id(14), id(15)]);

  activeCompany = secondCompany;
  const companyResponse = await fetch(endpoint, { headers });
  assert.equal(companyResponse.status, 200);
  assert.deepEqual((await companyResponse.json()).data.map((row: { id: string }) => row.id),
    [id(11), id(12), id(15)]);

  activeCompany = company;
  activeActor = actor;
  const readVersion = async (targetId: string) => {
    const { rows } = await pg.query<{ version: string }>(
      'SELECT extract(epoch FROM updated_at)::text AS version FROM profiles WHERE id = $1', [targetId]);
    return rows[0].version;
  };
  const inactivate = async (targetId: string, expectedVersion?: string) => fetch(endpoint + '/' + targetId + '/inativacao', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: 'Revisão periódica', expectedVersion: expectedVersion ?? await readVersion(targetId) }),
  });
  assert.equal((await inactivate(id(12))).status, 404);
  assert.equal((await inactivate(actor)).status, 403);
  assert.equal((await inactivate(id(15))).status, 404);

  assert.equal((await inactivate(id(14), '0')).status, 409);
  assert.equal((await inactivate(id(14))).status, 503);
  assert.deepEqual((await pg.query('SELECT ativo FROM profiles WHERE id = $1', [id(14)])).rows, [{ ativo: true }]);
  await pg.exec('ALTER TABLE audit_logs DROP CONSTRAINT audit_logs_action_check');
  assert.equal((await inactivate(id(14))).status, 204);
  assert.equal((await inactivate(id(14))).status, 204);
  const evidence = await pg.query('SELECT entity_id, actor_id, empresa_id, action, after_data FROM audit_logs');
  assert.deepEqual(evidence.rows, [{
    entity_id: id(14), actor_id: actor, empresa_id: company, action: 'inactivate',
    after_data: { ativo: false, reason: 'Revisão periódica', version: (evidence.rows[0].after_data as { version: string }).version },
  }]);

  const historyUrl = endpoint + '/' + id(14) + '/historico';
  const historyResponse = await fetch(historyUrl, { headers });
  assert.equal(historyResponse.status, 200);
  assert.match(historyResponse.headers.get('cache-control') ?? '', /no-store/);
  const history = await historyResponse.json();
  assert.equal(history.meta.hasMore, false);
  assert.equal(history.meta.membershipId, id(14));
  assert.equal(history.data.length, 1);
  assert.equal(history.data[0].actor_id, actor);
  assert.equal(history.data[0].reason, 'Revisão periódica');
  assert.equal(history.data[0].after_data, undefined);
  assert.equal((await fetch(historyUrl, { headers: { ...headers, 'x-test-denied': 'yes' } })).status, 403);

  activeActor = id(15);
  activeCompany = secondCompany;
  const otherCompanyHistory = await fetch(historyUrl, { headers });
  assert.equal(otherCompanyHistory.status, 200);
  assert.deepEqual((await otherCompanyHistory.json()).data, []);
  activeCompany = undefined;
  const groupHistory = await fetch(historyUrl, { headers });
  assert.equal(groupHistory.status, 200);
  assert.equal((await groupHistory.json()).data.length, 1);

  activeActor = actor;
  activeCompany = company;
  const canRestore = async () => {
    const response = await fetch(endpoint, { headers });
    const { data } = await response.json();
    return data.find((row: { id: string }) => row.id === id(14)).elegivelParaReativacao;
  };
  assert.equal(await canRestore(), true);
  const restore = async () => fetch(endpoint + '/' + id(14) + '/reativacao', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: 'Revisão concluída', expectedVersion: await readVersion(id(14)) }),
  });
  assert.equal((await restore()).status, 204);
  assert.equal((await restore()).status, 204);
  const restored = await pg.query('SELECT ativo FROM profiles WHERE id = $1', [id(14)]);
  assert.deepEqual(restored.rows, [{ ativo: true }]);
  assert.equal((await pg.query("SELECT 1 FROM audit_logs WHERE action = 'restore'")).rows.length, 1);

  assert.equal((await inactivate(id(14))).status, 204);
  await pg.query(
    `INSERT INTO audit_logs (group_id, empresa_id, entity, action, created_at)
     VALUES ($1, $2, 'VinculoAcesso', 'restore', now() - interval '31 days'),
            ($1, $3, 'VinculoAcesso', 'restore', now()),
            ($4, $3, 'VinculoAcesso', 'restore', now()),
            ($1, $2, 'OutroRecurso', 'restore', now())`,
    [group, company, secondCompany, id(4)],
  );
  const readActivity = async () => (await (await fetch(endpoint + '?limit=1', { headers })).json()).meta.activity;
  assert.deepEqual(await readActivity(), { inativacoes: 2, reativacoes: 1, concessoesLeitura: 0, revogacoesLeitura: 0, days: 30 });
  activeActor = id(15);
  activeCompany = undefined;
  assert.deepEqual(await readActivity(), { inativacoes: 2, reativacoes: 2, concessoesLeitura: 0, revogacoesLeitura: 0, days: 30 });
  activeActor = actor;
  activeCompany = company;

  await pg.query("UPDATE profiles SET updated_at = updated_at + interval '1 second' WHERE id = $1", [id(14)]);
  assert.equal(await canRestore(), false);
  assert.equal((await restore()).status, 409);
  assert.deepEqual((await pg.query('SELECT ativo FROM profiles WHERE id = $1', [id(14)])).rows, [{ ativo: false }]);

  await pg.exec(`
    CREATE TABLE empresas (id uuid, group_id uuid, status text);
    INSERT INTO empresas VALUES ('${company}', '${group}', 'Ativa'), ('${secondCompany}', '${group}', 'Ativa');
    ALTER TABLE profiles ADD COLUMN auth_user_id uuid;
    UPDATE profiles SET auth_user_id = id;
  `);
  const iaPermissions = JSON.stringify({
    Sistema: { 'Controle de Acesso': ['visualizar'] },
    IA: { acessos_revisao: ['visualizar'] },
  });
  await pg.query('UPDATE profiles SET permissoes = $1::jsonb WHERE id = $2', [iaPermissions, actor]);
  const secondActor = id(16);
  await pg.query(
    `INSERT INTO profiles (id, auth_user_id, group_id, empresa_id, full_name, role, ativo, permissoes)
     VALUES ($1, $1, $2, $3, 'Second operator', 'user', true, $4::jsonb)`,
    [secondActor, group, secondCompany, iaPermissions],
  );
  const scopeState = new AsyncLocalStorage<{ groupId: string; empresaId?: string | null }>();
  const config = loadConfig({
    NODE_ENV: 'test', ERP_ENV: 'hml', DATABASE_URL: 'postgres://synthetic',
    AUTH_DATABASE_URL: 'postgres://synthetic-auth', ENABLE_TENANT_CONTEXT: 'true',
    ENABLE_ACCESS_MEMBERSHIP_PROVISIONING_HML: 'true',
    SUPABASE_URL: 'https://auth.example.invalid', SUPABASE_ANON_KEY: 'synthetic',
  });
  const observed: unknown[] = [];
  let suspendDuringReview = false;
  let failProvider = false;
  const { app: runtimeApp } = createApp({
    config,
    db: {
      ...db,
      withTenantContext: (scope, run) => scopeState.run(scope, run),
      async withTransaction(work, options) {
        assert.equal(scopeState.getStore()?.groupId, group);
        const scopedCompany = scopeState.getStore()?.empresaId;
        assert.ok(scopedCompany == null || [company, secondCompany].includes(scopedCompany));
        return db.withTransaction(work, options);
      },
    },
    authDb: { query: db.query, withAuthIdentity: (_identity, work) => work(db) },
    authFetchImpl: async (_url, init) => {
      const token = new Headers(init?.headers).get('authorization');
      if (token === 'Bearer company-one') return Response.json({ id: actor });
      if (token === 'Bearer group-admin') return Response.json({ id: id(15) });
      if (token === 'Bearer company-two') return Response.json({ id: secondActor });
      return new Response(null, { status: 401 });
    },
    tenantContextEnabled: true,
    accessReviewProvider: createOpenAiAccessReviewProvider({ apiKey: 'synthetic', model: 'synthetic' }, async (url, request) => {
      assert.equal(url, 'https://api.openai.com/v1/responses');
      const body = JSON.parse(String(request?.body));
      assert.equal(body.store, false);
      assert.equal(body.text.format.strict, true);
      assert.doesNotMatch(String(request?.body), /00000000-0000-4000-8000-/);
      observed.push(JSON.parse(body.input));
      if (failProvider) return new Response("synthetic-private-provider-detail", { status: 503 });
      if (suspendDuringReview) {
        await pg.query('UPDATE profiles SET ativo = false WHERE id = $1', [secondActor]);
      }
      return Response.json({
        status: 'completed',
        output: [{ type: 'message', content: [{
          type: 'output_text', text: JSON.stringify({ resumo: 'Revise as alterações auditadas.' }),
        }] }],
      });
    }),
  });
  const runtimeServer = runtimeApp.listen(0, '127.0.0.1');
  t.after(() => { runtimeServer.closeAllConnections(); runtimeServer.close(); });
  await once(runtimeServer, 'listening');
  const runtimeAddress = runtimeServer.address();
  assert(runtimeAddress && typeof runtimeAddress !== 'string');
  const askReview = (token: string, empresaId: string) => fetch(
    `http://127.0.0.1:${runtimeAddress.port}/api/v1/ia/revisao-acessos`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'x-group-id': group, 'x-empresa-id': empresaId },
    },
  );
  const unauthenticatedReview = await fetch(`http://127.0.0.1:${runtimeAddress.port}/api/v1/ia/revisao-acessos`, { method: 'POST' });
  assert.equal(unauthenticatedReview.status, 401);
  assert.equal(unauthenticatedReview.headers.get('cache-control'), 'no-store');
  await unauthenticatedReview.arrayBuffer();
  assert.equal((await askReview('company-one', secondCompany)).status, 403);
  assert.equal(observed.length, 0);
  for (const permissions of [
    { '*': ['visualizar'], IA: { acessos_revisao: ['visualizar'] } },
    { Sistema: { 'Controle de Acesso': ['visualizar'] } },
  ]) {
    await pg.query('UPDATE profiles SET permissoes = $1::jsonb WHERE id = $2', [JSON.stringify(permissions), actor]);
    assert.equal((await askReview('company-one', company)).status, 403);
    assert.equal(observed.length, 0);
  }
  await pg.query('UPDATE profiles SET permissoes = $1::jsonb WHERE id = $2', [iaPermissions, actor]);
  for (const [token, scope] of [['company-one', company], ['company-two', secondCompany]]) {
    const response = await askReview(token, scope);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data: { resumo: 'Revise as alterações auditadas.' } });
  }
  assert.deepEqual(observed, [
    { ativos: 3, inativos: 1, administradoresAtivos: 1, inativacoes: 2, reativacoes: 1, concessoesLeitura: 0, revogacoesLeitura: 0, days: 30 },
    { ativos: 3, inativos: 1, administradoresAtivos: 1, inativacoes: 0, reativacoes: 1, concessoesLeitura: 0, revogacoesLeitura: 0, days: 30 },
  ]);

  // Exercise multiple profile rows before any schema change is applied to shared environments.
  await pg.query('UPDATE profiles SET auth_user_id = $1 WHERE id IN ($2, $3)', [actor, secondActor, id(11)]);
  const sameIdentity = await askReview('company-one', secondCompany);
  assert.equal(sameIdentity.status, 200);
  assert.deepEqual(observed.at(-1), observed[1]);

  // This identity keeps its grant in company one when company two suspends it.
  await pg.query('UPDATE profiles SET ativo = false WHERE id = $1', [secondActor]);
  assert.equal((await askReview('company-one', secondCompany)).status, 403);
  assert.equal(observed.length, 3);
  assert.equal((await askReview('company-one', company)).status, 200);
  assert.deepEqual(observed.at(-1), observed[0]);
  await pg.query('UPDATE profiles SET ativo = true WHERE id = $1', [secondActor]);

  const duplicate = id(18);
  await pg.query(
    `INSERT INTO profiles (id, auth_user_id, group_id, empresa_id, role, ativo, permissoes)
     VALUES ($1, $2, $3, $4, 'user', true, $5::jsonb)`,
    [duplicate, actor, group, secondCompany, iaPermissions],
  );
  const ambiguous = await askReview('company-one', secondCompany);
  assert.equal(ambiguous.status, 403);
  assert.equal(observed.length, 4);
  await pg.query('DELETE FROM profiles WHERE id = $1', [duplicate]);

  suspendDuringReview = true;
  const lateResponse = await askReview('company-one', secondCompany);
  assert.equal(lateResponse.status, 403);
  assert.equal(lateResponse.headers.get('cache-control'), 'no-store');
  const lateBody = await lateResponse.json();
  assert.equal(lateBody.error.code, 'PERMISSION_DENIED');
  assert.equal(lateBody.data, undefined);
  const reviewAudit = await pg.query(
    `SELECT group_id, empresa_id, actor_id, action, after_data FROM audit_logs
     WHERE entity = 'IaInvocation' AND request_id = $1 ORDER BY action`,
    [lateBody.error.requestId],
  );
  assert.deepEqual(reviewAudit.rows, [['block', 'denied'], ['read', 'started']].map(([action, status]) => ({
    group_id: group,
    empresa_id: secondCompany,
    actor_id: secondActor,
    action,
    after_data: { purpose: 'acessos_revisao', status, mode: 'suggestion_only' },
  })));
  assert.deepEqual(observed.at(-1), observed[1]);
  assert.equal(observed.length, 5);
  suspendDuringReview = false;
  await pg.query('UPDATE profiles SET ativo = true WHERE id = $1', [secondActor]);

  failProvider = true;
  const providerFailure = await askReview('company-one', secondCompany);
  assert.equal(providerFailure.status, 503);
  assert.equal(providerFailure.headers.get('cache-control'), 'no-store');
  const providerFailureBody = await providerFailure.text();
  assert.doesNotMatch(providerFailureBody, /synthetic-private-provider-detail/);
  const { error: providerError, data: providerData } = JSON.parse(providerFailureBody);
  assert.equal(providerError.code, 'IA_PROVIDER_UNAVAILABLE');
  assert.equal(providerData, undefined);
  const providerAudit = await pg.query(
    `SELECT empresa_id, actor_id, after_data FROM audit_logs
     WHERE entity = 'IaInvocation' AND request_id = $1 ORDER BY after_data->>'status'`,
    [providerError.requestId],
  );
  assert.deepEqual(providerAudit.rows, ['failed', 'started'].map(status => ({
    empresa_id: secondCompany,
    actor_id: secondActor,
    after_data: { purpose: 'acessos_revisao', status, mode: 'suggestion_only' },
  })));
  failProvider = false;

  const grantee = id(17);
  const originalPermissions = { CRM: { interacoes: ['visualizar'] } };
  await pg.query(
    `INSERT INTO profiles (id, group_id, empresa_id, full_name, role, ativo, permissoes)
     VALUES ($1, $2, $3, 'Grantee', 'user', true, $4::jsonb)`,
    [grantee, group, company, JSON.stringify(originalPermissions)],
  );
  const readGrantee = async () => {
    const response = await fetch(endpoint, { headers });
    const { data } = await response.json();
    return data.find((row: { id: string }) => row.id === grantee);
  };
  assert.equal((await readGrantee()).elegivelParaConcederLeitura, true);
  assert.equal((await readGrantee()).elegivelParaRevogarLeitura, false);
  const grant = async (target: string, expectedVersion?: string) => fetch(endpoint + '/' + target + '/concessao-leitura', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: 'Revisão de acesso', expectedVersion: expectedVersion ?? await readVersion(target) }),
  });
  assert.equal((await grant(grantee)).status, 403);
  await pg.query('UPDATE profiles SET permissoes = $1::jsonb WHERE id = $2', [
    JSON.stringify({ Sistema: { 'Controle de Acesso': ['visualizar', 'criar'] } }), actor,
  ]);
  assert.equal((await grant(actor)).status, 403);
  assert.equal((await grant(secondActor)).status, 404);
  assert.equal((await grant(id(14))).status, 403);
  assert.equal((await grant(grantee, '0')).status, 409);

  await pg.exec("ALTER TABLE audit_logs ADD CONSTRAINT reject_grant CHECK (action <> 'link')");
  assert.equal((await grant(grantee)).status, 503);
  const granteePermissions = async () => (await pg.query('SELECT permissoes FROM profiles WHERE id = $1', [grantee])).rows[0].permissoes;
  assert.deepEqual(await granteePermissions(), originalPermissions);
  await pg.exec('ALTER TABLE audit_logs DROP CONSTRAINT reject_grant');
  assert.equal((await grant(grantee)).status, 204);
  assert.equal((await grant(grantee)).status, 204);
  assert.deepEqual(await granteePermissions(),
    { ...originalPermissions, Sistema: { 'Controle de Acesso': ['visualizar'] } });
  const grants = await pg.query<{ after_data: { permission: string; reason: string } }>(
    "SELECT after_data FROM audit_logs WHERE entity_id = $1 AND action = 'link'", [grantee]);
  assert.equal(grants.rows.length, 1);
  assert.equal(grants.rows[0].after_data.permission, 'Sistema.Controle de Acesso.visualizar');
  assert.equal(grants.rows[0].after_data.reason, 'Revisão de acesso');

  assert.equal((await readGrantee()).elegivelParaConcederLeitura, false);
  assert.equal((await readGrantee()).elegivelParaRevogarLeitura, true);
  const revokeRead = async (target: string, expectedVersion?: string) => fetch(endpoint + '/' + target + '/revogacao-leitura', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: 'Fim da atribuição', expectedVersion: expectedVersion ?? await readVersion(target) }),
  });
  assert.equal((await revokeRead(grantee)).status, 403);
  await pg.query('UPDATE profiles SET permissoes = $1::jsonb WHERE id = $2', [
    JSON.stringify({ Sistema: { 'Controle de Acesso': ['visualizar', 'criar', 'revogar'] } }), actor,
  ]);
  assert.equal((await revokeRead(secondActor)).status, 404);
  assert.equal((await revokeRead(grantee, '0')).status, 409);

  await pg.exec("ALTER TABLE audit_logs ADD CONSTRAINT reject_revocation CHECK (action <> 'update')");
  assert.equal((await revokeRead(grantee)).status, 503);
  assert.deepEqual(await granteePermissions(), { ...originalPermissions, Sistema: { 'Controle de Acesso': ['visualizar'] } });
  await pg.exec('ALTER TABLE audit_logs DROP CONSTRAINT reject_revocation');
  assert.equal((await revokeRead(grantee)).status, 204);
  assert.equal((await revokeRead(grantee)).status, 204);
  assert.deepEqual(await granteePermissions(), { ...originalPermissions, Sistema: { 'Controle de Acesso': [] } });
  const revocations = await pg.query<{ after_data: { granted: boolean } }>(
    "SELECT after_data FROM audit_logs WHERE entity_id = $1 AND action = 'update'", [grantee]);
  assert.equal(revocations.rows.length, 1);
  assert.equal(revocations.rows[0].after_data.granted, false);

  assert.equal((await grant(grantee)).status, 204);
  await pg.query("UPDATE profiles SET updated_at = updated_at + interval '1 second' WHERE id = $1", [grantee]);
  assert.equal((await readGrantee()).elegivelParaRevogarLeitura, false);
  assert.equal((await revokeRead(grantee)).status, 409);
  assert.deepEqual(await granteePermissions(), { ...originalPermissions, Sistema: { 'Controle de Acesso': ['visualizar'] } });

  await pg.query(
    `INSERT INTO audit_logs (group_id, empresa_id, entity, action, after_data)
     VALUES ($1, $2, 'VinculoAcesso', 'link', '{"permission":"other","granted":true}'::jsonb),
            ($1, $2, 'VinculoAcesso', 'update', '{"permission":"Sistema.Controle de Acesso.visualizar","granted":true}'::jsonb)`,
    [group, company],
  );
  assert.deepEqual(await readActivity(),
    { inativacoes: 2, reativacoes: 1, concessoesLeitura: 2, revogacoesLeitura: 1, days: 30 });

  await pg.query("UPDATE profiles SET permissoes = '{}' WHERE id = $1", [actor]);
  const revoked = await fetch(endpoint + '?after=' + page.meta.nextCursor, { headers });
  assert.equal(revoked.status, 403);
  assert.equal((await revoked.json()).data, undefined);
  await t.test('provisions a least-privilege membership with atomic audit after the candidate migration', async () => {
    const groupActor = id(15);
    const identity = id(40);
    await pg.exec(`
      UPDATE profiles SET auth_user_id = id;
      ALTER TABLE profiles ADD CONSTRAINT profiles_auth_user_id_key UNIQUE (auth_user_id);
      ALTER TABLE profiles ADD COLUMN email text;
      ALTER TABLE profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
      UPDATE profiles SET email = id::text || '@example.invalid';
      ALTER TABLE profiles ALTER COLUMN email SET NOT NULL;
      CREATE UNIQUE INDEX idx_profiles_email_lower ON profiles ((lower(email)));
    `);
    await pg.query('UPDATE profiles SET auth_user_id = $1, ativo = true WHERE id = $2', [identity, actor]);
    await pg.query(`UPDATE profiles SET permissoes = '{"Sistema":{"Controle de Acesso":["visualizar","criar"]}}' WHERE id = $1`, [groupActor]);

    const { rows: [source] } = await pg.query<{ version: string }>(
      'SELECT extract(epoch FROM updated_at)::text AS version FROM profiles WHERE id = $1', [actor],
    );
    const guard = new PostgresRbacGuard(db);
    const context = { actorId: groupActor, groupId: group, scopeType: 'grupo' as const, requestId: 'provisioning' };
    const input = { sourceId: actor, destinationId: secondCompany, expectedVersion: source.version, reason: 'Segundo vínculo' };
    await assert.rejects(provisionCompanyMembership(db, guard, context, false, input), /Verified session required/);
    await assert.rejects(provisionCompanyMembership(db, guard, { ...context, scopeType: 'empresa', empresaId: company }, true, input), /Group scope required/);
    await assert.rejects(provisionCompanyMembership(db, guard, { ...context, actorId: id(11) }, true, input));
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, { ...input, destinationId: id(99) }), /Eligible membership/);
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, { ...input, expectedVersion: '0' }), /Membership changed/);

    await pg.query(`UPDATE profiles SET permissoes = '{"*":["visualizar","criar"]}' WHERE id = $1`, [groupActor]);
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, input), { code: 'PERMISSION_DENIED' });
    await pg.query(`UPDATE profiles SET permissoes = '{"Sistema":{"Controle de Acesso":["visualizar","criar"]}}' WHERE id = $1`, [groupActor]);
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, input), /Membership schema is not ready/);
    assert.equal((await pg.query('SELECT id FROM profiles WHERE auth_user_id = $1', [identity])).rows.length, 1);
    await pg.exec(await readFile(new URL('../schema-candidates/profile_identity_multiempresa.sql', import.meta.url), 'utf8'));

    await pg.exec("ALTER TABLE audit_logs ADD CONSTRAINT reject_provisioning CHECK (request_id <> 'provisioning') NOT VALID");
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, input), /reject_provisioning/);
    assert.equal((await pg.query('SELECT id FROM profiles WHERE auth_user_id = $1', [identity])).rows.length, 1);
    await pg.exec('ALTER TABLE audit_logs DROP CONSTRAINT reject_provisioning');

    // Change the actor's grants during the pending write to exercise the final permission check.
    await pg.exec(`
      CREATE FUNCTION revoke_provisioning_read() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        UPDATE profiles SET permissoes = '{"Sistema":{"Controle de Acesso":["criar"]}}'
          WHERE id = NEW.actor_id;
        RETURN NEW;
      END;
      $$;
      CREATE TRIGGER revoke_provisioning_read AFTER INSERT ON audit_logs
        FOR EACH ROW WHEN (NEW.request_id = 'provisioning')
        EXECUTE FUNCTION revoke_provisioning_read();
    `);
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, input), { code: 'PERMISSION_DENIED' });
    assert.equal((await pg.query('SELECT id FROM profiles WHERE auth_user_id = $1', [identity])).rows.length, 1);
    assert.equal((await pg.query("SELECT 1 FROM audit_logs WHERE request_id = 'provisioning'")).rows.length, 0);
    await pg.exec('DROP TRIGGER revoke_provisioning_read ON audit_logs; DROP FUNCTION revoke_provisioning_read()');


    const provision = (scope?: string) => fetch(
      `http://127.0.0.1:${runtimeAddress.port}/api/v1/gestao-acessos/vinculos`, {
        method: 'POST',
        headers: {
          authorization: 'Bearer group-admin',
          'x-group-id': group,
          'content-type': 'application/json',
          ...(scope ? { 'x-empresa-id': scope } : {}),
        },
        body: JSON.stringify(input),
      },
    );
    assert.equal((await fetch(endpoint, { method: 'POST' })).status, 404);
    assert.equal((await provision(company)).status, 403);
    // Model the runtime role and group-bound policies without granting access to the identity registry.
    await pg.exec(`
      CREATE ROLE membership_runtime NOSUPERUSER NOBYPASSRLS;
      GRANT SELECT ON profiles, empresas TO membership_runtime;
      GRANT UPDATE (id) ON profiles, empresas TO membership_runtime;
      GRANT INSERT ON audit_logs TO membership_runtime;
      ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
      ALTER TABLE profiles FORCE ROW LEVEL SECURITY;
      CREATE POLICY membership_runtime_read ON profiles FOR SELECT TO membership_runtime
        USING (group_id::text = current_setting('app.group_id', true));
      CREATE POLICY membership_runtime_lock ON profiles FOR UPDATE TO membership_runtime
        USING (group_id::text = current_setting('app.group_id', true)) WITH CHECK (false);
      ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
      ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
      CREATE POLICY membership_runtime_audit ON audit_logs FOR INSERT TO membership_runtime
        WITH CHECK (group_id::text = current_setting('app.group_id', true));
      SELECT set_config('app.group_id', '${group}', false);
      SET ROLE membership_runtime;
    `);
    assert.equal((await provision()).status, 503);
    await assert.rejects(pg.query('SELECT * FROM profile_identities'), /permission denied/);
    await pg.exec(`
      RESET ROLE;
      GRANT INSERT (auth_user_id, email, full_name, role, ativo, group_id, empresa_id, permissoes)
        ON profiles TO membership_runtime;
      CREATE POLICY membership_runtime_insert ON profiles FOR INSERT TO membership_runtime
        WITH CHECK (group_id::text = current_setting('app.group_id', true) AND empresa_id IS NOT NULL
          AND role = 'user' AND permissoes = '{}'::jsonb);
      SET ROLE membership_runtime;
    `);
    const attempts = await Promise.all([provision(), provision()]);
    assert.deepEqual(attempts.map(response => response.status).sort(), [201, 409]);
    const response = attempts.find(attempt => attempt.status === 201)!;
    assert.match(response.headers.get('cache-control') ?? '', /no-store/);
    const { data: created } = await response.json();
    assert.equal((await provision()).status, 409);
    await pg.exec('RESET ROLE');
    const { rows } = await pg.query('SELECT auth_user_id, empresa_id, role, permissoes FROM profiles WHERE auth_user_id = $1 AND empresa_id = $2', [identity, secondCompany]);
    assert.deepEqual(rows, [{ auth_user_id: identity, empresa_id: secondCompany, role: 'user', permissoes: {} }]);
    await assert.rejects(provisionCompanyMembership(db, guard, context, true, input), /already has a membership/);
    const receipts = await pg.query(
      `SELECT entity_id, action, empresa_id, after_data FROM audit_logs
       WHERE entity = 'VinculoAcesso' AND group_id = $1 AND after_data->>'source_profile_id' = $2`,
      [group, actor],
    );
    assert.deepEqual(receipts.rows, [{ entity_id: created.id, action: 'create', empresa_id: secondCompany,
      after_data: { source_profile_id: actor, reason: input.reason } }]);

    activeActor = groupActor;
    const historyUrl = endpoint + '/' + created.id + '/historico';
    activeCompany = company;
    const sourceHistory = await fetch(historyUrl, { headers });
    assert.equal(sourceHistory.status, 200);
    assert.deepEqual((await sourceHistory.json()).data, []);
    activeCompany = secondCompany;
    const destinationHistory = await fetch(historyUrl, { headers });
    assert.equal(destinationHistory.status, 200);
    const { data: history } = await destinationHistory.json();
    assert.equal(history.length, 1);
    assert.equal(history[0].action, 'create');
    assert.equal(history[0].reason, input.reason);
  });

});
