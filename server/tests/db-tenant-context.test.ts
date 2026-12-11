import type { Request, Response } from 'express';
import { createErrorHandler } from '../src/middleware/errorHandler.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Pool } from 'pg';
import { createPoolDbClient, type DbQueryExecutor } from '../src/db/client.ts';
import { createDbClient } from '../src/db/client.ts';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';

const A = { groupId: '11111111-1111-4111-8111-111111111111', empresaId: '22222222-2222-4222-8222-222222222222' };
const B = { groupId: '33333333-3333-4333-8333-333333333333', empresaId: '44444444-4444-4444-8444-444444444444' };
function fixture(failRollback = false) {
  const events: { id: number; sql: string; params?: unknown[] }[] = [];
  const releases: boolean[] = [];
  let count = 0;
  const pool = {
    query: async (sql: string) => { events.push({ id: 0, sql }); return { rows: [] }; },
    connect: async () => { const id = ++count; return {
      query: async (sql: string, params?: unknown[]) => {
        events.push({ id, sql, params });
        if (sql === 'FAIL' || (failRollback && sql === 'ROLLBACK')) throw new Error(sql);
        return { rows: [{ id, params }] };
      }, release: (discard: boolean) => { releases.push(discard); },
    }; }, end: async () => {},
  } as unknown as Pool;
  return { db: createPoolDbClient(pool), events, releases };
}
test('Tenant context: bootstrap raw, scoped queries isolated and immutable', async () => {
  const { db, events } = fixture();
  await db.query('BOOTSTRAP');
  assert.deepEqual(events, [{ id: 0, sql: 'BOOTSTRAP' }]);
  const input = { ...A };
  await Promise.all([
    db.withTenantContext!(input, async () => { input.groupId = B.groupId; await Promise.resolve(); await db.query('A'); }),
    db.withTenantContext!(B, async () => { await db.query('B'); await db.query('B2'); }),
  ]);
  const configs = events.filter(e => e.sql.includes('set_config'));
  assert.equal(configs.length, 3);
  assert.deepEqual(configs.find(e => events.some(x => x.id === e.id && x.sql === 'A'))?.params, [A.groupId, A.empresaId]);
  assert.equal(new Set(configs.map(e => e.id)).size, 3);
  await db.query('AFTER'); assert.equal(events.at(-1)?.id, 0);
});
test('Tenant context: nested binding cannot revive an expired outer HTTP lifetime', async () => {
  const { db, events } = fixture(); let alive = true;
  await db.withTenantContext!(A, async () => {
    alive = false;
    await assert.rejects(db.query('EXPIRED_OUTER'), /TENANT_CONTEXT_EXPIRED/);
    assert.throws(() => db.withTenantContext!(A, () => db.query('REVIVED_NESTED')), /TENANT_CONTEXT_EXPIRED/);
  }, () => alive);
  assert.equal(events.length, 0);
});

test('Tenant context: nested binding refuses group/company changes before a transaction starts', async () => {
  const { db, events } = fixture();
  await db.withTenantContext!(A, async () => {
    for (const scope of [B, { ...A, empresaId: B.empresaId }, { ...B, empresaId: A.empresaId }]) {
      assert.throws(() => db.withTenantContext!(scope, () => db.query('WRONG_TENANT')), /TENANT_CONTEXT_MISMATCH/);
    }
    assert.equal(events.length, 0);
    await db.withTenantContext!(A, () => db.query('SAME_TENANT'));
  });
  assert.deepEqual(events.find(item => item.sql.includes('set_config'))?.params, [A.groupId, A.empresaId]);
  assert.equal(events.filter(item => item.sql === 'SAME_TENANT').length, 1);
});

test('Tenant context: nested lifetime inherits later outer expiry and can only become stricter', async () => {
  for (const expire of ['outer', 'inner']) {
    const { db, events } = fixture(); let outerAlive = true, innerAlive = true;
    await db.withTenantContext!(A, () => db.withTenantContext!(A, async () => {
      if (expire === 'outer') outerAlive = false; else innerAlive = false;
      await assert.rejects(db.query('LATE_NESTED'), /TENANT_CONTEXT_EXPIRED/);
    }, () => innerAlive), () => outerAlive);
    assert.equal(events.length, 0);
  }
});

