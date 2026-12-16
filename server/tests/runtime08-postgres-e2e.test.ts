import { realCrmFixture } from './helpers/crmPostgresFixture.ts';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createApp } from '../src/app.ts';
import { loadConfig } from '../src/config/env.ts';
import { createDbClient, type DbClient } from '../src/db/client.ts';
import { PostgresCondicaoPagamentoRepository } from '../src/repositories/postgresCondicaoPagamentoRepository.ts';
import { PostgresTabelaPrecoRepository } from '../src/repositories/postgresTabelaPrecoRepository.ts';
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

for (const defaultFirst of [true, false]) {
  const first = defaultFirst ? 'setPadrao' : 'inactivate';
  testInactivationRace(`definir padrão e inativar tabela de preço, ${first} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, empresaA2, runtimeActorA, tabelaPrecoA } = SEED_IDS;
      const { specific } = await setupSharedPriceTable(f);
      // Only the default designation should prevent inactivation, not a client reference.
      await f.admin.query('UPDATE cliente_empresas SET tabela_preco_id=NULL WHERE group_id=$1 AND tabela_preco_id=$2',
        [groupA, specific]);
      const defaults = async () => (await f.admin.query(`SELECT t.id, t.ativo FROM tabela_preco_empresas te
        JOIN tabelas_preco t ON t.id=te.tabela_preco_id AND t.group_id=te.group_id
        WHERE te.group_id=$1 AND te.empresa_id=$2 AND te.ativo AND te.eh_padrao`, [groupA, empresaA])).rows;
      assert.deepEqual(await defaults(), [{ id: tabelaPrecoA, ativo: true }]);

      const path = `${api}/tabelas-preco/${specific}`;
      const setDefault = () => fetch(`${path}/empresas/${empresaA}/padrao`, { method: 'POST', headers });
      const inactivate = () => fetch(path, { method: 'DELETE', headers });
      const { winner, loser } = await (defaultFirst ? race(setDefault, inactivate) : race(inactivate, setDefault));
      assert.equal(winner.status, 200);
      const { data } = await winner.json();
      assert.equal(data.id, specific);
      assert.equal(data.ativo, defaultFirst);
      assert.equal(loser.status, defaultFirst ? 409 : 404);
      assert.equal((await loser.json()).error.code, defaultFirst ? 'TABELA_PRECO_IN_USE' : 'TABELA_PRECO_NOT_FOUND');
      assert.deepEqual(await defaults(), [{ id: defaultFirst ? specific : tabelaPrecoA, ativo: true }]);
      const table = await f.admin.query('SELECT ativo FROM tabelas_preco WHERE group_id=$1 AND id=$2', [groupA, specific]);
      assert.deepEqual(table.rows, [{ ativo: defaultFirst }]);
      const sibling = await f.admin.query(`SELECT ativo, eh_padrao FROM tabela_preco_empresas
        WHERE group_id=$1 AND tabela_preco_id=$2 AND empresa_id=$3`, [groupA, specific, empresaA2]);
      assert.deepEqual(sibling.rows, [{ ativo: true, eh_padrao: false }]);
      const audit = await f.admin.query(`SELECT entity, entity_id, action, actor_id FROM audit_logs
        WHERE group_id=$1 AND empresa_id=$2 AND entity IN ('TabelaPreco', 'TabelaPrecoEmpresa')`, [groupA, empresaA]);
      assert.deepEqual(audit.rows, [{ entity: defaultFirst ? 'TabelaPrecoEmpresa' : 'TabelaPreco',
        entity_id: specific, action: defaultFirst ? 'update' : 'inactivate', actor_id: runtimeActorA }]);
    });
}

testInactivationRace('trocas concorrentes de tabela de preço padrão auditam o vínculo após a troca anterior',
  async ({ f, api, headers, race }) => {
    const { groupA, empresaA, empresaA2, runtimeActorA, tabelaPrecoA: initial } = SEED_IDS;
    const { specific } = await setupSharedPriceTable(f);
    const defaults = async () => (await f.admin.query(`SELECT tabela_preco_id FROM tabela_preco_empresas
      WHERE group_id=$1 AND empresa_id=$2 AND ativo AND eh_padrao`, [groupA, empresaA])).rows;
    const sibling = async () => (await f.admin.query(`SELECT tabela_preco_id, ativo, eh_padrao FROM tabela_preco_empresas
      WHERE group_id=$1 AND empresa_id=$2 ORDER BY tabela_preco_id`, [groupA, empresaA2])).rows;
    const previousSibling = await sibling();
    assert.ok(previousSibling.some(row => row.tabela_preco_id === specific && row.ativo && !row.eh_padrao));
    assert.deepEqual(await defaults(), [{ tabela_preco_id: initial }]);

    const setDefault = (id: string) => fetch(`${api}/tabelas-preco/${id}/empresas/${empresaA}/padrao`, { method: 'POST', headers });
    // Before the first commit a stale read would still see the initial table as default.
    const { winner: first, loser: second } = await race(() => setDefault(specific), () => setDefault(initial));
    for (const [response, id] of [[first, specific], [second, initial]] as const) {
      assert.equal(response.status, 200);
      const { data } = await response.json();
      assert.equal(data.id, id);
      assert.deepEqual(data.empresas, [{ empresa_id: empresaA, ativo: true, eh_padrao: true }]);
    }
    const denied = await setDefault(randomUUID());
    assert.equal(denied.status, 404);
    assert.equal((await denied.json()).error.code, 'TABELA_PRECO_NOT_FOUND');
    assert.deepEqual(await defaults(), [{ tabela_preco_id: initial }]);
    assert.deepEqual(await sibling(), previousSibling);

    const audit = await f.admin.query(`SELECT group_id, empresa_id, actor_id, entity_id, action, before_data, after_data
      FROM audit_logs WHERE entity='TabelaPrecoEmpresa' ORDER BY created_at, id`);
    assert.deepEqual(audit.rows, [specific, initial].map(id => {
      const link = { tabela_preco_id: id, empresa_id: empresaA, ativo: true };
      return {
        group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA, entity_id: id, action: 'update',
        before_data: { ...link, eh_padrao: false }, after_data: { ...link, eh_padrao: true },
      };
    }));
  });

for (const switchFirst of [true, false]) {
  const first = switchFirst ? 'setPadrao' : 'unlinkEmpresa';
  testInactivationRace(`trocar padrão e desvincular tabela compartilhada, ${first} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, empresaA2, runtimeActorA, tabelaPrecoA } = SEED_IDS;
      const { specific } = await setupSharedPriceTable(f);
      await f.admin.query('UPDATE cliente_empresas SET tabela_preco_id=NULL WHERE group_id=$1 AND tabela_preco_id=$2',
        [groupA, specific]);
      await f.admin.query('UPDATE tabela_preco_empresas SET eh_padrao=false WHERE group_id=$1 AND empresa_id=$2 AND eh_padrao',
        [groupA, empresaA]);
      await f.admin.query('UPDATE tabela_preco_empresas SET eh_padrao=true WHERE group_id=$1 AND empresa_id=$2 AND tabela_preco_id=$3',
        [groupA, empresaA, specific]);
      const defaults = async () => (await f.admin.query(`SELECT tabela_preco_id FROM tabela_preco_empresas
        WHERE group_id=$1 AND empresa_id=$2 AND ativo AND eh_padrao`, [groupA, empresaA])).rows;
      assert.deepEqual(await defaults(), [{ tabela_preco_id: specific }]);

      const setDefault = () => fetch(`${api}/tabelas-preco/${tabelaPrecoA}/empresas/${empresaA}/padrao`, { method: 'POST', headers });
      const unlink = () => fetch(`${api}/tabelas-preco/${specific}/empresas/${empresaA}`, { method: 'DELETE', headers });
      const { winner, loser } = await (switchFirst ? race(setDefault, unlink) : race(unlink, setDefault));
      assert.equal(winner.status, 200);
      assert.equal(loser.status, 200);
      const owner = await fetch(`${api}/tabelas-preco/${tabelaPrecoA}/empresas/${empresaA.toUpperCase()}`, { method: 'DELETE', headers });
      assert.equal(owner.status, 409);
      assert.equal((await owner.json()).error.code, 'TABELA_PRECO_OWNER_REQUIRED');
      assert.equal((await unlink()).status, 404);
      assert.deepEqual(await defaults(), [{ tabela_preco_id: tabelaPrecoA }]);
      const links = await f.admin.query(`SELECT empresa_id, ativo, eh_padrao FROM tabela_preco_empresas
        WHERE group_id=$1 AND tabela_preco_id=$2 ORDER BY empresa_id=$3 DESC`, [groupA, specific, empresaA]);
      assert.deepEqual(links.rows, [
        { empresa_id: empresaA, ativo: false, eh_padrao: false },
        { empresa_id: empresaA2, ativo: true, eh_padrao: false },
      ]);

      const audit = await f.admin.query(`SELECT group_id, empresa_id, actor_id, entity_id, action, before_data, after_data
        FROM audit_logs WHERE entity='TabelaPrecoEmpresa' ORDER BY created_at, id`);
      const scope = { group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA };
      const local = { tabela_preco_id: tabelaPrecoA, empresa_id: empresaA, ativo: true };
      const shared = { tabela_preco_id: specific, empresa_id: empresaA };
      const change = { ...scope, entity_id: tabelaPrecoA, action: 'update',
        before_data: { ...local, eh_padrao: false }, after_data: { ...local, eh_padrao: true } };
      // A completed switch already cleared the shared default before the unlink.
      const removal = { ...scope, entity_id: specific, action: 'inactivate',
        before_data: { ...shared, ativo: true, eh_padrao: !switchFirst },
        after_data: { ...shared, ativo: false, eh_padrao: false } };
      assert.deepEqual(audit.rows, switchFirst ? [change, removal] : [removal, change]);
    });
}

