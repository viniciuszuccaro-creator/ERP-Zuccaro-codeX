import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import { createDbClient } from '../src/db/client.ts';
import { InMemoryRbacGuard } from '../src/db/rbacGuard.ts';
import { InMemoryTenantGuard } from '../src/db/tenantGuard.ts';
import { CLIENTE_LOCAL_FINALIDADES } from '../src/repositories/clienteLocalTypes.ts';
import { normalizeObraNome, obraCreateSchema, obraLocalInputSchema, obraUpdateSchema, publicObra } from '../src/repositories/obraTypes.ts';
import { SEED_IDS } from '../scripts/seedDevIds.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GROUP_A = '11111111-1111-4111-8111-111111111111';
const GROUP_B = '22222222-2222-4222-8222-222222222222';
const EMPRESA_A = '33333333-3333-4333-8333-333333333333';
const EMPRESA_A2 = '33333333-3333-4333-8333-333333333334';
const EMPRESA_B = '44444444-4444-4444-8444-444444444444';
const ACTOR_A = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
const ACTOR_B = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb';
const ACTOR_COMPANY_A = 'cccccccc-3333-4333-8333-cccccccccccc';
const ACTOR_COMPANY_A2 = 'dddddddd-4444-4444-8444-dddddddddddd';
const ACTOR_VIEW = 'eeeeeeee-5555-4555-8555-eeeeeeeeeeee';
const OBRA_ACTIONS = [
  'visualizar', 'criar', 'editar', 'inativar', 'restaurar',
  'vincular-empresa', 'vincular-local', 'principal',
];
const LOCAL_ACTIONS = [
  'visualizar', 'criar', 'editar', 'inativar', 'restaurar', 'principal',
];
const CLIENT_ACTIONS = ['visualizar', 'criar'];
const RELATION_ACTIONS = ['visualizar', 'criar', 'bloquear', 'editar'];

function tenantGuard() {
  const guard = new InMemoryTenantGuard();
  guard.link(EMPRESA_A, GROUP_A);
  guard.link(EMPRESA_A2, GROUP_A);
  guard.link(EMPRESA_B, GROUP_B);
  return guard;
}

function rbacGuard() {
  const guard = new InMemoryRbacGuard();
  const cadastros = {
    cliente: CLIENT_ACTIONS,
    cliente_empresa: RELATION_ACTIONS,
    cliente_local: LOCAL_ACTIONS,
    obra: OBRA_ACTIONS,
  };
  guard.link({ actorId: ACTOR_A, groupId: GROUP_A, permissions: { Cadastros: cadastros } });
  guard.link({ actorId: ACTOR_B, groupId: GROUP_B, permissions: { Cadastros: cadastros } });
  guard.link({
    actorId: ACTOR_COMPANY_A, groupId: GROUP_A, empresaId: EMPRESA_A,
    permissions: { Cadastros: cadastros },
  });
  guard.link({
    actorId: ACTOR_COMPANY_A2, groupId: GROUP_A, empresaId: EMPRESA_A2,
    permissions: { Cadastros: cadastros },
  });
  guard.link({
    actorId: ACTOR_VIEW, groupId: GROUP_A,
    permissions: { Cadastros: { obra: ['visualizar'], cliente: ['visualizar'], cliente_local: ['visualizar'] } },
  });
  return guard;
}

function testConfig() {
  return loadConfig({
    NODE_ENV: 'test',
    ERP_ENV: 'dev',
    PORT: '3080',
    CORS_ORIGINS: 'http://localhost:5173',
    REQUIRE_DATABASE: 'false',
  });
}

function groupHeaders(actorId = ACTOR_A, empresaId?: string) {
  return {
    'content-type': 'application/json',
    'x-group-id': GROUP_A,
    'x-actor-id': actorId,
    ...(empresaId ? { 'x-empresa-id': empresaId } : {}),
  };
}

function localPayload(overrides: Record<string, unknown> = {}) {
  return {
    nome: 'Local Sintetico Obra',
    cep: '00000-011',
    logradouro: 'Rua Obra Sintetica',
    numero: '10',
    bairro: 'Bairro Dev',
    cidade: 'Cidade Dev',
    uf: 'sp',
    pais: 'Brasil',
    finalidades: [{ finalidade: 'ENTREGA', principal: true }],
    ...overrides,
  };
}

test('payload Obra exige um principal e rejeita mass assignment', () => {
  const invalid = obraCreateSchema.safeParse({ nome: 'X', locais: [] });
  assert.equal(invalid.success, false);
  const twoPrincipals = obraCreateSchema.safeParse({
    nome: 'X',
    locais: [
      { cliente_local_id: SEED_IDS.clienteLocalA, uso_na_obra: 'FISICO', principal: true },
      { cliente_local_id: SEED_IDS.clienteLocalB, uso_na_obra: 'ENTREGA', principal: true },
    ],
  });
  assert.equal(twoPrincipals.success, false);
  const extra = obraCreateSchema.safeParse({
    nome: 'X',
    group_id: GROUP_A,
    codigo: '000099',
    locais: [
      { cliente_local_id: SEED_IDS.clienteLocalA, uso_na_obra: 'FISICO', principal: true },
    ],
  });
  assert.equal(extra.success, false);
  const patchExtra = obraUpdateSchema.safeParse({
    nome: 'Y',
    group_id: GROUP_A,
    cliente_id: SEED_IDS.clientePjA,
    codigo: '000002',
    empresa_id: EMPRESA_A,
    logradouro: 'Rua X',
  });
  assert.equal(patchExtra.success, false);
  assert.equal(obraLocalInputSchema.safeParse({
    cliente_local_id: SEED_IDS.clienteLocalA,
    uso_na_obra: 'FISICO',
    principal: true,
    group_id: GROUP_A,
    cep: '00000000',
  }).success, false);
  assert.equal(normalizeObraNome('  Obra   Principal A '), 'obra principal a');
  assert.equal(normalizeObraNome('OBRA PRINCIPAL A'), 'obra principal a');
  assert.ok(CLIENTE_LOCAL_FINALIDADES.every((item) => item !== 'OBRA'));
  assert.equal('logradouro' in publicObra({
    id: '1', group_id: GROUP_A, cliente_id: SEED_IDS.clientePjA, codigo: '000001',
    nome: 'N', status: 'ATIVA', observacao: null, ativo: true, origem: 'ERP',
    legacy_id: null, legacy_code: null, source_system: null, migration_batch: null,
    imported_at: null, created_by: null, updated_by: null, created_at: '', updated_at: '',
    empresas: [], locais: [],
  }), false);
});

