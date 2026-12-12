import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { importHistoricalPriceCandidate, projectHistoricalPriceNumericSource, reconcileHistoricalPriceNumericSource, rehearseHistoricalPriceImport } from '../src/services/precosHistoricosImportCandidate.js';
import type { AuthDbClient, DbClient } from '../src/db/client.js';
import { InMemoryRbacGuard } from '../src/db/rbacGuard.js';
import { InMemoryTenantGuard } from '../src/db/tenantGuard.js';

test('Ajustes históricos preservam chave literal e exigem Grupo e Empresa para leitura', async () => {
  const db = new PGlite();
  try {
    const migrations = new URL('../migrations/', import.meta.url);
    for (const name of readdirSync(migrations).filter((file) => file.endsWith('.sql')).sort()) {
      await db.exec(readFileSync(new URL(name, migrations), 'utf8')
        .replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i, ''));
    }
    // Match the HML catalog: the candidate names are free after core migrations.
    await db.exec(`
      ALTER INDEX IF EXISTS uq_produtos_id_group_scope RENAME TO fixture_produtos_id_group_scope;
      ALTER INDEX IF EXISTS uq_unidades_medida_id_group_scope RENAME TO fixture_unidades_id_group_scope;
    `);
    await db.exec(readFileSync(new URL('../schema-candidates/precos_ajustes_historicos.sql', import.meta.url), 'utf8'));
    await db.exec(readFileSync(new URL('../scripts/seed-dev-synthetic.sql', import.meta.url), 'utf8'));
    const fixture = await db.query<{ group_id: string; empresa_id: string }>(
      "SELECT group_id, empresa_id FROM produtos WHERE empresa_id IS NOT NULL ORDER BY id LIMIT 1",
    );
    const scope = fixture.rows[0];
    assert.ok(scope);
    const product = (await db.query<{ id: string; codigo: string; unidade_id: string; sigla: string }>(`
      SELECT p.id, p.codigo, u.id AS unidade_id, u.sigla
      FROM produtos p JOIN unidades_medida u ON u.id = p.unidade_medida_id
      WHERE p.group_id = $1 AND p.empresa_id = $2 AND p.ativo AND u.ativo
      ORDER BY p.id LIMIT 1
    `, [scope.group_id, scope.empresa_id])).rows[0];
    assert.ok(product);
    const batch = Array.from({ length: 8 }, (_, i) => ({
      codigo_tabela: '001',
      codigo_material: product.codigo,
      sequencia: String(i + 1).padStart(3, '0'),
      unidade_sigla: product.sigla,
      produto_id: product.id,
      unidade_id: product.unidade_id,
      tipo_alteracao: 'AJUSTE',
      conteudo_anterior: ' 001,00 ',
      conteudo_atual: '002,50',
    }));
    const previewScript = readFileSync(
      new URL('../../scripts/legado/precos-historicos-previa-readonly.sql', import.meta.url), 'utf8',
    );
    const previewQuery = previewScript.slice(previewScript.indexOf('WITH origem'), previewScript.indexOf('ROLLBACK;'))
      .replace(":'manifest_rows'", '$1');
    const preview = async (rows: readonly unknown[]) => (await db.query(previewQuery, [JSON.stringify(
      rows.map((row) => ({ ...scope, ...(row as object) })),
    )])).rows[0];
    const valid = await preview(batch);
    assert.equal(Number(valid.aptos_para_ensaio), 8);
    assert.equal(Number(valid.conteudos_atuais_invalidos), 0);
    const invalid = await preview([
      { ...batch[0], tipo_alteracao: ' ', conteudo_anterior: 1, conteudo_atual: null },
      ...batch.slice(1),
    ]);
    assert.equal(Number(invalid.vinculados), 8);
    assert.equal(Number(invalid.aptos_para_ensaio), 7);
    assert.equal(Number(invalid.modalidades_invalidas), 1);
    assert.equal(Number(invalid.conteudos_anteriores_invalidos), 1);
    assert.equal(Number(invalid.conteudos_atuais_invalidos), 1);

    const importer: Pick<DbClient, 'withTransaction'> = {
      withTransaction: (fn) => db.transaction((tx) => fn({ query: (sql, params) => tx.query(sql, params) as never })),
    };
    const importScope = { groupId: scope.group_id, empresaId: scope.empresa_id, origem: 'sintetico' };
    assert.deepEqual(await rehearseHistoricalPriceImport(importer, importScope, batch), {
      primeira: { esperados: 8, criados: 8, existentes: 0 },
      repeticao: { esperados: 8, criados: 0, existentes: 8 },
    });
    const afterRehearsal = await db.query<{ total: number }>(
      'SELECT count(*)::int AS total FROM ajustes_historicos_preco',
    );
    assert.equal(afterRehearsal.rows[0].total, 0);
    await assert.rejects(importHistoricalPriceCandidate(importer, importScope, [
      batch[0], { ...batch[1], unidade_sigla: 'DIVERGENTE' },
    ]), /HISTORICO_PRECO_VINCULO_INVALIDO/);
    assert.deepEqual(await importHistoricalPriceCandidate(importer, importScope, batch),
      { esperados: 8, criados: 8, existentes: 0 });
    assert.deepEqual(await importHistoricalPriceCandidate(importer, importScope, batch),
      { esperados: 8, criados: 0, existentes: 8 });
    await assert.rejects(importHistoricalPriceCandidate(importer, importScope, [
      { ...batch[0], conteudo_atual: 'DIVERGENTE' },
    ]), /HISTORICO_PRECO_REPLAY_DIVERGENTE/);

    const order = await db.query<{ id: string; cliente_empresa_id: string }>(`
      INSERT INTO pedidos (group_id, empresa_id, numero, cliente_empresa_id, tabela_preco_id,
        condicao_pagamento_id, vendedor_id, tipo_operacao, data_entrega_solicitada, subtotal, total)
      SELECT group_id, empresa_id, '00000001', id, tabela_preco_id,
        condicao_pagamento_id, created_by, 'ENTREGA', '2027-01-10', 9, 9
      FROM cliente_empresas WHERE group_id = $1 AND empresa_id = $2
        AND ativo AND habilitado_operacao AND NOT bloqueado AND tabela_preco_id IS NOT NULL
      ORDER BY id LIMIT 1 RETURNING id, cliente_empresa_id
    `, [scope.group_id, scope.empresa_id]);
    const pedido = order.rows[0];
    assert.ok(pedido);
    const item = await db.query<{ produto_id: string; unidade_id: string }>(`
      INSERT INTO pedido_itens (group_id, empresa_id, pedido_id, produto_id, unidade_id,
        descricao_snapshot, unidade_snapshot, quantidade, preco_unitario, subtotal, total)
      SELECT group_id, empresa_id, $3, id, unidade_medida_id, 'Produto sintético', 'UN', 1, 9, 9, 9
      FROM produtos WHERE group_id = $1 AND empresa_id = $2 ORDER BY id LIMIT 1
      RETURNING produto_id, unidade_id
    `, [scope.group_id, scope.empresa_id, pedido.id]);
    assert.ok(item.rows[0]);

    await db.exec('CREATE ROLE historico_leitor NOSUPERUSER NOBYPASSRLS; SET ROLE historico_leitor');
    const readPrivilege = await db.query<{ allowed: boolean }>(
      "SELECT has_table_privilege(current_user, 'ajustes_historicos_preco', 'SELECT') AS allowed",
    );
    assert.equal(readPrivilege.rows[0].allowed, false);
    await db.exec('RESET ROLE; GRANT SELECT ON ajustes_historicos_preco TO historico_leitor; SET ROLE historico_leitor');
    const privileges = await db.query(`
      SELECT privilege, has_table_privilege(current_user, 'ajustes_historicos_preco', privilege) AS allowed
      FROM unnest(ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) AS privilege
    `);
    assert.deepEqual(privileges.rows, [
      { privilege: 'SELECT', allowed: true },
      { privilege: 'INSERT', allowed: false },
      { privilege: 'UPDATE', allowed: false },
      { privilege: 'DELETE', allowed: false },
      { privilege: 'TRUNCATE', allowed: false },
    ]);
    const readPage = (offset: number) => db.query<{ chave_legada: string }>(
      'SELECT chave_legada FROM ajustes_historicos_preco ORDER BY origem, chave_legada LIMIT 4 OFFSET $1', [offset],
    );
    assert.deepEqual((await readPage(0)).rows, []);
    await db.query("SELECT set_config('app.group_id', $1, false)", [scope.group_id]);
    assert.deepEqual((await readPage(0)).rows, []);
    await db.query("SELECT set_config('app.empresa_id', $1, false)", [scope.empresa_id]);
    const keys = [...(await readPage(0)).rows, ...(await readPage(4)).rows].map((row) => row.chave_legada);
    assert.deepEqual(keys, batch.map((row) => JSON.stringify([row.codigo_tabela, row.codigo_material, row.sequencia])));
    const actorId = '00000000-0000-4000-8000-000000000002';
    const deniedId = '00000000-0000-4000-8000-000000000003';
    const wildcardId = '00000000-0000-4000-8000-000000000004';
    const otherEmpresa = '00000000-0000-4000-8000-000000000001';
    const tenant = new InMemoryTenantGuard();
    tenant.link(scope.empresa_id, scope.group_id);
    tenant.link(otherEmpresa, scope.group_id);
    const rbac = new InMemoryRbacGuard();
    rbac.link({ actorId, groupId: scope.group_id, permissions: { Cadastros: { historico_ajustes_preco: ['visualizar'], tabela_preco: ['visualizar'], cliente_empresa: ['visualizar'] } } });
    rbac.link({ actorId: deniedId, groupId: scope.group_id, permissions: { Cadastros: { tabela_preco: ['visualizar'] } } });
    rbac.link({ actorId: wildcardId, groupId: scope.group_id, permissions: { '*': ['*'] } });
    const env = {
      NODE_ENV: 'test', ERP_ENV: 'hml', DATABASE_URL: 'postgres://synthetic@localhost:5432/erp_history_pglite',
      SUPABASE_URL: 'https://identity.example.invalid', SUPABASE_ANON_KEY: 'synthetic',
      AUTH_DATABASE_URL: 'postgres://synthetic@localhost:5432/erp_history_auth',
      ENABLE_TENANT_CONTEXT: 'true',
    };
    assert.equal(loadConfig(env).precosHistoricosEnabled, false);
    assert.throws(() => loadConfig({ ...env, ERP_ENV: 'prod', ENABLE_PRECOS_HISTORICOS_HML: 'true' }),
      /authenticated tenant context/);
    assert.throws(() => loadConfig({ ...env, ENABLE_TENANT_CONTEXT: 'false', ENABLE_PRECOS_HISTORICOS_HML: 'true' }),
      /authenticated tenant context/);
    const config = loadConfig({ ...env, ENABLE_PRECOS_HISTORICOS_HML: 'true' });
    const client: DbClient = {
      pool: null,
      query: (sql, params) => db.query(sql, params) as never,
      withTransaction: (fn) => db.transaction((tx) => fn({ query: (sql, params) => tx.query(sql, params) as never })),
      checkConnection: async () => true,
      end: () => db.close(),
      withTenantContext: (_scope, run) => run(),
    };
    const authDb: AuthDbClient = {
      query: async (_sql, params) => {
        const [id, groupId, empresaId] = params ?? [];
        const authorizedScope = groupId === scope.group_id &&
          [scope.empresa_id, otherEmpresa, null].includes(empresaId as string | null);
        return { rows: authorizedScope ? [{ id }] : [] } as never;
      },
      withAuthIdentity: (_identity, run) => run(authDb),
    };
    const runtime = createApp({
      config, db: client, useMemory: false, tenantGuard: tenant, rbacGuard: rbac, tenantContextEnabled: true,
      authFetchImpl: async (_url, init) => {
        const token = new Headers(init?.headers).get('authorization');
        if (token === 'Bearer synthetic-reader') return Response.json({ id: actorId });
        if (token === 'Bearer synthetic-denied') return Response.json({ id: deniedId });
        if (token === 'Bearer synthetic-wildcard') return Response.json({ id: wildcardId });
        return new Response(null, { status: 401 });
      },
      authDb,
    });
    const server = runtime.app.listen(0, '127.0.0.1');
    try {
      await once(server, 'listening');
      const address = server.address();
      assert.ok(address && typeof address !== 'string');
      const get = (empresa: string, token = 'synthetic-reader', offset = 0, actor?: string) => fetch(
        `http://127.0.0.1:${address.port}/api/v1/tabelas-preco/historico?limit=4&offset=${offset}`,
        { headers: { 'x-group-id': scope.group_id, 'x-empresa-id': empresa, ...(token ? { authorization: `Bearer ${token}` } : {}), ...(actor ? { 'x-actor-id': actor } : {}) } },
      );
      const capturePrice = async () => {
        // The operational price fixture uses the existing owner connection.
        // Each history request below runs as the restricted reader.
        await db.exec('RESET ROLE');
        try {
          const params = new URLSearchParams({
            clienteEmpresaId: pedido.cliente_empresa_id,
            produtoId: item.rows[0].produto_id,
            unidadeMedidaId: item.rows[0].unidade_id,
            businessDate: '2026-12-02',
          });
          const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/tabelas-preco/preco-cliente?${params}`, {
            headers: { 'x-group-id': scope.group_id, 'x-empresa-id': scope.empresa_id, authorization: 'Bearer synthetic-reader' },
          });
          const body = await response.json();
          assert.equal(response.status, 200, JSON.stringify(body));
          assert.equal(body.data?.preco, '12.345678');
          const snapshot = await db.query(`
            SELECT p.tabela_preco_id, p.total::text, i.produto_id, i.unidade_id, i.preco_unitario::text
            FROM pedidos p JOIN pedido_itens i ON i.pedido_id = p.id WHERE p.id = $1
          `, [pedido.id]);
          assert.equal(snapshot.rows.length, 1);
          assert.equal(snapshot.rows[0].preco_unitario, '9.000000');
          const counts = await db.query(`
            SELECT (SELECT count(*) FROM ajustes_historicos_preco) AS historico,
              (SELECT count(*) FROM tabelas_preco) AS tabelas,
              (SELECT count(*) FROM tabela_preco_itens) AS itens
          `);
          return { price: body.data, snapshot: snapshot.rows, counts: counts.rows };
        } finally {
          await db.exec('SET ROLE historico_leitor');
        }
      };
      const before = await capturePrice();
      const first = await get(scope.empresa_id);
      assert.equal(first.status, 200);
      const firstPage = await first.json();
      assert.deepEqual(firstPage.meta, { limit: 4, offset: 0, total: 8, hasMore: true });
      const second = await get(scope.empresa_id, 'synthetic-reader', 4);
      assert.equal(second.status, 200);
      const secondPage = await second.json();
      assert.deepEqual(secondPage.meta, { limit: 4, offset: 4, total: 8, hasMore: false });
      const history = [...firstPage.data, ...secondPage.data];
      assert.deepEqual(history.map((row) => row.chave_legada), keys);
      for (const row of history) {
        assert.equal(row.tipo_alteracao, 'AJUSTE');
        assert.equal(row.conteudo_anterior, ' 001,00 ');
        assert.equal(row.conteudo_atual, '002,50');
      }
      for (const [response, status, code] of [
        [await get(scope.empresa_id, ''), 401, 'AUTH_REQUIRED'],
        [await get(scope.empresa_id, 'synthetic-invalid'), 401, 'AUTH_INVALID'],
        [await get(scope.empresa_id, 'synthetic-reader', 0, deniedId), 403, 'ACTOR_HEADER_MISMATCH'],
      ] as const) {
        assert.equal(response.status, status);
        assert.equal((await response.json()).error.code, code);
      }
      const denied = await get(scope.empresa_id, 'synthetic-denied');
      assert.equal(denied.status, 403);
      await denied.text();
      const wildcard = await get(scope.empresa_id, 'synthetic-wildcard');
      assert.equal(wildcard.status, 403);
      await wildcard.text();
      const missing = await get('');
      assert.equal(missing.status, 400);
      await missing.text();
      const other = await get(otherEmpresa);
      assert.equal(other.status, 200);
      assert.deepEqual((await other.json()).data, []);
      assert.deepEqual(await capturePrice(), before);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
    await assert.rejects(db.exec('DELETE FROM ajustes_historicos_preco'), { code: '42501' });
    await db.query("SELECT set_config('app.empresa_id', $1, false)", ['00000000-0000-4000-8000-000000000001']);
    assert.deepEqual((await readPage(0)).rows, []);
  } finally {
    await db.close();
  }
});

test('projeção do export numérico preserva os textos e rejeita uma chave sem precisão', () => {
  const source = {
    CODIGOTABELA: 1, CODIGOMATERIAL: 42, SEQUENCIA: 3,
    TIPOALTERACAO: 'AJUSTE', CONTEUDOANTERIOR: ' 001,00 ', CONTEUDOATUAL: '002,50',
  };
  const link = { produto_id: 'produto', unidade_id: 'unidade', unidade_sigla: 'UN' };
  assert.deepEqual(projectHistoricalPriceNumericSource(source, link), {
    ...link, codigo_tabela: '1', codigo_material: '42', sequencia: '3',
    tipo_alteracao: 'AJUSTE', conteudo_anterior: ' 001,00 ', conteudo_atual: '002,50',
  });
  const map = { ...source, ...link };
  const second = { ...source, SEQUENCIA: 4 };
  const secondMap = { ...map, SEQUENCIA: 4, produto_id: 'outro' };
  assert.deepEqual(
    reconcileHistoricalPriceNumericSource([source, second], [secondMap, map]).map((row) => row.produto_id),
    ['produto', 'outro'],
  );
  assert.throws(() => reconcileHistoricalPriceNumericSource([source], []), /MAPA_INCOMPLETO/);
  assert.throws(() => reconcileHistoricalPriceNumericSource([source], [map, secondMap]), /MAPA_EXCEDENTE/);
  assert.throws(() => reconcileHistoricalPriceNumericSource([source], [map, map]), /MAPA_DUPLICADO/);
  assert.throws(() => reconcileHistoricalPriceNumericSource([source, source], [map]), /CHAVE_REPETIDA/);
  for (const SEQUENCIA of [Number.MAX_SAFE_INTEGER + 1, 1.5, '003']) {
    assert.throws(() => projectHistoricalPriceNumericSource({ ...source, SEQUENCIA }, link),
      /HISTORICO_PRECO_CHAVE_NUMERICA_INVALIDA/);
  }
});

test('schema histórico cria a chave de Produto no destino e recusa fallback para public', async () => {
  const db = new PGlite();
  try {
    const schema = readFileSync(new URL('../schema-candidates/precos_ajustes_historicos.sql', import.meta.url), 'utf8');
    await db.exec(`
      CREATE TABLE public.produtos(id uuid, group_id uuid, UNIQUE (id, group_id));
      CREATE SCHEMA ensaio;
      SET search_path TO ensaio, public;
      CREATE TABLE empresas(id uuid, group_id uuid, UNIQUE (id, group_id));
      CREATE TABLE unidades_medida(id uuid PRIMARY KEY, group_id uuid);
    `);
    await assert.rejects(db.exec(schema), /HISTORICO_PRECO_SCHEMA_INCONSISTENTE/);
    assert.deepEqual((await db.query(
      "SELECT to_regclass('ensaio.ajustes_historicos_preco') IS NULL AS ausente",
    )).rows, [{ ausente: true }]);

    await db.exec('CREATE TABLE ensaio.produtos(id uuid PRIMARY KEY, group_id uuid)');
    await db.exec(schema);
    const references = await db.query(`
      SELECT target_namespace.nspname AS schema
      FROM pg_constraint c
      JOIN pg_class target ON target.oid = c.confrelid
      JOIN pg_namespace target_namespace ON target_namespace.oid = target.relnamespace
      WHERE c.conrelid = 'ensaio.ajustes_historicos_preco'::regclass
        AND c.contype = 'f' AND target.relname = 'produtos'
    `);
    assert.deepEqual(references.rows, [{ schema: 'ensaio' }]);
  } finally {
    await db.close();
  }
});
