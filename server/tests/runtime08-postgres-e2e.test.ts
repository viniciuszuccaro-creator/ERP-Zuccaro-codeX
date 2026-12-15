import { realCrmFixture } from './helpers/crmPostgresFixture.ts';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import { createDbClient, type DbClient } from '../src/db/client.ts';
import { PostgresCondicaoPagamentoRepository } from '../src/repositories/postgresCondicaoPagamentoRepository.ts';
import { SEED_IDS } from '../scripts/seedDevIds.ts';

const enabled = Boolean(process.env.DATABASE_URL);

async function request(app: ReturnType<typeof createApp>['app'], path: string, headers: Record<string, string>) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  try {
    return await fetch(`http://127.0.0.1:${address.port}${path}`, { headers });
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('R08 PostgreSQL real: RBAC, tenant e invariantes de CondicaoPagamento', { skip: !enabled && 'DATABASE_URL not available in this environment' }, async () => {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const db = createDbClient(config);
  const { app } = createApp({ config, db, useMemory: false });
  const authorized = { 'x-group-id': SEED_IDS.groupA, 'x-empresa-id': SEED_IDS.empresaA, 'x-actor-id': SEED_IDS.runtimeActorA };
  try {
    assert.equal((await request(app, '/api/v1/condicoes-pagamento', authorized)).status, 200);
    assert.equal((await request(app, `/api/v1/condicoes-pagamento/${SEED_IDS.condicaoPagamentoA}`, authorized)).status, 200);
    assert.equal((await request(app, '/api/v1/condicoes-pagamento', { 'x-group-id': SEED_IDS.groupA, 'x-empresa-id': SEED_IDS.empresaA })).status, 403);
    assert.equal((await request(app, '/api/v1/condicoes-pagamento', { ...authorized, 'x-actor-id': SEED_IDS.runtimeActorB })).status, 403);
    assert.equal((await request(app, '/api/v1/condicoes-pagamento', { ...authorized, 'x-empresa-id': SEED_IDS.empresaB })).status, 409);

    const client = await db.pool!.connect();
    const id = randomUUID();
    try {
      await client.query('BEGIN');
      const candidate = await client.query<{ codigo: string }>(`
        SELECT lpad(candidate::text, 6, '0') AS codigo
        FROM generate_series(999999, 900000, -1) AS candidate
        WHERE NOT EXISTS (
          SELECT 1 FROM condicoes_pagamento c
          WHERE c.group_id = $1 AND c.codigo = lpad(candidate::text, 6, '0')
        )
        LIMIT 1
      `, [SEED_IDS.groupA]);
      const codigo = candidate.rows[0]?.codigo;
      assert.ok(codigo && /^\d{6}$/.test(codigo), 'E2E must reserve a free six-digit codigo');
      await client.query(`INSERT INTO condicoes_pagamento(id,group_id,empresa_id,codigo,nome,ativo) VALUES($1,$2,$3,$4,$5,true)`, [id, SEED_IDS.groupA, SEED_IDS.empresaA, codigo, 'R08 E2E ROLLBACK']);
      await client.query('INSERT INTO condicao_pagamento_empresas(group_id,condicao_pagamento_id,empresa_id,ativo) VALUES($1,$2,$3,true)', [SEED_IDS.groupA, id, SEED_IDS.empresaA]);
      await client.query('INSERT INTO condicao_pagamento_parcelas(group_id,condicao_pagamento_id,ordem,dias,percentual) VALUES($1,$2,1,0,100.000000)', [SEED_IDS.groupA, id]);
      await client.query('UPDATE condicoes_pagamento SET nome=$2 WHERE id=$1', [id, 'R08 E2E UPDATED']);
      await client.query('DELETE FROM condicao_pagamento_parcelas WHERE condicao_pagamento_id=$1', [id]);
      await client.query('INSERT INTO condicao_pagamento_parcelas(group_id,condicao_pagamento_id,ordem,dias,percentual) VALUES($1,$2,1,30,100.000000)', [SEED_IDS.groupA, id]);
      await client.query('ROLLBACK');
    } finally { client.release(); }
  } finally { await db.end(); }
});

test('R08 PostgreSQL real: CondicaoPagamento reserves code above existing and soft-deleted rows', { skip: !enabled && 'DATABASE_URL not available in this environment' }, async () => {
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const db = createDbClient(config);
  const repo = new PostgresCondicaoPagamentoRepository(db);
  const scopeA = { groupId: SEED_IDS.groupA, empresaId: SEED_IDS.empresaA };
  const scopeB = { groupId: SEED_IDS.groupB, empresaId: SEED_IDS.empresaB };
  const created: string[] = [];
  const sequenceState = new Map<string, number | null>();
  const payload = (nome: string) => ({ nome, parcelas: [{ ordem: 1, dias: 0, percentual: '100.000000' }] });
  const maxCode = async (groupId: string) => {
    const result = await db.query<{ value: number }>(`SELECT COALESCE(MAX(codigo::int),0)::int AS value FROM condicoes_pagamento WHERE group_id=$1 AND codigo ~ '^[0-9]{6}$'`, [groupId]);
    return result.rows[0]?.value ?? 0;
  };
  const setSequence = async (groupId: string, nextValue: number) => {
    await db.query(`INSERT INTO entity_code_sequences(group_id,entity_name,next_value) VALUES($1,'CondicaoPagamento',$2) ON CONFLICT(group_id,entity_name) DO UPDATE SET next_value=EXCLUDED.next_value,updated_at=timezone('utc',now())`, [groupId, nextValue]);
  };
  const create = async (scope: typeof scopeA, nome: string, actorId: string) => {
    const row = await db.withTransaction((tx) => repo.create(scope, payload(nome), actorId, tx));
    created.push(row.id);
    return row;
  };
  try {
    for (const groupId of [SEED_IDS.groupA, SEED_IDS.groupB]) {
      const result = await db.query<{ next_value: number }>(`SELECT next_value FROM entity_code_sequences WHERE group_id=$1 AND entity_name='CondicaoPagamento'`, [groupId]);
      sequenceState.set(groupId, result.rows[0]?.next_value ?? null);
      await setSequence(groupId, 1);
    }

    const initialA = await maxCode(SEED_IDS.groupA);
    const first = await create(scopeA, ['R08 codigo', randomUUID()].join(' '), SEED_IDS.runtimeActorA);
    assert.equal(first.codigo, String(initialA + 1).padStart(6, '0'));
    await db.withTransaction((tx) => repo.softDelete(scopeA, first.id, SEED_IDS.runtimeActorA, tx));
    const second = await create(scopeA, ['R08 soft delete', randomUUID()].join(' '), SEED_IDS.runtimeActorA);
    assert.equal(second.codigo, String(initialA + 2).padStart(6, '0'), 'soft-deleted code remains reserved');

    await setSequence(SEED_IDS.groupA, 1);
    const concurrent = await Promise.all([
      create(scopeA, ['R08 concurrent A', randomUUID()].join(' '), SEED_IDS.runtimeActorA),
      create(scopeA, ['R08 concurrent B', randomUUID()].join(' '), SEED_IDS.runtimeActorA),
    ]);
    assert.deepEqual(concurrent.map((row) => row.codigo).sort(), [initialA + 3, initialA + 4].map((value) => String(value).padStart(6, '0')));

    const initialB = await maxCode(SEED_IDS.groupB);
    const groupB = await create(scopeB, ['R08 group B', randomUUID()].join(' '), SEED_IDS.runtimeActorB);
    assert.equal(groupB.codigo, String(initialB + 1).padStart(6, '0'), 'each group has an independent sequence');

    await assert.rejects(
      () => db.query(`INSERT INTO condicoes_pagamento(group_id,empresa_id,codigo,nome,ativo) VALUES($1,$2,$3,$4,false)`, [SEED_IDS.groupA, SEED_IDS.empresaA, second.codigo, ['R08 duplicate', randomUUID()].join(' ')]),
      /condicoes_pagamento_group_id_codigo_key/,
    );
  } finally {
    if (created.length) {
      await db.withTransaction(async (tx) => {
        await tx.query(`UPDATE condicoes_pagamento SET ativo=false WHERE id = ANY($1::uuid[])`, [created]);
        await tx.query(`DELETE FROM condicao_pagamento_parcelas WHERE condicao_pagamento_id = ANY($1::uuid[])`, [created]);
        await tx.query(`DELETE FROM condicao_pagamento_empresas WHERE condicao_pagamento_id = ANY($1::uuid[])`, [created]);
        await tx.query(`DELETE FROM condicoes_pagamento WHERE id = ANY($1::uuid[])`, [created]);
      });
    }
    for (const [groupId, nextValue] of sequenceState) {
      if (nextValue === null) await db.query(`DELETE FROM entity_code_sequences WHERE group_id=$1 AND entity_name='CondicaoPagamento'`, [groupId]);
      else await setSequence(groupId, nextValue);
    }
    await db.end();
  }
});

test('R08 PostgreSQL: POST Cliente–Empresa preserva a tabela específica e respeita o padrão da empresa', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, tabelaPrecoA, tabelaPrecoB, produtoA, unidadeA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const api = `http://127.0.0.1:${address.port}/api/v1`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA,
      'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    const specific = randomUUID();
    const cliente = randomUUID();
    const omitted = randomUUID();
    const cleared = randomUUID();
    await f.admin.query(`INSERT INTO clientes(id,group_id,codigo,tipo,nome) VALUES
      ($1,$4,'900001','Pessoa Física','Cliente específico'),($2,$4,'900002','Pessoa Física','Cliente padrão'),
      ($3,$4,'900003','Pessoa Física','Cliente nulo')`, [cliente, omitted, cleared, groupA]);
    await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio)
      VALUES($1,$2,$3,'900001','Tabela específica','2020-01-01')`, [specific, groupA, empresaA]);
    await f.admin.query(`INSERT INTO tabela_preco_itens(group_id,tabela_preco_id,produto_id,unidade_medida_id,preco)
      VALUES($1,$2,$3,$4,17)`, [groupA, specific, produtoA, unidadeA]);
    const profile = async (view: boolean) => f.admin.query('UPDATE profiles SET empresa_id=$1,permissoes=$2 WHERE id=$3',
      [empresaA, { Cadastros: { cliente_empresa: ['criar', 'visualizar'], tabela_preco: view ? ['visualizar'] : [] } }, runtimeActorA]);
    const path = (id: string) => `${api}/clientes/${id}/empresas/${empresaA}`;
    const post = async (id: string, body: object, expected: number) => {
      const response = await fetch(path(id), { method: 'POST', headers, body: JSON.stringify(body) });
      const result = await response.json();
      assert.equal(response.status, expected);
      if (expected === 404) assert.equal(result.error.code, 'TABELA_PRECO_NOT_FOUND');
      return result.data;
    };
    const explicit = { tabela_preco_id: specific };
    await profile(false);
    await post(cliente, explicit, 403);
    await profile(true);
    await post(cliente, { tabela_preco_id: tabelaPrecoB }, 404);
    await post(cliente, explicit, 404);
    await f.admin.query('INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id) VALUES($1,$2,$3)',
      [groupA, specific, empresaA]);
    await f.admin.query('UPDATE tabelas_preco SET ativo=false WHERE id=$1', [specific]);
    await post(cliente, explicit, 404);
    assert.deepEqual((await f.admin.query('SELECT id FROM cliente_empresas WHERE cliente_id=$1', [cliente])).rows, []);
    await f.admin.query('UPDATE tabelas_preco SET ativo=true WHERE id=$1', [specific]);

    for (const [id, body, table] of [[cliente, explicit, specific], [omitted, {}, null], [cleared, { tabela_preco_id: null }, null]] as const) {
      const created = await post(id, body, 201);
      assert.equal(created.tabela_preco_id, table);
      if (table) {
        const repeated = await post(id, { tabela_preco_id: tabelaPrecoA }, 200);
        assert.equal(repeated.id, created.id);
        assert.equal(repeated.tabela_preco_id, specific);
      }
      const read = await fetch(path(id), { headers });
      assert.equal(read.status, 200);
      assert.equal((await read.json()).data.tabela_preco_id, table);
      const query = new URLSearchParams({ clienteEmpresaId: created.id, produtoId: produtoA, unidadeMedidaId: unidadeA, businessDate: '2026-12-14' });
      const price = await fetch(`${api}/tabelas-preco/preco-cliente?${query}`, { headers });
      assert.equal(price.status, 200);
      const { data } = await price.json();
      assert.equal(data.tabela_preco_id, table ?? tabelaPrecoA);
      assert.equal(data.origem_resolucao, table ? 'cliente_empresa' : 'padrao_empresa');
      assert.equal(Number(data.preco), table ? 17 : 12.345678);
      const logs = await f.admin.query(`SELECT actor_id FROM audit_logs WHERE entity='ClienteEmpresa'
        AND entity_id=$1 AND action='link'`, [created.id]);
      assert.deepEqual(logs.rows, [{ actor_id: runtimeActorA }]);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

async function setupSharedPriceTable(f: Awaited<ReturnType<typeof realCrmFixture>>) {
  const { groupA, empresaA, empresaA2, clientePjA, runtimeActorA } = SEED_IDS;
  const specific = randomUUID();
  await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
  await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio)
    VALUES($1,$2,$3,'900001','Tabela compartilhada','2020-01-01')`, [specific, groupA, empresaA2]);
  await f.admin.query(`INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id)
    VALUES($1,$2,$3),($1,$2,$4)`, [groupA, specific, empresaA2, empresaA]);
  await f.admin.query('UPDATE cliente_empresas SET tabela_preco_id=$1 WHERE group_id=$2 AND empresa_id=$3 AND cliente_id=$4',
    [specific, groupA, empresaA, clientePjA]);
  const setShared = (active: boolean) => f.admin.query(
    'UPDATE tabela_preco_empresas SET ativo=$4 WHERE group_id=$1 AND tabela_preco_id=$2 AND empresa_id=$3',
    [groupA, specific, empresaA, active]);
  return { specific, setShared };
}