test('PostgreSQL: migration 012 é convergente, RLS, tenant e principal único', async () => {
  const db = new PGlite();
  try {
    const migrationDir = join(__dirname, '../migrations');
    const files = readdirSync(migrationDir)
      .filter((file) => /^\d{3}_.*\.sql$/.test(file))
      .sort();
    assert.ok(files.includes('012_obras.sql'));
    assert.ok(files.includes('011_cliente_locais.sql'));
    assert.ok(files.indexOf('011_cliente_locais.sql') < files.indexOf('012_obras.sql'));
    if (files.includes('013_tabelas_preco.sql')) {
      assert.ok(files.indexOf('012_obras.sql') < files.indexOf('013_tabelas_preco.sql'));
    }
    for (const file of files) {
      await db.exec(
        readFileSync(join(migrationDir, file), 'utf8')
          .replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i, ''),
      );
    }
    const migration = readFileSync(join(migrationDir, '012_obras.sql'), 'utf8');
    await db.exec(migration);
    assert.match(migration, /CREATE TABLE IF NOT EXISTS obras/);
    assert.match(migration, /CREATE TABLE IF NOT EXISTS obra_empresas/);
    assert.match(migration, /CREATE TABLE IF NOT EXISTS obra_locais/);
    assert.doesNotMatch(migration, /logradouro|latitude|longitude|cep/);
    assert.doesNotMatch(migration, /'OBRA'/);

    const seed = readFileSync(join(__dirname, '../scripts/seed-dev-synthetic.sql'), 'utf8');
    await db.exec(seed);
    await db.exec(seed);
    const obras = await db.query<{ total: number }>('SELECT count(*)::int AS total FROM obras');
    assert.equal(obras.rows[0].total, 2);

    await assert.rejects(
      () => db.exec(`
        INSERT INTO obras (group_id, cliente_id, codigo, nome)
        VALUES ('${SEED_IDS.groupB}', '${SEED_IDS.clientePjA}', '000009', 'Cross')
      `),
      /TENANT_FK_MISMATCH/,
    );
    await assert.rejects(
      () => db.exec(`
        INSERT INTO obra_locais (group_id, obra_id, cliente_local_id, uso_na_obra, principal)
        VALUES (
          '${SEED_IDS.groupA}', '${SEED_IDS.obraA}', '${SEED_IDS.clienteLocalB1}', 'ENTREGA', false
        )
      `),
      /TENANT_FK_MISMATCH/,
    );
    await assert.rejects(
      () => db.exec(`
        INSERT INTO obra_empresas (group_id, obra_id, empresa_id)
        VALUES ('${SEED_IDS.groupA}', '${SEED_IDS.obraA}', '${SEED_IDS.empresaB}')
      `),
      /TENANT_FK_MISMATCH|CLIENTE_EMPRESA_REQUIRED/,
    );
    await assert.rejects(
      () => db.exec(`
        INSERT INTO obra_locais (group_id, obra_id, cliente_local_id, uso_na_obra, principal)
        VALUES (
          '${SEED_IDS.groupA}', '${SEED_IDS.obraA}', '${SEED_IDS.clienteLocalC}', 'FISICO', true
        )
      `),
      /uq_obra_locais_principal|unique/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obras SET group_id='${SEED_IDS.groupB}'
        WHERE id='${SEED_IDS.obraA}'
      `),
      /TENANT_FK_MISMATCH|foreign key|violat/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obras SET cliente_id='${SEED_IDS.clientePjB}'
        WHERE id='${SEED_IDS.obraA}'
      `),
      /TENANT_FK_MISMATCH|foreign key|violat/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obra_empresas SET empresa_id='${SEED_IDS.empresaB}'
        WHERE obra_id='${SEED_IDS.obraA}'
      `),
      /TENANT_FK_MISMATCH|CLIENTE_EMPRESA_REQUIRED|foreign key|violat/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obra_empresas SET group_id='${SEED_IDS.groupB}'
        WHERE obra_id='${SEED_IDS.obraA}'
      `),
      /TENANT_FK_MISMATCH|foreign key|violat/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obra_locais SET cliente_local_id='${SEED_IDS.clienteLocalB1}'
        WHERE obra_id='${SEED_IDS.obraA}' AND principal=true
      `),
      /TENANT_FK_MISMATCH|foreign key|violat/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obra_locais SET group_id='${SEED_IDS.groupB}'
        WHERE obra_id='${SEED_IDS.obraA}' AND principal=true
      `),
      /TENANT_FK_MISMATCH|foreign key|violat/i,
    );
    await assert.rejects(
      () => db.exec(`
        UPDATE obra_locais SET principal=true, ativo=false
        WHERE obra_id='${SEED_IDS.obraA}' AND cliente_local_id='${SEED_IDS.clienteLocalB}'
      `),
      /check|principal/i,
    );

    const rls = await db.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(`
      SELECT relrowsecurity, relforcerowsecurity FROM pg_class
      WHERE oid IN ('obras'::regclass, 'obra_empresas'::regclass, 'obra_locais'::regclass)
    `);
    assert.equal(rls.rows.length, 3);
    assert.ok(rls.rows.every((row) => row.relrowsecurity && row.relforcerowsecurity));

    await db.exec(`
      CREATE ROLE runtime06b_probe NOLOGIN;
      GRANT USAGE ON SCHEMA public TO runtime06b_probe;
      GRANT SELECT ON obras, obra_empresas, obra_locais TO runtime06b_probe;
      SET ROLE runtime06b_probe;
    `);
    assert.equal((await db.query<{ total: number }>('SELECT count(*)::int AS total FROM obras')).rows[0].total, 0);
    await db.exec('RESET ROLE');
  } finally {
    await db.close();
  }
});

