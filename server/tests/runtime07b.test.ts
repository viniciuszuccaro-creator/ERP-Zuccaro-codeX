import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.ts';
import { InMemoryAuditRepository, PostgresAuditRepository } from '../src/audit/auditRepository.ts';
import type { RequestContext } from '../src/audit/types.ts';
import { loadConfig } from '../src/config/env.ts';
import type { DbClient, DbQueryExecutor } from '../src/db/client.ts';
import { createDbClient } from '../src/db/client.ts';
import { InMemoryRbacGuard } from '../src/db/rbacGuard.ts';
import { InMemoryTenantGuard } from '../src/db/tenantGuard.ts';
import { CLIENTE_FORBIDDEN_FIELDS } from '../src/repositories/clienteTypes.ts';
import { InMemoryClienteRepository } from '../src/repositories/inMemoryClienteRepository.ts';
import { InMemoryTabelaPrecoRepository } from '../src/repositories/inMemoryTabelaPrecoRepository.ts';
import { PostgresClienteRepository } from '../src/repositories/postgresClienteRepository.ts';
import { PostgresTabelaPrecoRepository } from '../src/repositories/postgresTabelaPrecoRepository.ts';
import { businessDateSaoPaulo } from '../src/repositories/tabelaPrecoTypes.ts';
import { TabelaPrecoService } from '../src/services/tabelaPrecoService.ts';
import { SEED_IDS } from '../scripts/seedDevIds.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

function dbClient(db: PGlite): DbClient {
  return {
    pool: null,
    query: (text, params) => db.query(text, params as never) as never,
    withTransaction: (fn) => db.transaction((tx) => fn({
      query: (text, params) => tx.query(text, params as never) as never,
    } as DbQueryExecutor)),
    checkConnection: async () => true,
    end: async () => db.close(),
  };
}

async function boot() {
  const pg = new PGlite();
  const migrations = join(__dirname, '../migrations');
  for (const file of readdirSync(migrations).filter((name) => /^\d{3}_.*\.sql$/.test(name)).sort()) {
    await pg.exec(
      readFileSync(join(migrations, file), 'utf8')
        .replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i, ''),
    );
  }
  await pg.exec(readFileSync(join(__dirname, '../scripts/seed-dev-synthetic.sql'), 'utf8'));
  return pg;
}

function service(db: DbClient) {
  const tenant = new InMemoryTenantGuard();
  tenant.link(SEED_IDS.empresaA, SEED_IDS.groupA);
  tenant.link(SEED_IDS.empresaA2, SEED_IDS.groupA);
  tenant.link(SEED_IDS.empresaB, SEED_IDS.groupB);
  const rbac = new InMemoryRbacGuard();
  rbac.link({
    actorId: SEED_IDS.runtimeActorA,
    groupId: SEED_IDS.groupA,
    permissions: {
      Cadastros: {
        tabela_preco: [
          'visualizar', 'criar', 'editar', 'inativar', 'restaurar',
          'vincular-empresa', 'gerenciar-itens', 'definir-padrao',
        ],
        cliente_empresa: ['visualizar', 'editar'],
      },
    },
  });
  return new TabelaPrecoService(
    new PostgresTabelaPrecoRepository(db),
    new PostgresAuditRepository(db),
    tenant,
    rbac,
    new PostgresClienteRepository(db),
  );
}

const ctxA: RequestContext = {
  requestId: 'runtime07b',
  groupId: SEED_IDS.groupA,
  empresaId: SEED_IDS.empresaA,
  actorId: SEED_IDS.runtimeActorA,
  scopeType: 'empresa',
};

test('013 migration + seed 2x + RLS FORCE + nome ATACADO A/A2', async () => {
  const pg = await boot();
  try {
    await pg.exec(readFileSync(join(__dirname, '../scripts/seed-dev-synthetic.sql'), 'utf8'));
    const count = await pg.query<{ total: number }>('SELECT count(*)::int AS total FROM tabelas_preco');
    assert.equal(count.rows[0]?.total, 2);

    const rls = await pg.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(`
      SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relname IN ('tabelas_preco','tabela_preco_empresas','tabela_preco_itens')
      ORDER BY c.relname
    `);
    assert.equal(rls.rows.length, 3);
    for (const row of rls.rows) {
      assert.equal(row.relrowsecurity, true);
      assert.equal(row.relforcerowsecurity, true);
    }

    await pg.query(`
      INSERT INTO tabelas_preco (
        id, group_id, empresa_id, codigo, nome, moeda, vigencia_inicio, ativo
      ) VALUES (
        'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1',
        $1, $2, '000099', 'ATACADO', 'BRL', '2020-01-01', true
      )
    `, [SEED_IDS.groupA, SEED_IDS.empresaA2]);

    await assert.rejects(
      () => pg.query(`
        INSERT INTO tabelas_preco (
          id, group_id, empresa_id, codigo, nome, moeda, vigencia_inicio, ativo
        ) VALUES (
          'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa2',
          $1, $2, '000098', 'ATACADO', 'BRL', '2020-01-01', true
        )
      `, [SEED_IDS.groupA, SEED_IDS.empresaA]),
      /uq_tabelas_preco_origem_nome_ativo|unique/i,
    );

    await pg.exec(`
      CREATE ROLE runtime07b_probe NOLOGIN;
      GRANT SELECT ON tabelas_preco, tabela_preco_empresas, tabela_preco_itens TO runtime07b_probe;
      SET ROLE runtime07b_probe;
    `);
    const denied = await pg.query<{ total: number }>('SELECT count(*)::int AS total FROM tabelas_preco');
    assert.equal(denied.rows[0]?.total, 0);
    await pg.exec(`RESET ROLE`);
  } finally {
    await pg.close();
  }
});

test('criação conjunta reverte cabeçalho e itens se o segundo item falhar', async () => {
  const pg = await boot();
  const svc = service(dbClient(pg));
  try {
    const header = { nome: 'TABELA SINTETICA', vigencia_inicio: '2024-01-01' };
    const item = {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '12.34',
    };

    await assert.rejects(() => svc.create(ctxA, { ...header, itens: [item, item] }), /CONFLICT|unique/i);
    assert.equal((await svc.list(ctxA, { search: header.nome })).meta.total, 0);

    const created = await svc.create(ctxA, { ...header, itens: [item] });
    const saved = await svc.listItens(ctxA, created.id);
    assert.equal(saved.meta.total, 1);
    assert.equal(saved.data[0].produto_id, item.produto_id);
    assert.ok(saved.data[0].produto_descricao);
    assert.ok(saved.data[0].unidade_sigla);
  } finally {
    await pg.close();
  }
});

test('edição conjunta preserva cabeçalho e itens se uma inclusão falhar', async () => {
  const pg = await boot();
  const svc = service(dbClient(pg));
  try {
    const item = {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '12.34',
    };
    const created = await svc.create(ctxA, {
      nome: 'Original', vigencia_inicio: '2024-01-01', itens: [item],
    });
    const [original] = (await svc.listItens(ctxA, created.id)).data;

    await assert.rejects(() => svc.update(ctxA, created.id, {
      nome: 'Editada',
      itens: { inativar: [original.id], criar: [item, item] },
    }), /CONFLICT|unique/i);
    assert.equal((await svc.get(ctxA, created.id)).nome, 'Original');
    assert.deepEqual((await svc.listItens(ctxA, created.id)).data, [original]);

    await svc.update(ctxA, created.id, {
      nome: 'Editada',
      itens: { atualizar: [{ id: original.id, preco: '15.25' }] },
    });
    assert.equal((await svc.get(ctxA, created.id)).nome, 'Editada');
    const [updated] = (await svc.listItens(ctxA, created.id)).data;
    assert.equal(updated.id, original.id);
    assert.equal(Number(updated.preco), 15.25);
  } finally {
    await pg.close();
  }
});