test('R08 PostgreSQL: PATCH cadastral preserva a tabela omitida após revogação do compartilhamento', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, clientePjA, runtimeActorA, runtimeActorB, tabelaPrecoA, produtoA, unidadeA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const api = `http://127.0.0.1:${address.port}/api/v1`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA,
      'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    const patch = async (body: object, actor: string = runtimeActorA) => {
      const response = await fetch(`${api}/clientes/${clientePjA}/empresas/${empresaA}`, {
        method: 'PATCH', headers: { ...headers, 'x-actor-id': actor }, body: JSON.stringify(body),
      });
      const result = await response.json();
      if (response.status === 404) assert.equal(result.error.code, 'TABELA_PRECO_NOT_FOUND');
      if (response.status === 409) assert.equal(result.error.code, 'TABELA_PRECO_NOT_AUTHORIZED');
      return response.status;
    };
    const read = async () => (await f.admin.query(
      `SELECT id,tabela_preco_id,condicao_pagamento_id,observacao_comercial,situacao_comercial,habilitado_operacao
       FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3`,
      [groupA, empresaA, clientePjA])).rows[0];
    const { specific, setShared } = await setupSharedPriceTable(f);
    await setShared(false);
    const before = await read();
    assert.equal(before.tabela_preco_id, specific);
    const logs = async () => (await f.admin.query(`SELECT actor_id FROM audit_logs WHERE entity='ClienteEmpresa'
      AND entity_id=$1 AND group_id=$2 AND empresa_id=$3 AND action='update'`, [before.id, groupA, empresaA])).rows;
    const edit = { observacao_comercial: 'Observação após revogação' };
    assert.equal(await patch(edit, runtimeActorB), 403);
    assert.equal(await patch({ ...edit, tabela_preco_id: specific }), 404);
    assert.deepEqual(await read(), before);
    assert.deepEqual(await logs(), []);
    assert.equal(await patch(edit), 200);
    assert.deepEqual(await read(), { ...before, ...edit });
    assert.equal(await patch({ habilitado_operacao: false }), 409);
    assert.equal(await patch({ situacao_comercial: 'INATIVO', habilitado_operacao: false }), 409);
    assert.equal(await patch({ condicao_pagamento_id: null }), 409);
    assert.deepEqual(await read(), { ...before, ...edit });
    assert.deepEqual(await logs(), [{ actor_id: runtimeActorA }]);
    assert.equal(await patch({ tabela_preco_id: null }), 200);
    assert.deepEqual(await read(), { ...before, ...edit, tabela_preco_id: null });
    assert.deepEqual(await logs(), [{ actor_id: runtimeActorA }, { actor_id: runtimeActorA }]);
    const query = new URLSearchParams({ clienteEmpresaId: before.id, produtoId: produtoA, unidadeMedidaId: unidadeA, businessDate: '2026-12-14' });
    const price = await fetch(`${api}/tabelas-preco/preco-cliente?${query}`, { headers });
    assert.equal(price.status, 200);
    const { data } = await price.json();
    assert.equal(data.tabela_preco_id, tabelaPrecoA);
    assert.equal(data.origem_resolucao, 'padrao_empresa');
    assert.equal(Number(data.preco), 12.345678);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: PATCH Cliente–Empresa distingue condição omitida, explícita e nula', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, empresaA2, clientePjA, condicaoPagamentoA, runtimeActorA, runtimeActorB } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/clientes/${clientePjA}/empresas/${empresaA}`;
    const patch = async (body: object, actor: string = runtimeActorA, empresa: string = empresaA) => {
      const response = await fetch(url, { method: 'PATCH', body: JSON.stringify(body), headers: {
        'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresa, 'x-actor-id': actor,
      } });
      const result = await response.json();
      if (response.status === 409) assert.equal(result.error.code, 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED');
      return response.status;
    };
    const read = async () => (await f.admin.query(
      'SELECT id,condicao_pagamento_id,observacao_comercial FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3',
      [groupA, empresaA, clientePjA])).rows[0];
    const before = await read();
    assert.equal(before.condicao_pagamento_id, condicaoPagamentoA);
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    await f.admin.query(`UPDATE condicao_pagamento_empresas SET ativo=false,eh_padrao=false
      WHERE group_id=$1 AND empresa_id=$2 AND condicao_pagamento_id=$3`, [groupA, empresaA, condicaoPagamentoA]);
    const edit = { observacao_comercial: 'Ajuste sintético' };
    const explicit = { condicao_pagamento_id: condicaoPagamentoA };
    assert.equal(await patch(edit, runtimeActorB), 403);
    assert.equal(await patch(edit, runtimeActorA, empresaA2), 403);
    assert.equal(await patch(explicit), 404);
    assert.deepEqual(await read(), before);
    assert.equal(await patch(edit), 200);
    assert.deepEqual(await read(), { ...before, ...edit });
    assert.equal(await patch(explicit), 404);
    const logs = await f.admin.query(`SELECT actor_id FROM audit_logs WHERE entity='ClienteEmpresa'
      AND entity_id=$1 AND group_id=$2 AND empresa_id=$3 AND action='update'`, [before.id, groupA, empresaA]);
    assert.deepEqual(logs.rows, [{ actor_id: runtimeActorA }]);
    await f.admin.query(`UPDATE cliente_empresas SET habilitado_operacao=false,situacao_comercial='INATIVO'
      WHERE id=$1`, [before.id]);
    assert.equal(await patch({ situacao_comercial: 'ATIVO' }), 409);
    assert.equal(await patch({ situacao_comercial: 'ATIVO', habilitado_operacao: true }), 409);
    assert.equal((await f.admin.query('SELECT habilitado_operacao FROM cliente_empresas WHERE id=$1', [before.id])).rows[0].habilitado_operacao, false);
    await f.admin.query("UPDATE cliente_empresas SET situacao_comercial='ATIVO' WHERE id=$1", [before.id]);
    assert.equal(await patch({ habilitado_operacao: true }), 409);
    assert.equal(await patch({ tabela_preco_id: null }), 409);
    assert.equal((await read()).condicao_pagamento_id, condicaoPagamentoA);
    assert.equal(await patch({ condicao_pagamento_id: null }), 200);
    assert.equal((await read()).condicao_pagamento_id, null);
    await f.admin.query(`UPDATE condicao_pagamento_empresas SET ativo=true
      WHERE group_id=$1 AND empresa_id=$2 AND condicao_pagamento_id=$3`, [groupA, empresaA, condicaoPagamentoA]);
    await f.admin.query('UPDATE condicoes_pagamento SET ativo=false WHERE id=$1', [condicaoPagamentoA]);
    assert.equal(await patch(explicit), 404);
    assert.equal((await read()).condicao_pagamento_id, null);
    await f.admin.query('UPDATE condicoes_pagamento SET ativo=true WHERE id=$1', [condicaoPagamentoA]);
    assert.equal(await patch(explicit), 200);
    assert.equal((await read()).condicao_pagamento_id, condicaoPagamentoA);
    assert.equal(await patch({ habilitado_operacao: true }), 200);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: restore Cliente–Empresa revalida a condição armazenada sem perder a preferência', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, clientePjA, condicaoPagamentoA, runtimeActorA, runtimeActorB } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/clientes/${clientePjA}/empresas/${empresaA}`;
    const call = async (method: 'DELETE' | 'POST', actor: string = runtimeActorA) => {
      const response = await fetch(method === 'POST' ? url + '/restore' : url, {
        method, headers: { 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': actor },
      });
      const result = await response.json();
      if (response.status === 409) assert.equal(result.error.code, 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED');
      return response.status;
    };
    const read = async () => (await f.admin.query(`SELECT id,ativo,habilitado_operacao,situacao_comercial,condicao_pagamento_id
      FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3`, [groupA, empresaA, clientePjA])).rows[0];
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    assert.equal(await call('DELETE'), 200);
    const inactive = await read();
    assert.deepEqual(inactive, { id: inactive.id, ativo: false, habilitado_operacao: false,
      situacao_comercial: 'INATIVO', condicao_pagamento_id: condicaoPagamentoA });
    const restores = async () => (await f.admin.query(`SELECT actor_id FROM audit_logs WHERE entity='ClienteEmpresa'
      AND entity_id=$1 AND group_id=$2 AND empresa_id=$3 AND action='restore'`, [inactive.id, groupA, empresaA])).rows;
    const setAuthorized = async (active: boolean) => f.admin.query(`UPDATE condicao_pagamento_empresas SET ativo=$4,eh_padrao=false
      WHERE group_id=$1 AND empresa_id=$2 AND condicao_pagamento_id=$3`, [groupA, empresaA, condicaoPagamentoA, active]);
    await setAuthorized(false);
    assert.equal(await call('POST', runtimeActorB), 403);
    assert.deepEqual(await read(), inactive);
    assert.equal(await call('POST'), 409);
    assert.deepEqual(await read(), inactive);
    await setAuthorized(true);
    await f.admin.query('UPDATE condicoes_pagamento SET ativo=false WHERE id=$1', [condicaoPagamentoA]);
    assert.equal(await call('POST'), 409);
    assert.deepEqual(await read(), inactive);
    assert.deepEqual(await restores(), []);
    await f.admin.query('UPDATE condicoes_pagamento SET ativo=true WHERE id=$1', [condicaoPagamentoA]);
    const active = { ...inactive, ativo: true, habilitado_operacao: true, situacao_comercial: 'ATIVO' };
    assert.equal(await call('POST'), 200);
    assert.deepEqual(await read(), active);
    assert.deepEqual(await restores(), [{ actor_id: runtimeActorA }]);
    assert.equal(await call('DELETE'), 200);
    await f.admin.query('UPDATE cliente_empresas SET condicao_pagamento_id=NULL WHERE id=$1', [inactive.id]);
    await setAuthorized(false);
    assert.equal(await call('POST'), 200);
    assert.deepEqual(await read(), { ...active, condicao_pagamento_id: null });
    assert.deepEqual(await restores(), [{ actor_id: runtimeActorA }, { actor_id: runtimeActorA }]);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: desbloqueio Cliente–Empresa revalida a condição sem impedir o bloqueio', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, clientePjA, condicaoPagamentoA, runtimeActorA, runtimeActorB } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/clientes/${clientePjA}/empresas/${empresaA}`;
    const motivo = 'Bloqueio sintético';
    const call = async (action: 'block' | 'unblock', actor: string = runtimeActorA) => {
      const response = await fetch(url + '/' + action, {
        method: 'POST', headers: { 'content-type': 'application/json', 'x-group-id': groupA,
          'x-empresa-id': empresaA, 'x-actor-id': actor },
        body: JSON.stringify(action === 'block' ? { motivo } : {}),
      });
      const result = await response.json();
      if (response.status === 409) assert.equal(result.error.code, 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED');
      if (response.status === 200) assert.equal(result.data.elegivel_operacao, action === 'unblock');
      return response.status;
    };
    const read = async () => (await f.admin.query(`SELECT id,ativo,habilitado_operacao,situacao_comercial,
      bloqueado,motivo_bloqueio,bloqueado_em,bloqueado_por,condicao_pagamento_id FROM cliente_empresas
      WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3`, [groupA, empresaA, clientePjA])).rows[0];
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const active = await read();
    assert.equal(active.condicao_pagamento_id, condicaoPagamentoA);
    const audits = async (action: 'block' | 'unblock') => (await f.admin.query(`SELECT actor_id FROM audit_logs
      WHERE entity='ClienteEmpresa' AND entity_id=$1 AND group_id=$2 AND empresa_id=$3 AND action=$4`,
      [active.id, groupA, empresaA, action])).rows;
    const setAuthorized = async (allowed: boolean) => f.admin.query(`UPDATE condicao_pagamento_empresas SET ativo=$4,eh_padrao=false
      WHERE group_id=$1 AND empresa_id=$2 AND condicao_pagamento_id=$3`, [groupA, empresaA, condicaoPagamentoA, allowed]);

    assert.equal(await call('block'), 200);
    const blocked = await read();
    assert.ok(blocked.bloqueado_em);
    assert.deepEqual(blocked, { ...active, bloqueado: true, motivo_bloqueio: motivo,
      bloqueado_por: runtimeActorA, bloqueado_em: blocked.bloqueado_em });
    await setAuthorized(false);
    assert.equal(await call('unblock', runtimeActorB), 403);
    assert.deepEqual(await read(), blocked);
    assert.equal(await call('unblock'), 409);
    assert.deepEqual(await read(), blocked);
    await setAuthorized(true);
    await f.admin.query('UPDATE condicoes_pagamento SET ativo=false WHERE id=$1', [condicaoPagamentoA]);
    assert.equal(await call('unblock'), 409);
    assert.deepEqual(await read(), blocked);
    assert.deepEqual(await audits('unblock'), []);
    await f.admin.query('UPDATE condicoes_pagamento SET ativo=true WHERE id=$1', [condicaoPagamentoA]);
    assert.equal(await call('unblock'), 200);
    assert.deepEqual(await read(), active);
    assert.deepEqual(await audits('unblock'), [{ actor_id: runtimeActorA }]);

    await setAuthorized(false);
    assert.equal(await call('block'), 200);
    assert.equal((await read()).condicao_pagamento_id, condicaoPagamentoA);
    await f.admin.query('UPDATE cliente_empresas SET condicao_pagamento_id=NULL WHERE id=$1', [active.id]);
    assert.equal(await call('unblock'), 200);
    assert.deepEqual(await read(), { ...active, condicao_pagamento_id: null });
    const twice = [{ actor_id: runtimeActorA }, { actor_id: runtimeActorA }];
    assert.deepEqual(await audits('block'), twice);
    assert.deepEqual(await audits('unblock'), twice);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

for (const action of ['restore', 'unblock'] as const) {
  test(`R08 PostgreSQL: ${action} Cliente–Empresa revalida a tabela compartilhada`, { skip: !enabled }, async () => {
    const f = await realCrmFixture(process.env.DATABASE_URL!);
    const { groupA, empresaA, clientePjA, runtimeActorA, runtimeActorB, condicaoPagamentoA } = SEED_IDS;
    const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
    const { app } = createApp({ config, db: f.admin, useMemory: false });
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise<void>(resolve => server.once('listening', resolve));
      const address = server.address();
      assert.ok(address && typeof address !== 'string');
      const url = `http://127.0.0.1:${address.port}/api/v1/clientes/${clientePjA}/empresas/${empresaA}`;
      const motivo = 'Bloqueio sintético';
      const restrict = action === 'restore' ? 'inactivate' : 'block';
      const call = async (operation: 'inactivate' | 'block' | 'restore' | 'unblock', expected: number, actor: string = runtimeActorA) => {
        const inactivate = operation === 'inactivate';
        const response = await fetch(inactivate ? url : `${url}/${operation}`, {
          method: inactivate ? 'DELETE' : 'POST',
          headers: { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': actor },
          body: inactivate ? null : JSON.stringify(operation === 'block' ? { motivo } : {}),
        });
        const result = await response.json();
        assert.equal(response.status, expected, operation);
        if (expected === 409) assert.equal(result.error.code, 'TABELA_PRECO_NOT_AUTHORIZED');
      };
      const read = async () => (await f.admin.query(`SELECT id,ativo,habilitado_operacao,situacao_comercial,
        bloqueado,motivo_bloqueio,bloqueado_em,bloqueado_por,tabela_preco_id,condicao_pagamento_id
        FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3`, [groupA, empresaA, clientePjA])).rows[0];
      const { specific, setShared } = await setupSharedPriceTable(f);
      const active = await read();
      assert.equal(active.tabela_preco_id, specific);
      assert.equal(active.condicao_pagamento_id, condicaoPagamentoA);
      const audits = async (operation: string) => (await f.admin.query(`SELECT actor_id FROM audit_logs
        WHERE entity='ClienteEmpresa' AND entity_id=$1 AND group_id=$2 AND empresa_id=$3 AND action=$4`,
        [active.id, groupA, empresaA, operation])).rows;

      await call(restrict, 200);
      const restricted = await read();
      if (action === 'restore') {
        assert.deepEqual(restricted, { ...active, ativo: false, habilitado_operacao: false, situacao_comercial: 'INATIVO' });
      } else {
        assert.ok(restricted.bloqueado_em);
        assert.deepEqual(restricted, { ...active, bloqueado: true, motivo_bloqueio: motivo,
          bloqueado_por: runtimeActorA, bloqueado_em: restricted.bloqueado_em });
      }
      const expectDenied = async (status: 403 | 409, actor: string) => {
        await call(action, status, actor);
        assert.deepEqual(await read(), restricted);
        assert.deepEqual(await audits(action), []);
      };
      const setTableActive = async (ativo: boolean) => {
        const result = await f.admin.query('UPDATE tabelas_preco SET ativo=$3 WHERE id=$1 AND group_id=$2 RETURNING ativo',
          [specific, groupA, ativo]);
        assert.deepEqual(result.rows, [{ ativo }]);
      };
      await setShared(false);
      await expectDenied(403, runtimeActorB);
      await expectDenied(409, runtimeActorA);

      await setShared(true);
      if (action === 'restore') {
        await setTableActive(false);
        const share = await f.admin.query(`SELECT ativo,eh_padrao FROM tabela_preco_empresas
          WHERE group_id=$1 AND tabela_preco_id=$2 AND empresa_id=$3`, [groupA, specific, empresaA]);
        assert.deepEqual(share.rows, [{ ativo: true, eh_padrao: false }]);
        await expectDenied(403, runtimeActorB);
        await expectDenied(409, runtimeActorA);
        await setTableActive(true);
      }
      await call(action, 200);
      assert.deepEqual(await read(), active);
      assert.deepEqual(await audits(action), [{ actor_id: runtimeActorA }]);

      await setShared(false);
      await call(restrict, 200);
      const restrictedAgain = await read();
      if (action === 'unblock') assert.ok(restrictedAgain.bloqueado_em);
      assert.deepEqual(restrictedAgain, { ...restricted, bloqueado_em: restrictedAgain.bloqueado_em });
      if (action === 'restore') await setTableActive(false);
      await f.admin.query('UPDATE cliente_empresas SET tabela_preco_id=NULL WHERE id=$1', [active.id]);
      await call(action, 200);
      assert.deepEqual(await read(), { ...active, tabela_preco_id: null });
      const twice = [{ actor_id: runtimeActorA }, { actor_id: runtimeActorA }];
      assert.deepEqual(await audits(restrict), twice);
      assert.deepEqual(await audits(action), twice);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
      await f.close();
    }
  });
}

async function setupPaymentCondition(f: Awaited<ReturnType<typeof realCrmFixture>>) {
  const { groupA, empresaA, runtimeActorA } = SEED_IDS;
  await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
  const repo = new PostgresCondicaoPagamentoRepository(f.admin);
  const condition = await f.admin.withTransaction(tx => repo.create(
    { groupId: groupA, empresaId: empresaA },
    { nome: 'Condição específica', parcelas: [{ ordem: 1, dias: 0, percentual: '100.000000' }] },
    runtimeActorA, tx,
  ));
  assert.equal(condition.ativo, true);
  assert.equal(await repo.hasActivePadrao(groupA, condition.id), false);
  return condition.id;
}

for (const operation of ['restore', 'POST', 'PATCH'] as const) {
  for (const linkFirst of [true, false]) {
    testPreferenceRace('tabela', operation, linkFirst);
    testPreferenceRace('condição', operation, linkFirst);
  }
}

type RaceRequest = () => Promise<Response>;

function testInactivationRace(title: string, run: (context: {
  f: Awaited<ReturnType<typeof realCrmFixture>>;
  api: string;
  headers: Record<string, string>;
  race: (first: RaceRequest, next: RaceRequest) => Promise<{ winner: Response; loser: Response }>;
}) => Promise<void>) {
  test(`R08 PostgreSQL: ${title}`, { skip: !enabled }, async () => {
    const f = await realCrmFixture(process.env.DATABASE_URL!);
    const { groupA, empresaA, runtimeActorA } = SEED_IDS;
    const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
    let second: Promise<Response> | undefined;
    let startSecond: () => Promise<Response>;
    let waitingPid: number | undefined;
    let completed = false;
    let blocked = false;
    // Hold the first write uncommitted. The other request must wait for this
    // transaction, not read stale state and succeed. Observe via the first
    // connection because the fixture's admin pool has exactly two slots.
    const db: DbClient = {
      ...f.admin,
      withTransaction: fn => f.admin.withTransaction(async tx => {
        if (second) {
          waitingPid = (await tx.query('SELECT pg_backend_pid() AS pid')).rows[0].pid;
          return fn(tx);
        }
        const result = await fn(tx);
        second = startSecond();
        const finish = () => { completed = true; };
        void second.then(finish, finish);
        const deadline = Date.now() + 10_000;
        while (!completed && !blocked) {
          if (Date.now() > deadline) throw new Error('Concurrent operation did not reach the barrier');
          if (waitingPid) {
            blocked = (await tx.query('SELECT pg_backend_pid() = ANY(pg_blocking_pids($1)) AS blocked',
              [waitingPid])).rows[0].blocked;
          } else {
            await new Promise<void>(resolve => setImmediate(resolve));
          }
        }
        return result;
      }),
    };
    const { app } = createApp({ config, db, useMemory: false });
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise<void>(resolve => server.once('listening', resolve));
      const address = server.address();
      assert.ok(address && typeof address !== 'string');
      const api = `http://127.0.0.1:${address.port}/api/v1`;
      const headers = { 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
      await run({ f, api, headers, race: async (first, next) => {
        startSecond = next;
        const winner = await first();
        assert.ok(second);
        const loser = await second;
        assert.ok(blocked, 'second operation must wait for the first transaction');
        return { winner, loser };
      } });
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
      await f.close();
    }
  });
}

for (const patchFirst of [false, true]) {
  testInactivationRace(`Obra: ${patchFirst ? 'PATCH' : 'DELETE'} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA, clientePjA, obraA } = SEED_IDS;
      const path = `${api}/clientes/${clientePjA}/obras/${obraA}`;
      const readObra = async () => (await f.admin.query(
        'SELECT ativo, status FROM obras WHERE group_id=$1 AND cliente_id=$2 AND id=$3',
        [groupA, clientePjA, obraA])).rows[0];
      assert.deepEqual(await readObra(), { ativo: true, status: 'ATIVA' });
      const patch = () => fetch(path, {
        method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'PAUSADA' }),
      });
      const remove = () => fetch(path, { method: 'DELETE', headers });
      const { winner, loser } = patchFirst ? await race(patch, remove) : await race(remove, patch);
      assert.equal(winner.status, 200);
      assert.equal(loser.status, patchFirst ? 200 : 404);
      if (!patchFirst) assert.equal((await loser.json()).error.code, 'OBRA_NOT_FOUND');
      const expectedStatus = patchFirst ? 'PAUSADA' : 'ATIVA';
      assert.deepEqual(await readObra(), { ativo: false, status: expectedStatus });

      const audit = await f.admin.query(`SELECT action, actor_id, empresa_id, request_id, before_data, after_data
        FROM audit_logs WHERE group_id=$1 AND entity='Obra' AND entity_id=$2 ORDER BY created_at, id`,
      [groupA, obraA]);
      assert.deepEqual(audit.rows.map(row => row.action), patchFirst ? ['change_status', 'inactivate'] : ['inactivate']);
      const deletion = audit.rows.at(-1);
      assert.equal(deletion.before_data.status, expectedStatus);
      assert.equal(deletion.before_data.ativo, true);
      assert.deepEqual(deletion.after_data, { ...deletion.before_data, ativo: false });
      if (patchFirst) {
        const change = audit.rows[0];
        assert.equal(change.before_data.status, 'ATIVA');
        assert.deepEqual(change.after_data, deletion.before_data);
      }
      for (const [index, row] of audit.rows.entries()) {
        assert.equal(row.actor_id, runtimeActorA);
        assert.equal(row.empresa_id, empresaA);
        assert.ok(row.request_id);
        assert.equal(row.request_id, (index === 0 ? winner : loser).headers.get('x-request-id'));
      }
    });
}

function testPreferenceRace(preference: 'tabela' | 'condição', operation: 'restore' | 'POST' | 'PATCH', linkFirst: boolean) {
  const condition = preference === 'condição';
  const column = condition ? 'condicao_pagamento_id' : 'tabela_preco_id';
  const resource = condition ? 'condicoes-pagamento' : 'tabelas-preco';
  const entity = condition ? 'CondicaoPagamento' : 'TabelaPreco';
  const first = linkFirst ? operation : 'inactivate';
  const label = operation === 'restore' ? 'restauração' : operation;
  testInactivationRace(`${label} e inativação de ${preference} concorrentes, ${first} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, clientePjA, runtimeActorA } = SEED_IDS;
      const specific = condition ? await setupPaymentCondition(f) : (await setupSharedPriceTable(f)).specific;
      const restoring = operation === 'restore';
      const cliente = operation === 'POST' ? randomUUID() : clientePjA;
      if (operation === 'POST') {
        await f.admin.query(`INSERT INTO clientes(id,group_id,codigo,tipo,nome)
          VALUES ($1,$2,'900001','Pessoa Física','Cliente específico')`, [cliente, groupA]);
      }
      // Only restore starts with a reference to the disputed preference.
      const { rows: [link] } = await f.admin.query(`UPDATE cliente_empresas SET
        ativo=$4, situacao_comercial=$5, habilitado_operacao=$4, ${column}=$6
        WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3 RETURNING id`,
        [groupA, empresaA, clientePjA, !restoring, restoring ? 'INATIVO' : 'ATIVO', restoring ? specific : null]);
      assert.ok(link);
      const references = await f.admin.query(`SELECT id, ativo FROM cliente_empresas WHERE group_id=$1 AND ${column}=$2`,
        [groupA, specific]);
      assert.deepEqual(references.rows, restoring ? [{ id: link.id, ativo: false }] : []);
      const path = `${api}/clientes/${cliente}/empresas/${empresaA}`;
      const writeLink = () => restoring
        ? fetch(`${path}/restore`, { method: 'POST', headers })
        : fetch(path, { method: operation, headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({ [column]: specific }) });
      const inactivate = () => fetch(`${api}/${resource}/${specific}`, { method: 'DELETE', headers });
      const { winner, loser } = await (linkFirst ? race(writeLink, inactivate) : race(inactivate, writeLink));
      assert.equal(winner.status, first === 'POST' ? 201 : 200);
      const { data } = await winner.json();
      assert.equal(data.ativo, linkFirst);
      if (linkFirst) {
        assert.equal(data[column], specific);
        if (operation !== 'POST') assert.equal(data.id, link.id);
      } else assert.equal(data.id, specific);
      assert.equal(loser.status, condition || linkFirst || restoring ? 409 : 404);
      const expectedCode = condition
        ? (linkFirst ? 'CONDICAO_PAGAMENTO_IN_USE' : 'CONDICAO_PAGAMENTO_NOT_AUTHORIZED')
        : (linkFirst ? 'TABELA_PRECO_IN_USE' : restoring ? 'TABELA_PRECO_NOT_AUTHORIZED' : 'TABELA_PRECO_NOT_FOUND');
      assert.equal((await loser.json()).error.code, expectedCode);
      const preferenceState = await f.admin.query(condition
        ? 'SELECT ativo FROM condicoes_pagamento WHERE group_id=$1 AND id=$2'
        : 'SELECT ativo FROM tabelas_preco WHERE group_id=$1 AND id=$2', [groupA, specific]);
      assert.deepEqual(preferenceState.rows, [{ ativo: linkFirst }]);
      const state = await f.admin.query(`SELECT id, ativo, habilitado_operacao, ${column} FROM cliente_empresas
        WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3`, [groupA, empresaA, cliente]);
      const active = linkFirst || !restoring;
      assert.deepEqual(state.rows, !linkFirst && operation === 'POST' ? [] : [{
        id: operation === 'POST' ? data.id : link.id, ativo: active, habilitado_operacao: active,
        [column]: linkFirst || restoring ? specific : null,
      }]);
      const audit = await f.admin.query(`SELECT entity, entity_id, action, actor_id FROM audit_logs
        WHERE group_id=$1 AND empresa_id=$2 AND entity IN ('ClienteEmpresa', $3)`, [groupA, empresaA, entity]);
      const action = first === 'POST' ? 'link' : first === 'PATCH' ? 'update' : first;
      assert.deepEqual(audit.rows, [{ entity: linkFirst ? 'ClienteEmpresa' : entity,
        entity_id: data.id, action, actor_id: runtimeActorA }]);
    });
}

for (const patchFirst of [true, false]) {
  testInactivationRace(`PATCH e DELETE concorrentes de item de preço (${patchFirst ? 'PATCH' : 'DELETE'} primeiro)`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA, tabelaPrecoA, tabelaPrecoItemAKg: id } = SEED_IDS;
      const path = `${api}/tabelas-preco/${tabelaPrecoA}/itens/${id}`;
      const { rows: [initial] } = await f.admin.query(`UPDATE tabela_preco_itens SET preco=10
        WHERE group_id=$1 AND tabela_preco_id=$2 AND id=$3 AND ativo
        RETURNING id, tabela_preco_id, produto_id, unidade_medida_id, preco, ativo`, [groupA, tabelaPrecoA, id]);
      assert.equal(initial.preco, '10.000000');

      const patch = () => fetch(path, {
        method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ preco: '12.000000' }),
      });
      const inactivate = () => fetch(path, { method: 'DELETE', headers });
      const { winner, loser } = await (patchFirst ? race(patch, inactivate) : race(inactivate, patch));
      assert.equal(winner.status, 200);
      assert.equal(loser.status, patchFirst ? 200 : 404);

      const beforeDelete = patchFirst ? { ...initial, preco: '12.000000' } : initial;
      const finalItem = { ...beforeDelete, ativo: false };
      assert.deepEqual((await f.admin.query(
        'SELECT id, tabela_preco_id, produto_id, unidade_medida_id, preco, ativo FROM tabela_preco_itens WHERE group_id=$1 AND id=$2',
        [groupA, id],
      )).rows, [finalItem]);
      const audit = await f.admin.query(`SELECT empresa_id, actor_id, request_id, action, before_data, after_data
        FROM audit_logs WHERE group_id=$1 AND entity='TabelaPrecoItem' AND entity_id=$2 ORDER BY created_at, id`,
      [groupA, id]);
      const deleteResponse = patchFirst ? loser : winner;
      const actor = { empresa_id: empresaA, actor_id: runtimeActorA };
      const deletion = { ...actor, request_id: deleteResponse.headers.get('x-request-id'),
        action: 'inactivate', before_data: beforeDelete, after_data: finalItem };
      assert.deepEqual(audit.rows, patchFirst ? [
        { ...actor, request_id: winner.headers.get('x-request-id'),
          action: 'update', before_data: initial, after_data: beforeDelete },
        deletion,
      ] : [deletion]);
    });
}