async function obraFixture() {
  const appConfig = testConfig();
  const db = createDbClient(appConfig);
  const runtime = createApp({
    config: appConfig,
    db,
    useMemory: true,
    tenantGuard: tenantGuard(),
    rbacGuard: rbacGuard(),
  });
  const { app } = runtime;

  const cliente = await fetchOk(app, '/api/v1/clientes', {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify({
      tipo: 'Pessoa Jurídica',
      documento: '11.222.333/0001-81',
      razao_social: 'Cliente Obra E2E',
    }),
  });
  const clienteId = cliente.data.id as string;
  await fetchOk(app, `/api/v1/clientes/${clienteId}/empresas/${EMPRESA_A}`, {
    method: 'POST', headers: groupHeaders(), body: '{}',
  });
  await fetchOk(app, `/api/v1/clientes/${clienteId}/empresas/${EMPRESA_A2}`, {
    method: 'POST', headers: groupHeaders(), body: '{}',
  });
  const localA = await fetchOk(app, `/api/v1/clientes/${clienteId}/locais`, {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify(localPayload({ cep: '00000011', nome: 'Local Fisico' })),
  });
  const localB = await fetchOk(app, `/api/v1/clientes/${clienteId}/locais`, {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify(localPayload({
      cep: '00000012', nome: 'Local Entrega', numero: '20', logradouro: 'Av Entrega',
    })),
  });

  const base = `/api/v1/clientes/${clienteId}/obras`;
  const company = groupHeaders(ACTOR_COMPANY_A, EMPRESA_A);
  return { runtime, clienteId, localA, localB, base, company };
}

test('API Obra: o UUID do local principal aceita ambas as grafias sem cruzar empresas', async (t) => {
  const { runtime: { app, auditRepo }, clienteId, localA, localB, base, company } = await obraFixture();
  let target: string = localB.data.id;
  // Um UUID gerado pode conter apenas dígitos. Nesse caso, crie outro local sintético.
  for (let n = 1; target === target.toUpperCase() && n <= 3; n++) {
    const extra = await fetchOk(app, `/api/v1/clientes/${clienteId}/locais`, {
      method: 'POST', headers: groupHeaders(),
      body: JSON.stringify(localPayload({ nome: `Entrega ${n}`, numero: String(20 + n), cep: `0000002${n}` })),
    });
    target = extra.data.id;
  }
  assert.notEqual(target, target.toUpperCase());
  for (const [grafia, id] of [['minúsculas', target], ['maiúsculas', target.toUpperCase()]] as const) {
    await t.test(grafia, async () => {
      const { data: obra } = await fetchOk(app, base, {
        method: 'POST', headers: company,
        body: JSON.stringify({
          nome: `Obra UUID ${grafia}`,
          locais: [
            { cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true },
            { cliente_local_id: target, uso_na_obra: 'ENTREGA', principal: false },
          ],
        }),
      });
      const path = `${base}/${obra.id}`;
      const promote = (headers: ReturnType<typeof groupHeaders>) =>
        fetchStatus(app, `${path}/locais/${id}/principal`, { method: 'POST', headers });
      const read = async () => (await fetchOk(app, path, { headers: company })).data;
      const audit = () => auditRepo.listByEntity('Obra', obra.id);
      const before = await audit();
      assert.equal(obra.local_principal.id, localA.data.id);
      const denied = await promote(groupHeaders(ACTOR_COMPANY_A2, EMPRESA_A2));
      assert.equal(denied.statusCode, 404);
      assert.equal(denied.body.error.code, 'OBRA_NOT_FOUND');
      assert.deepEqual(await read(), obra);
      assert.deepEqual(await audit(), before);

      const promoted = await promote(company);
      assert.equal(promoted.statusCode, 200);
      for (const data of [promoted.body.data, await read()]) {
        assert.equal(data.local_principal.id, target);
        const primary = data.locais.filter((row: { principal: boolean }) => row.principal);
        assert.equal(primary.length, 1);
        assert.equal(primary[0].cliente_local_id, target);
      }
      const logs = await audit();
      assert.equal(logs.length, before.length + 1);
      const changes = logs.filter(entry => entry.action === 'change_primary_local');
      assert.equal(changes.length, 1);
      assert.equal(changes[0].empresaId, EMPRESA_A);
      assert.equal(changes[0].actorId, ACTOR_COMPANY_A);
      assert.deepEqual(changes[0].afterData, {
        obra_id: obra.id, cliente_local_id: target, uso_na_obra: 'ENTREGA', principal: true, ativo: true,
      });
    });
  }

  for (const usos of [['ENTREGA', 'FISCAL'], ['FISCAL', 'ENTREGA']]) {
    await t.test(`reenvio mantém FISCAL em ${usos.join(', ')}`, async () => {
      const { data: obra } = await fetchOk(app, base, {
        method: 'POST', headers: company,
        body: JSON.stringify({
          nome: `Obra reenvio ${usos[0]}`,
          locais: [
            { cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: false },
            ...usos.map(uso_na_obra => ({ cliente_local_id: target, uso_na_obra, principal: uso_na_obra === 'FISCAL' })),
          ],
        }),
      });
      const path = `${base}/${obra.id}`;
      const promote = (id: string) => fetchStatus(app, `${path}/locais/${id}/principal`, { method: 'POST', headers: company });
      const read = async () => (await fetchOk(app, path, { headers: company })).data;
      const audit = () => auditRepo.listByEntity('Obra', obra.id);
      const before = await audit();
      assert.equal(obra.local_principal.id, target);
      assert.equal(obra.local_principal.uso_na_obra, 'FISCAL');
      for (const id of [target, target.toUpperCase()]) {
        const replay = await promote(id);
        assert.equal(replay.statusCode, 200);
        assert.deepEqual(replay.body.data, obra);
        assert.deepEqual(await read(), obra);
        assert.deepEqual(await audit(), before);
      }

      assert.equal((await promote(localA.data.id)).statusCode, 200);
      assert.equal((await read()).local_principal.id, localA.data.id);
      const prior = await audit();
      const promoted = await promote(target.toUpperCase());
      assert.equal(promoted.statusCode, 200);
      const saved = await read();
      assert.deepEqual(promoted.body.data, saved);
      const primary = saved.locais.filter((row: { principal: boolean }) => row.principal);
      assert.equal(primary.length, 1);
      assert.equal(primary[0].cliente_local_id, target);
      const logs = await audit();
      assert.equal(logs.length, prior.length + 1);
      const changes = logs.filter(entry => entry.action === 'change_primary_local'
        && (entry.afterData as { cliente_local_id: string }).cliente_local_id === target);
      assert.equal(changes.length, 1);
      assert.deepEqual(changes[0].afterData, {
        obra_id: obra.id, cliente_local_id: target, uso_na_obra: primary[0].uso_na_obra, principal: true, ativo: true,
      });
    });
  }
});