test('CRUD + padrão único + fallback + item produto/unidade + monetário', async () => {
  const pg = await boot();
  const db = dbClient(pg);
  const svc = service(db);
  try {
    const created = await svc.create(ctxA, {
      nome: 'VAREJO A',
      vigencia_inicio: '2024-01-01',
      vigencia_fim: null,
    });
    assert.equal(created.empresa_id, SEED_IDS.empresaA);
    assert.match(created.codigo, /^\d{6}$/);

    const promo = await svc.create(ctxA, {
      nome: 'PROMO A',
      vigencia_inicio: '2024-01-01',
    });
    await svc.setPadrao(ctxA, created.id);
    const swapped = await svc.setPadrao(ctxA, promo.id);
    assert.ok(swapped.empresas.some((e) => e.empresa_id === SEED_IDS.empresaA && e.eh_padrao));

    const list = await svc.listItens(ctxA, SEED_IDS.tabelaPrecoA);
    assert.ok(list.meta.total >= 2);

    await assert.rejects(
      () => svc.createItem(ctxA, SEED_IDS.tabelaPrecoA, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '1.234567',
      }),
      /CONFLICT|unique/i,
    );

    await assert.rejects(
      () => svc.createItem(ctxA, SEED_IDS.tabelaPrecoA, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '-1',
      }),
      /Validation failed|VALIDATION_ERROR|preco/i,
    );

    await assert.rejects(
      () => svc.createItem(ctxA, SEED_IDS.tabelaPrecoA, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '1.1234567',
      }),
      /Validation failed|VALIDATION_ERROR|scale/i,
    );

    const resolved = await svc.resolvePrice(ctxA, {
      clienteEmpresaTabelaId: SEED_IDS.tabelaPrecoA,
      produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeA,
      businessDate: '2024-06-01',
    });
    assert.ok(resolved);
    assert.equal(resolved?.origem_resolucao, 'cliente_empresa');
    const link = await pg.query<{ id: string }>(
      'SELECT id FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3',
      [SEED_IDS.groupA, SEED_IDS.empresaA, SEED_IDS.clientePjA],
    );
    const clienteEmpresaId = link.rows[0]?.id;
    assert.ok(clienteEmpresaId);
    const clientPrice = await svc.resolveClientPrice(ctxA, {
      clienteEmpresaId, produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeA, businessDate: '2024-06-01',
    });
    assert.equal(clientPrice?.tabela_preco_id, SEED_IDS.tabelaPrecoA);
    await assert.rejects(
      () => svc.resolveClientPrice({ ...ctxA, empresaId: SEED_IDS.empresaA2 }, {
        clienteEmpresaId, produtoId: SEED_IDS.produtoA, unidadeMedidaId: SEED_IDS.unidadeA,
      }),
      { code: 'CLIENTE_EMPRESA_NOT_FOUND' },
    );
    await assert.rejects(
      () => svc.resolveClientPrice(ctxA, {
        clienteEmpresaId, produtoId: SEED_IDS.produtoA,
        unidadeMedidaId: SEED_IDS.unidadeA, clienteEmpresaTabelaId: SEED_IDS.tabelaPrecoB,
      }),
      { code: 'VALIDATION_ERROR' },
    );

    const missing = await svc.resolvePrice(ctxA, {
      produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: '00000000-0000-4000-8000-000000000099',
      businessDate: '2024-06-01',
    });
    assert.equal(missing, null);

    await assert.rejects(
      () => svc.create(ctxA, {
        nome: 'X',
        vigencia_inicio: '2024-01-01',
        group_id: SEED_IDS.groupB,
      }),
      /Validation failed|VALIDATION_ERROR/,
    );
  } finally {
    await pg.close();
  }
});

test('cross-group SQL + inativação bloqueada + concorrência código', async () => {
  const pg = await boot();
  try {
    await assert.rejects(
      () => pg.query(`
        INSERT INTO tabela_preco_itens (
          group_id, tabela_preco_id, produto_id, unidade_medida_id, preco
        ) VALUES ($1, $2, $3, $4, 1)
      `, [SEED_IDS.groupA, SEED_IDS.tabelaPrecoA, SEED_IDS.produtoB, SEED_IDS.unidadeA]),
      /TENANT_FK_MISMATCH/,
    );

    await assert.rejects(
      () => pg.query(`
        UPDATE cliente_empresas
        SET tabela_preco_id = $1
        WHERE cliente_id = $2 AND empresa_id = $3
      `, [SEED_IDS.tabelaPrecoB, SEED_IDS.clientePjA, SEED_IDS.empresaA]),
      /TABELA_PRECO_NOT_AUTHORIZED|TENANT/,
    );

    const db = dbClient(pg);
    const svc = service(db);
    await assert.rejects(() => svc.softDelete(ctxA, SEED_IDS.tabelaPrecoA), /TABELA_PRECO_IN_USE|empresa default|referenced/i);

    const codes = await Promise.all([
      pg.query<{ codigo: string }>(`SELECT reserve_entity_codigo($1,'TabelaPreco',6) AS codigo`, [SEED_IDS.groupA]),
      pg.query<{ codigo: string }>(`SELECT reserve_entity_codigo($1,'TabelaPreco',6) AS codigo`, [SEED_IDS.groupA]),
    ]);
    assert.notEqual(codes[0].rows[0]?.codigo, codes[1].rows[0]?.codigo);
  } finally {
    await pg.close();
  }
});

test('RBAC fail-closed sem actor', async () => {
  const pg = await boot();
  const db = dbClient(pg);
  const svc = service(db);
  try {
    await assert.rejects(
      () => svc.list({ ...ctxA, actorId: null }),
      /Permission denied|PERMISSION_DENIED/i,
    );
  } finally {
    await pg.close();
  }
});

test('audit rollback no CREATE de TabelaPreco', async () => {
  const pg = await boot();
  try {
    await pg.exec(`
      CREATE OR REPLACE FUNCTION force_tabela_preco_audit_failure()
      RETURNS TRIGGER AS $$
      BEGIN
        RAISE EXCEPTION 'forced audit failure';
      END;
      $$ LANGUAGE plpgsql;
      CREATE TRIGGER trg_force_tabela_preco_audit_failure
      BEFORE INSERT ON audit_logs
      FOR EACH ROW EXECUTE PROCEDURE force_tabela_preco_audit_failure();
    `);
    const db = dbClient(pg);
    const svc = service(db);
    const before = await pg.query<{ total: number }>('SELECT count(*)::int AS total FROM tabelas_preco');
    await assert.rejects(
      () => svc.create(ctxA, {
        nome: 'AUDIT FAIL',
        vigencia_inicio: '2024-01-01',
      }),
      /forced audit failure/,
    );
    const after = await pg.query<{ total: number }>('SELECT count(*)::int AS total FROM tabelas_preco');
    assert.equal(after.rows[0]?.total, before.rows[0]?.total);
  } finally {
    await pg.close();
  }
});