test('Tenant context: nested transaction shares executor, caught failure still rolls back', async () => {
  const { db, events, releases } = fixture();
  await assert.rejects(db.withTenantContext!(A, () => db.withTransaction(async outer => {
    await outer.query('WRITE');
    await assert.rejects(db.withTransaction(async inner => { assert.equal(inner, outer); throw new Error('intermediate'); }));
  })), /TRANSACTION_ROLLBACK_REQUIRED/);
  assert.equal(events.filter(e => e.sql === 'BEGIN').length, 1);
  assert.equal(events.filter(e => e.sql === 'COMMIT').length, 0);
  assert.equal(events.filter(e => e.sql === 'ROLLBACK').length, 1);
  assert.deepEqual(releases, [false]);
});
test('Tenant context: mismatch aborts, expired executor and HTTP lifetime cannot issue SQL', async () => {
  const { db, events } = fixture(); let late: DbQueryExecutor;
  await assert.rejects(db.withTenantContext!(A, () => db.withTransaction(async q => {
    assert.throws(() => db.withTenantContext!(B, () => undefined), /TENANT_MISMATCH/);
  })), /ROLLBACK_REQUIRED/);
  await db.withTenantContext!(A, () => db.withTransaction(async q => { late = q; }));
  const before = events.length;
  await assert.rejects(late!.query('LATE'), /EXECUTOR_EXPIRED/);
  let alive = true;
  await db.withTenantContext!(A, async () => { alive = false; await assert.rejects(db.query('LATE_HTTP'), /CONTEXT_EXPIRED/); }, () => alive);
  assert.equal(events.length, before);
});
test('Tenant context: failed rollback discards connection and original failure survives', async () => {
  const { db, releases } = fixture(true);
  await assert.rejects(db.withTenantContext!(A, () => db.withTransaction(q => q.query('FAIL'))), /^Error: FAIL$/);
  assert.deepEqual(releases, [true]);
});
test('Unscoped bootstrap transaction preserves existing savepoint recovery contract', async () => {
  const {db,events}=fixture();
  await db.withTransaction(async q=>{
    await q.query('SAVEPOINT existing');
    await assert.rejects(q.query('FAIL'),/^Error: FAIL$/);
    await q.query('ROLLBACK TO SAVEPOINT existing');
    await q.query('WRITE_AFTER_RECOVERY');
  });
  assert.equal(events.at(-1)?.sql,'COMMIT');
  assert.equal(events.filter(e=>e.sql.includes('set_config')).length,0);
});
test('Verified Auth context is readonly, UUID-bound, transaction-local and cannot mix with data tenant',async()=>{
  const {db,events}=fixture();
  await db.withAuthIdentity!(A.groupId,q=>q.query('AUTH_PROFILE'));
  const guc=events.find(e=>e.sql.includes('app.auth_user_id'));
  assert.deepEqual(guc?.params,[A.groupId]);assert.equal(events.some(e=>e.sql==='SET TRANSACTION READ ONLY'),true);
  assert.equal(events.some(e=>e.sql.includes('app.group_id')),false);
  await assert.rejects(db.withAuthIdentity!('fabricated',q=>q.query('AUTH_PROFILE')),/AUTH_CONTEXT_INVALID/);
  await db.withTenantContext!(A,()=>assert.rejects(db.withAuthIdentity!(A.groupId,q=>q.query('AUTH_PROFILE')),/MIXED_WITH_DATA/));
});
test('Tenant HTTP boundary: verified Auth only, bootstrap outside, public paths excluded and lifetime closed', async () => {
  const config = loadConfig({NODE_ENV:'test',ERP_ENV:'dev',REQUIRE_DATABASE:'false',ERP_AUTH_MODE:'supabase_user',SUPABASE_URL:'https://auth.example.test',SUPABASE_ANON_KEY:'synthetic'});
  const db = createDbClient(config); const installed: unknown[]=[]; let lifetime: (()=>boolean)|undefined; let inside=false;
  db.query = async () => { assert.equal(inside,false,'Auth bootstrap must remain outside tenant'); return {rows:[{id:A.groupId}],rowCount:1,command:'SELECT',oid:0,fields:[]} as any; };
  db.withTenantContext = (scope,fn,alive) => { installed.push(scope); lifetime=alive; inside=true; try{return fn();}finally{inside=false;} };
  const {app} = createApp({config,db,useMemory:true,tenantContextEnabled:true,authFetchImpl:async()=>new Response(JSON.stringify({id:A.groupId}),{status:200})});
  const server=app.listen(0); await new Promise<void>(resolve=>server.once('listening',resolve));
  const address=server.address(); assert(address && typeof address!=='string'); const base=`http://127.0.0.1:${address.port}`;
  try {
    await fetch(`${base}/health`,{headers:{'x-group-id':A.groupId}}); assert.equal(installed.length,0);
    const forged=await fetch(`${base}/api/v1/marcas`,{headers:{'x-group-id':A.groupId,'x-empresa-id':A.empresaId}});
    assert.equal(forged.status,401); assert.equal(installed.length,0);
    await fetch(`${base}/api/v1/marcas`,{headers:{authorization:'Bearer synthetic.jwt','x-group-id':A.groupId,'x-empresa-id':A.empresaId}});
    assert.deepEqual(installed,[A]); assert.equal(lifetime!(),false);
  } finally {await new Promise<void>(resolve=>server.close(()=>resolve()));}
  const dev=loadConfig({NODE_ENV:'test',ERP_ENV:'dev',REQUIRE_DATABASE:'false'});
  const other=createApp({config:dev,db,useMemory:true,tenantContextEnabled:true}).app.listen(0);
  await new Promise<void>(resolve=>other.once('listening',resolve)); const addr=other.address(); assert(addr&&typeof addr!=='string');
  try {await fetch(`http://127.0.0.1:${addr.port}/api/v1/marcas`,{headers:{'x-group-id':A.groupId,'x-empresa-id':A.empresaId,'x-actor-id':A.groupId}});assert.equal(installed.length,1);}
  finally{await new Promise<void>(resolve=>other.close(()=>resolve()));}
});