test('API Obra: duas restaurações simultâneas reativam e auditam a obra uma única vez', async () => {
  const { runtime: { app, auditRepo }, localA, base, company } = await obraFixture();
  const { data: obra } = await fetchOk(app, base, {
    method: 'POST', headers: company,
    body: JSON.stringify({
      nome: 'Obra em restauração',
      locais: [{ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  });
  const path = `${base}/${obra.id}`;
  const restore = (headers = company) => fetchStatus(app, `${path}/restore`, { method: 'POST', headers });
  const audit = () => auditRepo.listByEntity('Obra', obra.id);
  await fetchOk(app, path, { method: 'DELETE', headers: company });
  const before = await audit();
  assert.equal((await restore(groupHeaders(ACTOR_VIEW))).statusCode, 403);
  const otherCompany = await restore(groupHeaders(ACTOR_COMPANY_A2, EMPRESA_A2));
  assert.equal(otherCompany.statusCode, 404);
  assert.equal(otherCompany.body.error.code, 'OBRA_NOT_FOUND');
  assert.deepEqual(await audit(), before);

  const responses = await Promise.all([restore(), restore()]);
  const [winner, loser] = responses.sort((a, b) => a.statusCode - b.statusCode);
  assert.equal(winner.statusCode, 200);
  assert.ok(winner.requestId && loser.requestId);
  assert.notEqual(winner.requestId, loser.requestId);
  assert.deepEqual(winner.body.data, { ...obra, updated_at: winner.body.data.updated_at });
  for (const denied of [loser, await restore()]) {
    assert.equal(denied.statusCode, 404);
    assert.equal(denied.body.error.code, 'OBRA_NOT_FOUND');
  }
  assert.deepEqual((await fetchOk(app, path, { headers: company })).data, winner.body.data);
  const logs = await audit();
  assert.equal(logs.length, before.length + 1);
  const event = logs.at(-1);
  assert.ok(event);
  assert.equal(event.action, 'restore');
  assert.equal(event.requestId, winner.requestId);
  assert.equal(event.actorId, ACTOR_COMPANY_A);
  assert.equal(event.empresaId, EMPRESA_A);
  const deletion = before.at(-1);
  assert.ok(deletion && deletion.action === 'inactivate');
  assert.deepEqual(event.beforeData, deletion.afterData);
  assert.deepEqual(event.afterData, deletion.beforeData);
});

test('API Obra cobre create atômico, tenant, RBAC, lifecycle, duplicidade e paginação', async () => {
  const { runtime, clienteId, localA, localB, base, company } = await obraFixture();
  const { app, auditRepo } = runtime;
  assert.equal((await fetchStatus(app, base, {
    headers: { 'content-type': 'application/json', 'x-group-id': GROUP_A },
  })).statusCode, 403);
  assert.equal((await fetchStatus(app, base, {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify({
      nome: 'Obra Sem Empresa',
      locais: [{ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  })).statusCode, 400);

  const created = await fetchOk(app, base, {
    method: 'POST',
    headers: company,
    body: JSON.stringify({
      nome: 'Obra Principal A',
      observacao: 'Obs segura',
      locais: [
        { cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true },
        { cliente_local_id: localB.data.id, uso_na_obra: 'ENTREGA', principal: false },
      ],
    }),
  });
  assert.equal(created.data.codigo, '000001');
  assert.equal(created.data.status, 'ATIVA');
  assert.equal(created.data.local_principal.id, localA.data.id);
  assert.equal(created.data.empresas[0].empresa_id, EMPRESA_A);
  const empresas = await fetchOk(app, `${base}/${created.data.id}/empresas`, { headers: company });
  assert.equal(empresas.data[0].empresa_id, EMPRESA_A);
  const locais = await fetchOk(app, `${base}/${created.data.id}/locais`, { headers: company });
  assert.equal(locais.data.length, 2);
  assert.equal('cep' in created.data, false);
  assert.equal('logradouro' in created.data, false);

  assert.equal((await fetchStatus(app, base, {
    method: 'POST',
    headers: company,
    body: JSON.stringify({ nome: 'Sem local', locais: [] }),
  })).statusCode, 400);

  const duplicate = await fetchStatus(app, base, {
    method: 'POST',
    headers: company,
    body: JSON.stringify({
      nome: 'Obra Principal A',
      locais: [{ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  });
  assert.equal(duplicate.statusCode, 409);
  const overridden = await fetchOk(app, base, {
    method: 'POST',
    headers: company,
    body: JSON.stringify({
      nome: 'Obra Principal A',
      confirm_possible_duplicate: true,
      locais: [{ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  });
  assert.equal(overridden.data.codigo, '000002');

  const otherClient = await fetchOk(app, '/api/v1/clientes', {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify({
      tipo: 'Pessoa Física',
      documento: '529.982.247-25',
      nome: 'Outro Cliente',
    }),
  });
  assert.equal((await fetchStatus(app, `/api/v1/clientes/${otherClient.data.id}/obras/${created.data.id}`, {
    headers: company,
  })).statusCode, 404);
  const otherLocal = await fetchOk(app, `/api/v1/clientes/${otherClient.data.id}/locais`, {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify(localPayload({ cep: '00000013', nome: 'Local Outro Cliente' })),
  });
  const beforeCount = await fetchOk(app, `${base}?limit=200`, { headers: company });
  assert.equal((await fetchStatus(app, base, {
    method: 'POST',
    headers: company,
    body: JSON.stringify({
      nome: 'Obra Local Cruzado',
      locais: [{ cliente_local_id: otherLocal.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  })).statusCode, 404);
  const afterCount = await fetchOk(app, `${base}?limit=200`, { headers: company });
  assert.equal(afterCount.meta.total, beforeCount.meta.total);

  const a2 = groupHeaders(ACTOR_COMPANY_A2, EMPRESA_A2);
  const histA2BeforeLink = await fetchOk(app, base, { headers: a2 });
  assert.equal(histA2BeforeLink.data.length, 0);
  const auditBeforeReplay = await auditRepo.listByEntity('Obra', created.data.id);
  for (const principal of [{}, { principal: false }, { principal: true }]) {
    const replay = await fetchOk(app, `${base}/${created.data.id}/locais`, {
      method: 'POST', headers: company,
      body: JSON.stringify({ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', ...principal }),
    });
    assert.equal(replay.data.local_principal.id, localA.data.id);
    assert.deepEqual(replay.data.locais, created.data.locais);
  }
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), auditBeforeReplay);
  const deliveryPath = `${base}/${created.data.id}/locais/${localB.data.id}`;
  const beforeForbidden = await auditRepo.listByEntity('Obra', created.data.id);
  const forbiddenLink = await fetchStatus(app, `${base}/${created.data.id}/locais`, {
    method: 'POST', headers: a2,
    body: JSON.stringify({ cliente_local_id: localB.data.id, uso_na_obra: 'FISCAL', principal: false }),
  });
  const forbiddenPrincipal = await fetchStatus(app, `${deliveryPath}/principal`, {
    method: 'POST', headers: a2,
  });
  for (const result of [forbiddenLink, forbiddenPrincipal]) {
    assert.equal(result.statusCode, 404);
    assert.equal(result.body.error.code, 'OBRA_NOT_FOUND');
  }
  const afterForeignMutations = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.deepEqual(afterForeignMutations.data.locais, created.data.locais);
  assert.equal(afterForeignMutations.data.local_principal.id, localA.data.id);
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeForbidden);
  const forbidden = await fetchStatus(app, deliveryPath, { method: 'DELETE', headers: a2 });
  assert.equal(forbidden.statusCode, 404);
  assert.equal(forbidden.body.error.code, 'OBRA_NOT_FOUND');
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeForbidden);
  await fetchOk(app, deliveryPath, { method: 'DELETE', headers: company });
  const beforeDenied = await auditRepo.listByEntity('Obra', created.data.id);
  const denied = await fetchStatus(app, `${deliveryPath}/restore`, { method: 'POST', headers: a2 });
  assert.equal(denied.statusCode, 404);
  assert.equal(denied.body.error.code, 'OBRA_NOT_FOUND');
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeDenied);

  const restoreDelivery = (requestId: string) => runtime.obraService.restoreLocal({
    groupId: GROUP_A, empresaId: EMPRESA_A, actorId: ACTOR_COMPANY_A, requestId,
  }, clienteId, created.data.id, localB.data.id);
  const append = auditRepo.append;
  try {
    auditRepo.append = async () => { throw new Error('falha sintética de auditoria'); };
    await assert.rejects(restoreDelivery('audit-failure'), /falha sintética de auditoria/);
  } finally {
    auditRepo.append = append;
  }
  const rolledBack = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.equal(rolledBack.data.local_principal.id, localA.data.id);
  assert.deepEqual(rolledBack.data.locais.map((row: { cliente_local_id: string }) => row.cliente_local_id), [localA.data.id]);
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeDenied);
  await fetchOk(app, `${deliveryPath}/restore`, { method: 'POST', headers: company });
  const afterRetry = await auditRepo.listByEntity('Obra', created.data.id);
  assert.equal(afterRetry.length, beforeDenied.length + 1);
  assert.equal(afterRetry.at(-1)?.action, 'restore');
  assert.deepEqual(afterRetry.at(-1)?.afterData, {
    obra_id: created.data.id, cliente_local_id: localB.data.id, uso_na_obra: 'ENTREGA', principal: false, ativo: true,
  });

  await fetchOk(app, deliveryPath, { method: 'DELETE', headers: company });
  const beforeRace = await auditRepo.listByEntity('Obra', created.data.id);
  const race = await Promise.allSettled([restoreDelivery('race-a'), restoreDelivery('race-b')]);
  assert.equal(race.filter((result) => result.status === 'fulfilled').length, 1);
  const loser = race.find((result) => result.status === 'rejected');
  assert.equal(loser?.reason.statusCode, 404);
  assert.equal(loser?.reason.code, 'OBRA_NOT_FOUND');
  const afterRace = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.equal(afterRace.data.local_principal.id, localA.data.id);
  assert.ok(afterRace.data.locais.some((row: { cliente_local_id: string }) => row.cliente_local_id === localB.data.id));
  const raceLogs = await auditRepo.listByEntity('Obra', created.data.id);
  assert.equal(raceLogs.length, beforeRace.length + 1);
  assert.equal(raceLogs.at(-1)?.action, 'restore');
  assert.deepEqual(raceLogs.at(-1)?.afterData, afterRetry.at(-1)?.afterData);

  await fetchOk(app, `${base}/${created.data.id}/locais`, {
    method: 'POST', headers: company,
    body: JSON.stringify({ cliente_local_id: localB.data.id, uso_na_obra: 'FISCAL', principal: false }),
  });
  assert.ok('appendBatch' in auditRepo);
  const failSecondAudit = async (operation: () => Promise<unknown>) => {
    const batch = auditRepo.appendBatch;
    try {
      auditRepo.appendBatch = async (entries) => {
        assert.equal(entries.length, 2);
        const failingEntry = {
          ...entries[1],
          get afterData(): never { throw new Error('falha na segunda auditoria'); },
        };
        await batch.call(auditRepo, [entries[0], failingEntry]);
      };
      await assert.rejects(operation, /falha na segunda auditoria/);
    } finally {
      auditRepo.appendBatch = batch;
    }
  };
  const beforeUnlink = await auditRepo.listByEntity('Obra', created.data.id);
  const linked = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  await failSecondAudit(() => runtime.obraService.unlinkLocal({
    groupId: GROUP_A, empresaId: EMPRESA_A, actorId: ACTOR_COMPANY_A, requestId: 'unlink-failure',
  }, clienteId, created.data.id, localB.data.id));
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeUnlink);
  assert.deepEqual((await fetchOk(app, `${base}/${created.data.id}`, { headers: company })).data, linked.data);

  const unlinked = await fetchOk(app, `${base}/${created.data.id}/locais/${localB.data.id.toUpperCase()}`,
    { method: 'DELETE', headers: company });
  assert.equal(unlinked.data.local_principal.id, localA.data.id);
  assert.deepEqual(unlinked.data.locais.map((row: { cliente_local_id: string }) => row.cliente_local_id), [localA.data.id]);
  const beforeBatch = await auditRepo.listByEntity('Obra', created.data.id);
  const unlinkLogs = beforeBatch.slice(beforeUnlink.length);
  assert.equal(unlinkLogs.length, 2);
  for (const uso of ['ENTREGA', 'FISCAL']) {
    const entry = unlinkLogs.find((log) => (log.afterData as { uso_na_obra: string }).uso_na_obra === uso);
    assert.ok(entry);
    assert.equal(entry.action, 'inactivate');
    assert.equal(entry.empresaId, EMPRESA_A);
    assert.deepEqual(entry.afterData, {
      obra_id: created.data.id, cliente_local_id: localB.data.id, principal: false, ativo: false, uso_na_obra: uso,
    });
  }
  const repeated = await fetchStatus(app, deliveryPath, { method: 'DELETE', headers: company });
  assert.equal(repeated.statusCode, 404);
  assert.equal(repeated.body.error.code, 'OBRA_NOT_FOUND');
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeBatch);
  await failSecondAudit(() => restoreDelivery('batch-failure'));
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeBatch);
  const afterBatchFailure = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.equal(afterBatchFailure.data.local_principal.id, localA.data.id);
  assert.deepEqual(afterBatchFailure.data.locais.map((row: { cliente_local_id: string }) => row.cliente_local_id), [localA.data.id]);
  await restoreDelivery('batch-retry');
  const batchLogs = (await auditRepo.listByEntity('Obra', created.data.id)).slice(beforeBatch.length);
  assert.deepEqual(batchLogs.map((entry) => (entry.afterData as { uso_na_obra: string }).uso_na_obra).sort(), ['ENTREGA', 'FISCAL']);

  await fetchOk(app, `${base}/${created.data.id}/empresas/${EMPRESA_A2}`, {
    method: 'POST', headers: groupHeaders(),
  });
  const payloadA = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.deepEqual(payloadA.data.empresas.map((row: { empresa_id: string }) => row.empresa_id), [EMPRESA_A]);
  assert.equal('cep' in (payloadA.data.local_principal ?? {}), false);
  assert.equal('logradouro' in (payloadA.data.local_principal ?? {}), false);
  const payloadGroup = await fetchOk(app, `${base}/${created.data.id}`, { headers: groupHeaders() });
  assert.ok(payloadGroup.data.empresas.some((row: { empresa_id: string }) => row.empresa_id === EMPRESA_A2));
  await fetchOk(app, `/api/v1/clientes/${clienteId}/empresas/${EMPRESA_A2}/block`, {
    method: 'POST',
    headers: groupHeaders(),
    body: JSON.stringify({ motivo: 'A2 bloqueada' }),
  });
  assert.equal((await fetchStatus(app, `${base}?operacional=true`, { headers: a2 })).statusCode, 403);
  assert.equal((await fetchStatus(app, base, {
    method: 'POST',
    headers: a2,
    body: JSON.stringify({
      nome: 'Obra A2 bloqueada',
      locais: [{ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  })).statusCode, 403);
  const histAfterLink = await fetchOk(app, base, { headers: a2 });
  assert.ok(histAfterLink.data.some((row: { id: string }) => row.id === created.data.id));

  const paused = await fetchOk(app, `${base}/${created.data.id}`, {
    method: 'PATCH',
    headers: company,
    body: JSON.stringify({ status: 'PAUSADA' }),
  });
  assert.equal(paused.data.status, 'PAUSADA');
  const operacional = await fetchOk(app, `${base}?operacional=true`, { headers: company });
  assert.equal(operacional.data.some((row: { id: string }) => row.id === created.data.id), false);

  await fetchOk(app, `${base}/${created.data.id}`, {
    method: 'PATCH', headers: company, body: JSON.stringify({ status: 'ATIVA' }),
  });
  const localBMaster = await fetchStatus(app, `/api/v1/clientes/${clienteId}/locais/${localB.data.id}`, {
    method: 'DELETE', headers: groupHeaders(),
  });
  assert.equal(localBMaster.statusCode, 409);
  const localAMaster = await fetchStatus(app, `/api/v1/clientes/${clienteId}/locais/${localA.data.id}`, {
    method: 'DELETE', headers: groupHeaders(),
  });
  assert.equal(localAMaster.statusCode, 409);
  const primaryBlocked = await fetchStatus(app, `${base}/${created.data.id}/locais/${localA.data.id}`, {
    method: 'DELETE', headers: company,
  });
  assert.equal(primaryBlocked.statusCode, 409);
  const missingPrincipal = await fetchStatus(app, `${base}/${created.data.id}/locais/${SEED_IDS.clienteLocalC}/principal`, {
    method: 'POST', headers: company,
  });
  assert.equal(missingPrincipal.statusCode, 404);
  const stillA = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.equal(stillA.data.local_principal.id, localA.data.id);
  await fetchOk(app, `${base}/${created.data.id}/locais/${localB.data.id}/principal`, {
    method: 'POST', headers: company,
  });
  await fetchOk(app, `${base}/${created.data.id}/locais/${localA.data.id}`, {
    method: 'DELETE', headers: company,
  });

  const inUse = await fetchStatus(app, `/api/v1/clientes/${clienteId}/locais/${localB.data.id}`, {
    method: 'DELETE', headers: groupHeaders(),
  });
  assert.equal(inUse.statusCode, 409);

  await fetchOk(app, `${base}/${created.data.id}`, { method: 'DELETE', headers: company });
  assert.equal((await fetchStatus(app, `${base}/${created.data.id}`, { headers: company })).statusCode, 404);
  const restored = await fetchOk(app, `${base}/${created.data.id}/restore`, {
    method: 'POST', headers: company,
  });
  assert.equal(restored.data.ativo, true);
  assert.equal(restored.data.codigo, '000001');

  const restoredLocal = await fetchOk(app, `${base}/${created.data.id}/locais/${localA.data.id}/restore`, {
    method: 'POST', headers: company,
  });
  assert.equal(restoredLocal.data.locais.find((row: { cliente_local_id: string }) => row.cliente_local_id === localA.data.id).principal, false);
  assert.equal(restoredLocal.data.local_principal.id, localB.data.id);
  const afterRestore = await auditRepo.listByEntity('Obra', created.data.id);
  for (const id of [localA.data.id, localB.data.id, SEED_IDS.clienteLocalC]) {
    const retry = await fetchStatus(app, `${base}/${created.data.id}/locais/${id}/restore`, {
      method: 'POST', headers: company,
    });
    assert.equal(retry.statusCode, 404);
    assert.equal(retry.body.error.code, 'OBRA_NOT_FOUND');
  }
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), afterRestore);
  const unchanged = await fetchOk(app, `${base}/${created.data.id}`, { headers: company });
  assert.deepEqual(unchanged.data, restoredLocal.data);

  await fetchOk(app, `${base}/${created.data.id}/empresas/${EMPRESA_A}`, {
    method: 'DELETE', headers: groupHeaders(),
  });
  await fetchOk(app, `${base}/${created.data.id}`, { method: 'DELETE', headers: groupHeaders() });
  const inactiveHist = await fetchOk(app, `${base}?ativo=false`, { headers: groupHeaders() });
  assert.ok(inactiveHist.data.some((row: { id: string }) => row.id === created.data.id));
  const beforeGroupRestore = await auditRepo.listByEntity('Obra', created.data.id);
  const wrongClient = await fetchStatus(app, `/api/v1/clientes/${otherClient.data.id}/obras/${created.data.id}/restore`, {
    method: 'POST', headers: groupHeaders(),
  });
  const unlinkedCompany = await fetchStatus(app, `${base}/${created.data.id}/restore`, {
    method: 'POST', headers: company,
  });
  for (const refusal of [wrongClient, unlinkedCompany]) {
    assert.equal(refusal.statusCode, 404);
    assert.equal(refusal.body.error.code, 'OBRA_NOT_FOUND');
  }
  assert.deepEqual(await auditRepo.listByEntity('Obra', created.data.id), beforeGroupRestore);
  assert.deepEqual((await fetchOk(app, `${base}?ativo=false`, { headers: groupHeaders() })).data, inactiveHist.data);
  const restoredIdentity = await fetchOk(app, `${base}/${created.data.id}/restore`, {
    method: 'POST', headers: groupHeaders(),
  });
  assert.equal(restoredIdentity.data.id, created.data.id);
  assert.equal(restoredIdentity.data.codigo, '000001');
  assert.equal(restoredIdentity.data.empresas.some((row: { empresa_id: string }) => row.empresa_id === EMPRESA_A), false);
  assert.equal((await fetchStatus(app, `${base}/${created.data.id}`, { headers: company })).statusCode, 404);
  const operacionalAfterRestore = await fetchOk(app, `${base}?operacional=true`, { headers: company });
  assert.equal(operacionalAfterRestore.data.some((row: { id: string }) => row.id === created.data.id), false);
  const histGroup = await fetchOk(app, `${base}/${created.data.id}`, { headers: groupHeaders() });
  assert.equal(histGroup.data.codigo, '000001');

  assert.equal((await fetchStatus(app, `${base}?operacional=true`, { headers: groupHeaders() })).statusCode, 400);

  const page = await fetchOk(app, `${base}?limit=1&offset=0&order_by=codigo`, { headers: groupHeaders() });
  assert.equal(page.meta.limit, 1);
  assert.equal(page.meta.total, 2);
  assert.equal(page.meta.hasMore, true);

  const logs = await auditRepo.listByEntity('Obra', created.data.id);
  assert.ok(logs.some((entry) => entry.action === 'create'));
  const serialized = JSON.stringify(logs);
  assert.equal(serialized.includes('Rua Obra Sintetica'), false);
  assert.equal(serialized.includes('00000011'), false);

  const meta = await fetchOk(app, '/api/v1/meta');
  assert.ok(['ERP-RUNTIME-06B', 'ERP-RUNTIME-07B', 'ERP-RUNTIME-08B'].includes(meta.runtime));
  assert.equal(meta.obra.frontendHttp, false);
  assert.equal(meta.obra.optionalOnPedido, true);
  assert.ok(!meta.httpPilotEntities.includes('Obra'));
  assert.ok(!meta.httpPilotEntities.includes('ClienteLocal'));
  assert.ok(!meta.httpPilotEntities.includes('TabelaPreco'));
  if (['ERP-RUNTIME-07B', 'ERP-RUNTIME-08B'].includes(meta.runtime)) {
    assert.equal(meta.tabelaPreco?.frontendHttp, false);
    assert.ok(meta.preparedEntities.includes('TabelaPreco'));
    if (meta.runtime === 'ERP-RUNTIME-08B') {
      assert.ok(meta.preparedEntities.includes('CondicaoPagamento'));
      assert.equal(meta.condicaoPagamento?.frontendHttp, false);
    }
  }

  const viewHeaders = groupHeaders(ACTOR_VIEW);
  assert.equal((await fetchStatus(app, base, { headers: viewHeaders })).statusCode, 200);
  assert.equal((await fetchStatus(app, base, {
    method: 'POST',
    headers: viewHeaders,
    body: JSON.stringify({
      nome: 'Obra Principal A',
      confirm_possible_duplicate: true,
      locais: [{ cliente_local_id: localA.data.id, uso_na_obra: 'FISICO', principal: true }],
    }),
  })).statusCode, 403);

  const cross = await fetchStatus(app, base, {
    headers: { 'content-type': 'application/json', 'x-group-id': GROUP_B, 'x-actor-id': ACTOR_B },
  });
  assert.equal(cross.statusCode, 404);
});

test('PostgreSQL concorrência de código e principal único', async () => {
  const pg = new PGlite();
  try {
    const migrations = join(__dirname, '../migrations');
    for (const file of readdirSync(migrations).filter((name) => /^\d{3}_.*\.sql$/.test(name)).sort()) {
      await pg.exec(
        readFileSync(join(migrations, file), 'utf8')
          .replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i, ''),
      );
    }
    await pg.exec(readFileSync(join(__dirname, '../scripts/seed-dev-synthetic.sql'), 'utf8'));
    const codes = await Promise.all([
      pg.query<{ codigo: string }>(`SELECT reserve_entity_codigo('${SEED_IDS.groupA}', 'Obra', 6) AS codigo`),
      pg.query<{ codigo: string }>(`SELECT reserve_entity_codigo('${SEED_IDS.groupA}', 'Obra', 6) AS codigo`),
    ]);
    const values = codes.map((row) => row.rows[0].codigo);
    assert.notEqual(values[0], values[1]);
    assert.equal(new Set(values).size, 2);

    await pg.exec(`
      INSERT INTO obras (id, group_id, cliente_id, codigo, nome)
      VALUES (
        '11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01',
        '${SEED_IDS.groupA}', '${SEED_IDS.clientePjA}', '${values[0]}', 'CONC A'
      );
      INSERT INTO obra_empresas (group_id, obra_id, empresa_id)
      VALUES (
        '${SEED_IDS.groupA}', '11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01', '${SEED_IDS.empresaA}'
      );
      INSERT INTO obra_locais (group_id, obra_id, cliente_local_id, uso_na_obra, principal)
      VALUES (
        '${SEED_IDS.groupA}', '11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01',
        '${SEED_IDS.clienteLocalC}', 'FISICO', true
      ), (
        '${SEED_IDS.groupA}', '11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01',
        '${SEED_IDS.clienteLocalA}', 'ENTREGA', false
      );
    `);
    await Promise.allSettled([
      pg.exec(`
        BEGIN;
        SELECT id FROM obras WHERE id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01' FOR UPDATE;
        UPDATE obra_locais SET principal=false
          WHERE obra_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01' AND principal=true AND ativo=true;
        UPDATE obra_locais SET principal=true
          WHERE obra_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01'
            AND cliente_local_id='${SEED_IDS.clienteLocalA}' AND ativo=true;
        COMMIT;
      `),
      pg.exec(`
        BEGIN;
        SELECT id FROM obras WHERE id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01' FOR UPDATE;
        UPDATE obra_locais SET principal=false
          WHERE obra_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01' AND principal=true AND ativo=true;
        UPDATE obra_locais SET principal=true
          WHERE obra_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01'
            AND cliente_local_id='${SEED_IDS.clienteLocalC}' AND ativo=true;
        COMMIT;
      `),
    ]);
    const principals = await pg.query<{ total: number }>(`
      SELECT count(*)::int AS total FROM obra_locais
      WHERE obra_id='11111111-aaaa-4aaa-8aaa-aaaaaaaaaa01' AND principal=true AND ativo=true
    `);
    assert.equal(principals.rows[0].total, 1);
  } finally {
    await pg.close();
  }
});

async function fetchStatus(
  app: ReturnType<typeof createApp>['app'],
  path: string,
  init: RequestInit = {},
) {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Unable to bind server');
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${path}`, init);
    const text = await response.text();
    return {
      statusCode: response.status, requestId: response.headers.get('x-request-id'), body: text ? JSON.parse(text) : null,
    };
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

async function fetchOk(
  app: ReturnType<typeof createApp>['app'],
  path: string,
  init: RequestInit = {},
) {
  const response = await fetchStatus(app, path, init);
  assert.ok(
    response.statusCode >= 200 && response.statusCode < 300,
    JSON.stringify(response.body),
  );
  return response.body;
}
