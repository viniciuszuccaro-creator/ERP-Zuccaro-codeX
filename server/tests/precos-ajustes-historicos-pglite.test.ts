import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import type { DbClient } from '../src/db/client.js';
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
    await db.exec(readFileSync(new URL('../scripts/seed-dev-synthetic.sql', import.meta.url), 'utf8'));
    const fixture = await db.query<{ group_id: string; empresa_id: string }>(
      "SELECT group_id, empresa_id FROM produtos WHERE empresa_id IS NOT NULL ORDER BY id LIMIT 1",
    );
    const scope = fixture.rows[0];
    assert.ok(scope);
    await db.query(`
      INSERT INTO ajustes_historicos_preco
        (group_id, empresa_id, origem, chave_legada, produto_id, unidade_medida_id)
      SELECT p.group_id, p.empresa_id, 'sintetico', lpad(n::text, 3, '0'), p.id, p.unidade_medida_id
      FROM produtos p CROSS JOIN generate_series(1, 8) n
      WHERE p.group_id = $1 AND p.empresa_id = $2
      AND p.id = (SELECT min(id::text)::uuid FROM produtos WHERE group_id = $1 AND empresa_id = $2)
    `, [scope.group_id, scope.empresa_id]);

    await db.exec('CREATE ROLE historico_leitor; GRANT SELECT ON ajustes_historicos_preco TO historico_leitor; SET ROLE historico_leitor');
    const readPage = (offset: number) => db.query<{ chave_legada: string }>(
      'SELECT chave_legada FROM ajustes_historicos_preco ORDER BY origem, chave_legada LIMIT 4 OFFSET $1', [offset],
    );
    assert.deepEqual((await readPage(0)).rows, []);
    await db.query("SELECT set_config('app.group_id', $1, false)", [scope.group_id]);
    assert.deepEqual((await readPage(0)).rows, []);
    await db.query("SELECT set_config('app.empresa_id', $1, false)", [scope.empresa_id]);
    const keys = [...(await readPage(0)).rows, ...(await readPage(4)).rows].map((row) => row.chave_legada);
    assert.deepEqual(keys, ['001', '002', '003', '004', '005', '006', '007', '008']);
    const actorId = '00000000-0000-4000-8000-000000000002';
    const deniedId = '00000000-0000-4000-8000-000000000003';
    const otherEmpresa = '00000000-0000-4000-8000-000000000001';
    const tenant = new InMemoryTenantGuard();
    tenant.link(scope.empresa_id, scope.group_id);
    tenant.link(otherEmpresa, scope.group_id);
    const rbac = new InMemoryRbacGuard();
    rbac.link({ actorId, groupId: scope.group_id, permissions: { Cadastros: { tabela_preco: ['visualizar'] } } });
    rbac.link({ actorId: deniedId, groupId: scope.group_id, permissions: {} });
    const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false', DATABASE_URL: 'postgres://synthetic@localhost:5432/erp_history_pglite' });
    const client: DbClient = {
      pool: null as never,
      query: (sql, params) => db.query(sql, params) as never,
      withTransaction: (fn) => db.transaction((tx) => fn({ query: (sql, params) => tx.query(sql, params) as never })),
      checkConnection: async () => true,
      end: () => db.close(),
    };
    const { app } = createApp({ config, db: client, useMemory: false, tenantGuard: tenant, rbacGuard: rbac });
    const server = app.listen(0, '127.0.0.1');
    try {
      await once(server, 'listening');
      const address = server.address();
      assert.ok(address && typeof address !== 'string');
      const get = (empresa: string, actor = actorId, offset = 0) => fetch(
        `http://127.0.0.1:${address.port}/api/v1/tabelas-preco/historico?limit=4&offset=${offset}`,
        { headers: { 'x-group-id': scope.group_id, 'x-empresa-id': empresa, 'x-actor-id': actor } },
      );
      const first = await get(scope.empresa_id);
      assert.equal(first.status, 200);
      const firstPage = await first.json();
      assert.deepEqual(firstPage.meta, { limit: 4, offset: 0, total: 8, hasMore: true });
      const second = await get(scope.empresa_id, actorId, 4);
      assert.equal(second.status, 200);
      const secondPage = await second.json();
      assert.deepEqual(secondPage.meta, { limit: 4, offset: 4, total: 8, hasMore: false });
      assert.deepEqual([...firstPage.data, ...secondPage.data].map((row) => row.chave_legada), keys);
      const denied = await get(scope.empresa_id, deniedId);
      assert.equal(denied.status, 403);
      await denied.text();
      const missing = await get('');
      assert.equal(missing.status, 400);
      await missing.text();
      const other = await get(otherEmpresa);
      assert.equal(other.status, 200);
      assert.deepEqual((await other.json()).data, []);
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
