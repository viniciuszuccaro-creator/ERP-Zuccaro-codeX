import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import type { AuditEntry } from '../src/audit/types.ts';
import { InMemoryCondicaoPagamentoRepository } from '../src/repositories/inMemoryCondicaoPagamentoRepository.ts';
import { CondicaoPagamentoService } from '../src/services/condicaoPagamentoService.ts';
import { PGlite } from '@electric-sql/pglite';

const root = dirname(fileURLToPath(import.meta.url));
const group = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const empresa = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

for (const [first, second] of [['DELETE', 'PATCH'], ['PATCH', 'DELETE'], ['PATCH', 'PATCH']] as const) {
  test(`R08 memória: ${first} antes de ${second} preserva condição e histórico`, { timeout: 5000 }, async () => {
    const repo = new InMemoryCondicaoPagamentoRepository();
    const scope = { groupId: group, empresaId: empresa };
    const { id } = await repo.create(scope, {
      nome: 'A', parcelas: [{ ordem: 1, dias: 0, percentual: '100.000000' }],
    }, null);
    const events: AuditEntry[] = [];
    const service = new CondicaoPagamentoService(repo, {
      async append(entry) { events.push(entry); },
      async listByEntity(entity, entityId) {
        return events.filter(e => e.entity === entity && e.entityId === entityId);
      },
    }, { async assertEmpresaInGroup() {} }, { async assertAllowed() {} });

    // Let the second writer read A, then hold its first write until the other request finishes.
    let reached!: () => void, release!: () => void;
    const ready = new Promise<void>(resolve => { reached = resolve; });
    const resume = new Promise<void>(resolve => { release = resolve; });
    function holdOnce<T extends unknown[], R>(write: (...args: T) => Promise<R>) {
      let waiting = true;
      return async (...args: T) => {
        if (waiting) {
          waiting = false;
          reached();
          await resume;
        }
        return write(...args);
      };
    }
    if (second === 'DELETE') repo.softDelete = holdOnce(repo.softDelete.bind(repo));
    else repo.update = holdOnce(repo.update.bind(repo));
    const run = (op: string, requestId: string, nome: string) => {
      const ctx = { ...scope, requestId };
      return op === 'DELETE' ? service.softDelete(ctx, id) : service.update(ctx, id, { nome });
    };
    const delayed = run(second, 'second', first === 'DELETE' ? 'B' : 'C');
    await ready;
    const written = await run(first, 'first', 'B');
    release();
    if (first === 'DELETE') {
      await assert.rejects(delayed, { statusCode: 404, code: 'CONDICAO_PAGAMENTO_NOT_FOUND' });
      assert.deepEqual([written.nome, written.ativo], ['A', false]);
      assert.deepEqual(events.map(e => [e.requestId, e.action]), [['first', 'inactivate']]);
    } else {
      const last = await delayed;
      assert.deepEqual([written.nome, written.ativo], ['B', true]);
      assert.deepEqual([last.nome, last.ativo], second === 'DELETE' ? ['B', false] : ['C', true]);
      assert.deepEqual(events.map(e => [e.requestId, e.action]), [
        ['first', 'update'], ['second', second === 'DELETE' ? 'inactivate' : 'update'],
      ]);
      assert.deepEqual(events[1].beforeData, events[0].afterData);
      assert.equal((events[1].beforeData as { nome: string }).nome, 'B');
    }
    const row = await repo.get(scope, id);
    const expected = first === 'DELETE' ? ['A', false] : second === 'DELETE' ? ['B', false] : ['C', true];
    assert.deepEqual([row?.nome, row?.ativo], expected);
    const after = events.at(-1)!.afterData as { nome: string; ativo: boolean };
    assert.deepEqual([after.nome, after.ativo], expected);
  });
}

async function boot() {
  const db = new PGlite();
  const migrations = readdirSync(join(root, '../migrations'))
    .filter((file) => /^\d{3}_.*\.sql$/.test(file))
    .sort();
  for (const file of migrations) {
    const sql = readFileSync(join(root, '../migrations', file), 'utf8')
      .replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i, '');
    await db.exec(sql);
  }
  await db.exec(readFileSync(join(root, '../scripts/seed-dev-synthetic.sql'), 'utf8'));
  return db;
}

function condition(id: string, codigo: string, ativo = true) {
  return `INSERT INTO condicoes_pagamento(id,group_id,empresa_id,codigo,nome,ativo)
    VALUES ('${id}','${group}','${empresa}','${codigo}','${codigo}',${ativo});`;
}