for (const [firstPrice, lastPrice] of [['12.000000', '15.000000'], ['15.000000', '12.000000']]) {
  testInactivationRace(`PATCH concorrente de item da tabela de preço, ${firstPrice} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA, tabelaPrecoA, tabelaPrecoItemAKg: id } = SEED_IDS;
      const path = `${api}/tabelas-preco/${tabelaPrecoA}`;
      const { rows: [initial] } = await f.admin.query(`UPDATE tabela_preco_itens SET preco=10
        WHERE group_id=$1 AND tabela_preco_id=$2 AND id=$3 AND ativo
        RETURNING id, tabela_preco_id, produto_id, unidade_medida_id, preco, ativo`, [groupA, tabelaPrecoA, id]);
      assert.equal(initial.preco, '10.000000');
      const readTable = async () => {
        const response = await fetch(path, { headers });
        assert.equal(response.status, 200);
        return (await response.json()).data;
      };
      const before = await readTable();
      assert.ok(before.codigo);
      assert.equal(before.ativo, true);
      const patch = (preco: string) => () => fetch(`${path}/itens/${id}`, {
        method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ preco }),
      });
      const { winner, loser } = await race(patch(firstPrice), patch(lastPrice));
      const list = await fetch(path + '/itens', { headers });
      assert.equal(list.status, 200);
      const finalItem = (await list.json()).data.find((item: { id: string }) => item.id === id);
      assert.equal(finalItem.preco, lastPrice);
      assert.equal(finalItem.ativo, true);
      const after = await readTable();
      assert.equal(after.codigo, before.codigo);
      assert.equal(after.codigo_tabela_legado, before.codigo_tabela_legado);
      assert.equal(after.ativo, true);
      const audit = await f.admin.query(`SELECT empresa_id, actor_id, request_id, action, before_data, after_data
        FROM audit_logs WHERE group_id=$1 AND entity='TabelaPrecoItem' AND entity_id=$2 ORDER BY created_at, id`,
      [groupA, id]);
      assert.equal(audit.rows.length, 2);
      for (const [index, response, preco] of [[0, winner, firstPrice], [1, loser, lastPrice]] as const) {
        assert.equal(response.status, 200);
        const { data } = await response.json();
        assert.equal(data.id, id);
        assert.equal(data.preco, preco);
        assert.equal(data.ativo, true);
        assert.deepEqual(audit.rows[index], {
          empresa_id: empresaA, actor_id: runtimeActorA, request_id: response.headers.get('x-request-id'), action: 'update',
          before_data: index === 0 ? initial : { ...initial, preco: firstPrice }, after_data: { ...initial, preco },
        });
      }
    });
}

testInactivationRace('trocas concorrentes de condição padrão auditam o vínculo após a troca anterior',
  async ({ f, api, headers, race }) => {
    const { groupA, empresaA, empresaA2, runtimeActorA, condicaoPagamentoA: initial } = SEED_IDS;
    const candidate = await setupPaymentCondition(f);
    await f.admin.query(`INSERT INTO condicao_pagamento_empresas(group_id, condicao_pagamento_id, empresa_id, eh_padrao)
      VALUES ($1, $2, $3, true)`, [groupA, candidate, empresaA2]);
    const defaults = async (empresaId: string) => (await f.admin.query(`SELECT condicao_pagamento_id FROM condicao_pagamento_empresas
      WHERE group_id=$1 AND empresa_id=$2 AND ativo AND eh_padrao`, [groupA, empresaId])).rows;
    assert.deepEqual(await defaults(empresaA), [{ condicao_pagamento_id: initial }]);
    assert.deepEqual(await defaults(empresaA2), [{ condicao_pagamento_id: candidate }]);

    const setDefault = (id: string) => fetch(`${api}/condicoes-pagamento/${id}/padrao`, { method: 'POST', headers });
    // The second request starts before the first commits. Both writes must succeed.
    const { winner: first, loser: second } = await race(() => setDefault(candidate), () => setDefault(initial));
    for (const [response, id] of [[first, candidate], [second, initial]] as const) {
      assert.equal(response.status, 200);
      const { data } = await response.json();
      assert.equal(data.id, id);
      assert.deepEqual(data.empresas, [{ empresa_id: empresaA, ativo: true, eh_padrao: true }]);
    }
    assert.deepEqual(await defaults(empresaA), [{ condicao_pagamento_id: initial }]);
    assert.deepEqual(await defaults(empresaA2), [{ condicao_pagamento_id: candidate }]);

    const audit = await f.admin.query(`SELECT empresa_id, actor_id, entity_id, action, before_data, after_data
      FROM audit_logs WHERE group_id=$1 AND entity='CondicaoPagamentoEmpresa' ORDER BY created_at, id`, [groupA]);
    assert.deepEqual(audit.rows, [candidate, initial].map(id => {
      const link = { condicao_pagamento_id: id, empresa_id: empresaA, ativo: true };
      return {
        empresa_id: empresaA, actor_id: runtimeActorA, entity_id: id, action: 'update',
        before_data: { ...link, eh_padrao: false }, after_data: { ...link, eh_padrao: true },
      };
    }));
  });

for (const defaultFirst of [true, false]) {
  const first = defaultFirst ? 'setPadrao' : 'inactivate';
  testInactivationRace(`definir padrão e inativar condição, ${first} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, empresaA2, runtimeActorA, condicaoPagamentoA } = SEED_IDS;
      const candidate = await setupPaymentCondition(f);
      if (defaultFirst) {
        // Return the sibling's link first so an unscoped snapshot cannot pass by accident.
        await f.admin.query(`INSERT INTO condicao_pagamento_empresas(group_id, condicao_pagamento_id, empresa_id, created_at)
          VALUES ($1, $2, $3, '2020-01-01')`, [groupA, candidate, empresaA2]);
        await f.admin.query(`UPDATE condicao_pagamento_empresas SET eh_padrao=true
          WHERE group_id=$1 AND condicao_pagamento_id=$2 AND empresa_id=$3`, [groupA, condicaoPagamentoA, empresaA2]);
      }
      const defaults = async (empresaId: string) => (await f.admin.query(`SELECT c.id, c.ativo FROM condicao_pagamento_empresas ce
        JOIN condicoes_pagamento c ON c.id=ce.condicao_pagamento_id AND c.group_id=ce.group_id
        WHERE ce.group_id=$1 AND ce.empresa_id=$2 AND ce.ativo AND ce.eh_padrao`, [groupA, empresaId])).rows;
      assert.deepEqual(await defaults(empresaA), [{ id: condicaoPagamentoA, ativo: true }]);
      if (defaultFirst) assert.deepEqual(await defaults(empresaA2), [{ id: condicaoPagamentoA, ativo: true }]);
      assert.deepEqual((await f.admin.query('SELECT id FROM cliente_empresas WHERE group_id=$1 AND condicao_pagamento_id=$2',
        [groupA, candidate])).rows, []);

      const path = `${api}/condicoes-pagamento/${candidate}`;
      const setDefault = () => fetch(`${path}/padrao`, { method: 'POST', headers });
      const inactivate = () => fetch(path, { method: 'DELETE', headers });
      const { winner, loser } = await (defaultFirst ? race(setDefault, inactivate) : race(inactivate, setDefault));
      assert.equal(winner.status, 200);
      const { data } = await winner.json();
      assert.equal(data.id, candidate);
      assert.equal(data.ativo, defaultFirst);
      assert.equal(loser.status, defaultFirst ? 409 : 404);
      assert.equal((await loser.json()).error.code, defaultFirst ? 'CONDICAO_PAGAMENTO_IN_USE' : 'CONDICAO_PAGAMENTO_NOT_FOUND');
      assert.deepEqual(await defaults(empresaA), [{ id: defaultFirst ? candidate : condicaoPagamentoA, ativo: true }]);
      assert.deepEqual((await f.admin.query('SELECT ativo FROM condicoes_pagamento WHERE group_id=$1 AND id=$2',
        [groupA, candidate])).rows, [{ ativo: defaultFirst }]);
      const audit = await f.admin.query(`SELECT entity, entity_id, action, actor_id FROM audit_logs
        WHERE group_id=$1 AND empresa_id=$2 AND entity IN ('CondicaoPagamento', 'CondicaoPagamentoEmpresa')`,
        [groupA, empresaA]);
      assert.deepEqual(audit.rows, [{ entity: defaultFirst ? 'CondicaoPagamentoEmpresa' : 'CondicaoPagamento',
        entity_id: candidate, action: defaultFirst ? 'update' : 'inactivate', actor_id: runtimeActorA }]);
      if (defaultFirst) {
        assert.deepEqual(await defaults(empresaA2), [{ id: condicaoPagamentoA, ativo: true }]);
        const sibling = await f.admin.query(`SELECT ativo, eh_padrao FROM condicao_pagamento_empresas
          WHERE group_id=$1 AND condicao_pagamento_id=$2 AND empresa_id=$3`, [groupA, candidate, empresaA2]);
        assert.deepEqual(sibling.rows, [{ ativo: true, eh_padrao: false }]);
        const link = { condicao_pagamento_id: candidate, empresa_id: empresaA, ativo: true };
        const snapshots = await f.admin.query(`SELECT group_id, empresa_id, before_data, after_data FROM audit_logs
          WHERE entity='CondicaoPagamentoEmpresa' AND entity_id=$1`, [candidate]);
        assert.deepEqual(snapshots.rows, [{
          group_id: groupA, empresa_id: empresaA,
          before_data: { ...link, eh_padrao: false },
          after_data: { ...link, eh_padrao: true },
        }]);
      }
    });
}

