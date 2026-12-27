import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { PGlite } from '@electric-sql/pglite';
import type { QueryResultRow } from 'pg';
import { mountAccessMembershipRoutes } from '../src/api/accessMembershipRoutes.js';
import { createErrorHandler } from '../src/middleware/errorHandler.js';
import { PostgresRbacGuard } from '../src/db/rbacGuard.js';
import type { DbClient } from '../src/db/client.js';

test('access membership reads enforce company scope, permission and pagination', async t => {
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
  assert.deepEqual(await readActivity(), { inativacoes: 2, reativacoes: 1, days: 30 });
  activeActor = id(15);
  activeCompany = undefined;
  assert.deepEqual(await readActivity(), { inativacoes: 2, reativacoes: 2, days: 30 });
  activeActor = actor;
  activeCompany = company;

  await pg.query("UPDATE profiles SET updated_at = updated_at + interval '1 second' WHERE id = $1", [id(14)]);
  assert.equal(await canRestore(), false);
  assert.equal((await restore()).status, 409);
  assert.deepEqual((await pg.query('SELECT ativo FROM profiles WHERE id = $1', [id(14)])).rows, [{ ativo: false }]);

  await pg.query("UPDATE profiles SET permissoes = '{}' WHERE id = $1", [actor]);
  const revoked = await fetch(endpoint + '?after=' + page.meta.nextCursor, { headers });
  assert.equal(revoked.status, 403);
  assert.equal((await revoked.json()).data, undefined);
});