test('meta ERP-RUNTIME-08B prepara CondicaoPagamento sem ativar frontend HTTP', async () => {
  assert.ok(CLIENTE_FORBIDDEN_FIELDS.includes('tabela_preco_id'));
  const config = loadConfig({
    NODE_ENV: 'test',
    ERP_ENV: 'dev',
    PORT: '3080',
    CORS_ORIGINS: 'http://localhost:5173',
    REQUIRE_DATABASE: 'false',
  });
  const { app } = createApp({
    config,
    db: createDbClient(config),
    useMemory: true,
  });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/meta`);
    assert.equal(response.status, 200);
    const meta = await response.json() as {
      runtime: string;
      tabelaPreco: { frontendHttp: boolean };
      condicaoPagamento: { masterData: boolean; parcelasAtomicas: boolean; frontendHttp: boolean };
      pedido: { backendHttp: boolean; frontendHttp: boolean };
      preparedEntities: string[];
      httpPilotEntities: string[];
      httpEntities: string[];
    };
    assert.equal(meta.runtime, 'ERP-RUNTIME-08B');
    assert.equal(meta.tabelaPreco.frontendHttp, false);
    assert.ok(meta.preparedEntities.includes('TabelaPreco'));
    assert.ok(!meta.httpPilotEntities.includes('TabelaPreco'));
    assert.ok(meta.preparedEntities.includes('CondicaoPagamento'));
    assert.equal(meta.condicaoPagamento.masterData, true);
    assert.equal(meta.condicaoPagamento.parcelasAtomicas, true);
    assert.equal(meta.condicaoPagamento.frontendHttp, false);
    assert.ok(!meta.httpPilotEntities.includes('CondicaoPagamento'));
    assert.ok(!meta.httpEntities.includes('CondicaoPagamento'));
    assert.ok(meta.preparedEntities.includes('Pedido'));
    assert.ok(meta.httpEntities.includes('Pedido'));
    assert.equal(meta.pedido.backendHttp, true);
    assert.equal(meta.pedido.frontendHttp, true);
    assert.ok(!meta.preparedEntities.includes('Orçamento'));
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('unidade não permitida / vigência fora do fallback / zero explícito != missing', async () => {
  const pg = await boot();
  const db = dbClient(pg);
  const svc = service(db);
  try {
    await assert.rejects(
      () => svc.createItem(ctxA, SEED_IDS.tabelaPrecoA, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeB,
        preco: '10',
      }),
      /PRODUTO_UNIDADE_NOT_FOUND|UNIDADE_NOT_ALLOWED|not found|TABELA_PRECO_NOT_FOUND/i,
    );

    const zeroTabela = await svc.create(ctxA, {
      nome: 'ZERO EXPLICITO',
      vigencia_inicio: '2020-01-01',
    });
    await svc.createItem(ctxA, zeroTabela.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '0',
    });
    await svc.setPadrao(ctxA, zeroTabela.id);
    const zeroResolved = await svc.resolvePrice(ctxA, {
      produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeA,
      businessDate: '2024-06-01',
    });
    assert.ok(zeroResolved);
    assert.equal(Number(zeroResolved?.preco), 0);

    const future = await svc.create(ctxA, {
      nome: 'FUTURA',
      vigencia_inicio: '2099-01-01',
    });
    await svc.createItem(ctxA, future.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeUnA,
      preco: '99',
    });
    await svc.setPadrao(ctxA, future.id);
    const futura = await svc.resolvePrice(ctxA, {
      produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeUnA,
      businessDate: '2024-06-01',
    });
    assert.equal(futura, null);
  } finally {
    await pg.close();
  }
});

test('UPDATE cross-tenant SQL bloqueado e linha original intacta', async () => {
  const pg = await boot();
  try {
    const beforeTabela = await pg.query<{
      group_id: string; empresa_id: string; nome: string;
    }>('SELECT group_id, empresa_id, nome FROM tabelas_preco WHERE id=$1', [SEED_IDS.tabelaPrecoA]);
    assert.equal(beforeTabela.rows[0]?.group_id, SEED_IDS.groupA);

    await assert.rejects(
      () => pg.query(
        'UPDATE tabelas_preco SET group_id=$1 WHERE id=$2',
        [SEED_IDS.groupB, SEED_IDS.tabelaPrecoA],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    await assert.rejects(
      () => pg.query(
        'UPDATE tabelas_preco SET empresa_id=$1 WHERE id=$2',
        [SEED_IDS.empresaB, SEED_IDS.tabelaPrecoA],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    const afterTabela = await pg.query<{
      group_id: string; empresa_id: string; nome: string;
    }>('SELECT group_id, empresa_id, nome FROM tabelas_preco WHERE id=$1', [SEED_IDS.tabelaPrecoA]);
    assert.deepEqual(afterTabela.rows[0], beforeTabela.rows[0]);

    const link = await pg.query<{ id: string; group_id: string; empresa_id: string; tabela_preco_id: string }>(`
      SELECT id, group_id, empresa_id, tabela_preco_id
      FROM tabela_preco_empresas
      WHERE tabela_preco_id=$1 AND empresa_id=$2
    `, [SEED_IDS.tabelaPrecoA, SEED_IDS.empresaA]);
    const linkId = link.rows[0]?.id;
    assert.ok(linkId);
    const beforeLink = link.rows[0];

    await assert.rejects(
      () => pg.query('UPDATE tabela_preco_empresas SET group_id=$1 WHERE id=$2', [SEED_IDS.groupB, linkId]),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    await assert.rejects(
      () => pg.query('UPDATE tabela_preco_empresas SET empresa_id=$1 WHERE id=$2', [SEED_IDS.empresaB, linkId]),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    await assert.rejects(
      () => pg.query(
        'UPDATE tabela_preco_empresas SET tabela_preco_id=$1 WHERE id=$2',
        [SEED_IDS.tabelaPrecoB, linkId],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    const afterLink = await pg.query<{
      group_id: string; empresa_id: string; tabela_preco_id: string;
    }>('SELECT group_id, empresa_id, tabela_preco_id FROM tabela_preco_empresas WHERE id=$1', [linkId]);
    assert.equal(afterLink.rows[0]?.group_id, beforeLink?.group_id);
    assert.equal(afterLink.rows[0]?.empresa_id, beforeLink?.empresa_id);
    assert.equal(afterLink.rows[0]?.tabela_preco_id, beforeLink?.tabela_preco_id);

    const beforeItem = await pg.query<{
      group_id: string; produto_id: string; unidade_medida_id: string; tabela_preco_id: string; preco: string;
    }>(`
      SELECT group_id, produto_id, unidade_medida_id, tabela_preco_id, preco::text AS preco
      FROM tabela_preco_itens WHERE id=$1
    `, [SEED_IDS.tabelaPrecoItemAKg]);

    await assert.rejects(
      () => pg.query(
        'UPDATE tabela_preco_itens SET group_id=$1 WHERE id=$2',
        [SEED_IDS.groupB, SEED_IDS.tabelaPrecoItemAKg],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    await assert.rejects(
      () => pg.query(
        'UPDATE tabela_preco_itens SET produto_id=$1 WHERE id=$2',
        [SEED_IDS.produtoB, SEED_IDS.tabelaPrecoItemAKg],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    await assert.rejects(
      () => pg.query(
        'UPDATE tabela_preco_itens SET unidade_medida_id=$1 WHERE id=$2',
        [SEED_IDS.unidadeB, SEED_IDS.tabelaPrecoItemAKg],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    await assert.rejects(
      () => pg.query(
        'UPDATE tabela_preco_itens SET tabela_preco_id=$1 WHERE id=$2',
        [SEED_IDS.tabelaPrecoB, SEED_IDS.tabelaPrecoItemAKg],
      ),
      /TENANT_FK_MISMATCH|foreign key|violates/i,
    );
    const afterItem = await pg.query<{
      group_id: string; produto_id: string; unidade_medida_id: string; tabela_preco_id: string; preco: string;
    }>(`
      SELECT group_id, produto_id, unidade_medida_id, tabela_preco_id, preco::text AS preco
      FROM tabela_preco_itens WHERE id=$1
    `, [SEED_IDS.tabelaPrecoItemAKg]);
    assert.deepEqual(afterItem.rows[0], beforeItem.rows[0]);

    const beforeCe = await pg.query<{ tabela_preco_id: string | null; group_id: string; empresa_id: string }>(`
      SELECT tabela_preco_id, group_id, empresa_id FROM cliente_empresas
      WHERE cliente_id=$1 AND empresa_id=$2
    `, [SEED_IDS.clientePjA, SEED_IDS.empresaA]);

    await assert.rejects(
      () => pg.query(`
        UPDATE cliente_empresas SET tabela_preco_id=$1
        WHERE cliente_id=$2 AND empresa_id=$3
      `, [SEED_IDS.tabelaPrecoB, SEED_IDS.clientePjA, SEED_IDS.empresaA]),
      /TABELA_PRECO_NOT_AUTHORIZED|TENANT/i,
    );
    const afterCe = await pg.query<{ tabela_preco_id: string | null }>(`
      SELECT tabela_preco_id FROM cliente_empresas
      WHERE cliente_id=$1 AND empresa_id=$2
    `, [SEED_IDS.clientePjA, SEED_IDS.empresaA]);
    assert.equal(afterCe.rows[0]?.tabela_preco_id, beforeCe.rows[0]?.tabela_preco_id);
  } finally {
    await pg.close();
  }
});

test('padrão concorrente máximo 1 + item duplicado concorrente', async () => {
  const pg = await boot();
  const db = dbClient(pg);
  const svc = service(db);
  try {
    const t1 = await svc.create(ctxA, { nome: 'PADRAO CONC 1', vigencia_inicio: '2020-01-01' });
    const t2 = await svc.create(ctxA, { nome: 'PADRAO CONC 2', vigencia_inicio: '2020-01-01' });

    // Service deixa exatamente um padrão; unique parcial é a barreira final.
    await svc.setPadrao(ctxA, t1.id);
    await assert.rejects(
      () => pg.query(`
        UPDATE tabela_preco_empresas SET eh_padrao=true
        WHERE tabela_preco_id=$1 AND empresa_id=$2
      `, [t2.id, SEED_IDS.empresaA]),
      /uq_tabela_preco_empresas_padrao_ativo|unique/i,
    );
    const padraoAposConstraint = await pg.query<{ total: number }>(`
      SELECT count(*)::int AS total FROM tabela_preco_empresas
      WHERE empresa_id=$1 AND eh_padrao=true AND ativo=true
    `, [SEED_IDS.empresaA]);
    assert.equal(padraoAposConstraint.rows[0]?.total, 1);

    // Service concorrente (PGlite serializa TX; PostgreSQL real permanece gate obrigatório).
    const concurrent = await Promise.allSettled([
      svc.setPadrao(ctxA, t1.id),
      svc.setPadrao(ctxA, t2.id),
    ]);
    assert.ok(concurrent.some((r) => r.status === 'fulfilled'));
    const rejected = concurrent.filter((r) => r.status === 'rejected');
    for (const r of rejected) {
      assert.match(String((r as PromiseRejectedResult).reason), /CONFLICT|unique|padrao|TABELA_PRECO/i);
    }
    const padraoFinal = await pg.query<{ total: number }>(`
      SELECT count(*)::int AS total
      FROM tabela_preco_empresas
      WHERE empresa_id=$1 AND eh_padrao=true AND ativo=true
    `, [SEED_IDS.empresaA]);
    assert.equal(padraoFinal.rows[0]?.total, 1);

    const itemTabela = await svc.create(ctxA, {
      nome: 'ITEM CONC',
      vigencia_inicio: '2020-01-01',
    });
    const itemAttempts = await Promise.allSettled([
      svc.createItem(ctxA, itemTabela.id, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '1.50',
      }),
      svc.createItem(ctxA, itemTabela.id, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '2.50',
      }),
    ]);
    const itemOk = itemAttempts.filter((r) => r.status === 'fulfilled');
    const itemFail = itemAttempts.filter((r) => r.status === 'rejected');
    assert.equal(itemOk.length, 1);
    assert.equal(itemFail.length, 1);
    assert.match(String((itemFail[0] as PromiseRejectedResult).reason), /CONFLICT|unique|duplicate/i);
    const itemCount = await pg.query<{ total: number; ativos: number }>(`
      SELECT count(*)::int AS total,
             count(*) FILTER (WHERE ativo)::int AS ativos
      FROM tabela_preco_itens
      WHERE tabela_preco_id=$1 AND produto_id=$2 AND unidade_medida_id=$3
    `, [itemTabela.id, SEED_IDS.produtoA, SEED_IDS.unidadeA]);
    assert.equal(itemCount.rows[0]?.total, 1);
    assert.equal(itemCount.rows[0]?.ativos, 1);
  } finally {
    await pg.close();
  }
});

test('audit rollback no UPDATE e setPadrao', async () => {
  const pg = await boot();
  const db = dbClient(pg);
  const svc = service(db);
  try {
    const tabela = await svc.create(ctxA, {
      nome: 'AUDIT UPDATE',
      vigencia_inicio: '2020-01-01',
    });
    const other = await svc.create(ctxA, {
      nome: 'AUDIT PADRAO OTHER',
      vigencia_inicio: '2020-01-01',
    });
    await svc.setPadrao(ctxA, tabela.id);

    await pg.exec(`
      CREATE OR REPLACE FUNCTION force_tabela_preco_audit_failure_upd()
      RETURNS TRIGGER AS $$
      BEGIN
        RAISE EXCEPTION 'forced audit failure update';
      END;
      $$ LANGUAGE plpgsql;
      CREATE TRIGGER trg_force_tabela_preco_audit_failure_upd
      BEFORE INSERT ON audit_logs
      FOR EACH ROW EXECUTE PROCEDURE force_tabela_preco_audit_failure_upd();
    `);

    await assert.rejects(
      () => svc.update(ctxA, tabela.id, { nome: 'NAO DEVE GRAVAR' }),
      /forced audit failure update/,
    );
    const afterUpdate = await pg.query<{ nome: string }>(
      'SELECT nome FROM tabelas_preco WHERE id=$1',
      [tabela.id],
    );
    assert.equal(afterUpdate.rows[0]?.nome, 'AUDIT UPDATE');

    await assert.rejects(
      () => svc.setPadrao(ctxA, other.id),
      /forced audit failure update/,
    );
    const padrao = await pg.query<{ tabela_preco_id: string }>(`
      SELECT tabela_preco_id FROM tabela_preco_empresas
      WHERE empresa_id=$1 AND eh_padrao=true AND ativo=true
    `, [SEED_IDS.empresaA]);
    assert.equal(padrao.rows.length, 1);
    assert.equal(padrao.rows[0]?.tabela_preco_id, tabela.id);
  } finally {
    await pg.close();
  }
});

test('ClienteEmpresa cross-company + produto/unidade + precisão + vigência', async () => {
  const pg = await boot();
  const db = dbClient(pg);
  const svc = service(db);
  try {
    const exclusivaA = await svc.create(ctxA, {
      nome: 'EXCLUSIVA A',
      vigencia_inicio: '2020-01-01',
    });

    await assert.rejects(
      () => pg.query(`
        UPDATE cliente_empresas
        SET tabela_preco_id=$1
        WHERE cliente_id=$2 AND empresa_id=$3
      `, [exclusivaA.id, SEED_IDS.clientePjA, SEED_IDS.empresaA2]),
      /TABELA_PRECO_NOT_AUTHORIZED/,
    );
    const ceA2Antes = await pg.query<{ tabela_preco_id: string | null }>(`
      SELECT tabela_preco_id FROM cliente_empresas
      WHERE cliente_id=$1 AND empresa_id=$2
    `, [SEED_IDS.clientePjA, SEED_IDS.empresaA2]);
    assert.equal(ceA2Antes.rows[0]?.tabela_preco_id, null);

    await svc.linkEmpresa(ctxA, exclusivaA.id, SEED_IDS.empresaA2);
    await pg.query(`
      UPDATE cliente_empresas
      SET tabela_preco_id=$1
      WHERE cliente_id=$2 AND empresa_id=$3
    `, [exclusivaA.id, SEED_IDS.clientePjA, SEED_IDS.empresaA2]);
    const ceA2Depois = await pg.query<{ tabela_preco_id: string | null }>(`
      SELECT tabela_preco_id FROM cliente_empresas
      WHERE cliente_id=$1 AND empresa_id=$2
    `, [SEED_IDS.clientePjA, SEED_IDS.empresaA2]);
    assert.equal(ceA2Depois.rows[0]?.tabela_preco_id, exclusivaA.id);

    await assert.rejects(
      () => pg.query(`
        UPDATE cliente_empresas
        SET tabela_preco_id=$1
        WHERE cliente_id=$2 AND empresa_id=$3
      `, [SEED_IDS.tabelaPrecoB, SEED_IDS.clientePjA, SEED_IDS.empresaA2]),
      /TABELA_PRECO_NOT_AUTHORIZED/,
    );

    // Produto + unidade: principal KG e secundária UN permitidas; outro Grupo bloqueado.
    const precTabela = await svc.create(ctxA, {
      nome: 'PRECISAO UN',
      vigencia_inicio: '2020-01-01',
    });
    const kg = await svc.createItem(ctxA, precTabela.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '1.123456',
    });
    assert.equal(kg.preco, '1.123456');
    const un = await svc.createItem(ctxA, precTabela.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeUnA,
      preco: '3.5',
    });
    assert.ok(un.id);
    await assert.rejects(
      () => svc.createItem(ctxA, precTabela.id, {
        produto_id: SEED_IDS.produtoB,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '1',
      }),
      /PRODUTO_UNIDADE_NOT_FOUND|TABELA_PRECO_NOT_FOUND|not found/i,
    );
    await assert.rejects(
      () => svc.createItem(ctxA, precTabela.id, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '1.1234567',
      }),
      /Validation failed|price_scale|scale/i,
    );
    await assert.rejects(
      () => svc.createItem(ctxA, precTabela.id, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeUnA,
        preco: '-0.01',
      }),
      /Validation failed|preco/i,
    );

    // Vigência: específica expirada não cai em tabela não autorizada.
    const expirada = await svc.create(ctxA, {
      nome: 'EXPIRADA CE',
      vigencia_inicio: '2020-01-01',
      vigencia_fim: '2020-12-31',
    });
    await svc.createItem(ctxA, expirada.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '77',
    });
    await svc.linkEmpresa(ctxA, expirada.id, SEED_IDS.empresaA);
    const vigentePadrao = await svc.create(ctxA, {
      nome: 'VIGENTE PADRAO',
      vigencia_inicio: '2020-01-01',
    });
    await svc.createItem(ctxA, vigentePadrao.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '11',
    });
    await svc.setPadrao(ctxA, vigentePadrao.id);
    const secondaryItem = await svc.createItem(ctxA, vigentePadrao.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeUnA,
      preco: '13',
    });
    const secondaryPriceInput = {
      produtoId: SEED_IDS.produtoA, unidadeMedidaId: SEED_IDS.unidadeUnA, businessDate: '2024-06-01',
    };
    assert.equal((await svc.resolvePrice(ctxA, secondaryPriceInput))?.preco, '13.000000');
    await pg.query("UPDATE produtos SET unidades_secundarias='[]'::jsonb WHERE id=$1", [SEED_IDS.produtoA]);
    assert.equal(await svc.resolvePrice(ctxA, secondaryPriceInput), null);
    await assert.rejects(
      () => svc.updateItem(ctxA, vigentePadrao.id, secondaryItem.id, { preco: '99' }),
      { code: 'UNIDADE_NOT_ALLOWED' },
    );
    const unchangedSecondary = await pg.query<{ preco: string }>(
      'SELECT preco::text AS preco FROM tabela_preco_itens WHERE id=$1', [secondaryItem.id],
    );
    assert.equal(unchangedSecondary.rows[0]?.preco, '13.000000');
    await pg.query("UPDATE produtos SET unidades_secundarias='[\"UN\"]'::jsonb WHERE id=$1", [SEED_IDS.produtoA]);
    assert.equal((await svc.resolvePrice(ctxA, secondaryPriceInput))?.preco, '13.000000');
    assert.equal((await svc.updateItem(ctxA, vigentePadrao.id, secondaryItem.id, { preco: '14' })).preco, '14.000000');

    const fromExpiredSpecific = await svc.resolvePrice(ctxA, {
      clienteEmpresaTabelaId: expirada.id,
      produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeA,
      businessDate: '2024-06-01',
    });
    assert.ok(fromExpiredSpecific);
    assert.equal(fromExpiredSpecific?.origem_resolucao, 'padrao_empresa');
    assert.equal(fromExpiredSpecific?.tabela_preco_id, vigentePadrao.id);
    assert.equal(Number(fromExpiredSpecific?.preco), 11);

    // Tabela não autorizada à Empresa A nunca entra no fallback (mesmo passada como específica).
    const onlyA2 = await svc.create({
      ...ctxA,
      empresaId: SEED_IDS.empresaA2,
    }, {
      nome: 'SOMENTE A2',
      vigencia_inicio: '2020-01-01',
    });
    const ctxA2 = { ...ctxA, empresaId: SEED_IDS.empresaA2 };
    await assert.rejects(
      () => svc.createItem(ctxA2, onlyA2.id, {
        produto_id: SEED_IDS.produtoA,
        unidade_medida_id: SEED_IDS.unidadeA,
        preco: '55',
      }),
      { code: 'PRODUTO_UNIDADE_NOT_FOUND' },
    );
    const beforeShared = await pg.query<{ total: number }>(
      'SELECT count(*)::int AS total FROM tabela_preco_itens WHERE tabela_preco_id=$1', [onlyA2.id],
    );
    assert.equal(beforeShared.rows[0]?.total, 0);
    const unsafe = await svc.resolvePrice(ctxA, {
      clienteEmpresaTabelaId: onlyA2.id,
      produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeA,
      businessDate: '2024-06-01',
    });
    assert.ok(unsafe);
    assert.notEqual(unsafe?.tabela_preco_id, onlyA2.id);
    assert.equal(unsafe?.origem_resolucao, 'padrao_empresa');

    await svc.setPadrao(ctxA2, onlyA2.id);
    const crossCompanyProduct = await svc.resolvePrice(
      ctxA2,
      { produtoId: SEED_IDS.produtoA, unidadeMedidaId: SEED_IDS.unidadeA, businessDate: '2024-06-01' },
    );
    assert.equal(crossCompanyProduct, null);

    // Mestre compartilhado pelo Grupo pode entrar na mesma tabela sem duplicar Produto.
    await pg.query('UPDATE produtos SET empresa_id=NULL WHERE id=$1', [SEED_IDS.produtoA]);
    const sharedItem = await svc.createItem(ctxA2, onlyA2.id, {
      produto_id: SEED_IDS.produtoA,
      unidade_medida_id: SEED_IDS.unidadeA,
      preco: '55',
    });
    const sharedPrice = await svc.resolvePrice(ctxA2, {
      produtoId: SEED_IDS.produtoA, unidadeMedidaId: SEED_IDS.unidadeA, businessDate: '2024-06-01',
    });
    assert.equal(sharedPrice?.tabela_preco_id, onlyA2.id);
    await pg.query('UPDATE produtos SET empresa_id=$1 WHERE id=$2', [SEED_IDS.empresaA, SEED_IDS.produtoA]);
    await assert.rejects(
      () => svc.updateItem(ctxA2, onlyA2.id, sharedItem.id, { preco: '99' }),
      { code: 'PRODUTO_UNIDADE_NOT_FOUND' },
    );
    const unchangedPrice = await pg.query<{ preco: string }>(
      'SELECT preco::text AS preco FROM tabela_preco_itens WHERE id=$1', [sharedItem.id],
    );
    assert.equal(unchangedPrice.rows[0]?.preco, '55.000000');
    await pg.query('UPDATE produtos SET empresa_id=NULL WHERE id=$1', [SEED_IDS.produtoA]);
    const updatedShared = await svc.updateItem(ctxA2, onlyA2.id, sharedItem.id, { preco: '56' });
    assert.equal(updatedShared.preco, '56.000000');
    await svc.softDeleteItem(ctxA2, onlyA2.id, sharedItem.id);
    await pg.query('UPDATE produtos SET empresa_id=$1 WHERE id=$2', [SEED_IDS.empresaA, SEED_IDS.produtoA]);
    await assert.rejects(
      () => svc.restoreItem(ctxA2, onlyA2.id, sharedItem.id),
      { code: 'PRODUTO_UNIDADE_NOT_FOUND' },
    );
    const stillInactive = await pg.query<{ ativo: boolean }>(
      'SELECT ativo FROM tabela_preco_itens WHERE id=$1', [sharedItem.id],
    );
    assert.equal(stillInactive.rows[0]?.ativo, false);
    await pg.query('UPDATE produtos SET empresa_id=NULL WHERE id=$1', [SEED_IDS.produtoA]);
    const restored = await svc.restoreItem(ctxA2, onlyA2.id, sharedItem.id);
    assert.equal(restored.ativo, true);

    for (const invalid of [
      { produtoId: 'invalid', unidadeMedidaId: SEED_IDS.unidadeA },
      { produtoId: SEED_IDS.produtoA, unidadeMedidaId: SEED_IDS.unidadeA, businessDate: '2024-02-30' },
      { produtoId: SEED_IDS.produtoA, unidadeMedidaId: SEED_IDS.unidadeA, empresaId: SEED_IDS.empresaA2 },
    ]) {
      await assert.rejects(
        () => svc.resolvePrice(ctxA, invalid),
        { code: 'VALIDATION_ERROR' },
      );
    }
  } finally {
    await pg.close();
  }
});

function memoryPriceFixture() {
  const repo = new InMemoryTabelaPrecoRepository();
  const audit = new InMemoryAuditRepository();
  const tenant = new InMemoryTenantGuard();
  const rbac = new InMemoryRbacGuard();
  const { groupA, empresaA, runtimeActorA } = SEED_IDS;
  tenant.link(empresaA, groupA);
  rbac.link({ groupId: groupA, actorId: runtimeActorA, permissions: { Cadastros: {
    tabela_preco: ['criar', 'editar', 'gerenciar-itens', 'visualizar'], cliente_empresa: ['visualizar'],
  } } });
  const clientes = new InMemoryClienteRepository();
  const svc = new TabelaPrecoService(repo, audit, tenant, rbac, clientes);
  const scope = { groupId: groupA, empresaId: empresaA };
  return { repo, audit, svc, scope, runtimeActorA, clientes };
}

test('preço em memória normaliza o UUID do produto no item avulso e respeita a empresa', async () => {
  const { repo, audit, svc, scope, runtimeActorA } = memoryPriceFixture();
  const { groupA, empresaA, empresaA2, produtoA, unidadeA } = SEED_IDS;
  repo.hydrateUnidade({ id: unidadeA, group_id: groupA, sigla: 'KG' });
  const setOwner = (empresa_id: string) => repo.hydrateProduto({
    id: produtoA, group_id: groupA, empresa_id, unidade_medida_id: unidadeA,
  });
  const upper = produtoA.toUpperCase();
  assert.notEqual(upper, produtoA);
  for (const [nome, first, repeat] of [['Maiúsculas', upper, produtoA], ['Minúsculas', produtoA, upper]] as const) {
    const { id } = await repo.create(scope, { nome, vigencia_inicio: '2020-01-01', moeda: 'BRL' }, runtimeActorA);
    const create = (produto_id: string) => svc.createItem(ctxA, id, { produto_id, unidade_medida_id: unidadeA, preco: '17' });
    const items = () => repo.listItens({ ...scope, tabelaPrecoId: id, limit: 10, offset: 0 });
    const before = audit.entries.length;
    setOwner(empresaA2);
    await assert.rejects(() => create(first), { statusCode: 404, code: 'PRODUTO_UNIDADE_NOT_FOUND' });
    assert.equal((await items()).total, 0);
    assert.equal(audit.entries.length, before);

    setOwner(empresaA);
    const created = await create(first);
    assert.equal(created.produto_id, produtoA);
    await assert.rejects(() => create(repeat), { statusCode: 409, code: 'CONFLICT' });
    const saved = await items();
    assert.equal(saved.total, 1);
    assert.equal(saved.rows[0]?.id, created.id);
    assert.equal(saved.rows[0]?.produto_id, produtoA);
    assert.equal(audit.entries.length, before + 1);
    const entry = audit.entries[before]!;
    assert.deepEqual([entry.groupId, entry.empresaId, entry.actorId], [groupA, empresaA, runtimeActorA]);
    assert.deepEqual([entry.entity, entry.entityId, entry.action], ['TabelaPrecoItem', created.id, 'create']);
    assert.deepEqual(entry.afterData, {
      id: created.id, tabela_preco_id: id, produto_id: produtoA, unidade_medida_id: unidadeA, preco: '17', ativo: true,
    });
  }
});

test('preço em memória mantém a prioridade em resolvePrice com UUIDs em maiúsculas', async () => {
  const { repo, scope, runtimeActorA } = memoryPriceFixture();
  const { groupA, empresaA2, produtoA, unidadeA } = SEED_IDS;
  repo.hydrateProduto({ id: produtoA, group_id: groupA, empresa_id: null, unidade_medida_id: unidadeA });
  repo.hydrateUnidade({ id: unidadeA, group_id: groupA, sigla: 'KG' });
  const tabela = { vigencia_inicio: '2028-01-01', moeda: 'BRL' as const };
  const padrao = await repo.create(scope, { ...tabela, nome: 'Padrão' }, runtimeActorA);
  await repo.setPadrao(scope, padrao.id, runtimeActorA);
  // O repositório gera UUIDs aleatórios, que podem conter apenas dígitos.
  let specificId = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    specificId = (await repo.create(scope, {
      ...tabela, nome: `Cliente ${attempt}`, vigencia_fim: '2028-02-28',
    }, runtimeActorA)).id;
    if (/[a-f]/.test(specificId)) break;
  }
  const item = { produto_id: produtoA, unidade_medida_id: unidadeA };
  await repo.createItem(scope, padrao.id, { ...item, preco: '100' }, runtimeActorA);
  await repo.createItem(scope, specificId, { ...item, preco: '80' }, runtimeActorA);

  const input = { ...scope, clienteEmpresaTabelaId: specificId, produtoId: produtoA, unidadeMedidaId: unidadeA };
  for (const field of ['clienteEmpresaTabelaId', 'produtoId', 'unidadeMedidaId'] as const) {
    const query = { ...input, [field]: input[field].toUpperCase(), businessDate: '2028-02-28' };
    assert.notEqual(query[field], input[field]);
    const active = await repo.resolvePrice(query);
    assert.equal(active?.tabela_preco_id, specificId, field);
    assert.equal(active?.origem_resolucao, 'cliente_empresa', field);
    assert.equal(active?.preco, '80', field);
    const expired = await repo.resolvePrice({ ...query, businessDate: '2028-02-29' });
    assert.equal(expired?.tabela_preco_id, padrao.id, field);
    assert.equal(expired?.origem_resolucao, 'padrao_empresa', field);
    assert.equal(expired?.preco, '100', field);
    assert.equal(await repo.resolvePrice({ ...query, empresaId: empresaA2 }), null, field);
  }
});

test('preço em memória valida businessDate antes de resolver preços', async () => {
  const { repo, svc, scope, clientes, runtimeActorA } = memoryPriceFixture();
  const { groupA, empresaA, produtoA, unidadeA, clientePjA } = SEED_IDS;
  repo.hydrateProduto({ id: produtoA, group_id: groupA, empresa_id: empresaA, unidade_medida_id: unidadeA });
  repo.hydrateUnidade({ id: unidadeA, group_id: groupA, sigla: 'KG' });
  const { id } = await svc.create(ctxA, { nome: 'Calendário comercial', vigencia_inicio: '2020-01-01' });
  await svc.createItem(ctxA, id, { produto_id: produtoA, unidade_medida_id: unidadeA, preco: '12.34' });
  const { row } = await clientes.createEmpresaLink(scope, clientePjA, empresaA, {
    tabela_preco_id: id, situacao_comercial: 'ATIVO', habilitado_operacao: true, origem: 'ERP',
  }, runtimeActorA);
  const dates: string[] = [];
  const lookup = repo.resolvePrice.bind(repo);
  repo.resolvePrice = async input => {
    dates.push(input.businessDate);
    return lookup(input);
  };
  const item = { produtoId: produtoA, unidadeMedidaId: unidadeA };
  const client = { ...item, clienteEmpresaId: row.id };
  const resolve = [
    (date: { businessDate?: string }) => svc.resolvePrice(ctxA, { ...item, clienteEmpresaTabelaId: id, ...date }),
    (date: { businessDate?: string }) => svc.resolveClientPrice(ctxA, { ...client, ...date }),
    (date: { businessDate?: string }) => svc.resolveSalePrice(ctxA, { ...client, ...date }),
  ];
  for (const query of resolve) {
    dates.length = 0;
    for (const businessDate of ['0000-01-01', '2026-02-29']) {
      await assert.rejects(() => query({ businessDate }), { statusCode: 422, code: 'VALIDATION_ERROR' });
    }
    assert.deepEqual(dates, []);
    assert.equal((await query({ businessDate: '2028-02-29' }))?.preco, '12.34');
    const today = businessDateSaoPaulo();
    assert.equal((await query({}))?.preco, '12.34');
    assert.equal(dates.length, 2);
    assert.equal(dates[0], '2028-02-29');
    assert.ok(dates[1] === today || dates[1] === businessDateSaoPaulo());
  }
});

test('preço em memória respeita NUMERIC(18,6) em item avulso e no corpo da tabela', async () => {
  const { repo, audit, svc, scope } = memoryPriceFixture();
  const { produtoA, unidadeA, groupA, empresaA } = SEED_IDS;
  repo.hydrateProduto({ id: produtoA, group_id: groupA, empresa_id: empresaA, unidade_medida_id: unidadeA });
  repo.hydrateUnidade({ id: unidadeA, group_id: groupA, sigla: 'KG' });
  const tabela = { nome: 'Precisão', vigencia_inicio: '2026-01-01' };
  const item = { produto_id: produtoA, unidade_medida_id: unidadeA };
  const invalid = { statusCode: 422, code: 'VALIDATION_ERROR' };
  const { id } = await svc.create(ctxA, tabela);
  const before = await repo.get(scope, id);
  const excesso = '1000000000000';
  await assert.rejects(() => svc.createItem(ctxA, id, { ...item, preco: excesso }), invalid);
  await assert.rejects(() => svc.create(ctxA, { ...tabela, itens: [{ ...item, preco: 1e12 }] }), invalid);
  await assert.rejects(() => svc.update(ctxA, id, { itens: { criar: [{ ...item, preco: excesso }] } }), invalid);
  assert.equal((await repo.listPage({ ...scope, limit: 10, offset: 0 })).total, 1);
  assert.equal((await repo.listItens({ ...scope, tabelaPrecoId: id, limit: 10, offset: 0 })).total, 0);
  assert.equal(audit.entries.length, 1);

  const max = '999999999999.999999';
  const created = await svc.createItem(ctxA, id, { ...item, preco: max });
  assert.equal(created.preco, max);
  const patch = (preco: number | string) => svc.updateItem(ctxA, id, created.id, { preco });
  await assert.rejects(() => patch(1e12), invalid);
  await assert.rejects(() => svc.update(ctxA, id, {
    nome: 'Recusado', itens: { atualizar: [{ id: created.id, preco: '0001000000000000.00' }] },
  }), invalid);
  assert.deepEqual(await repo.get(scope, id), before);
  assert.equal((await repo.getItem(scope, id, created.id))?.preco, max);
  assert.equal(audit.entries.length, 2);
  assert.equal((await patch(999999999999.99)).preco, '999999999999.99');
  assert.equal((await patch(0)).preco, '0');
  assert.equal((await patch('00000000000001.25')).preco, '00000000000001.25');
});

test('preço em memória rejeita nome vazio após limpeza no POST e PATCH', async () => {
  const { repo, audit, svc, scope } = memoryPriceFixture();
  const create = (nome: string) => svc.create(ctxA, { nome, vigencia_inicio: '2026-01-01' });
  const invalid = { statusCode: 422, code: 'VALIDATION_ERROR' };
  const empty = ['<>', '< >'];
  for (const nome of empty) await assert.rejects(() => create(nome), invalid);
  assert.equal((await repo.listPage({ ...scope, limit: 10, offset: 0 })).total, 0);
  assert.equal(audit.entries.length, 0);

  const created = await create('<Atacado>');
  assert.equal(created.codigo, '000001');
  assert.equal(created.nome, 'Atacado');
  const original = await repo.get(scope, created.id);
  for (const nome of empty) await assert.rejects(() => svc.update(ctxA, created.id, { nome }), invalid);
  assert.deepEqual(await repo.get(scope, created.id), original);
  assert.equal(audit.entries.length, 1);
  const updated = await svc.update(ctxA, created.id, { descricao: 'Nova descrição' });
  assert.equal(updated.nome, 'Atacado');
  assert.equal(updated.descricao, 'Nova descrição');
});

test('preço em memória preserva código explícito, avança a sequência e rejeita repetição sem gravar ou auditar', async () => {
  const { repo, audit, svc, scope } = memoryPriceFixture();
  const create = (nome: string, codigo?: string) => svc.create(ctxA, { nome, codigo, vigencia_inicio: '2026-01-01' });
  const explicit = await create('Preço explícito', '000042');
  const automatic = await create('Preço automático');
  assert.deepEqual([explicit.codigo, automatic.codigo], ['000042', '000043']);

  await assert.rejects(() => create('Outro nome', '000042'), { statusCode: 409, code: 'CONFLICT' });
  for (const codigo of ['ABC123', '<>', '00<0042']) {
    await assert.rejects(() => create('Inválido', codigo), { statusCode: 422, code: 'VALIDATION_ERROR' });
  }
  const saved = await repo.listPage({ ...scope, orderBy: 'codigo', orderDir: 'asc', limit: 10, offset: 0 });
  assert.equal(saved.total, 2);
  assert.deepEqual(saved.rows.map(row => [row.id, row.codigo, row.nome]), [
    [explicit.id, '000042', 'Preço explícito'], [automatic.id, '000043', 'Preço automático'],
  ]);
  assert.deepEqual(audit.entries.map(entry => [entry.entity, entry.entityId, entry.action]), [
    ['TabelaPreco', explicit.id, 'create'], ['TabelaPreco', automatic.id, 'create'],
  ]);
});

test('preço em memória reserva o código por grupo inclusive após inativar e não reduz a sequência', async () => {
  const { repo, scope } = memoryPriceFixture();
  const { empresaA2, groupB, empresaB } = SEED_IDS;
  const data = { nome: 'Tabela', moeda: 'BRL', vigencia_inicio: '2026-01-01', codigo: '000042' } as const;
  const row = await repo.create(scope, data, null);
  await repo.softDelete(scope, row.id, null);
  const sibling = { ...scope, empresaId: empresaA2 };
  await assert.rejects(() => repo.create(sibling, data, null), /duplicate key/);
  assert.equal((await repo.create({ groupId: groupB, empresaId: empresaB }, data, null)).codigo, '000042');
  await repo.create(scope, { ...data, codigo: '000003' }, null);
  const auto = await repo.create(sibling, { ...data, codigo: null, codigo_tabela_legado: '900001' }, null);
  assert.equal(auto.codigo, '000043');
  assert.equal(auto.codigo_tabela_legado, '900001');
});

test('preço em memória valida a origem no POST antes de reservar código, gravar ou auditar', async () => {
  const { repo, audit, svc, scope } = memoryPriceFixture();
  const tabela = { nome: 'Origem sintética', vigencia_inicio: '2026-01-01' };
  for (const origem of ['   ', 'INVALIDA']) {
    await assert.rejects(() => svc.create(ctxA, { ...tabela, origem }), { statusCode: 422, code: 'VALIDATION_ERROR' });
    assert.equal((await repo.listPage({ ...scope, limit: 10, offset: 0 })).total, 0);
    assert.equal(audit.entries.length, 0);
  }

  const created = await svc.create(ctxA, tabela);
  assert.equal(created.codigo, '000001');
  assert.equal(created.origem, 'ERP');
  const origens = ['ERP', 'MIGRACAO', 'SITE_CPA', 'B2B', 'PORTAL', 'CHATBOT', 'WHATSAPP', 'MARKETPLACE', 'APP', 'API'];
  for (const origem of origens) {
    const row = await svc.create(ctxA, { ...tabela, nome: `Origem ${origem}`, origem: ` ${origem} ` });
    assert.equal(row.origem, origem);
    assert.equal((await repo.get(scope, row.id))?.origem, origem);
  }
});

async function sharedPriceRestoreFixture() {
  const { repo, audit, clientes, scope, runtimeActorA } = memoryPriceFixture();
  const { groupA, empresaA, empresaA2 } = SEED_IDS;
  const tenant = new InMemoryTenantGuard();
  tenant.link(empresaA, groupA);
  tenant.link(empresaA2, groupA);
  const rbac = new InMemoryRbacGuard();
  rbac.link({ groupId: groupA, actorId: runtimeActorA, permissions: { Cadastros: {
    tabela_preco: ['restaurar', 'vincular-empresa', 'inativar'],
  } } });
  const svc = new TabelaPrecoService(repo, audit, tenant, rbac, clientes);
  const owner = { ...scope, empresaId: empresaA2 };
  const ctxA2 = { ...ctxA, empresaId: empresaA2 };
  const { id } = await repo.create(owner, { nome: 'Compartilhada', vigencia_inicio: '2026-01-01', moeda: 'BRL' }, runtimeActorA);
  await repo.linkEmpresa(owner, id, empresaA, runtimeActorA);
  const snapshot = async () => ({
    tabela: await repo.get(owner, id),
    entries: structuredClone(audit.entries),
  });
  const expectDenied = () => assert.rejects(() => svc.restore(ctxA, id), {
    statusCode: 404, code: 'TABELA_PRECO_NOT_FOUND',
  });
  return { repo, svc, scope, owner, ctxA2, id, snapshot, expectDenied };
}

test('preço em memória nega restauração se a proprietária desvincula a solicitante e inativa antes da transação', async () => {
  const { repo, svc, scope, ctxA2, id, snapshot, expectDenied } = await sharedPriceRestoreFixture();
  const transaction = repo.withTransaction.bind(repo);
  repo.restore = async () => assert.fail('A releitura sem vínculo deve barrar a restauração antes da escrita');
  let interrupted: Awaited<ReturnType<typeof snapshot>> | undefined;
  repo.withTransaction = async (run) => {
    repo.withTransaction = transaction;
    await svc.unlinkEmpresa(ctxA2, id, scope.empresaId);
    await svc.softDelete(ctxA2, id);
    interrupted = await snapshot();
    return transaction(run);
  };

  await expectDenied();
  assert.ok(interrupted);
  assert.equal(interrupted.tabela?.ativo, false);
  assert.equal(await repo.get(scope, id), null);
  assert.deepEqual(interrupted.entries.map(e => [e.entity, e.action]), [
    ['TabelaPrecoEmpresa', 'inactivate'], ['TabelaPreco', 'inactivate'],
  ]);
  assert.deepEqual(await snapshot(), interrupted);
});

test('preço em memória revalida o vínculo na escrita da restauração após a leitura da tabela inativa', async () => {
  const { repo, svc, scope, owner, ctxA2, id, snapshot, expectDenied } = await sharedPriceRestoreFixture();
  await svc.softDelete(ctxA2, id);
  const restore = repo.restore.bind(repo);
  let interrupted: Awaited<ReturnType<typeof snapshot>> | undefined;
  repo.restore = async (...args) => {
    // Entre leitura e escrita a proprietária abre, desvincula e inativa novamente.
    assert.equal((await restore(owner, id, ctxA2.actorId))?.ativo, true);
    assert.ok(await repo.unlinkEmpresa(owner, id, scope.empresaId, ctxA2.actorId));
    assert.equal((await repo.softDelete(owner, id, ctxA2.actorId))?.ativo, false);
    interrupted = await snapshot();
    return restore(...args);
  };

  await expectDenied();
  assert.ok(interrupted);
  assert.equal(interrupted.tabela?.ativo, false);
  assert.equal(await repo.get(scope, id), null);
  assert.deepEqual(interrupted.entries.map(e => e.action), ['inactivate']);
  assert.deepEqual(await snapshot(), interrupted);
});

test('preço em memória restaura por vínculo ativo uma só vez e preserva a auditoria no reenvio', async () => {
  const { svc, scope, ctxA2, id, snapshot, expectDenied } = await sharedPriceRestoreFixture();
  await svc.softDelete(ctxA2, id);
  const before = await snapshot();
  const restored = await svc.restore(ctxA, id);
  assert.equal(restored.ativo, true);
  assert.deepEqual(restored.empresas.map(e => e.empresa_id), [scope.empresaId]);
  const saved = await snapshot();
  assert.ok(saved.tabela);
  assert.equal(saved.tabela.ativo, true);
  assert.deepEqual(saved.tabela.empresas, before.tabela?.empresas);
  assert.deepEqual(saved.entries.map(e => e.action), ['inactivate', 'restore']);
  const entry = saved.entries[1]!;
  assert.deepEqual([entry.groupId, entry.empresaId, entry.actorId], [scope.groupId, scope.empresaId, ctxA.actorId]);
  assert.deepEqual([entry.entity, entry.entityId], ['TabelaPreco', id]);
  const { group_id, empresa_id, codigo, nome, moeda, vigencia_inicio, vigencia_fim } = saved.tabela;
  const fields = { id, group_id, empresa_id, codigo, nome, moeda, vigencia_inicio, vigencia_fim };
  assert.deepEqual(entry.beforeData, { ...fields, ativo: false });
  assert.deepEqual(entry.afterData, { ...fields, ativo: true });

  await expectDenied();
  assert.deepEqual(await snapshot(), saved);
});

test('preço em memória rejeita datas inexistentes no POST e PATCH sem gravar nem auditar', async () => {
  const { repo, audit, svc, scope } = memoryPriceFixture();
  const create = (dates: object) => svc.create(ctxA, { nome: 'Calendário', ...dates });
  const invalid = { statusCode: 422, code: 'VALIDATION_ERROR' };
  const cases = [
    { vigencia_inicio: '2026-02-29' },
    { vigencia_inicio: '2026-01-01', vigencia_fim: '2026-04-31' },
    { vigencia_inicio: '0000-01-01' },
  ];
  for (const dates of cases) await assert.rejects(() => create(dates), invalid);
  assert.equal((await repo.listPage({ ...scope, limit: 10, offset: 0 })).total, 0);
  assert.equal(audit.entries.length, 0);

  const inicio = '2028-02-29';
  const created = await create({ vigencia_inicio: inicio, vigencia_fim: null });
  const original = await repo.get(scope, created.id);
  assert.ok(original);
  assert.deepEqual([original.vigencia_inicio, original.vigencia_fim], [inicio, null]);
  for (const dates of cases) await assert.rejects(() => svc.update(ctxA, created.id, dates), invalid);
  assert.deepEqual(await repo.get(scope, created.id), original);
  assert.equal(audit.entries.length, 1);
});

test('preço em memória valida a vigência resultante do PATCH parcial antes de gravar', async () => {
  const { repo, audit, svc, scope, runtimeActorA } = memoryPriceFixture();
  const inicio = '2026-12-15';
  const original = await repo.create(scope, { nome: 'Vigência', vigencia_inicio: inicio }, runtimeActorA);
  const patch = (data: object) => svc.update(ctxA, original.id, data);
  const invalid = { statusCode: 422, code: 'VALIDATION_ERROR' };
  await assert.rejects(() => patch({ vigencia_fim: '2026-12-14' }), invalid);
  assert.deepEqual(await repo.get(scope, original.id), original);
  assert.equal(audit.entries.length, 0);

  const closed = await patch({ vigencia_fim: inicio });
  assert.equal(closed.vigencia_fim, inicio);
  await assert.rejects(() => patch({ vigencia_inicio: '2026-12-16' }), invalid);
  assert.equal(audit.entries.length, 1);
  const open = await patch({ vigencia_fim: null });
  assert.deepEqual([open.vigencia_inicio, open.vigencia_fim], [inicio, null]);
  assert.equal(audit.entries.length, 2);
});

test('preço em memória respeita Produto específico ou compartilhado', async () => {
  const repo = new InMemoryTabelaPrecoRepository();
  const tabela = await repo.create(
    { groupId: SEED_IDS.groupA, empresaId: SEED_IDS.empresaA2 },
    { nome: 'PRECO EMPRESA A2', vigencia_inicio: '2024-01-01' },
    SEED_IDS.runtimeActorA,
  );
  await repo.createItem(
    { groupId: SEED_IDS.groupA, empresaId: SEED_IDS.empresaA2 },
    tabela.id,
    { produto_id: SEED_IDS.produtoA, unidade_medida_id: SEED_IDS.unidadeA, preco: '12.34' },
    SEED_IDS.runtimeActorA,
  );
  repo.hydrateUnidade({ id: SEED_IDS.unidadeA, group_id: SEED_IDS.groupA, sigla: 'KG' });
  const input = {
    groupId: SEED_IDS.groupA, empresaId: SEED_IDS.empresaA2,
    clienteEmpresaTabelaId: tabela.id, produtoId: SEED_IDS.produtoA,
    unidadeMedidaId: SEED_IDS.unidadeA, businessDate: '2024-06-01',
  };
  repo.hydrateProduto({ id: SEED_IDS.produtoA, group_id: SEED_IDS.groupA, empresa_id: SEED_IDS.empresaA });
  assert.equal(await repo.getProdutoUnidadeContext(
    SEED_IDS.groupA, SEED_IDS.empresaA2, SEED_IDS.produtoA, SEED_IDS.unidadeA,
  ), null);
  assert.equal(await repo.resolvePrice(input), null);
  repo.hydrateProduto({ id: SEED_IDS.produtoA, group_id: SEED_IDS.groupA, empresa_id: null, unidade_medida_id: SEED_IDS.unidadeA });
  assert.ok(await repo.getProdutoUnidadeContext(
    SEED_IDS.groupA, SEED_IDS.empresaA2, SEED_IDS.produtoA, SEED_IDS.unidadeA,
  ));
  assert.equal((await repo.resolvePrice(input))?.preco, '12.34');
  repo.hydrateProduto({ id: SEED_IDS.produtoA, group_id: SEED_IDS.groupA, empresa_id: null, unidade_medida_id: SEED_IDS.unidadeUnA });
  assert.equal(await repo.resolvePrice(input), null);
  repo.hydrateProduto({ id: SEED_IDS.produtoA, group_id: SEED_IDS.groupA, empresa_id: null, unidade_medida_id: SEED_IDS.unidadeA });
  assert.equal((await repo.resolvePrice(input))?.preco, '12.34');
});

test('HTTP preco-cliente usa vinculo tenant e rejeita escolha de tabela', async () => {
  const pg = await boot();
  const tenant = new InMemoryTenantGuard();
  tenant.link(SEED_IDS.empresaA, SEED_IDS.groupA);
  tenant.link(SEED_IDS.empresaA2, SEED_IDS.groupA);
  const rbac = new InMemoryRbacGuard();
  rbac.link({
    actorId: SEED_IDS.runtimeActorA, groupId: SEED_IDS.groupA,
    permissions: { Cadastros: { tabela_preco: ['visualizar'], cliente_empresa: ['visualizar'] } },
  });
  const config = loadConfig({
    NODE_ENV: 'test', ERP_ENV: 'dev', PORT: '3080',
    CORS_ORIGINS: 'http://localhost:5173', REQUIRE_DATABASE: 'false',
    DATABASE_URL: 'postgres://synthetic@localhost:5432/erp_test',
  });
  const { app } = createApp({ config, db: dbClient(pg), useMemory: false, tenantGuard: tenant, rbacGuard: rbac });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    const link = await pg.query<{ id: string }>(
      'SELECT id FROM cliente_empresas WHERE group_id=$1 AND empresa_id=$2 AND cliente_id=$3',
      [SEED_IDS.groupA, SEED_IDS.empresaA, SEED_IDS.clientePjA],
    );
    const params = new URLSearchParams({
      clienteEmpresaId: link.rows[0]!.id, produtoId: SEED_IDS.produtoA,
      unidadeMedidaId: SEED_IDS.unidadeA, businessDate: '2024-06-01',
    });
    const url = `http://127.0.0.1:${port}/api/v1/tabelas-preco/preco-cliente`;
    const headers = {
      'x-group-id': SEED_IDS.groupA, 'x-empresa-id': SEED_IDS.empresaA,
      'x-actor-id': SEED_IDS.runtimeActorA,
    };
    const valid = await fetch(`${url}?${params}`, { headers });
    assert.equal(valid.status, 200);
    assert.equal((await valid.json() as { data: { tabela_preco_id: string } }).data.tabela_preco_id, SEED_IDS.tabelaPrecoA);
    const injected = await fetch(`${url}?${params}&clienteEmpresaTabelaId=${SEED_IDS.tabelaPrecoB}`, { headers });
    assert.equal(injected.status, 422);
    const otherEmpresa = await fetch(`${url}?${params}`, {
      headers: { ...headers, 'x-empresa-id': SEED_IDS.empresaA2 },
    });
    assert.equal(otherEmpresa.status, 404);
    const anonymous = await fetch(`${url}?${params}`, {
      headers: { 'x-group-id': SEED_IDS.groupA, 'x-empresa-id': SEED_IDS.empresaA },
    });
    assert.equal(anonymous.status, 403);
    const deniedRbac = new InMemoryRbacGuard();
    deniedRbac.link({
      actorId: SEED_IDS.runtimeActorA, groupId: SEED_IDS.groupA,
      permissions: { Cadastros: { tabela_preco: ['visualizar'] } },
    });
    const deniedApp = createApp({ config, db: dbClient(pg), useMemory: false, tenantGuard: tenant, rbacGuard: deniedRbac }).app;
    const deniedServer = deniedApp.listen(0, '127.0.0.1');
    try {
      await new Promise<void>((resolve) => deniedServer.once('listening', resolve));
      const deniedAddress = deniedServer.address();
      const deniedPort = typeof deniedAddress === 'object' && deniedAddress ? deniedAddress.port : 0;
      const denied = await fetch(`http://127.0.0.1:${deniedPort}/api/v1/tabelas-preco/preco-cliente?${params}`, { headers });
      assert.equal(denied.status, 403);
    } finally {
      await new Promise<void>((resolve) => deniedServer.close(() => resolve()));
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await pg.close();
  }
});