test('Tenant HTTP: client abort expires the old request while the new scope remains available', { timeout: 10000 }, async t => {
  const config = loadConfig({
    NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false',
    ERP_AUTH_MODE: 'supabase_user', SUPABASE_URL: 'https://auth.example.test', SUPABASE_ANON_KEY: 'synthetic',
  });
  const { db, events } = fixture();
  const authDb = createDbClient(config);
  authDb.query = async () => ({ rows: [{ id: A.groupId }], rowCount: 1, command: 'SELECT', oid: 0, fields: [] } as any);
  const oldStarted = Promise.withResolvers<void>();
  const releaseOld = Promise.withResolvers<void>();
  const oldResult = Promise.withResolvers<unknown>();
  const cancellationLogged = Promise.withResolvers<unknown[]>();
  const info = t.mock.method(console, 'info', (...args: unknown[]) => cancellationLogged.resolve(args));
  const errors = t.mock.method(console, 'error', () => {});
  const { app } = createApp({
    config, db, authDb, useMemory: true, tenantContextEnabled: true,
    authFetchImpl: async () => Response.json({ id: A.groupId }),
    tenantGuard: { assertEmpresaInGroup: async () => {} } as never,
    rbacGuard: {
      async assertAllowed(ctx) {
        if (ctx.empresaId === A.empresaId) {
          oldStarted.resolve();
          await releaseOld.promise;
          try { await db.query('OLD_SQL'); oldResult.resolve(null); }
          catch (error) { oldResult.resolve(error); throw error; }
        } else {
          await db.query('NEW_SQL');
        }
      },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');

  // Attach to the underlying response before the application handles the request.
  const oldClosed = Promise.withResolvers<void>();
  server.prependListener('request', (req, res) => {
    if (req.headers['x-empresa-id'] === A.empresaId) res.once('close', oldClosed.resolve);
  });
  const get = (scope: typeof A, signal?: AbortSignal) => fetch(
    `http://127.0.0.1:${address.port}/api/v1/marcas`,
    { signal, headers: { authorization: 'Bearer synthetic', 'x-group-id': scope.groupId, 'x-empresa-id': scope.empresaId, 'x-request-id': scope === A ? 'cancelled-fixture' : 'active-fixture' } },
  );
  const abort = new AbortController();
  try {
    const old = get(A, abort.signal).catch(error => error);
    await oldStarted.promise;
    abort.abort();
    assert.equal((await old).name, 'AbortError');
    await oldClosed.promise;

    const current = await get(B);
    assert.equal(current.status, 200);
    await current.arrayBuffer();
    releaseOld.resolve();
    assert.match(String(await oldResult.promise), /TENANT_CONTEXT_EXPIRED/);
    assert.deepEqual(await cancellationLogged.promise, ['[erp-api]', 'cancelled-fixture', 'CLIENT_REQUEST_CANCELLED']);
    assert.equal(info.mock.callCount(), 1);
    assert.equal(errors.mock.callCount(), 0);
    assert.equal(events.some(event => event.sql === 'OLD_SQL'), false);
    const currentSql = events.find(event => event.sql === 'NEW_SQL');
    assert.ok(currentSql);
    assert.deepEqual(events.find(event => event.id === currentSql.id && event.sql.includes('set_config'))?.params, [B.groupId, B.empresaId]);
  } finally {
    abort.abort();
    releaseOld.resolve();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test('Tenant HTTP: log cancellation only when the response closed before finishing', t => {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false' });
  const handler = createErrorHandler(config);
  const cancelled = new Error('TENANT_CONTEXT_EXPIRED');
  const info = t.mock.method(console, 'info', () => {});
  const errors = t.mock.method(console, 'error', () => {});
  const req = { requestId: 'fixture-request' } as Request;
  const statuses: number[] = [];
  const response = (destroyed: boolean, writableFinished: boolean) => ({
    destroyed, writableFinished,
    status(code: number) { statuses.push(code); return this; },
    json() {},
  }) as unknown as Response;
  const next = () => { assert.fail('The error handler owns the response'); };

  handler(cancelled, req, response(true, false), next);
  assert.deepEqual(statuses, []);
  assert.equal(errors.mock.callCount(), 0);
  assert.deepEqual(info.mock.calls[0]?.arguments, ['[erp-api]', 'fixture-request', 'CLIENT_REQUEST_CANCELLED']);

  handler(cancelled, req, response(false, false), next);
  handler(cancelled, req, response(true, true), next);
  handler(new Error('unexpected'), req, response(true, false), next);
  assert.deepEqual(statuses, [500, 500, 500]);
  assert.equal(info.mock.callCount(), 1);
  assert.equal(errors.mock.callCount(), 3);
});