for (const nomeFirst of [true, false]) {
  testInactivationRace(`PATCH concorrente de tabela de preço, ${nomeFirst ? 'nome' : 'vigência'} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA } = SEED_IDS;
      const { specific: id } = await setupSharedPriceTable(f);
      await f.admin.query("UPDATE tabelas_preco SET codigo_tabela_legado='LEG-42' WHERE group_id=$1 AND id=$2",
        [groupA, id]);
      const path = `${api}/tabelas-preco/${id}`;
      const patch = (body: object) => () => fetch(path, {
        method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body),
      });
      const nome = patch({ nome: 'Tabela revisada' });
      const vigencia = patch({ vigencia_fim: '2030-12-31' });
      const { winner, loser } = nomeFirst ? await race(nome, vigencia) : await race(vigencia, nome);
      const initial = ['Tabela compartilhada', null];
      const intermediate = nomeFirst ? ['Tabela revisada', null] : ['Tabela compartilhada', '2030-12-31'];
      const final = ['Tabela revisada', '2030-12-31'];
      for (const response of [winner, loser, await fetch(path, { headers })]) {
        assert.equal(response.status, 200);
        const { data } = await response.json();
        assert.deepEqual([data.nome, data.vigencia_fim], response === winner ? intermediate : final);
        assert.equal(data.codigo_tabela_legado, 'LEG-42');
      }
      const { rows } = await f.admin.query(`SELECT empresa_id, actor_id, request_id, before_data, after_data
        FROM audit_logs WHERE group_id=$1 AND entity='TabelaPreco' AND entity_id=$2 AND action='update'`,
        [groupA, id]);
      assert.equal(rows.length, 2);
      const [first, second] = [winner, loser].map(response => {
        const requestId = response.headers.get('x-request-id');
        assert.ok(requestId);
        const event = rows.find(row => row.request_id === requestId);
        assert.ok(event);
        assert.equal(event.empresa_id, empresaA);
        assert.equal(event.actor_id, runtimeActorA);
        return event;
      });
      assert.deepEqual(first.after_data, second.before_data);
      assert.deepEqual([first.before_data, first.after_data, second.after_data].map(row => [row.nome, row.vigencia_fim]),
        [initial, intermediate, final]);
    });
}

for (const nomeFirst of [true, false]) {
  testInactivationRace(`PATCH concorrente de condição, ${nomeFirst ? 'nome' : 'descrição'} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA } = SEED_IDS;
      const id = await setupPaymentCondition(f);
      await f.admin.query(`UPDATE condicoes_pagamento SET nome='A', descricao='D', codigo_condicao_legado='LEG-42'
        WHERE group_id=$1 AND id=$2`, [groupA, id]);
      const path = `${api}/condicoes-pagamento/${id}`;
      const patch = (body: object) => () => fetch(path, {
        method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body),
      });
      const nome = patch({ nome: 'B' });
      const descricao = patch({ descricao: 'E' });
      const { winner, loser } = nomeFirst ? await race(nome, descricao) : await race(descricao, nome);
      const read = await fetch(path, { headers });
      for (const response of [winner, loser, read]) {
        assert.equal(response.status, 200);
        const { data } = await response.json();
        assert.deepEqual([data.nome, data.descricao, data.codigo_condicao_legado],
          [response === winner && !nomeFirst ? 'A' : 'B', response === winner && nomeFirst ? 'D' : 'E', 'LEG-42']);
      }
      const audit = await f.admin.query(`SELECT empresa_id, actor_id, request_id, before_data, after_data
        FROM audit_logs WHERE group_id=$1 AND entity='CondicaoPagamento' AND entity_id=$2 AND action='update'
        ORDER BY created_at, id`, [groupA, id]);
      assert.equal(audit.rows.length, 2);
      const [first, second] = audit.rows;
      assert.deepEqual(first.after_data, second.before_data);
      assert.deepEqual([first.before_data.nome, first.after_data.nome, second.after_data.nome],
        ['A', nomeFirst ? 'B' : 'A', 'B']);
      for (const [event, response] of [[first, winner], [second, loser]] as const) {
        assert.equal(event.empresa_id, empresaA);
        assert.equal(event.actor_id, runtimeActorA);
        assert.ok(event.request_id);
        assert.equal(event.request_id, response.headers.get('x-request-id'));
        for (const snapshot of [event.before_data, event.after_data]) {
          assert.equal(Object.hasOwn(snapshot, 'descricao'), false);
          assert.equal(Object.hasOwn(snapshot, 'codigo_condicao_legado'), false);
        }
      }

      // Explicit null clears only the requested field. Omitted values survive.
      const clear = await patch(nomeFirst ? { descricao: null } : { codigo_condicao_legado: null })();
      assert.equal(clear.status, 200);
      const { data } = await clear.json();
      assert.deepEqual([data.nome, data.descricao, data.codigo_condicao_legado],
        nomeFirst ? ['B', null, 'LEG-42'] : ['B', 'E', null]);
    });
}