function parcela(id: string, percentual: string) {
  return `INSERT INTO condicao_pagamento_parcelas(group_id,condicao_pagamento_id,ordem,dias,percentual)
    VALUES ('${group}','${id}',1,0,${percentual});`;
}

async function count(db: PGlite, codigo: string) {
  const result = await db.query<{ n: number }>(
    `SELECT count(*)::int n FROM condicoes_pagamento WHERE codigo='${codigo}'`,
  );
  return result.rows[0]?.n;
}

test('R08 barrier rejects active condition without parcelas at commit and rolls it back', async () => {
  const db = await boot();
  try {
    await assert.rejects(
      () => db.exec(`BEGIN; ${condition('a8a8a8a8-1111-4111-8111-a8a8a8a8a801', '000801')} COMMIT;`),
      /CONDICAO_PAGAMENTO_INVALID_PARCELAS/,
    );
    assert.equal(await count(db, '000801'), 0);
  } finally { await db.close(); }
});

test('R08 barrier rejects an active condition totaling 99 percent and rolls it back', async () => {
  const db = await boot();
  const id = 'a8a8a8a8-1111-4111-8111-a8a8a8a8a803';
  try {
    await assert.rejects(
      () => db.exec(`BEGIN; ${condition(id, '000803')} ${parcela(id, '99.000000')} COMMIT;`),
      /CONDICAO_PAGAMENTO_INVALID_PARCELAS/,
    );
    assert.equal(await count(db, '000803'), 0);
  } finally { await db.close(); }
});

test('R08 barrier rejects deleting the only active parcela and preserves it', async () => {
  const db = await boot();
  const id = 'a8a8a8a8-1111-4111-8111-a8a8a8a8a804';
  try {
    await db.exec(`BEGIN; ${condition(id, '000804')} ${parcela(id, '100.000000')} COMMIT;`);
    await assert.rejects(
      () => db.exec(`BEGIN; DELETE FROM condicao_pagamento_parcelas WHERE condicao_pagamento_id='${id}'; COMMIT;`),
      /CONDICAO_PAGAMENTO_INVALID_PARCELAS/,
    );
    const result = await db.query<{ n: number }>(`SELECT count(*)::int n FROM condicao_pagamento_parcelas WHERE condicao_pagamento_id='${id}'`);
    assert.equal(result.rows[0]?.n, 1);
  } finally { await db.close(); }
});

test('R08 barrier rejects activating a condition with no parcelas and preserves inactivity', async () => {
  const db = await boot();
  const id = 'a8a8a8a8-1111-4111-8111-a8a8a8a8a805';
  try {
    await db.exec(condition(id, '000805', false));
    await assert.rejects(
      () => db.exec(`BEGIN; UPDATE condicoes_pagamento SET ativo=true WHERE id='${id}'; COMMIT;`),
      /CONDICAO_PAGAMENTO_INVALID_PARCELAS/,
    );
    const result = await db.query<{ ativo: boolean }>(`SELECT ativo FROM condicoes_pagamento WHERE id='${id}'`);
    assert.equal(result.rows[0]?.ativo, false);
  } finally { await db.close(); }
});

test('R08 barrier permits active condition and 100 percent parcelas in one transaction', async () => {
  const db = await boot();
  const id = 'a8a8a8a8-1111-4111-8111-a8a8a8a8a802';
  try {
    await db.exec(`BEGIN; ${condition(id, '000802')} ${parcela(id, '100.000000')} COMMIT;`);
    assert.equal(await count(db, '000802'), 1);
  } finally { await db.close(); }
});

test('R08 E2E PostgreSQL payload uses the six-digit codigo contract and valid related rows', async () => {
  const db = await boot();
  const id = 'a8a8a8a8-1111-4111-8111-a8a8a8a8a806';
  try {
    await db.exec(`BEGIN;
      ${condition(id, '999999')}
      INSERT INTO condicao_pagamento_empresas(group_id,condicao_pagamento_id,empresa_id,ativo)
        VALUES ('${group}','${id}','${empresa}',true);
      ${parcela(id, '100.000000')}
      UPDATE condicoes_pagamento SET nome='R08 E2E UPDATED' WHERE id='${id}';
      DELETE FROM condicao_pagamento_parcelas WHERE condicao_pagamento_id='${id}';
      ${parcela(id, '100.000000')}
      ROLLBACK;`);
    assert.equal(await count(db, '999999'), 0);
  } finally { await db.close(); }
});