testInactivationRace('restaurações simultâneas de tabela compartilhada auditam uma única reativação',
  async ({ f, api, headers, race }) => {
    const { groupA, empresaA, empresaA2, runtimeActorA, tabelaPrecoA } = SEED_IDS;
    const shared = randomUUID();
    const unshared = randomUUID();
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio)
      VALUES ($1,$3,$4,'900001','Compartilhada','2020-01-01'), ($2,$3,$4,'900002','Local','2020-01-01')`,
      [shared, unshared, groupA, empresaA]);
    await f.admin.query(`INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id,ativo)
      VALUES ($1,$2,$4,true), ($1,$3,$4,true), ($1,$2,$5,false)`, [groupA, shared, unshared, empresaA, empresaA2]);
    const links = async () => (await f.admin.query(`SELECT id, tabela_preco_id, empresa_id, ativo, eh_padrao
      FROM tabela_preco_empresas WHERE group_id=$1 ORDER BY id`, [groupA])).rows;
    const before = await links();
    const target = before.find(row => row.tabela_preco_id === shared && row.empresa_id === empresaA2);
    assert.ok(target && !target.ativo && !target.eh_padrao);
    assert.ok(before.some(row => row.tabela_preco_id === tabelaPrecoA && row.empresa_id === empresaA && row.eh_padrao));

    const restore = (id: string) => fetch(`${api}/tabelas-preco/${id}/empresas/${empresaA2}/restore`, { method: 'POST', headers });
    const { winner, loser } = await race(() => restore(shared), () => restore(shared));
    assert.equal(winner.status, 200);
    for (const denied of [loser, await restore(unshared)]) {
      assert.equal(denied.status, 404);
      assert.equal((await denied.json()).error.code, 'TABELA_PRECO_NOT_FOUND');
    }
    assert.deepEqual(await links(), before.map(row => row.id === target.id ? { ...row, ativo: true } : row));
    const audit = await f.admin.query(`SELECT group_id, empresa_id, actor_id, entity_id, action, before_data, after_data
      FROM audit_logs WHERE entity='TabelaPrecoEmpresa'`);
    const link = { tabela_preco_id: shared, empresa_id: empresaA2, eh_padrao: false };
    assert.deepEqual(audit.rows, [{
      group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA, entity_id: shared, action: 'restore',
      before_data: { ...link, ativo: false }, after_data: { ...link, ativo: true },
    }]);
  });

test('R08 PostgreSQL: POST de vínculo de preço audita o UUID canônico e recusa outro grupo', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, empresaA2, empresaB, runtimeActorA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const api = `http://127.0.0.1:${address.port}/api/v1`;
    const headers = { 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    for (const [codigo, target] of [['900001', empresaA2], ['900002', empresaA2.toUpperCase()]] as const) {
      const id = randomUUID();
      await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio)
        VALUES ($1,$2,$3,$4,$5,'2020-01-01')`, [id, groupA, empresaA, codigo, `Tabela ${codigo}`]);
      await f.admin.query('INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id) VALUES ($1,$2,$3)',
        [groupA, id, empresaA]);
      const post = (dest: string) => fetch(`${api}/tabelas-preco/${id}/empresas/${dest}`, { method: 'POST', headers });
      const response = await post(target);
      assert.equal(response.status, 201);
      assert.equal((await response.json()).data.id, id);
      const denied = await post(empresaB.toUpperCase());
      assert.equal(denied.status, 409);
      assert.equal((await denied.json()).error.code, 'TENANT_MISMATCH');

      const links = await f.admin.query(`SELECT group_id, empresa_id, ativo, eh_padrao FROM tabela_preco_empresas
        WHERE tabela_preco_id=$1 ORDER BY empresa_id=$2 DESC`, [id, empresaA]);
      assert.deepEqual(links.rows, [empresaA, empresaA2].map(empresa_id => ({ group_id: groupA, empresa_id, ativo: true, eh_padrao: false })));
      const audit = await f.admin.query(`SELECT group_id, empresa_id, actor_id, action, after_data FROM audit_logs
        WHERE entity='TabelaPrecoEmpresa' AND entity_id=$1`, [id]);
      assert.deepEqual(audit.rows, [{
        group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA, action: 'link',
        after_data: { tabela_preco_id: id, empresa_id: empresaA2, ativo: true, eh_padrao: false },
      }]);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: POST de item normaliza o UUID do produto e respeita a empresa', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, empresaA2, runtimeActorA, produtoA, unidadeA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const api = `http://127.0.0.1:${address.port}/api/v1`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const setOwner = (owner: string) => f.admin.query(
      'UPDATE produtos SET empresa_id=$1 WHERE group_id=$2 AND id=$3', [owner, groupA, produtoA]);
    const upper = produtoA.toUpperCase();
    assert.notEqual(upper, produtoA);
    for (const [codigo, first, repeat] of [['900001', upper, produtoA], ['900002', produtoA, upper]] as const) {
      const id = randomUUID();
      await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio)
        VALUES ($1,$2,$3,$4,$5,'2020-01-01')`, [id, groupA, empresaA, codigo, `Tabela ${codigo}`]);
      await f.admin.query('INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id) VALUES ($1,$2,$3)',
        [groupA, id, empresaA]);
      const post = (produto_id: string) => fetch(`${api}/tabelas-preco/${id}/itens`, {
        method: 'POST', headers, body: JSON.stringify({ produto_id, unidade_medida_id: unidadeA, preco: 17 }),
      });
      const items = async () => (await f.admin.query(`SELECT id, tabela_preco_id, produto_id, unidade_medida_id, preco::text, ativo
        FROM tabela_preco_itens WHERE tabela_preco_id=$1`, [id])).rows;
      const audit = async () => (await f.admin.query(`SELECT group_id, empresa_id, actor_id, entity_id, action, after_data FROM audit_logs
        WHERE entity='TabelaPrecoItem' AND after_data->>'tabela_preco_id'=$1`, [id])).rows;
      await setOwner(empresaA2);
      const denied = await post(first);
      assert.equal(denied.status, 404);
      assert.equal((await denied.json()).error.code, 'PRODUTO_UNIDADE_NOT_FOUND');
      assert.deepEqual(await items(), []);
      assert.deepEqual(await audit(), []);

      await setOwner(empresaA);
      const response = await post(first);
      assert.equal(response.status, 201);
      const { data } = await response.json();
      assert.equal(data.produto_id, produtoA);
      const duplicate = await post(repeat);
      assert.equal(duplicate.status, 409);
      assert.equal((await duplicate.json()).error.code, 'CONFLICT');
      const expected = { id: data.id, tabela_preco_id: id, produto_id: produtoA, unidade_medida_id: unidadeA, preco: '17.000000', ativo: true };
      assert.deepEqual(await items(), [expected]);
      assert.deepEqual(await audit(), [{
        group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA, entity_id: data.id, action: 'create', after_data: expected,
      }]);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: POST de item aceita UUID da unidade principal nas duas grafias e recusa unidade não permitida', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, produtoA, unidadeA, unidadeUnA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const api = `http://127.0.0.1:${address.port}/api/v1`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    // UN continua ativa no grupo, mas o produto aceita apenas KG.
    await f.admin.query("UPDATE produtos SET unidades_secundarias='[]' WHERE id=$1", [produtoA]);
    assert.notEqual(unidadeA, unidadeA.toUpperCase());
    for (const [codigo, unidade] of [['900001', unidadeA], ['900002', unidadeA.toUpperCase()]] as const) {
      const id = randomUUID();
      await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio)
        VALUES ($1,$2,$3,$4,$5,'2020-01-01')`, [id, groupA, empresaA, codigo, `Tabela ${codigo}`]);
      await f.admin.query('INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id) VALUES ($1,$2,$3)',
        [groupA, id, empresaA]);
      const post = (unidade_medida_id: string) => fetch(`${api}/tabelas-preco/${id}/itens`, {
        method: 'POST', headers, body: JSON.stringify({ produto_id: produtoA, unidade_medida_id, preco: 17 }),
      });
      const response = await post(unidade);
      assert.equal(response.status, 201);
      const { data } = await response.json();
      assert.equal(data.unidade_medida_id, unidadeA);
      const denied = await post(unidadeUnA.toUpperCase());
      assert.equal(denied.status, 422);
      assert.equal((await denied.json()).error.code, 'UNIDADE_NOT_ALLOWED');

      const expected = { id: data.id, tabela_preco_id: id, produto_id: produtoA, unidade_medida_id: unidadeA, preco: '17.000000', ativo: true };
      const items = await f.admin.query(`SELECT id, tabela_preco_id, produto_id, unidade_medida_id, preco::text, ativo
        FROM tabela_preco_itens WHERE tabela_preco_id=$1`, [id]);
      assert.deepEqual(items.rows, [expected]);
      const audit = await f.admin.query(`SELECT group_id, empresa_id, actor_id, entity_id, action, after_data FROM audit_logs
        WHERE entity='TabelaPrecoItem' AND after_data->>'tabela_preco_id'=$1`, [id]);
      assert.deepEqual(audit.rows, [{
        group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA, entity_id: data.id, action: 'create', after_data: expected,
      }]);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: PATCH de tabela recusa UUID de item repetido em grafias diferentes antes de gravar', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, tabelaPrecoA, tabelaPrecoItemAKg: kg, tabelaPrecoItemAUn: un } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco/${tabelaPrecoA}`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const nome = 'R08 preço em lote';
    const patch = (itens: object) => fetch(url, { method: 'PATCH', headers, body: JSON.stringify({ nome, itens }) });
    const read = async () => ({
      nome: (await f.admin.query('SELECT nome FROM tabelas_preco WHERE id=$1', [tabelaPrecoA])).rows[0].nome,
      items: (await f.admin.query(`SELECT id, preco::text, ativo FROM tabela_preco_itens
        WHERE tabela_preco_id=$1 ORDER BY id`, [tabelaPrecoA])).rows,
      audit: (await f.admin.query(`SELECT entity_id, action FROM audit_logs
        WHERE entity IN ('TabelaPreco', 'TabelaPrecoItem') AND entity_id IN ($1,$2,$3)
        ORDER BY entity_id, action`, [tabelaPrecoA, kg, un])).rows,
    });
    const before = await read();
    const upper = kg.toUpperCase();
    assert.notEqual(upper, kg);
    for (const itens of [
      { atualizar: [{ id: kg, preco: 16 }, { id: upper, preco: 17 }] },
      { atualizar: [{ id: upper, preco: 17 }], inativar: [kg] },
      { inativar: [kg, upper] },
    ]) {
      const denied = await patch(itens);
      assert.equal(denied.status, 422);
      assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
      assert.deepEqual(await read(), before);
    }
    const ok = await patch({ atualizar: [{ id: upper, preco: 17 }], inativar: [un] });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).data.nome, nome);
    assert.deepEqual(await read(), {
      nome,
      items: [{ id: kg, preco: '17.000000', ativo: true }, { id: un, preco: before.items[1].preco, ativo: false }],
      audit: [
        { entity_id: tabelaPrecoA, action: 'update' },
        { entity_id: kg, action: 'update' },
        { entity_id: un, action: 'inactivate' },
      ],
    });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: PATCH só do fim de vigência respeita o início gravado na tabela de preço', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, tabelaPrecoA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco/${tabelaPrecoA}`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const inicio = '2026-12-15';
    const ids = [groupA, tabelaPrecoA];
    await f.admin.query('UPDATE tabelas_preco SET vigencia_inicio=$3, vigencia_fim=NULL WHERE group_id=$1 AND id=$2',
      [...ids, inicio]);
    const patch = (vigencia_fim: string | null) => fetch(url, {
      method: 'PATCH', headers, body: JSON.stringify({ vigencia_fim }),
    });
    const read = async () => (await f.admin.query(`SELECT xmin::text AS version, vigencia_inicio::text AS inicio,
      vigencia_fim::text AS fim FROM tabelas_preco WHERE group_id=$1 AND id=$2`, ids)).rows[0];
    const audit = async () => (await f.admin.query(`SELECT request_id, action, before_data, after_data
      FROM audit_logs WHERE group_id=$1 AND entity='TabelaPreco' AND entity_id=$2`, ids)).rows;
    const before = await read();
    const denied = await patch('2026-12-14');
    assert.equal(denied.status, 422);
    assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
    assert.deepEqual(await read(), before);
    assert.deepEqual(await audit(), []);

    for (const [index, fim] of [inicio, null].entries()) {
      const ok = await patch(fim);
      assert.equal(ok.status, 200);
      const { data } = await ok.json();
      assert.deepEqual([data.vigencia_inicio, data.vigencia_fim], [inicio, fim]);
      const row = await read();
      assert.deepEqual([row.inicio, row.fim], [inicio, fim]);
      const events = await audit();
      assert.equal(events.length, index + 1);
      const event = events.find(e => e.request_id === ok.headers.get('x-request-id'));
      assert.ok(event);
      assert.equal(event.action, 'update');
      assert.deepEqual([event.before_data.vigencia_fim, event.after_data.vigencia_fim], [index === 0 ? null : inicio, fim]);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: POST e PATCH de tabela de preço rejeitam nome vazio após limpeza', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, tabelaPrecoA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const post = (nome: string, codigo?: string) => fetch(url, {
      method: 'POST', headers, body: JSON.stringify({ nome, codigo, vigencia_inicio: '2026-01-01' }),
    });
    const patch = (body: object) => fetch(`${url}/${tabelaPrecoA}`, { method: 'PATCH', headers, body: JSON.stringify(body) });
    const snapshot = async () => ({
      tabelas: (await f.admin.query('SELECT id, xmin::text AS version, nome FROM tabelas_preco WHERE group_id=$1 ORDER BY id', [groupA])).rows,
      sequencia: (await f.admin.query(`SELECT xmin::text AS version, next_value FROM entity_code_sequences
        WHERE group_id=$1 AND entity_name='TabelaPreco'`, [groupA])).rows,
      auditoria: (await f.admin.query(`SELECT count(*) FROM audit_logs WHERE group_id=$1 AND entity='TabelaPreco'`, [groupA])).rows,
    });
    const before = await snapshot();
    for (const nome of ['<>', '< >']) {
      for (const send of [() => post(nome), () => patch({ nome })]) {
        const denied = await send();
        assert.equal(denied.status, 422);
        assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
        assert.deepEqual(await snapshot(), before);
      }
    }
    const created = await post('<Varejo sintético>', '900079');
    assert.equal(created.status, 201);
    assert.equal((await created.json()).data.nome, 'Varejo sintético');
    const renamed = await patch({ nome: '<Atacado>' });
    assert.equal(renamed.status, 200);
    assert.equal((await renamed.json()).data.nome, 'Atacado');
    const edited = await patch({ descricao: 'Nova descrição' });
    assert.equal(edited.status, 200);
    const saved = await f.admin.query('SELECT nome, descricao FROM tabelas_preco WHERE group_id=$1 AND id=$2', [groupA, tabelaPrecoA]);
    assert.deepEqual(saved.rows, [{ nome: 'Atacado', descricao: 'Nova descrição' }]);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: POST de tabela de preço preserva código explícito, avança a sequência e rejeita repetição sem gravar ou auditar', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const post = (nome: string, codigo?: string) => fetch(url, {
      method: 'POST', headers, body: JSON.stringify({ nome, codigo, vigencia_inicio: '2026-01-01' }),
    });
    const tables = async () => (await f.admin.query(
      'SELECT id, codigo, nome FROM tabelas_preco WHERE group_id=$1 ORDER BY codigo', [groupA])).rows;
    const before = await tables();
    const explicit = await post('Preço explícito', '000042');
    assert.equal(explicit.status, 201);
    const { data: first } = await explicit.json();
    const automatic = await post('Preço automático');
    assert.equal(automatic.status, 201);
    const { data: second } = await automatic.json();
    assert.deepEqual([first.codigo, second.codigo], ['000042', '000043']);

    const duplicate = await post('Outro nome', '000042');
    assert.equal(duplicate.status, 409);
    assert.equal((await duplicate.json()).error.code, 'CONFLICT');
    for (const codigo of ['ABC123', '<>', '00<0042']) {
      const invalid = await post('Inválido', codigo);
      assert.equal(invalid.status, 422);
      assert.equal((await invalid.json()).error.code, 'VALIDATION_ERROR');
    }
    assert.deepEqual(await tables(), [...before,
      { id: first.id, codigo: '000042', nome: 'Preço explícito' },
      { id: second.id, codigo: '000043', nome: 'Preço automático' },
    ]);
    const audit = await f.admin.query(`SELECT entity_id FROM audit_logs
      WHERE group_id=$1 AND entity='TabelaPreco' AND action='create' ORDER BY entity_id`, [groupA]);
    assert.deepEqual(audit.rows.map(row => row.entity_id), [first.id, second.id].sort());
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: POST de tabela de preço valida a origem antes de reservar código, gravar ou auditar', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const post = (origem?: string, codigo?: string) => fetch(url, {
      method: 'POST', headers, body: JSON.stringify({ nome: `Origem sintética ${codigo ?? ''}`, vigencia_inicio: '2026-01-01', origem, codigo }),
    });
    const snapshot = async () => ({
      tabelas: (await f.admin.query('SELECT id, xmin::text AS version, origem FROM tabelas_preco WHERE group_id=$1 ORDER BY id', [groupA])).rows,
      sequencia: (await f.admin.query(`SELECT xmin::text AS version, next_value FROM entity_code_sequences
        WHERE group_id=$1 AND entity_name='TabelaPreco'`, [groupA])).rows,
      auditoria: (await f.admin.query(`SELECT count(*) FROM audit_logs WHERE group_id=$1 AND entity='TabelaPreco'`, [groupA])).rows,
    });
    const before = await snapshot();
    for (const origem of ['   ', 'INVALIDA']) {
      const denied = await post(origem);
      assert.equal(denied.status, 422);
      assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
      assert.deepEqual(await snapshot(), before);
    }
    for (const [origem, codigo, expected] of [[' API ', '900080', 'API'], [undefined, '900081', 'ERP']] as const) {
      const created = await post(origem, codigo);
      assert.equal(created.status, 201);
      const { data } = await created.json();
      assert.equal(data.origem, expected);
      const saved = await f.admin.query('SELECT origem FROM tabelas_preco WHERE group_id=$1 AND empresa_id=$2 AND id=$3',
        [groupA, empresaA, data.id]);
      assert.deepEqual(saved.rows, [{ origem: expected }]);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: POST e PATCH de tabela de preço rejeitam datas inexistentes sem escrita ou auditoria', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const post = (dates: object) => fetch(url, {
      method: 'POST', headers, body: JSON.stringify({ codigo: '900078', nome: 'Calendário sintético', ...dates }),
    });
    const snapshot = async () => ({
      tabelas: (await f.admin.query(`SELECT id, xmin::text AS version, vigencia_inicio::text, vigencia_fim::text
        FROM tabelas_preco WHERE group_id=$1 ORDER BY id`, [groupA])).rows,
      sequencia: (await f.admin.query(`SELECT xmin::text AS version, next_value FROM entity_code_sequences
        WHERE group_id=$1 AND entity_name='TabelaPreco'`, [groupA])).rows,
      auditoria: (await f.admin.query(`SELECT request_id, entity_id, action FROM audit_logs
        WHERE group_id=$1 AND entity='TabelaPreco' ORDER BY request_id, entity_id, action`, [groupA])).rows,
    });
    const invalid = [
      { vigencia_inicio: '2026-02-29', vigencia_fim: null },
      { vigencia_inicio: '2026-01-01', vigencia_fim: '2026-04-31' },
    ];
    const rejectDates = async (send: (dates: object) => Promise<Response>) => {
      const before = await snapshot();
      for (const dates of invalid) {
        const denied = await send(dates);
        assert.equal(denied.status, 422);
        assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
        assert.deepEqual(await snapshot(), before);
      }
    };
    await rejectDates(post);
    const inicio = '2028-02-29';
    const created = await post({ vigencia_inicio: inicio, vigencia_fim: null });
    assert.equal(created.status, 201);
    const { data } = await created.json();
    const read = async () => (await f.admin.query(`SELECT vigencia_inicio::text AS inicio, vigencia_fim::text AS fim
      FROM tabelas_preco WHERE group_id=$1 AND id=$2`, [groupA, data.id])).rows[0];
    assert.deepEqual(await read(), { inicio, fim: null });
    const patch = (dates: object) => fetch(`${url}/${data.id}`, {
      method: 'PATCH', headers, body: JSON.stringify(dates),
    });
    await rejectDates(patch);
    const fim = '2032-02-29';
    const updated = await patch({ vigencia_fim: fim });
    assert.equal(updated.status, 200);
    assert.deepEqual(await read(), { inicio, fim });
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: preços avulsos e em lote respeitam NUMERIC(18,6) sem arredondar ou gravar excessos', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, runtimeActorA, produtoA, unidadeA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/api/v1/tabelas-preco`;
    const headers = { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    const send = (method: 'POST' | 'PATCH', path: string, body: object) =>
      fetch(url + path, { method, headers, body: JSON.stringify(body) });
    const snapshot = async () => ({
      tabelas: (await f.admin.query('SELECT id, xmin::text FROM tabelas_preco WHERE group_id=$1 ORDER BY id', [groupA])).rows,
      itens: (await f.admin.query('SELECT id, xmin::text, preco::text FROM tabela_preco_itens WHERE group_id=$1 ORDER BY id', [groupA])).rows,
      sequencia: (await f.admin.query(`SELECT xmin::text, next_value FROM entity_code_sequences
        WHERE group_id=$1 AND entity_name='TabelaPreco'`, [groupA])).rows,
      auditoria: (await f.admin.query(`SELECT id FROM audit_logs
        WHERE group_id=$1 AND entity IN ('TabelaPreco','TabelaPrecoItem') ORDER BY id`, [groupA])).rows,
    });
    const rejectOverflow = async (request: (preco: number | string) => Promise<Response>) => {
      const before = await snapshot();
      for (const preco of [1000000000000, '1000000000000']) {
        const denied = await request(preco);
        assert.equal(denied.status, 422);
        assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
        assert.deepEqual(await snapshot(), before);
      }
    };
    const tabela = { codigo: '900079', nome: 'Limites de preço', vigencia_inicio: '2026-01-01' };
    const item = (preco: number | string) => ({ produto_id: produtoA, unidade_medida_id: unidadeA, preco });
    await rejectOverflow(preco => send('POST', '', { ...tabela, itens: [item(preco)] }));
    const created = await send('POST', '', tabela);
    assert.equal(created.status, 201);
    const path = '/' + (await created.json()).data.id;
    const patch = (itens: object) => send('PATCH', path, { nome: 'Preço revisado', itens });
    await rejectOverflow(preco => patch({ criar: [item(preco)] }));
    await rejectOverflow(preco => send('POST', path + '/itens', item(preco)));
    const inserted = await send('POST', path + '/itens', item('0000000000001.25'));
    assert.equal(inserted.status, 201);
    const { data: { id } } = await inserted.json();
    const read = async () => (await f.admin.query('SELECT preco::text FROM tabela_preco_itens WHERE group_id=$1 AND id=$2', [groupA, id])).rows[0].preco;
    assert.equal(await read(), '1.250000');
    const update = (preco: number | string) => send('PATCH', path + '/itens/' + id, { preco });
    await rejectOverflow(update);
    await rejectOverflow(preco => patch({ atualizar: [{ id, preco }] }));
    assert.equal((await update(999999999999.99)).status, 200);
    assert.equal(await read(), '999999999999.990000');
    const max = '999999999999.999999';
    assert.equal((await patch({ atualizar: [{ id, preco: max }] })).status, 200);
    assert.equal(await read(), max);
    assert.equal((await update(0)).status, 200);
    assert.equal(await read(), '0.000000');
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

test('R08 PostgreSQL: resolvePrice mantém a prioridade com UUIDs em maiúsculas', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, empresaA2, tabelaPrecoA, tabelaPrecoItemAKg, produtoA, unidadeA } = SEED_IDS;
  const repo = new PostgresTabelaPrecoRepository(f.admin);
  const specificId = 'abc00000-aaaa-4aaa-8aaa-000000000080';
  try {
    // Produto compartilhado. A2 tem vínculo sem padrão e não participa da tabela específica.
    await f.admin.query('UPDATE produtos SET empresa_id=NULL WHERE group_id=$1 AND id=$2', [groupA, produtoA]);
    await f.admin.query('UPDATE tabela_preco_itens SET preco=100 WHERE group_id=$1 AND id=$2', [groupA, tabelaPrecoItemAKg]);
    await f.admin.query(`INSERT INTO tabelas_preco(id,group_id,empresa_id,codigo,nome,vigencia_inicio,vigencia_fim)
      VALUES($1,$2,$3,'900001','Cliente','2028-01-01','2028-02-28')`, [specificId, groupA, empresaA]);
    await f.admin.query('INSERT INTO tabela_preco_empresas(group_id,tabela_preco_id,empresa_id) VALUES($1,$2,$3)',
      [groupA, specificId, empresaA]);
    await f.admin.query(`INSERT INTO tabela_preco_itens(group_id,tabela_preco_id,produto_id,unidade_medida_id,preco)
      VALUES($1,$2,$3,$4,80)`, [groupA, specificId, produtoA, unidadeA]);

    const input = { groupId: groupA, empresaId: empresaA, clienteEmpresaTabelaId: specificId, produtoId: produtoA, unidadeMedidaId: unidadeA };
    for (const field of ['clienteEmpresaTabelaId', 'produtoId', 'unidadeMedidaId'] as const) {
      const query = { ...input, [field]: input[field].toUpperCase(), businessDate: '2028-02-28' };
      assert.notEqual(query[field], input[field]);
      const active = await repo.resolvePrice(query);
      assert.equal(active?.tabela_preco_id, specificId, field);
      assert.equal(active?.origem_resolucao, 'cliente_empresa', field);
      assert.equal(active?.preco, '80.000000', field);
      const expired = await repo.resolvePrice({ ...query, businessDate: '2028-02-29' });
      assert.equal(expired?.tabela_preco_id, tabelaPrecoA, field);
      assert.equal(expired?.origem_resolucao, 'padrao_empresa', field);
      assert.equal(expired?.preco, '100.000000', field);
      assert.equal(await repo.resolvePrice({ ...query, empresaId: empresaA2 }), null, field);
    }
  } finally {
    await f.close();
  }
});

