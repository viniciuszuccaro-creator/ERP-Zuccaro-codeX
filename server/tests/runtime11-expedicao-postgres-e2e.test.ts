import {entregaCreateSchema} from '../src/repositories/expedicaoTypes.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createDbClient } from '../src/db/client.ts';
import { loadConfig } from '../src/config/env.ts';
import { PostgresExpedicaoRepository } from '../src/repositories/postgresExpedicaoRepository.ts';
import { SEED_IDS } from '../scripts/seedDevIds.ts';

const enabled = Boolean(process.env.DATABASE_URL);
const scope = { groupId: SEED_IDS.groupA, empresaId: SEED_IDS.empresaA };
const other = { groupId: SEED_IDS.groupA, empresaId: SEED_IDS.empresaA2 };

async function cleanup(db: ReturnType<typeof createDbClient>, entregaIds: string[], romaneioIds: string[]) {
  if (!entregaIds.length && !romaneioIds.length) return;
  await db.withTransaction(async (tx) => {
    if (romaneioIds.length) {
      await tx.query('DELETE FROM romaneio_entregas WHERE romaneio_id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [romaneioIds, scope.groupId, scope.empresaId]);
      await tx.query('UPDATE entregas SET romaneio_id=NULL WHERE romaneio_id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [romaneioIds, scope.groupId, scope.empresaId]);
      await tx.query('DELETE FROM romaneios WHERE id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [romaneioIds, scope.groupId, scope.empresaId]);
    }
    if (entregaIds.length) {
      await tx.query('DELETE FROM separacoes WHERE entrega_id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [entregaIds, scope.groupId, scope.empresaId]);
      await tx.query('DELETE FROM entrega_historico WHERE entrega_id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [entregaIds, scope.groupId, scope.empresaId]);
      await tx.query('DELETE FROM entrega_itens WHERE entrega_id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [entregaIds, scope.groupId, scope.empresaId]);
      await tx.query('DELETE FROM entregas WHERE id = ANY($1::uuid[]) AND group_id=$2 AND empresa_id=$3', [entregaIds, scope.groupId, scope.empresaId]);
    }
  });
}

test('R11 PostgreSQL: migration 036 presente e Entrega/Romaneio tenant-scoped', { skip: !enabled && 'DATABASE_URL not available' }, async () => {
  const db = createDbClient(loadConfig({
    NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL,
  }));
  const repo = new PostgresExpedicaoRepository(db);
  const entregaIds: string[] = [];
  const romaneioIds: string[] = [];
  try {
    const migrations = await db.query<{ id: string }>('SELECT id FROM schema_migrations ORDER BY id');
    const ids = migrations.rows.map((r) => r.id);
    assert.ok(ids.includes('036_expedicao_entregas_romaneios.sql'),'migration 036 required for R11 persistence proof');

    const created = await repo.createEntrega(scope, {
      cliente_nome: 'R11 Syn',
      cidade: 'Campinas',
      itens: [{ descricao: 'Item R11', unidade_sigla: 'UN', quantidade_pedida: '2.000000' }],
      idempotency_key: `r11-${Date.now()}`,
    }, SEED_IDS.runtimeActorA);
    entregaIds.push(created.id);
    assert.match(created.numero, /^\d{8}$/);
    assert.equal(await repo.getEntrega(other, created.id), null);
    const exact=await repo.createEntrega(scope,entregaCreateSchema.parse({cliente_nome:'Precision synthetic',itens:[
      {descricao:'Integer',unidade_sigla:'UN',quantidade_pedida:'999999999998.000001'},
      {descricao:'Fraction',unidade_sigla:'UN',quantidade_pedida:'0.000002'}]}),SEED_IDS.runtimeActorA);
    entregaIds.push(exact.id);assert.equal(exact.quantidade_total,'999999999998.000003');
    const exactItems = (await repo.getEntrega(scope, exact.id))?.itens;
    assert.deepEqual(exactItems?.map(item => item.quantidade_pedida).sort(), ['0.000002', '999999999998.000001']);
    assert.equal(await repo.getEntrega(other,exact.id),null);
    const unchanged=await repo.getEntrega(scope,exact.id);
    await assert.rejects(repo.withTransaction(async tx=>{
      await repo.updateEntregaRow(scope,exact.id,{entrega_parcial:{quantidade_entregue_decimal:'999999999998.000002'}},SEED_IDS.runtimeActorA,tx);
      throw Error('synthetic quantity rollback');
    }),/synthetic quantity rollback/);
    assert.deepEqual(await repo.getEntrega(scope,exact.id),unchanged);


    await repo.changeEntregaStatus(scope, created.id, 'PRONTO_EXPEDIR', SEED_IDS.runtimeActorA, 'prep');
    const rom = await repo.createRomaneio(scope, {
      confirmed: true,
      motorista_nome: 'Mot R11',
      veiculo: 'Veic',
      placa: 'R11A111',
      checklist_saida: { documentos_ok: true, veiculo_ok: true, carga_conferida: true, combustivel_ok: true },
      entregas_ids: [created.id],
      despachar: false,
      entregas_key: created.id,
    }, SEED_IDS.runtimeActorA);
    romaneioIds.push(rom.id);
    assert.match(rom.numero, /^\d{8}$/);
    assert.equal(rom.entregas_ids.length, 1);
  } finally {
    let error: unknown;
    try { await cleanup(db, entregaIds, romaneioIds); } catch (cause) { error = cause; }
    finally { await db.end(); }
    if (error) throw error;
  }
});

test('R11 PostgreSQL: resumo por Empresa no dia de 23 horas em São Paulo, sem itens', { skip: !enabled }, async () => {
  const db = createDbClient(loadConfig({
    NODE_ENV: 'test', ERP_ENV: 'dev', REQUIRE_DATABASE: 'true', DATABASE_URL: process.env.DATABASE_URL,
  }));
  const repo = new PostgresExpedicaoRepository(db);
  try {
    await assert.rejects(db.withTransaction(async (tx) => {
      await tx.query("SET LOCAL TIME ZONE 'Asia/Tokyo'");
      await tx.query(`INSERT INTO entregas (group_id, empresa_id, numero, data_entrega_solicitada, status, ativo) VALUES
        ($1,$2,'89800001','2018-11-04T02:59:59.999999Z','AGUARDANDO_SEPARACAO',true),
        ($1,$2,'89800002','2018-11-04T03:00:00Z','AGUARDANDO_SEPARACAO',true),
        ($1,$2,'89800003','2018-11-05T01:59:59.999999Z','CANCELADA',false),
        ($1,$2,'89800004','2018-11-05T02:00:00Z','AGUARDANDO_SEPARACAO',true),
        ($1,$3,'89800005','2018-11-04T03:00:00Z','AGUARDANDO_SEPARACAO',true)`,
      [scope.groupId, scope.empresaId, other.empresaId]);
      assert.equal(await repo.contarEntregasSolicitadas(scope, '2018-11-04', tx), 2);
      assert.equal(await repo.contarEntregasSolicitadas(other, '2018-11-04', tx), 1);
      throw new Error('ROLLBACK_SUMMARY');
    }), /ROLLBACK_SUMMARY/);
  } finally { await db.end(); }
});
