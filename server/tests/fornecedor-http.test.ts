import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import { localCrmFixture, ROLE } from './helpers/crmFixture.ts';
import { SEED_IDS as ID, SEED_DOCS } from '../scripts/seedDevIds.ts';
import { fingerprintFornecedor } from '../src/services/fornecedorService.ts';
import { PostgresFornecedorRepository } from '../src/repositories/postgresFornecedorRepository.ts';

test('Fornecedor HTTP uses canonical persistence/replay/reversal in synthetic PGlite, not real Auth/PostgreSQL/browser', async t => {
  const f = await localCrmFixture();
  const userId = randomUUID();
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'hml', ERP_AUTH_MODE: 'supabase_user',
    DATABASE_URL: 'postgres://synthetic.invalid/test', SUPABASE_URL: 'https://synthetic.invalid',
    SUPABASE_ANON_KEY: 'synthetic-only', ENABLE_FORNECEDOR_HTTP: 'true' });
  const servers: ReturnType<ReturnType<typeof createApp>['app']['listen']>[] = [];
  const start = async (enabled: boolean, devHeaders = false, readOnly = false) => {
    const { app } = createApp({ config: { ...config, fornecedorHttpEnabled: enabled, fornecedorHttpReadOnly: readOnly,
      ...(devHeaders ? { authMode: 'dev_headers' as const, erpEnv: 'dev' as const } : {}) },
    db: f.data, authDb: f.admin, authFetchImpl: async (_url, init) => {
      return new Headers(init?.headers).get('authorization') === 'Bearer synthetic-valid'
        ? Response.json({ id: userId, email: 'supplier-test@synthetic.invalid' })
        : new Response('{}', { status: 401 });
    } });
    const server = app.listen(0, '127.0.0.1'); servers.push(server);
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address(); assert.ok(address && typeof address !== 'string');
    return `http://127.0.0.1:${address.port}`;
  };
  try {
    await f.exec(await readFile(new URL('../schema-candidates/fornecedor_master.sql', import.meta.url), 'utf8'));
    await f.exec(`GRANT SELECT,INSERT,UPDATE ON fornecedores TO ${ROLE};
      CREATE POLICY supplier_http_fixture ON fornecedores FOR ALL TO ${ROLE}
      USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid)
      WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid);
      CREATE POLICY supplier_http_audit ON audit_logs FOR INSERT TO ${ROLE}
      WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid AND empresa_id IS NULL);
      CREATE POLICY supplier_http_checkpoint ON audit_logs FOR SELECT TO ${ROLE}
      USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
        AND empresa_id IS NULL AND entity='Fornecedor' AND action='create');
      SELECT set_config('app.group_id','${ID.groupA}',false),set_config('app.empresa_id','',false)`);
    await f.admin.query('UPDATE profiles SET auth_user_id=$1,permissoes=$2::jsonb WHERE id=$3',
      [userId, JSON.stringify({ Cadastros: { fornecedor: ['visualizar', 'importar', 'criar', 'inativar'] } }), ID.runtimeActorA]);
    const base = await start(true);
    const headers: Record<string, string> = { 'Content-Type': 'application/json', Authorization: 'Bearer synthetic-valid',
      'x-group-id': ID.groupA, 'x-actor-id': ID.runtimeActorA };
    const request = (url: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}, host = base) =>
      fetch(host + '/api/v1/fornecedores' + url, { method, headers: { ...headers, ...extra },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const payload = { tipo_pessoa: 'Pessoa Juridica', cpf_cnpj: SEED_DOCS.clientePjA,
      razao_social: 'SYNTHETIC HTTP SUPPLIER', codigo: '000078', status: 'Ativo', status_fornecedor: 'Ativo',
      codigo_legado: '78', legacy_id: '78', source_system: 'SYNTHETIC', migration_batch: randomUUID() };
    const count = async () => (await f.admin.query<{ n: number }>('SELECT count(*)::int AS n FROM fornecedores')).rows[0].n;
    await t.test('flag defaults off; unauthenticated, forged actor, cross-group and company calls cannot write', async () => {
      assert.equal(loadConfig({}).fornecedorHttpEnabled, false);
      assert.equal((await request('/importar', 'POST', payload, { Authorization: '' })).status, 401);
      assert.equal((await request('/importar', 'POST', payload, { 'x-actor-id': ID.runtimeActorB })).status, 403);
      assert.equal((await request('/importar', 'POST', payload, { 'x-group-id': ID.groupB })).status, 403);
      assert.equal((await request('/importar', 'POST', payload, { 'x-empresa-id': ID.empresaA })).status, 403);
      const disabled = await start(false), dev = await start(true, true);
      assert.equal((await request('/importar', 'POST', payload, {}, disabled)).status, 503);
      assert.equal((await request('/importar', 'POST', payload, {}, dev)).status, 401);
      assert.equal(await count(), 0);
    });
    await t.test('summary confirms zero without disclosing an unauthorized group', async () => {
      const empty = await request('/resumo');
      assert.equal(empty.status, 200);
      assert.deepEqual((await empty.json()).data, { total: 0, ativos: 0 });
      assert.equal((await request('/resumo', 'GET', undefined, { 'x-group-id': ID.groupB })).status, 403);
    });
    await t.test('create and replay perform one insert with canonical audit, exact read and no-store', async () => {
      const concurrent = await Promise.all([request('/importar', 'POST', payload), request('/importar', 'POST', payload)]);
      assert.deepEqual(concurrent.map(r => r.status).sort(), [200, 201]);
      const first = concurrent.find(r => r.status === 201); assert.ok(first);
      assert.equal(first.headers.get('cache-control'), 'no-store');
      const data = (await first.json()).data;
      assert.equal(data.reutilizado, false); assert.equal(data.registro.codigo, payload.codigo);
      const replay = await request('/importar', 'POST', payload);
      assert.equal(replay.status, 200); assert.equal((await replay.json()).data.registro.id, data.registro.id);
      const reopened = await request('/' + data.registro.id);
      assert.equal(reopened.status, 200); assert.equal((await reopened.json()).data.razao_social, payload.razao_social);
      assert.equal(await count(), 1);
      const summary = await request('/resumo');
      assert.equal(summary.status, 200);
      assert.deepEqual((await summary.json()).data, { total: 1, ativos: 1 });
      assert.equal((await f.admin.query<{ n: number }>("SELECT count(*)::int AS n FROM audit_logs WHERE entity='Fornecedor'")).rows[0].n, 3);
    });
    await t.test('read-only mode serves list and detail and denies writes even with import permissions', async () => {
      assert.equal(loadConfig({}).fornecedorHttpReadOnly, false);
      assert.equal(loadConfig({ ENABLE_FORNECEDOR_HTTP_READ_ONLY: 'true' }).fornecedorHttpReadOnly, true);
      const id = (await f.admin.query<{ id: string }>('SELECT id FROM fornecedores')).rows[0].id;
      for (const enabled of [false, true]) {
        const host = await start(enabled, false, true);
        assert.equal((await request('?search=000078', 'GET', undefined, {}, host)).status, 200);
        assert.equal((await request('/' + id, 'GET', undefined, {}, host)).status, 200);
        for (const path of ['/importar', '/' + id + '/reverter']) {
          const response = await request(path, 'POST', payload, {}, host);
          assert.equal(response.status, 403);
          assert.equal((await response.json()).error.code, 'FORNECEDOR_HTTP_READ_ONLY');
        }
      }
      assert.equal(await count(), 1);
    });
    await t.test('authorized companies see the same group supplier without acquiring write access', async () => {
      const id = (await f.admin.query<{ id: string }>('SELECT id FROM fornecedores')).rows[0].id;
      for (const empresaId of [ID.empresaA, ID.empresaA2]) {
        const scope = { 'x-empresa-id': empresaId };
        const list = await request('?search=000078&limit=1', 'GET', undefined, scope);
        assert.equal(list.status, 200);
        const { items, hasMore, total } = (await list.json()).data;
        assert.equal(total, 1);
        assert.deepEqual(items.map((r: { id: string }) => r.id), [id]);
        assert.equal(hasMore, false);
        assert.equal((await request('/' + id, 'GET', undefined, scope)).status, 200);
        assert.equal((await request('/importar', 'POST', payload, scope)).status, 403);
      }
      const byName = await request('?search=synthetic%20http&limit=1');
      assert.equal(byName.status, 200);
      assert.deepEqual((await byName.json()).data.items.map((r: { id: string }) => r.id), [id]);
      const next = await request('?search=000078&offset=1');
      assert.deepEqual((await next.json()).data, { items: [], total: 1, hasMore: false });
      assert.equal((await request('', 'GET', undefined, { 'x-group-id': ID.groupB })).status, 403);
      const noMatch = await request('?search=sem-correspondencia');
      assert.deepEqual((await noMatch.json()).data, { items: [], total: 0, hasMore: false });
      assert.equal((await request('?limit=101')).status, 422);
      assert.equal(await count(), 1);
    });
    await t.test('search ranks the literal supplier code before broader matches across pages', async () => {
      const nameMatchId = randomUUID();
      const codeMatchId = randomUUID();
      await f.admin.query(`INSERT INTO fornecedores(id,group_id,tipo_pessoa,cpf_cnpj,codigo,razao_social,
        status,status_fornecedor,source_system,codigo_legado,legacy_id,migration_batch,origem,ativo,created_by,updated_by)
        VALUES($1,$3,'Pessoa Juridica',$4,'000001','SYNTHETIC 000078 REFERENCE','Ativo','Ativo',
          'SYNTHETIC','1','1',$6,'MIGRACAO',true,$7,$7),
          ($2,$3,'Pessoa Fisica',$5,'0000078','SYNTHETIC PARTIAL CODE','Ativo','Ativo',
          'SYNTHETIC','0000078','0000078',$6,'MIGRACAO',true,$7,$7)`,
        [nameMatchId, codeMatchId, ID.groupA, SEED_DOCS.clientePjB, SEED_DOCS.clientePfA, randomUUID(), ID.runtimeActorA]);
      try {
        const expected = ['000078', '000001', '0000078'];
        const full = await request('?search=000078');
        assert.equal(full.status, 200);
        const { items, total, hasMore } = (await full.json()).data;
        assert.deepEqual(items.map((item: { codigo: string }) => item.codigo), expected);
        assert.equal(total, 3);
        assert.equal(hasMore, false);
        for (const [offset, codigo] of expected.entries()) {
          const result = await request(`?search=000078&limit=1&offset=${offset}`);
          assert.equal(result.status, 200);
          const page = (await result.json()).data;
          assert.deepEqual(page.items.map((item: { codigo: string }) => item.codigo), [codigo]);
          assert.equal(page.total, 3);
          assert.equal(page.hasMore, offset < 2);
        }
      } finally {
        await f.admin.query('DELETE FROM fornecedores WHERE id = ANY($1::uuid[])', [[nameMatchId, codeMatchId]]);
      }
    });
    await t.test('HTTP replay denies create permission revoked during audit and rolls back', async () => {
      const before = {
        supplier: (await f.admin.query('SELECT * FROM fornecedores ORDER BY id')).rows,
        profile: (await f.admin.query('SELECT * FROM profiles ORDER BY id')).rows,
        audit: (await f.admin.query('SELECT * FROM audit_logs ORDER BY id')).rows,
      };
      // Fixture-owner revocation only. No real Auth session or operational privilege change.
      await f.exec(`CREATE FUNCTION supplier_http_revoke_create() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
        SET search_path=pg_catalog,public AS $$ BEGIN
        UPDATE public.profiles SET permissoes=jsonb_set(permissoes,'{Cadastros,fornecedor}',
          (permissoes #> '{Cadastros,fornecedor}') - 'criar') WHERE id=NEW.actor_id;
        RETURN NEW; END $$;
        CREATE TRIGGER supplier_http_revoke_create AFTER INSERT ON audit_logs FOR EACH ROW
        WHEN (NEW.entity='Fornecedor' AND NEW.action='possible_duplicate') EXECUTE FUNCTION supplier_http_revoke_create()`);
      try {
        const denied = await request('/importar','POST',payload);
        assert.equal(denied.status,403); assert.equal(denied.headers.get('cache-control'),'no-store');
        const body = await denied.text(); assert.equal(body.includes(payload.razao_social),false);
        assert.deepEqual((await f.admin.query('SELECT * FROM fornecedores ORDER BY id')).rows,before.supplier);
        assert.deepEqual((await f.admin.query('SELECT * FROM profiles ORDER BY id')).rows,before.profile);
        assert.deepEqual((await f.admin.query('SELECT * FROM audit_logs ORDER BY id')).rows,before.audit);
      } finally { await f.exec('DROP TRIGGER supplier_http_revoke_create ON audit_logs; DROP FUNCTION supplier_http_revoke_create()'); }
    });
    await t.test('invalid identity, extra fields and divergent replay never mutate', async () => {
      assert.equal((await request('/not-a-uuid')).status, 422);
      assert.equal((await request('/' + randomUUID())).status, 404);
      assert.equal((await request('/importar', 'POST', { ...payload, dados_bancarios: {} })).status, 400);
      assert.equal((await request('/importar', 'POST', { ...payload, razao_social: 'DIFFERENT SYNTHETIC' })).status, 409);
      assert.equal(await count(), 1);
    });
    await t.test('audit failure rolls back insert and code sequence', async auditTest => {
      const logged: unknown[][] = [];
      auditTest.mock.method(console, 'error', (...args: unknown[]) => { logged.push(args); });
      const before = await f.admin.query('SELECT * FROM entity_code_sequences ORDER BY group_id,entity_name');
      await f.exec(`CREATE FUNCTION supplier_http_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
        IF NEW.entity='Fornecedor' AND NEW.action='create' THEN RAISE EXCEPTION 'SYNTHETIC AUDIT FAILURE'; END IF;
        RETURN NEW; END $$;
        CREATE TRIGGER supplier_http_audit_fail BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION supplier_http_fail_audit()`);
      try {
        assert.equal((await request('/importar', 'POST', { ...payload, cpf_cnpj: SEED_DOCS.clientePjB,
          codigo: '000079', codigo_legado: '79', legacy_id: '79' })).status, 500);
        assert.equal(await count(), 1);
        assert.deepEqual((await f.admin.query('SELECT * FROM entity_code_sequences ORDER BY group_id,entity_name')).rows, before.rows);
        assert.equal(logged.length, 1);
        const failure = logged[0].find(value => value instanceof Error);
        assert.ok(failure instanceof Error);
        assert.match(failure.message, /SYNTHETIC AUDIT FAILURE/);
      } finally { await f.exec('DROP TRIGGER supplier_http_audit_fail ON audit_logs; DROP FUNCTION supplier_http_fail_audit()'); }
    });
    await t.test('reversal validates CAS/batch/fingerprint; inactive history cannot be reactivated by replay', async () => {
      const id = (await f.admin.query<{ id: string }>('SELECT id FROM fornecedores')).rows[0].id;
      const row = await new PostgresFornecedorRepository(f.admin).byId(ID.groupA, id, f.admin); assert.ok(row);
      const body = { expectedRevision: row.revision, source: row.source_system, batch: row.migration_batch,
        expectedFingerprint: fingerprintFornecedor(row) };
      assert.equal((await request('/' + id + '/reverter', 'POST', { ...body, group_id: ID.groupB })).status, 422);
      assert.equal((await request('/' + id + '/reverter', 'POST', { ...body, batch: randomUUID() })).status, 409);
      const reversed = await request('/' + id + '/reverter', 'POST', body);
      assert.equal(reversed.status, 200); const after = (await reversed.json()).data;
      assert.equal(after.id, id); assert.equal(after.codigo, payload.codigo); assert.equal(after.ativo, false);
      assert.equal(after.status, 'Inativo'); assert.equal(after.migration_batch, payload.migration_batch);
      assert.equal((await request('/' + id + '/reverter', 'POST', body)).status, 409);
      assert.equal((await request('/importar', 'POST', payload)).status, 409);
      assert.equal(await count(), 1);
    });
    await t.test('operational PATCH preserves omitted fields, import identity and audit atomicity', async patchTest => {
      const input = { ...payload, cpf_cnpj: SEED_DOCS.clientePjB, codigo: '000079',
        codigo_legado: '000079', legacy_id: '79', telefone: '555', endereco_cobranca: { cidade: 'Cidade', cep: '12345' } };
      const inserted = await request('/importar', 'POST', input);
      assert.equal(inserted.status, 201);
      const original = (await inserted.json()).data.registro;
      const path = '/' + original.id;
      const patch = { expectedRevision: original.revision, changes: { email: 'edit@example.invalid',
        endereco_cobranca: { cep: '23456' } } };
      assert.equal((await request(path, 'PATCH', patch)).status, 403);
      await f.admin.query('UPDATE profiles SET permissoes=$1::jsonb WHERE id=$2',
        [JSON.stringify({ Cadastros: { fornecedor: ['visualizar', 'importar', 'criar', 'editar'] } }), ID.runtimeActorA]);
      assert.equal((await request(path, 'PATCH', patch)).status, 403);
      await f.admin.query('UPDATE profiles SET permissoes=$1::jsonb WHERE id=$2',
        [JSON.stringify({ Cadastros: {
          fornecedor: ['visualizar', 'importar', 'criar', 'editar'],
          Pessoas: { Fornecedor: { contato: ['editar'] } },
        } }), ID.runtimeActorA]);
      assert.equal((await request(path, 'PATCH', patch)).status, 403);
      await f.admin.query('UPDATE profiles SET permissoes=$1::jsonb WHERE id=$2',
        [JSON.stringify({ Cadastros: {
          fornecedor: ['visualizar', 'importar', 'criar', 'editar'],
          Pessoas: { Fornecedor: { contato: ['editar'], endereco_cobranca: ['editar'] } },
        } }), ID.runtimeActorA]);
      const readOnly = await start(true, false, true);
      assert.equal((await request(path, 'PATCH', patch, {}, readOnly)).status, 403);
      assert.equal((await request(path, 'PATCH', patch, { 'x-empresa-id': ID.empresaA })).status, 403);
      assert.equal((await request(path, 'PATCH', { ...patch, changes: { codigo_legado: '79' } })).status, 422);
      const logged: unknown[][] = [];
      patchTest.mock.method(console, 'error', (...args: unknown[]) => { logged.push(args); });
      await f.exec(`CREATE FUNCTION supplier_patch_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
        IF NEW.entity='Fornecedor' AND NEW.action='update' THEN RAISE EXCEPTION 'SYNTHETIC PATCH AUDIT FAILURE'; END IF;
        RETURN NEW; END $$;
        CREATE TRIGGER supplier_patch_audit_fail BEFORE INSERT ON audit_logs
          FOR EACH ROW EXECUTE FUNCTION supplier_patch_fail_audit()`);
      try {
        assert.equal((await request(path, 'PATCH', patch)).status, 500);
        assert.deepEqual((await (await request(path)).json()).data, original);
        const failure = logged.flat().find(value => value instanceof Error);
        assert.ok(failure instanceof Error);
        assert.match(failure.message, /SYNTHETIC PATCH AUDIT FAILURE/);
      } finally {
        await f.exec('DROP TRIGGER supplier_patch_audit_fail ON audit_logs; DROP FUNCTION supplier_patch_fail_audit()');
      }
      const result = await request(path, 'PATCH', patch);
      assert.equal(result.status, 200);
      const edited = (await result.json()).data;
      assert.equal(edited.revision, original.revision + 1);
      assert.equal(edited.codigo_legado, '000079');
      assert.equal(edited.telefone, '555');
      assert.equal(edited.endereco_cobranca.cidade, 'Cidade');
      assert.equal(edited.endereco_cobranca.cep, '23456');
      assert.equal((await request(path, 'PATCH', patch)).status, 409);
      assert.equal((await request('/importar', 'POST', input)).status, 409);
      assert.deepEqual((await (await request(path)).json()).data, edited);
      const audit = await f.admin.query('SELECT before_data, after_data FROM audit_logs WHERE entity_id=$1 AND action=$2',
        [original.id, 'update']);
      assert.deepEqual(audit.rows, [{
        before_data: { revision: original.revision, origem: original.origem,
          email: original.email, endereco_cobranca: original.endereco_cobranca },
        after_data: { revision: edited.revision, origem: edited.origem,
          email: edited.email, endereco_cobranca: edited.endereco_cobranca },
      }]);
    });
    await t.test('permission and profile revocation deny subsequent reads', async () => {
      const id = (await f.admin.query<{ id: string }>('SELECT id FROM fornecedores')).rows[0].id;
      await f.admin.query('UPDATE profiles SET permissoes=$1::jsonb WHERE id=$2', ['{}', ID.runtimeActorA]);
      assert.equal((await request('/' + id)).status, 403);
      await f.admin.query('UPDATE profiles SET ativo=false WHERE id=$1', [ID.runtimeActorA]);
      assert.equal((await request('/' + id)).status, 403);
    });
  } finally {
    for (const server of servers) await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await f.close();
  }
});