test('R08 PostgreSQL: GET preco-cliente valida businessDate com vínculo ativo', { skip: !enabled }, async () => {
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, clientePjA, runtimeActorA, tabelaPrecoA, produtoA, unidadeA } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const headers = { 'x-group-id': groupA, 'x-empresa-id': empresaA, 'x-actor-id': runtimeActorA };
    const link = await f.admin.query<{ id: string }>(
      'SELECT id FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3 AND ativo',
      [groupA, empresaA, clientePjA]);
    assert.equal(link.rows.length, 1);
    const get = (businessDate?: string) => {
      const query = new URLSearchParams({ clienteEmpresaId: link.rows[0].id, produtoId: produtoA, unidadeMedidaId: unidadeA });
      if (businessDate !== undefined) query.set('businessDate', businessDate);
      return fetch(`http://127.0.0.1:${address.port}/api/v1/tabelas-preco/preco-cliente?${query}`, { headers });
    };
    for (const date of ['0000-01-01', '2026-02-29']) {
      const denied = await get(date);
      assert.equal(denied.status, 422);
      assert.equal((await denied.json()).error.code, 'VALIDATION_ERROR');
    }
    for (const date of ['2028-02-29', undefined]) {
      const price = await get(date);
      assert.equal(price.status, 200);
      const { data } = await price.json();
      assert.equal(data.tabela_preco_id, tabelaPrecoA);
      assert.equal(data.origem_resolucao, 'cliente_empresa');
      assert.equal(Number(data.preco), 12.345678);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
});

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

