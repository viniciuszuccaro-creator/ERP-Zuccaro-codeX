import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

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
    await assert.rejects(db.exec('DELETE FROM ajustes_historicos_preco'), { code: '42501' });
    await db.query("SELECT set_config('app.empresa_id', $1, false)", ['00000000-0000-4000-8000-000000000001']);
    assert.deepEqual((await readPage(0)).rows, []);
  } finally {
    await db.close();
  }
});
