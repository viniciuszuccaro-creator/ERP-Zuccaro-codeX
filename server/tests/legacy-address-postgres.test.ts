import { createServer } from 'node:http';
import { once } from 'node:events';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { realCrmFixture } from './helpers/crmPostgresFixture.ts';
import { SEED_IDS as ID } from '../scripts/seedDevIds.ts';
import { createPoolDbClient, type DbClient, type DbQueryExecutor } from '../src/db/client.ts';
import { PostgresClienteLocalRepository } from '../src/repositories/postgresClienteLocalRepository.ts';
import { PostgresClienteRepository } from '../src/repositories/postgresClienteRepository.ts';
import { PostgresAuditRepository } from '../src/audit/auditRepository.ts';
import { PostgresRbacGuard, type RbacGuard } from '../src/db/rbacGuard.ts';
import type { RequestContext } from '../src/audit/types.ts';
import { PostgresTenantGuard } from '../src/db/tenantGuard.ts';
import { ClienteLocalService } from '../src/services/clienteLocalService.ts';
import { criarTransacaoEnderecoPilotoPostgres, persistirEnderecoClienteGrupoLegado,
  fingerprintEnderecoLegado } from '../../scripts/legado/persistencia-endereco-legado.mjs';

const url = process.env.LEGACY_ADDRESS_PG_TEST_URL;
test('legacy address PostgreSQL: canonical service, audit and ledger are atomic under first-insert contention',
  { skip: !url }, async t => {
    if (!url) throw new Error('ISOLATED_TEST_URL_REQUIRED');
    const f = await realCrmFixture(url, { restrictedLogin: true });
    try {
      const permissions = { Cadastros: { cliente: ['importar'], cliente_local: ['visualizar', 'criar', 'editar', 'inativar', 'restaurar'] } };
      await f.admin.query('UPDATE profiles SET permissoes=$1::jsonb,empresa_id=NULL WHERE id=$2', [JSON.stringify(permissions), ID.runtimeActorA]);
      await f.admin.query('UPDATE clientes SET empresa_id=NULL WHERE id=$1', [ID.clientePfA]);
      await f.exec(`GRANT SELECT ON clientes,cliente_locais,cliente_local_finalidades TO "${f.role}";
        GRANT UPDATE(updated_at) ON clientes TO "${f.role}";
        GRANT INSERT,UPDATE ON cliente_locais,cliente_local_finalidades TO "${f.role}";
        CREATE TABLE pilot_worker_map(group_id uuid NOT NULL,source_key text NOT NULL,cliente_id uuid NOT NULL REFERENCES clientes(id),
          source_fingerprint text NOT NULL,payload_hash text NOT NULL,payload_json jsonb NOT NULL,raw_source_json jsonb NOT NULL,
          target_id uuid NOT NULL REFERENCES cliente_locais(id),snapshot jsonb NOT NULL,revision integer NOT NULL,
          state text NOT NULL CHECK(state IN ('APPLIED','REVERTED')),transformation_json jsonb NOT NULL,
          PRIMARY KEY(group_id,source_key));
        ALTER TABLE pilot_worker_map ENABLE ROW LEVEL SECURITY;
        ALTER TABLE pilot_worker_map FORCE ROW LEVEL SECURITY;
        GRANT SELECT,INSERT,UPDATE ON pilot_worker_map TO "${f.role}";`);
      for (const table of ['clientes', 'cliente_locais', 'cliente_local_finalidades', 'pilot_worker_map']) await f.exec(`
        CREATE POLICY address_fixture_scope ON ${table} FOR ALL TO "${f.role}"
        USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
          AND NULLIF(current_setting('app.empresa_id',true),'') IS NULL)
        WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
          AND NULLIF(current_setting('app.empresa_id',true),'') IS NULL)`);
      await f.exec(`CREATE POLICY address_fixture_audit ON audit_logs FOR INSERT TO "${f.role}"
        WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid AND empresa_id IS NULL);`);
      assert(f.data.pool);
      const db = createPoolDbClient(f.data.pool), realRbac = new PostgresRbacGuard(db);
      const ctx = { groupId: ID.groupA, empresaId: null, actorId: ID.runtimeActorA, requestId: randomUUID() };
      let failAudit = false, denyLate = false, auditSeen = false, expired: DbClient | undefined;
      const identities = new Set<string>();
      const observed: DbClient = { ...db, withTransaction: fn => db.withTransaction(q => {
        const tracked: DbQueryExecutor = { query: async (sql, values) => {
          if (/INSERT INTO (?:cliente_locais|audit_logs|pilot_worker_map)/.test(sql)) {
            const stamp = (await q.query<{ pid: number; tx: string }>('SELECT pg_backend_pid() AS pid,txid_current()::text AS tx')).rows[0];
            identities.add(stamp.pid + ':' + stamp.tx);
          }
          return q.query(sql, values);
        } };
        return fn(tracked);
      }) };
      const factory = (context: RequestContext = ctx) => criarTransacaoEnderecoPilotoPostgres({ db: observed, ctx: context,
        rbacGuard: { assertAllowed: async (...args: Parameters<typeof realRbac.assertAllowed>) => {
          if (denyLate && auditSeen) throw new Error('SYNTHETIC_LATE_PERMISSION_DENIED');
          return realRbac.assertAllowed(...args);
        } }, criarServico: (bound: DbClient, rbac: RbacGuard) => {
          expired = bound; const audit = new PostgresAuditRepository(bound);
          return new ClienteLocalService(new PostgresClienteLocalRepository(bound), new PostgresClienteRepository(bound), {
            listByEntity: audit.listByEntity.bind(audit), append: async (entry, executor) => {
              if (failAudit) throw new Error('SYNTHETIC_AUDIT_FAILURE');
              await audit.append(entry, executor); auditSeen = true;
            },
          }, new PostgresTenantGuard(bound), rbac);
        } });
      const emptyConflicts: string[] = [];
      let sourceSequence = 10;
      const source = (key: string = randomUUID()) => ({ groupId: ID.groupA, clienteId: ID.clientePfA, key, conflicts: emptyConflicts,
        fingerprint: 'a'.repeat(64), raw: { synthetic: true, sourceAddressId: key }, transformation: { version: 'synthetic-explicit-fields-v1' },
        payload: { nome: 'SYNTHETIC ADDRESS', cep: '00000000', logradouro: 'SYNTHETIC STREET', numero: String(++sourceSequence),
          bairro: 'SYNTHETIC DISTRICT', cidade: 'SYNTHETIC CITY', uf: 'SP', pais: 'BRASIL', origem: 'MIGRACAO',
          legacy_id: key, source_system: 'SYNTHETIC_ADDRESS_344', migration_batch: ctx.requestId,
          finalidades: [{ finalidade: 'ENTREGA', principal: false }] } });
      const apply = (s: ReturnType<typeof source>, transaction = factory()) => persistirEnderecoClienteGrupoLegado(s, { transaction });
      const counts = async () => (await f.admin.query<{ addresses: number; maps: number; audits: number }>(`SELECT
        (SELECT count(*)::int FROM cliente_locais WHERE source_system='SYNTHETIC_ADDRESS_344') AS addresses,
        (SELECT count(*)::int FROM pilot_worker_map) AS maps,
        (SELECT count(*)::int FROM audit_logs WHERE request_id=$1) AS audits`, [ctx.requestId])).rows[0];

      await t.test('one real transaction owns canonical address, audit and ledger; replay is read-only', async () => {
        identities.clear(); const s = source(), first = await apply(s), after = await counts();
        assert.equal(first.created, true); assert.equal(identities.size, 1);
        assert.deepEqual(after, { addresses: 1, maps: 1, audits: 1 });
        const again = await apply(s); assert.equal(again.id, first.id); assert.equal(again.created, false);
        assert.deepEqual(await counts(), after);
        assert(expired); await assert.rejects(expired.query('SELECT 1'), /EXECUTOR_EXPIRED/);
      });
      await t.test('audit failure, map SQL failure and late denial roll back all three writes', async () => {
        const before = await counts(); failAudit = true;
        await assert.rejects(apply(source()), /SYNTHETIC_AUDIT_FAILURE/); failAudit = false;
        assert.deepEqual(await counts(), before);
        await f.exec(`CREATE FUNCTION address_map_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
          IF NEW.source_key='synthetic-map-failure' THEN RAISE EXCEPTION 'SYNTHETIC_MAP_FAILURE'; END IF; RETURN NEW; END $$;
          CREATE TRIGGER address_map_fail BEFORE INSERT ON pilot_worker_map FOR EACH ROW EXECUTE FUNCTION address_map_fail();`);
        await assert.rejects(apply(source('synthetic-map-failure')), /SYNTHETIC_MAP_FAILURE/);
        assert.deepEqual(await counts(), before);
        auditSeen = false; denyLate = true;
        await assert.rejects(apply(source()), /SYNTHETIC_LATE_PERMISSION_DENIED/); denyLate = false;
        assert.deepEqual(await counts(), before);
      });
      await t.test('incomplete or conflicting fields, foreign parent and company context cannot be written', async () => {
        const before = await counts(), s = source();
        for (const field of ['numero', 'pais']) await assert.rejects(apply({ ...s, payload: { ...s.payload, [field]: '' } }), /FIELDS_UNPROVEN/);
        await assert.rejects(apply({ ...s, conflicts: ['SOURCE_CONFLICT'] }), /FIELDS_UNPROVEN/);
        await assert.rejects(apply({ ...s, clienteId: ID.clientePjB }), /MAP_SCOPE_DENIED/);
        assert.throws(() => factory({ ...ctx, empresaId: ID.empresaA }), /TRANSACTION_CONTRACT_REQUIRED/);
        assert.deepEqual(await counts(), before);
      });
      await t.test('two real connections queue before the first ledger insertion, then converge without duplicates', async () => {
        assert(f.admin.pool); const blocker = await f.admin.pool.connect(), s = source(), before = await counts();
        let attempts: Promise<unknown>[] = [];
        try {
          await blocker.query('BEGIN'); await blocker.query(`SET LOCAL search_path TO "${f.schema}",pg_catalog`);
          await blocker.query('SELECT id FROM clientes WHERE id=$1 FOR UPDATE', [ID.clientePfA]);
          attempts = [apply(s), apply(s)];
          let queued = false;
          for (let i = 0; i < 100; i++) {
            const n = (await f.admin.query<{ n: number }>(`SELECT count(*)::int AS n FROM pg_stat_activity
              WHERE usename=$1 AND wait_event_type='Lock' AND query LIKE 'SELECT id FROM clientes%'`, [f.role])).rows[0].n;
            if (n === 2) { queued = true; break; }
            await new Promise(resolve => setTimeout(resolve, 25));
          }
          assert.equal(queued, true, 'Both connections must demonstrably contend on the parent before map load');
        } finally { await blocker.query('ROLLBACK'); blocker.release(); }
        const results = await Promise.all(attempts);
        assert.equal(results.filter(r => r && typeof r === 'object' && 'created' in r && r.created === true).length, 1);
        assert.deepEqual(await counts(), { addresses: before.addresses + 1, maps: before.maps + 1, audits: before.audits + 1 });
      });
      await t.test('reversal rejects a different source or batch without writes and is idempotent', async () => {
        const original = source();
        const created = await apply(original);
        assert.equal(created.created, true);
        const revert = (value: ReturnType<typeof source>) =>
          persistirEnderecoClienteGrupoLegado(value, { transaction: factory(), action: 'revert' });
        const snapshot = async () => (await f.admin.query(`SELECT
          (SELECT to_jsonb(l) FROM cliente_locais l WHERE id=$1) AS address,
          (SELECT jsonb_agg(to_jsonb(p) ORDER BY p.finalidade)
            FROM cliente_local_finalidades p WHERE cliente_local_id=$1) AS purposes,
          (SELECT to_jsonb(m) FROM pilot_worker_map m WHERE group_id=$2 AND source_key=$3) AS ledger,
          (SELECT count(*)::int FROM audit_logs WHERE request_id=$4) AS audits`,
        [created.id, original.groupId, original.key, ctx.requestId])).rows[0];
        const assertRefusals = async (before: Awaited<ReturnType<typeof snapshot>>) => {
          for (const change of [{ migration_batch: randomUUID() }, { source_system: 'OTHER_SYNTHETIC_SOURCE' }]) {
            await assert.rejects(revert({ ...original, payload: { ...original.payload, ...change } }),
              { code: 'WORKER_REVERSAL_SCOPE_DENIED' });
            assert.deepEqual(await snapshot(), before);
          }
        };
        const before = await snapshot();
        assert.equal(before.address.ativo, true);
        assert.equal(before.ledger.state, 'APPLIED');
        await assertRefusals(before);
        assert.deepEqual(await revert(original), { reverted: true });
        const after = await snapshot();
        assert.equal(after.address.ativo, false);
        assert.equal(after.ledger.state, 'REVERTED');
        assert.equal(after.audits, before.audits + 1);
        assert.deepEqual(await revert(original), { reverted: false });
        assert.deepEqual(await snapshot(), after);
        await assertRefusals(after);
      });
      await t.test('partial fiscal address preserves its sole purpose and reverses without activating it', async () => {
        const base = source();
        const fiscal = { ...base, payload: { ...base.payload, nome: '', numero: '', pais: '',
          endereco_incompleto: true, ativo: false, imported_at: new Date().toISOString(),
          finalidades: [{ finalidade: 'FISCAL', principal: false }] } };
        const options = { transaction: factory(), reviewOnly: true };
        const before = await counts();
        const created = await persistirEnderecoClienteGrupoLegado(fiscal, options);
        assert.equal(created.created, true);
        const local = await f.admin.query(`SELECT ativo, numero, pais, endereco_incompleto
          FROM cliente_locais WHERE id=$1`, [created.id]);
        assert.deepEqual(local.rows, [{ ativo: false, numero: '', pais: '', endereco_incompleto: true }]);
        const purposes = await f.admin.query(`SELECT finalidade, principal
          FROM cliente_local_finalidades WHERE cliente_local_id=$1`, [created.id]);
        assert.deepEqual(purposes.rows, [{ finalidade: 'FISCAL', principal: false }]);
        assert.equal((await persistirEnderecoClienteGrupoLegado(fiscal, options)).created, false);
        assert.deepEqual(await counts(), { addresses: before.addresses + 1, maps: before.maps + 1, audits: before.audits + 1 });
        const revert = { ...options, action: 'revert' as const };
        const divergent = { ...fiscal, payload: { ...fiscal.payload, legacy_id: randomUUID() } };
        await assert.rejects(persistirEnderecoClienteGrupoLegado(divergent, revert),
          { code: 'LEGACY_ADDRESS_IDENTITY_CHANGED' });
        assert.deepEqual(await counts(), { addresses: before.addresses + 1, maps: before.maps + 1, audits: before.audits + 1 });
        assert.equal((await persistirEnderecoClienteGrupoLegado(fiscal, revert)).reverted, true);
        assert.equal((await persistirEnderecoClienteGrupoLegado(fiscal, revert)).reverted, false);
        const after = await f.admin.query('SELECT ativo FROM cliente_locais WHERE id=$1', [created.id]);
        assert.deepEqual(after.rows, [{ ativo: false }]);
      });
      await t.test('partial native address review: no defaults, no operational eligibility, exact replay and scoped reversal', async () => {
        const s={...source(),payload:{...source().payload,nome:'',numero:'',pais:'',
          endereco_incompleto:true,ativo:false,imported_at:new Date().toISOString()}};
        s.payload.legacy_id=s.key;
        const review=(value= s)=>persistirEnderecoClienteGrupoLegado(value,{transaction:factory(),reviewOnly:true});
        const before=await counts();
        await assert.rejects(apply(s),/REVIEW_SCOPE_REQUIRED/);
        const created=await review();
        assert.equal(created.created,true);
        const row=(await f.admin.query<Record<string,unknown>>('SELECT to_jsonb(l) AS row FROM cliente_locais l WHERE id=$1',[created.id])).rows[0].row as Record<string,unknown>;
        assert.equal(row.ativo,false);assert.equal(row.endereco_incompleto,true);
        for(const key of ['nome','numero','pais'])assert.equal(row[key],'');
        assert.equal(row.logradouro,s.payload.logradouro);
        const map=(await f.admin.query<{raw_source_json:unknown}>('SELECT raw_source_json FROM pilot_worker_map WHERE source_key=$1',[s.key])).rows[0];
        assert.equal(fingerprintEnderecoLegado(map.raw_source_json),fingerprintEnderecoLegado(s.raw));
        assert.equal((await review()).created,false);
        assert.deepEqual(await counts(),{addresses:before.addresses+1,maps:before.maps+1,audits:before.audits+1});
        await assert.rejects(factory()(s,({service,ctx:scope}:any)=>
          service.get(scope,s.clienteId,created.id)),{code:'CLIENTE_LOCAL_NOT_FOUND'});
        await assert.rejects(factory()(s,({service,ctx:scope}:any)=>
          service.restore(scope,s.clienteId,created.id)),{code:'MIGRATION_REVIEW_REQUIRED'});
        await assert.rejects(factory()(s,({service,ctx:scope}:any)=>
          service.create(scope,s.clienteId,s.payload)),{code:'VALIDATION_ERROR'});
        await assert.rejects(factory()(s,async({service,ctx:scope}:any)=>{
          await assert.rejects(service.restore(scope,s.clienteId,created.id),{code:'MIGRATION_REVIEW_REQUIRED'});
          return service.create(scope,s.clienteId,s.payload);
        }),{code:'LEGACY_ADDRESS_ROLLBACK_REQUIRED'});
        assert.deepEqual(await counts(),{addresses:before.addresses+1,maps:before.maps+1,audits:before.audits+1});
        assert.equal((await persistirEnderecoClienteGrupoLegado(s,{transaction:factory(),reviewOnly:true,action:'revert'})).reverted,true);
        assert.equal((await persistirEnderecoClienteGrupoLegado(s,{transaction:factory(),reviewOnly:true,action:'revert'})).reverted,false);
        assert.equal((await f.admin.query<{state:string}>('SELECT state FROM pilot_worker_map WHERE source_key=$1',[s.key])).rows[0].state,'REVERTED');
        assert.equal((await f.admin.query<{ativo:boolean}>('SELECT ativo FROM cliente_locais WHERE id=$1',[created.id])).rows[0].ativo,false);
        assert.equal((await counts()).audits,before.audits+2);
        const failing={...s,key:randomUUID(),payload:{...s.payload,legacy_id:randomUUID()}};
        const conserved=await counts();
        failAudit=true;
        try{await assert.rejects(review(failing),/SYNTHETIC_AUDIT_FAILURE/);}finally{failAudit=false;}
        assert.deepEqual(await counts(),conserved);
        auditSeen=false;denyLate=true;
        try{await assert.rejects(review(failing),/SYNTHETIC_LATE_PERMISSION_DENIED/);}finally{denyLate=false;}
        assert.deepEqual(await counts(),conserved);
        const sameStreet={...s,key:randomUUID(),payload:{...s.payload,legacy_id:randomUUID()}};
        const two=await Promise.all([review(sameStreet),review(sameStreet)]);
        assert.equal(two.filter(result=>result.created===true).length,1);
        assert.deepEqual(await counts(),{addresses:conserved.addresses+1,maps:conserved.maps+1,audits:conserved.audits+1});
        await f.admin.query("UPDATE cliente_locais SET referencia='SYNTHETIC_MANUAL_EDIT' WHERE id=$1",[two[0].id]);
        await assert.rejects(persistirEnderecoClienteGrupoLegado(sameStreet,{transaction:factory(),reviewOnly:true,action:'revert'}),/DESTINATION_CHANGED_OUTSIDE_BATCH/);
      });
      await t.test('cadastral address can be edited and reread while replay preserves the edit', async () => {
        const cadastral = source('000042');
        cadastral.payload.finalidades = [{ finalidade: 'CADASTRAL', principal: false }];
        const delivery = await apply(source());
        const imported = await apply(cadastral);
        const service = new ClienteLocalService(new PostgresClienteLocalRepository(db),
          new PostgresClienteRepository(db), new PostgresAuditRepository(db), new PostgresTenantGuard(db), realRbac);
        const inScope = <T>(fn: (context: RequestContext) => Promise<T>) => {
          const context = { ...ctx, requestId: randomUUID() };
          return db.withTenantContext(context, () => fn(context));
        };
        const read = () => inScope(context => service.get(context, cadastral.clienteId, imported.id));
        const before = await read();
        assert.equal(before.legacy_id, '000042');
        assert.deepEqual(before.finalidades.map(row => row.finalidade), ['CADASTRAL']);
        await inScope(context => service.update(context, cadastral.clienteId, imported.id,
          { complemento: 'SYNTHETIC USER EDIT' }));
        await assert.rejects(apply(cadastral), /DESTINATION_CHANGED_OUTSIDE_BATCH/);
        const after = await read();
        assert.equal(after.complemento, 'SYNTHETIC USER EDIT');
        assert.equal(after.legacy_id, before.legacy_id);
        assert.equal(after.source_system, before.source_system);
        assert.deepEqual(after.finalidades, before.finalidades);
        const untouched = await inScope(context => service.get(context, cadastral.clienteId, delivery.id));
        assert.deepEqual(untouched.finalidades.map(row => row.finalidade), ['ENTREGA']);
        assert.notEqual(untouched.complemento, after.complemento);
      });
      await t.test('ENTREGA then CADASTRAL reconciles with canonical HTTP order and replays once', async () => {
        const item = source('000043');
        item.payload.finalidades.push({ finalidade: 'CADASTRAL', principal: false });
        const original = structuredClone(item);
        const before = await counts();
        const first = await apply(item);
        assert.equal(first.created, true);
        assert.deepEqual(await apply(item), { id: first.id, created: false, updated: false });
        assert.deepEqual(item, original);
        assert.deepEqual(await counts(), { addresses: before.addresses + 1, maps: before.maps + 1, audits: before.audits + 1 });

        // Dev headers identify the synthetic caller. Bind the restricted connection to this fixture's group.
        const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', DATABASE_URL: url });
        const { app } = createApp({ config, db, useMemory: false });
        const server = createServer((req, res) => db.withTenantContext(ctx, () => app(req, res)));
        server.listen(0, '127.0.0.1');
        try {
          await once(server, 'listening');
          const address = server.address();
          assert.ok(address && typeof address !== 'string');
          const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/clientes/${item.clienteId}/locais/${first.id}`, {
            headers: { 'x-group-id': ctx.groupId, 'x-actor-id': ctx.actorId },
          });
          assert.equal(response.status, 200);
          const { data } = await response.json();
          assert.equal(data.legacy_id, '000043');
          assert.deepEqual(data.finalidades.map((row: { finalidade: string; principal: boolean }) => ({ finalidade: row.finalidade, principal: row.principal })),
            [...original.payload.finalidades].reverse());
        } finally {
          await new Promise<void>(resolve => server.close(() => resolve()));
        }
      });

      await t.test('reconciliation rejects a changed principal or duplicate purpose and rolls back the patch', async () => {
        const item = source('000044');
        item.payload.finalidades.push({ finalidade: 'CADASTRAL', principal: false });
        const first = await apply(item);
        const before = await counts();
        const { rows: [known] } = await f.admin.query(
          'SELECT snapshot, payload_hash FROM pilot_worker_map WHERE group_id=$1 AND source_key=$2', [item.groupId, item.key]);
        assert.equal(known.payload_hash, fingerprintEnderecoLegado(item.payload));
        const delivery = item.payload.finalidades[0];
        const patch = { complemento: 'SYNTHETIC PATCH' };
        for (const finalidades of [
          [{ ...delivery, principal: true }, item.payload.finalidades[1]],
          [...item.payload.finalidades, delivery],
        ]) {
          const revision = { ...item, payload: { ...item.payload, ...patch, finalidades } };
          await assert.rejects(persistirEnderecoClienteGrupoLegado(revision, {
            transaction: factory(), allowUpdate: true, expectedFingerprint: item.fingerprint,
            expectedSnapshot: fingerprintEnderecoLegado(known.snapshot), patch,
          }), { code: 'LEGACY_ADDRESS_FIELD_RECONCILIATION_FAILED' });
          assert.deepEqual(await counts(), before);
          assert.deepEqual(await apply(item), { id: first.id, created: false, updated: false });
        }
      });

      await t.test('logical reversal and ledger are atomic; outside edits remain protected', async () => {
        const s = source(), first = await apply(s), transaction = factory();
        const before = await counts();
        const divergent = { ...s, payload: { ...s.payload, legacy_id: randomUUID() } };
        const revert = { transaction, action: 'revert' as const };
        await assert.rejects(persistirEnderecoClienteGrupoLegado(divergent, revert),
          { code: 'LEGACY_ADDRESS_IDENTITY_CHANGED' });
        assert.deepEqual(await counts(), before);
        assert.equal((await persistirEnderecoClienteGrupoLegado(s, revert)).reverted, true);
        const map = (await f.admin.query<{ state: string; raw_source_json: unknown }>('SELECT state,raw_source_json FROM pilot_worker_map WHERE source_key=$1', [s.key])).rows[0];
        assert.equal(map.state, 'REVERTED'); assert.equal(fingerprintEnderecoLegado(map.raw_source_json), fingerprintEnderecoLegado(s.raw));
        assert.equal((await f.admin.query<{ ativo: boolean }>('SELECT ativo FROM cliente_locais WHERE id=$1', [first.id])).rows[0].ativo, false);
        assert.equal((await persistirEnderecoClienteGrupoLegado(s, revert)).reverted, false);
        await assert.rejects(persistirEnderecoClienteGrupoLegado(divergent, revert),
          { code: 'LEGACY_ADDRESS_IDENTITY_CHANGED' });
        const current = await counts(); assert.equal(current.addresses, before.addresses); assert.equal(current.audits, before.audits + 1);
        const edited = source(), created = await apply(edited);
        await f.admin.query("UPDATE cliente_locais SET numero='EXTERNAL' WHERE id=$1", [created.id]);
        await assert.rejects(persistirEnderecoClienteGrupoLegado(edited, { transaction: factory(), action: 'revert' }), /DESTINATION_CHANGED_OUTSIDE_BATCH/);
        assert.equal((await f.admin.query<{ state: string }>('SELECT state FROM pilot_worker_map WHERE source_key=$1', [edited.key])).rows[0].state, 'APPLIED');
      });
      await t.test('parent UUID casing preserves replay and reversal while legacy_id stays literal', async () => {
        await f.admin.query('UPDATE clientes SET empresa_id=NULL WHERE id=$1', [ID.clientePjA]);
        const before = await counts(), s = source('AbCd1234-aaaa-4aaa-8aaa-000000000042');
        const upper = { ...s, clienteId: s.clienteId.toUpperCase() };
        assert.notEqual(upper.clienteId, s.clienteId);
        const first = await apply(s);
        assert.equal(first.created, true);
        assert.deepEqual(await persistirEnderecoClienteGrupoLegado(upper, { transaction: factory() }),
          { id: first.id, created: false, updated: false });
        const revert = { transaction: factory(), action: 'revert' as const };
        const other = { ...s, clienteId: ID.clientePjA };
        await assert.rejects(persistirEnderecoClienteGrupoLegado(other, revert), { code: 'WORKER_PARENT_CHANGED' });
        const divergent = { ...upper, payload: { ...s.payload, legacy_id: s.payload.legacy_id.toLowerCase() } };
        await assert.rejects(persistirEnderecoClienteGrupoLegado(divergent, revert), { code: 'LEGACY_ADDRESS_IDENTITY_CHANGED' });
        const applied = { addresses: before.addresses + 1, maps: before.maps + 1, audits: before.audits + 1 };
        assert.deepEqual(await counts(), applied);
        const mixed = { ...s, clienteId: s.clienteId.replace('a', 'A') };
        assert.equal((await persistirEnderecoClienteGrupoLegado(mixed, revert)).reverted, true);
        assert.equal((await persistirEnderecoClienteGrupoLegado(upper, revert)).reverted, false);
        await assert.rejects(persistirEnderecoClienteGrupoLegado(upper, { transaction: factory() }), { code: 'WORKER_RECORD_REVERTED' });
        assert.deepEqual(await counts(), { ...applied, audits: applied.audits + 1 });
        const result = await f.admin.query(`SELECT l.id, l.cliente_id, l.legacy_id, l.ativo, m.state, m.revision
          FROM pilot_worker_map m JOIN cliente_locais l ON l.id=m.target_id AND l.cliente_id=m.cliente_id
          WHERE m.group_id=$1 AND m.source_key=$2`, [s.groupId, s.key]);
        assert.deepEqual(result.rows, [{ id: first.id, cliente_id: s.clienteId, legacy_id: s.payload.legacy_id,
          ativo: false, state: 'REVERTED', revision: 1 }]);
      });
    } finally { await f.close(); }
  });