for (const restoreFirst of [false, true]) {
  testInactivationRace(`restaurar item e inativar tabela de preço, ${restoreFirst ? 'restoreItem' : 'DELETE'} primeiro`,
    async ({ f, api, headers, race }) => {
      const { groupA, empresaA, runtimeActorA, produtoA, unidadeA } = SEED_IDS;
      const { specific: tabelaId } = await setupSharedPriceTable(f);
      await f.admin.query('UPDATE cliente_empresas SET tabela_preco_id=NULL WHERE group_id=$1 AND tabela_preco_id=$2',
        [groupA, tabelaId]);
      const { rows: [inserted] } = await f.admin.query(`INSERT INTO tabela_preco_itens
        (group_id,tabela_preco_id,produto_id,unidade_medida_id,preco,ativo) VALUES ($1,$2,$3,$4,17,false)
        RETURNING xmin::text AS version, id, tabela_preco_id, produto_id, unidade_medida_id, preco, ativo`,
      [groupA, tabelaId, produtoA, unidadeA]);
      const { version, ...initial } = inserted;
      const path = `${api}/tabelas-preco/${tabelaId}`;
      const restore = () => fetch(`${path}/itens/${initial.id}/restore`, { method: 'POST', headers });
      const inactivate = () => fetch(path, { method: 'DELETE', headers });
      const { winner, loser } = await (restoreFirst ? race(restore, inactivate) : race(inactivate, restore));
      const deletion = restoreFirst ? loser : winner;
      const restoration = restoreFirst ? winner : loser;
      const deleteId = deletion.headers.get('x-request-id');
      const restoreId = restoration.headers.get('x-request-id');
      assert.ok(deleteId && restoreId && deleteId !== restoreId);
      assert.equal(deletion.status, 200);
      const { data: deleted } = await deletion.json();
      assert.equal(deleted.id, tabelaId);
      assert.equal(deleted.ativo, false);
      assert.equal(restoration.status, restoreFirst ? 200 : 404);
      if (restoreFirst) {
        const { data } = await restoration.json();
        assert.equal(data.id, initial.id);
        assert.equal(data.ativo, true);
      } else {
        assert.equal((await restoration.json()).error.code, 'TABELA_PRECO_NOT_FOUND');
      }

      const { rows: [table] } = await f.admin.query(`SELECT id, group_id, empresa_id, codigo, nome, moeda,
        vigencia_inicio::text, vigencia_fim::text, ativo FROM tabelas_preco WHERE group_id=$1 AND id=$2`, [groupA, tabelaId]);
      assert.equal(table.ativo, false);
      const items = await f.admin.query(`SELECT xmin::text AS version, id, tabela_preco_id, produto_id, unidade_medida_id, preco, ativo
        FROM tabela_preco_itens WHERE group_id=$1 AND tabela_preco_id=$2`, [groupA, tabelaId]);
      assert.equal(items.rows.length, 1);
      const { version: finalVersion, ...finalItem } = items.rows[0];
      assert.deepEqual(finalItem, { ...initial, ativo: restoreFirst });
      if (!restoreFirst) assert.equal(finalVersion, version, 'a restauração recusada não pode regravar o item');

      const audit = await f.admin.query(`SELECT group_id, empresa_id, actor_id, request_id, entity, entity_id, action, before_data, after_data
        FROM audit_logs WHERE entity IN ('TabelaPreco','TabelaPrecoItem') ORDER BY created_at, id`);
      const actor = { group_id: groupA, empresa_id: empresaA, actor_id: runtimeActorA };
      const inactivated = { ...actor, request_id: deleteId, entity: 'TabelaPreco', entity_id: tabelaId,
        action: 'inactivate', before_data: { ...table, ativo: true }, after_data: table };
      assert.deepEqual(audit.rows, restoreFirst ? [
        { ...actor, request_id: restoreId, entity: 'TabelaPrecoItem', entity_id: initial.id,
          action: 'restore', before_data: initial, after_data: finalItem },
        inactivated,
      ] : [inactivated]);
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

testInactivationRace('Obra: restauração concorrente de local audita apenas a transição de ENTREGA',
  async ({ f, api, headers, race }) => {
    const { groupA, empresaA, runtimeActorA, clientePjA, obraA, clienteLocalA, clienteLocalB, clienteLocalC } = SEED_IDS;
    const path = `${api}/clientes/${clientePjA}/obras/${obraA}/locais`;
    const restore = (id: string) => fetch(`${path}/${id}/restore`, { method: 'POST', headers });
    const delivery = await f.admin.query(`UPDATE obra_locais SET ativo=false
      WHERE group_id=$1 AND obra_id=$2 AND cliente_local_id=$3 AND uso_na_obra='ENTREGA' AND ativo AND NOT principal
      RETURNING id`, [groupA, obraA, clienteLocalB]);
    assert.equal(delivery.rows.length, 1);

    const { winner, loser } = await race(() => restore(clienteLocalB.toUpperCase()), () => restore(clienteLocalB));
    assert.equal(winner.status, 200);
    const { data } = await winner.json();
    assert.equal(data.local_principal.id, clienteLocalA);
    assert.ok(data.locais.some((row: { id: string }) => row.id === delivery.rows[0].id));
    for (const denied of [loser, await restore(clienteLocalB), await restore(clienteLocalC)]) {
      assert.equal(denied.status, 404);
      assert.equal((await denied.json()).error.code, 'OBRA_NOT_FOUND');
    }

    const locals = await f.admin.query(`SELECT cliente_local_id, uso_na_obra, principal, ativo FROM obra_locais
      WHERE group_id=$1 AND obra_id=$2 ORDER BY principal DESC`, [groupA, obraA]);
    const restored = { cliente_local_id: clienteLocalB, uso_na_obra: 'ENTREGA', principal: false, ativo: true };
    assert.deepEqual(locals.rows, [
      { cliente_local_id: clienteLocalA, uso_na_obra: 'FISICO', principal: true, ativo: true }, restored,
    ]);
    const audit = await f.admin.query(`SELECT action, actor_id, empresa_id, request_id, after_data FROM audit_logs
      WHERE group_id=$1 AND entity='Obra' AND entity_id=$2`, [groupA, obraA]);
    assert.ok(winner.headers.get('x-request-id'));
    assert.deepEqual(audit.rows, [{
      action: 'restore', actor_id: runtimeActorA, empresa_id: empresaA, request_id: winner.headers.get('x-request-id'),
      after_data: { obra_id: obraA, ...restored },
    }]);
  });

testInactivationRace('Obra: DELETE do local reverte falha e audita ENTREGA e FISCAL uma vez por uso',
  async ({ f, api, headers, race }) => {
    const { groupA, empresaA, runtimeActorA, clientePjA, obraA, clienteLocalA, clienteLocalB } = SEED_IDS;
    const path = `${api}/clientes/${clientePjA}/obras/${obraA}/locais`;
    const unlink = (id: string) => fetch(`${path}/${id}`, { method: 'DELETE', headers });
    await f.admin.query(`INSERT INTO obra_locais (group_id, obra_id, cliente_local_id, uso_na_obra, principal, ativo)
      VALUES ($1,$2,$3,'FISCAL',false,true)`, [groupA, obraA, clienteLocalB]);
    const locals = async () => (await f.admin.query(`SELECT cliente_local_id, uso_na_obra, principal, ativo
      FROM obra_locais WHERE group_id=$1 AND obra_id=$2 ORDER BY principal DESC, uso_na_obra`, [groupA, obraA])).rows;
    const audit = async () => (await f.admin.query(`SELECT action, actor_id, empresa_id, request_id, after_data FROM audit_logs
      WHERE group_id=$1 AND entity='Obra' AND entity_id=$2 ORDER BY after_data->>'uso_na_obra'`, [groupA, obraA])).rows;
    const principal = { cliente_local_id: clienteLocalA, uso_na_obra: 'FISICO', principal: true, ativo: true };
    const uses = (ativo: boolean) => ['ENTREGA', 'FISCAL'].map(uso_na_obra => ({
      cliente_local_id: clienteLocalB, uso_na_obra, principal: false, ativo,
    }));

    // Isolate the injected failure from the HTTP race and keep the first INSERT on the real transaction.
    const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
    const { obraService, auditRepo } = createApp({ config, db: f.admin, useMemory: false });
    const append = auditRepo.append;
    let writes = 0;
    try {
      auditRepo.append = async (entry, executor) => {
        assert.ok(executor);
        if (++writes === 2) throw new Error('falha na segunda auditoria de desvinculação');
        await append.call(auditRepo, entry, executor);
      };
      await assert.rejects(obraService.unlinkLocal({
        groupId: groupA, empresaId: empresaA, actorId: runtimeActorA, requestId: randomUUID(),
      }, clientePjA, obraA, clienteLocalB), /falha na segunda auditoria de desvinculação/);
    } finally {
      auditRepo.append = append;
    }
    assert.deepEqual(await locals(), [principal, ...uses(true)]);
    assert.deepEqual(await audit(), []);

    const { winner, loser } = await race(() => unlink(clienteLocalB.toUpperCase()), () => unlink(clienteLocalB));
    assert.equal(winner.status, 200);
    const { data } = await winner.json();
    assert.equal(data.local_principal.id, clienteLocalA);
    assert.deepEqual(data.locais.map((row: { cliente_local_id: string }) => row.cliente_local_id), [clienteLocalA]);
    for (const denied of [loser, await unlink(clienteLocalB)]) {
      assert.equal(denied.status, 404);
      assert.equal((await denied.json()).error.code, 'OBRA_NOT_FOUND');
    }
    assert.deepEqual(await locals(), [principal, ...uses(false)]);
    assert.ok(winner.headers.get('x-request-id'));
    assert.deepEqual(await audit(), uses(false).map(row => ({
      action: 'inactivate', actor_id: runtimeActorA, empresa_id: empresaA, request_id: winner.headers.get('x-request-id'),
      after_data: { obra_id: obraA, ...row },
    })));
  });

test('R08 PostgreSQL: locais de Obra exigem vínculo com a empresa da sessão', { skip: !enabled },
  () => checkObraPrincipal(SEED_IDS.clienteLocalB, 'ENTREGA'));
test('R08 PostgreSQL: principal da Obra com UUID em maiúsculas respeita a empresa', { skip: !enabled },
  () => checkObraPrincipal(SEED_IDS.clienteLocalB.toUpperCase(), 'FISCAL'));

async function checkObraPrincipal(localId: string, primeiroUso: 'ENTREGA' | 'FISCAL') {
  assert.notEqual(SEED_IDS.clienteLocalB, SEED_IDS.clienteLocalB.toUpperCase());
  const f = await realCrmFixture(process.env.DATABASE_URL!);
  const { groupA, empresaA, empresaA2, runtimeActorA, clientePjA, obraA, clienteLocalB } = SEED_IDS;
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL });
  const { app } = createApp({ config, db: f.admin, useMemory: false });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>(resolve => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const path = `http://127.0.0.1:${address.port}/api/v1/clientes/${clientePjA}/obras/${obraA}/locais`;
    await f.admin.query(`UPDATE cliente_empresas SET bloqueado=false, motivo_bloqueio=NULL,
      bloqueado_em=NULL, bloqueado_por=NULL WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3`,
    [groupA, empresaA2, clientePjA]);
    const post = (empresa: string, suffix: string, data?: object) => fetch(path + suffix, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-group-id': groupA, 'x-empresa-id': empresa, 'x-actor-id': runtimeActorA },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const locals = async () => (await f.admin.query(
      'SELECT * FROM obra_locais WHERE group_id=$1 AND obra_id=$2 ORDER BY id', [groupA, obraA],
    )).rows;
    const audit = async () => (await f.admin.query(
      "SELECT action, empresa_id, actor_id, request_id, after_data FROM audit_logs WHERE group_id=$1 AND entity='Obra' AND entity_id=$2 ORDER BY action",
      [groupA, obraA],
    )).rows;

    const before = await locals();
    const beforeAudit = await audit();
    assert.deepEqual(before.filter(row => row.principal).map(row => row.cliente_local_id), [SEED_IDS.clienteLocalA]);
    const link = { cliente_local_id: clienteLocalB, uso_na_obra: 'FISCAL', principal: false };
    const principalPath = `/${localId}/principal`;
    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA2, runtimeActorA]);
    for (const denied of [await post(empresaA2, '', link), await post(empresaA2, principalPath)]) {
      assert.equal(denied.status, 404);
      assert.equal((await denied.json()).error.code, 'OBRA_NOT_FOUND');
    }
    assert.deepEqual(await locals(), before);
    assert.deepEqual(await audit(), beforeAudit);

    await f.admin.query('UPDATE profiles SET empresa_id=$1 WHERE id=$2', [empresaA, runtimeActorA]);
    for (const principal of [{}, { principal: false }, { principal: true }]) {
      const replay = await post(empresaA, '', {
        cliente_local_id: SEED_IDS.clienteLocalA, uso_na_obra: 'FISICO', ...principal,
      });
      assert.equal(replay.status, 201);
      assert.equal((await replay.json()).data.local_principal.id, SEED_IDS.clienteLocalA);
    }
    assert.deepEqual(await locals(), before);
    assert.deepEqual(await audit(), beforeAudit);
    assert.equal((await post(empresaA, '', link)).status, 201);
    // Controle a ordem dos usos na leitura da obra sem depender do relógio da fixture.
    await f.admin.query(`UPDATE obra_locais SET created_at = CASE WHEN uso_na_obra=$4
      THEN timestamp '2020-01-01' ELSE timestamp '2020-01-02' END
      WHERE group_id=$1 AND obra_id=$2 AND cliente_local_id=$3`, [groupA, obraA, clienteLocalB, primeiroUso]);
    const promoted = await post(empresaA, principalPath);
    assert.equal(promoted.status, 200);
    const { data } = await promoted.json();
    assert.equal(data.local_principal.id, clienteLocalB);
    const saved = await locals();
    const primary = saved.filter(row => row.principal);
    assert.equal(primary.length, 1);
    assert.equal(primary[0].cliente_local_id, clienteLocalB);
    assert.equal(primary[0].ativo, true);
    const logs = await audit();
    assert.deepEqual(logs.map(({ action, empresa_id }) => ({ action, empresa_id })), [
      { action: 'change_primary_local', empresa_id: empresaA },
      { action: 'link', empresa_id: empresaA },
    ]);
    assert.equal(logs[0].actor_id, runtimeActorA);
    assert.ok(promoted.headers.get('x-request-id'));
    assert.equal(logs[0].request_id, promoted.headers.get('x-request-id'));
    assert.equal(logs[0].after_data.cliente_local_id, clienteLocalB);
    assert.equal(logs[0].after_data.principal, true);
    assert.equal(logs[0].after_data.uso_na_obra, primary[0].uso_na_obra);
    assert.equal(data.local_principal.uso_na_obra, primary[0].uso_na_obra);
    for (const id of [clienteLocalB, clienteLocalB.toUpperCase()]) {
      const replay = await post(empresaA, `/${id}/principal`);
      assert.equal(replay.status, 200);
      assert.deepEqual((await replay.json()).data, data);
      assert.deepEqual(await locals(), saved);
      assert.deepEqual(await audit(), logs);
    }
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await f.close();
  }
}