for (const patchFirst of [false, true]) {
  testInactivationRace(`local de Cliente: ${patchFirst ? 'PATCH' : 'inativação'} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA, clientePjA, clienteLocalC } = SEED_IDS;
      const path = `${api}/clientes/${clientePjA}/locais/${clienteLocalC}`;
      const getLocal = async () => (await f.admin.query(
        'SELECT ativo, nome, complemento FROM cliente_locais WHERE group_id=$1 AND cliente_id=$2 AND id=$3',
        [groupA, clientePjA, clienteLocalC])).rows[0];
      const before = await getLocal();
      assert.equal(before.ativo, true);
      const edit = { nome: 'Local editado', complemento: 'Bloco sintético' };
      const patch = () => fetch(path, { method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify(edit) });
      const remove = () => fetch(path, { method: 'DELETE', headers });
      const { winner, loser } = patchFirst ? await race(patch, remove) : await race(remove, patch);
      assert.equal(winner.status, 200);
      assert.equal(loser.status, patchFirst ? 200 : 404);
      if (!patchFirst) assert.equal((await loser.json()).error.code, 'CLIENTE_LOCAL_NOT_FOUND');
      const audit = await f.admin.query(`SELECT action, actor_id, empresa_id, request_id, before_data, after_data
        FROM audit_logs WHERE group_id=$1 AND entity='ClienteLocal' AND entity_id=$2 ORDER BY created_at, id`,
      [groupA, clienteLocalC]);
      assert.deepEqual(audit.rows.map(row => row.action), patchFirst ? ['update', 'soft_delete'] : ['soft_delete']);
      const deletion = audit.rows.at(-1);
      assert.equal(deletion.before_data.nome, patchFirst ? edit.nome : before.nome);
      assert.equal(deletion.before_data.ativo, true);
      assert.equal(deletion.after_data.ativo, false);
      assert.equal(deletion.request_id, (patchFirst ? loser : winner).headers.get('x-request-id'));
      if (patchFirst) {
        const update = audit.rows[0];
        assert.equal(update.request_id, winner.headers.get('x-request-id'));
        assert.equal(update.before_data.nome, before.nome);
        assert.deepEqual(update.after_data, deletion.before_data);
      }
      for (const row of audit.rows) {
        assert.equal(row.actor_id, runtimeActorA);
        assert.equal(row.empresa_id, empresaA);
      }
      assert.deepEqual(await getLocal(), { ...before, ...(patchFirst ? edit : {}), ativo: false });
    });
}

for (const promote of [false, true]) {
  for (const putFirst of [false, true]) {
    testInactivationRace(`finalidades do local: ${promote ? 'promoção' : 'troca'}, ${putFirst ? 'PUT' : 'DELETE'} primeiro`,
      async ({ f, api, headers, race }) => {
        const { groupA, clientePjA, clienteLocalB, clienteLocalC } = SEED_IDS;
        const path = `${api}/clientes/${clientePjA}/locais/${clienteLocalC}`;
        if (!promote) {
          // Removing a secondary purpose does not require a principal change.
          await f.admin.query(`INSERT INTO cliente_local_finalidades
            (group_id,cliente_id,cliente_local_id,finalidade,principal,ativo) VALUES ($1,$2,$3,'CADASTRAL',false,true)`,
          [groupA, clientePjA, clienteLocalC]);
        }
        const put = () => fetch(path + '/finalidades', {
          method: 'PUT', headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({ finalidades: [{ finalidade: promote ? 'ENTREGA' : 'CADASTRAL', principal: promote }] }),
        });
        const remove = () => fetch(path, { method: 'DELETE', headers });
        const { winner, loser } = putFirst ? await race(put, remove) : await race(remove, put);
        assert.equal(winner.status, 200);
        assert.equal(loser.status, !putFirst ? 404 : promote ? 409 : 200);
        if (!putFirst || promote) {
          assert.equal((await loser.json()).error.code, putFirst ? 'CLIENTE_LOCAL_IS_PRIMARY' : 'CLIENTE_LOCAL_NOT_FOUND');
        }

        const promoted = putFirst && promote;
        const purposes = await f.admin.query(`SELECT l.ativo, p.finalidade, p.principal
          FROM cliente_locais l JOIN cliente_local_finalidades p ON p.cliente_local_id=l.id AND p.ativo
          WHERE l.group_id=$1 AND l.cliente_id=$2 AND l.id=$3 ORDER BY p.finalidade`, [groupA, clientePjA, clienteLocalC]);
        assert.deepEqual(purposes.rows, [
          ...(!promote ? [{ ativo: false, finalidade: 'CADASTRAL', principal: false }] : []),
          ...(!putFirst || promote ? [{ ativo: promoted, finalidade: 'ENTREGA', principal: promoted }] : []),
        ]);
        const principal = await f.admin.query(`SELECT cliente_local_id FROM cliente_local_finalidades
          WHERE group_id=$1 AND cliente_id=$2 AND finalidade='ENTREGA' AND ativo AND principal`, [groupA, clientePjA]);
        assert.deepEqual(principal.rows, [{ cliente_local_id: promoted ? clienteLocalC : clienteLocalB }]);
        const audit = await f.admin.query(`SELECT action, before_data, after_data FROM audit_logs
          WHERE group_id=$1 AND entity='ClienteLocal' AND entity_id=$2 ORDER BY created_at, id`, [groupA, clienteLocalC]);
        assert.deepEqual(audit.rows.map(row => row.action), [
          ...(putFirst ? ['set_purposes'] : []), ...(!promoted ? ['soft_delete'] : []),
        ]);
        if (audit.rows.length === 2) assert.deepEqual(audit.rows[0].after_data, audit.rows[1].before_data);
      });
  }
}

test('R08 PostgreSQL: finalidades do local verificam principal na conexão já reservada', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, clientePjA, clienteLocalC } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const path = `http://127.0.0.1:${address.port}/api/v1/clientes/${clientePjA}/locais/${clienteLocalC}/finalidades`;
    // Occupy one of two slots so a separate authorization query would exhaust the pool.
    const put = () => f.admin.withTransaction(() => fetch(path, {
      method: 'PUT', headers: { 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA,
        'content-type': 'application/json' },
      body: JSON.stringify({ finalidades: [{ finalidade: 'ENTREGA', principal: true }] }),
    }));
    await f.admin.query("UPDATE profiles SET permissoes=$1 WHERE id=$2",
      [{ Cadastros: { cliente_local: ['editar'] } }, runtimeActorA]);
    assert.equal((await put()).status, 403);
    await f.admin.query("UPDATE profiles SET permissoes=$1 WHERE id=$2",
      [{ Cadastros: { cliente_local: ['editar', 'principal'] } }, runtimeActorA]);
    assert.equal((await put()).status, 200);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});