test('HTTP releitura oficial preserva código 001 e edição conjunta após reiniciar a aplicação', async () => {
  const pg = await boot();
  const tenant = new InMemoryTenantGuard();
  tenant.link(SEED_IDS.empresaA, SEED_IDS.groupA);
  tenant.link(SEED_IDS.empresaA2, SEED_IDS.groupA);
  const rbac = new InMemoryRbacGuard();
  rbac.link({
    actorId: SEED_IDS.runtimeActorA,
    groupId: SEED_IDS.groupA,
    permissions: { Cadastros: { tabela_preco: ['visualizar', 'criar', 'editar', 'gerenciar-itens'] } },
  });
  const config = loadConfig({
    NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'false',
    DATABASE_URL: 'postgres://synthetic@localhost:5432/erp_test',
  });
  const headers = {
    'content-type': 'application/json',
    'x-group-id': SEED_IDS.groupA,
    'x-empresa-id': SEED_IDS.empresaA,
    'x-actor-id': SEED_IDS.runtimeActorA,
  };
  async function withApi<T>(run: (url: string) => Promise<T>): Promise<T> {
    const { app } = createApp({ config, db: dbClient(pg), useMemory: false, tenantGuard: tenant, rbacGuard: rbac });
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise<void>(resolve => server.once('listening', resolve));
      const address = server.address();
      assert.ok(address && typeof address !== 'string');
      return await run(`http://127.0.0.1:${address.port}/api/v1/tabelas-preco`);
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  }
  try {
    const saved = await withApi(async url => {
      const item = {
        produto_id: SEED_IDS.produtoA, unidade_medida_id: SEED_IDS.unidadeA, preco: '12.34',
      };
      const created = await fetch(url, {
        method: 'POST', headers,
        body: JSON.stringify({ nome: 'Original sintética', codigo_tabela_legado: '001', vigencia_inicio: '2024-01-01', itens: [item] }),
      });
      assert.equal(created.status, 201, await created.clone().text());
      const { data: tabela } = await created.json() as { data: { id: string } };
      const path = `${url}/${tabela.id}`;
      const before = await fetch(`${path}/itens`, { headers });
      assert.equal(before.status, 200);
      const { data: [original] } = await before.json() as { data: Array<{ id: string }> };
      const patched = await fetch(path, {
        method: 'PATCH', headers,
        body: JSON.stringify({ nome: 'Editada sintética', itens: { atualizar: [{ id: original.id, preco: '21.500001' }] } }),
      });
      assert.equal(patched.status, 200, await patched.clone().text());
      return { tabelaId: tabela.id, itemId: original.id };
    });

    await withApi(async url => {
      const path = `${url}/${saved.tabelaId}`;
      const detail = await fetch(path, { headers });
      assert.equal(detail.status, 200);
      const { data: tabela } = await detail.json() as { data: { codigo: string; codigo_tabela_legado: string; nome: string } };
      assert.match(tabela.codigo, /^\d{6}$/);
      assert.equal(tabela.codigo_tabela_legado, '001');
      const list = await fetch(`${url}?search=001`, { headers });
      assert.equal(list.status, 200);
      const { data: found } = await list.json() as { data: Array<{ id: string; codigo_tabela_legado: string }> };
      assert.equal(found.find(row => row.id === saved.tabelaId)?.codigo_tabela_legado, '001');
      assert.equal(tabela.nome, 'Editada sintética');
      const items = await fetch(`${path}/itens`, { headers });
      assert.equal(items.status, 200);
      const { data } = await items.json() as { data: Array<{ id: string; preco: string }> };
      assert.equal(data.length, 1);
      assert.equal(data[0]!.id, saved.itemId);
      assert.equal(data[0]!.preco, '21.500001');
      const otherCompany = await fetch(path, { headers: { ...headers, 'x-empresa-id': SEED_IDS.empresaA2 } });
      assert.equal(otherCompany.status, 404);
    });
  } finally {
    await pg.close();
  }
});
