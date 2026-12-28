import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { loadCanonicalRehearsalSources } from './helpers/hmlCanonicalSourceRehearsal.js';
import './helpers/hmlCanonicalCommercialRehearsal.js';
import { validateHmlConfig, readHmlConfig, hmlAuthFetch, hmlAccessReviewFetch, preflightHml, reviewHmlClienteContracts } from '../scripts/vps/hml-bootstrap.mjs';

const simpleRelationCases = [
  { table: 'unidades_medida', nextMarker: '-- grupos_produto', nameColumn: 'nome_completo', sigla: true,
    defaults: { tipo_grandeza: 'Unidade', permite_conversao: true, usa_em_estoque: true, usa_em_compras: true, usa_em_vendas: true }, numericDefault: ['fator_conversao_para_base', 1],
    columns: ['id','group_id','empresa_id','sigla','nome_completo','tipo_grandeza','unidade_base_conversao','fator_conversao_para_base','permite_conversao','usa_em_estoque','usa_em_compras','usa_em_vendas','ativo','created_at','updated_at','codigo','codigo_origem'] },
  { table: 'grupos_produto', nextMarker: '-- setores_atividade', nameColumn: 'nome_grupo', sigla: false,
    defaults: { natureza: 'Revenda' }, numericDefault: ['margem_sugerida', 0],
    columns: ['id','group_id','empresa_id','nome_grupo','codigo','natureza','ncm_padrao','margem_sugerida','icone','cor','observacoes','ativo','created_at','updated_at','codigo_origem'] },
  { table: 'setores_atividade', nextMarker: null, nameColumn: 'nome', sigla: false, uniqueName: true,
    defaults: { tipo_operacao: 'Revenda' },
    columns: ['id','group_id','empresa_id','nome','descricao','tipo_operacao','icone','cor','ativo','created_at','updated_at','codigo','codigo_origem'] },
];

for (const cfg of simpleRelationCases) {
  test(`${cfg.table}: clausulas canonicas e dependencias funcionam somente no ensaio memoria`, async t => {
    const require = createRequire(new URL('../server/package.json', import.meta.url));
    const { PGlite } = require('@electric-sql/pglite');
    const { matrix, review, sources } = await loadCanonicalRehearsalSources(cfg.table);
    const foundation = sources['001_foundation.sql'].match(/CREATE OR REPLACE FUNCTION set_updated_at\(\)[\s\S]*?\$\$ LANGUAGE plpgsql;/)?.[0];
    const tenant = sources['004_tenant_integrity.sql'].match(/CREATE OR REPLACE FUNCTION assert_empresa_belongs_to_group\(\)[\s\S]*?\$\$ LANGUAGE plpgsql;/)?.[0];
    const simple = sources['005_cadastros_simples.sql'];
    const start = simple.indexOf(`CREATE TABLE IF NOT EXISTS ${cfg.table}`), end = cfg.nextMarker ? simple.indexOf(cfg.nextMarker) : simple.length;
    assert.ok(start >= 0 && end > start);
    const relationSql = simple.slice(start, end);
    const codes = sources['038_cadastros_codigo_registro.sql'];
    const codeStart = codes.indexOf(`ALTER TABLE ${cfg.table} ADD COLUMN`);
    const codeEnd = cfg.sigla ? codes.indexOf('-- grupos_produto já tem codigo')
      : cfg.table === 'setores_atividade' ? codes.indexOf('-- unidades_medida') : codes.indexOf(';', codeStart) + 1;
    assert.ok(codeStart >= 0 && codeEnd > codeStart);
    const additions = codes.slice(codeStart, codeEnd);
    assert.ok(foundation && tenant && relationSql && additions);
    assert.doesNotMatch(additions, /\b(?:UPDATE|INSERT|DELETE)\b/);
    assert.equal(matrix.canApply, false); assert.equal(matrix.completeMigration, false);
    assert.equal(review.restoredHmlAttested, false);
    const db = new PGlite();
    // These identifiers and literal labels are fixed synthetic test cases, never request input.
    const requiredColumns = cfg.sigla ? `sigla,${cfg.nameColumn}` : cfg.nameColumn;
    const requiredValues = label => cfg.sigla ? `'${label}','SYNTHETIC'` : `'${label}'`;
    try {
      await db.exec('CREATE TABLE public.keep_unit_review(id integer PRIMARY KEY, label text);');
      await db.exec("INSERT INTO public.keep_unit_review VALUES(1,'SYNTHETIC_KEEP'); CREATE INDEX keep_unit_review_label ON public.keep_unit_review(label);");
      const before = await db.query('SELECT * FROM public.keep_unit_review');
      await db.exec(`BEGIN; CREATE SCHEMA unit_review_synthetic; SET LOCAL search_path TO unit_review_synthetic,pg_catalog;
        CREATE TABLE groups(id uuid PRIMARY KEY); CREATE TABLE empresas(id uuid PRIMARY KEY,group_id uuid NOT NULL REFERENCES groups(id));
        ${foundation}\n${tenant}\n${relationSql}\n${additions}`);
      const g1 = '11111111-1111-4111-8111-111111111111', g2 = '22222222-2222-4222-8222-222222222222';
      const e1 = '33333333-3333-4333-8333-333333333333', e2 = '44444444-4444-4444-8444-444444444444';
      await db.query('INSERT INTO groups VALUES($1),($2)', [g1, g2]);
      await db.query('INSERT INTO empresas VALUES($1,$2),($3,$4)', [e1, g1, e2, g2]);
      const columns = (await db.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='unit_review_synthetic' AND table_name='${cfg.table}' ORDER BY ordinal_position`)).rows.map(r => r.column_name);
      assert.deepEqual(columns, cfg.columns);
      const inserted = (await db.query(`INSERT INTO ${cfg.table}(group_id,empresa_id,${requiredColumns},codigo,codigo_origem,ativo,updated_at) VALUES($1,$2,${requiredValues('KG')},'LEGACY-UNIT','SOURCE-UNIT',false,'2000-01-01') RETURNING id,codigo,codigo_origem,ativo`, [g1,e1])).rows[0];
      const rejected = async (sql, values, code) => {
        await db.exec('SAVEPOINT rejected_unit_case');
        await assert.rejects(db.query(sql, values), error => error.code === code);
        await db.exec('ROLLBACK TO SAVEPOINT rejected_unit_case; RELEASE SAVEPOINT rejected_unit_case');
      };
      await rejected(`INSERT INTO ${cfg.table}(group_id,empresa_id,${requiredColumns}) VALUES($1,$2,${requiredValues('OTHER')})`, [g1,e2], 'P0001');
      await rejected(`UPDATE ${cfg.table} SET empresa_id=$1 WHERE id=$2`, [e2,inserted.id], 'P0001');
      await rejected(`UPDATE ${cfg.table} SET group_id=NULL,empresa_id=NULL WHERE id=$1`, [inserted.id], '23502');
      await rejected(`UPDATE ${cfg.table} SET ${cfg.nameColumn}=NULL WHERE id=$1`, [inserted.id], '23502');
      if (cfg.sigla || cfg.uniqueName) await rejected(`INSERT INTO ${cfg.table}(group_id,${requiredColumns}) VALUES($1,${requiredValues('kg')})`, [g1], '23505');
      await rejected(`INSERT INTO ${cfg.table}(group_id,${requiredColumns},codigo) VALUES($1,${requiredValues('UN')},'legacy-unit')`, [g1], '23505');
      await db.query(`INSERT INTO ${cfg.table}(group_id,${requiredColumns},codigo) VALUES($1,${requiredValues('KG')},'LEGACY-UNIT')`, [g2]);
      const shared = (await db.query(`INSERT INTO ${cfg.table}(group_id,${requiredColumns}) VALUES($1,${requiredValues('PC')}) RETURNING *`, [g1])).rows[0];
      for (const field of ['empresa_id', 'codigo', 'codigo_origem']) assert.equal(shared[field], null);
      assert.equal(shared.ativo, true);
      for (const [field, value] of Object.entries(cfg.defaults)) assert.equal(shared[field], value);
      if (cfg.numericDefault) assert.equal(Number(shared[cfg.numericDefault[0]]), cfg.numericDefault[1]);
      assert.ok(Number.isFinite(new Date(shared.created_at).getTime()));
      assert.ok(Number.isFinite(new Date(shared.updated_at).getTime()));
      await db.query(`UPDATE ${cfg.table} SET ${cfg.nameColumn}='SYNTHETIC RENAMED',updated_at='1990-01-01' WHERE id=$1`, [inserted.id]);
      const kept = (await db.query(`SELECT id,codigo,codigo_origem,ativo,empresa_id,updated_at FROM ${cfg.table} WHERE id=$1`, [inserted.id])).rows[0];
      for (const key of ['id','codigo','codigo_origem','ativo']) assert.equal(kept[key], inserted[key]);
      assert.equal(kept.empresa_id, e1); assert.ok(new Date(kept.updated_at).getUTCFullYear() > 2000);
      assert.deepEqual((await db.query(`SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='${cfg.table}'::regclass`)).rows[0], { relrowsecurity: true, relforcerowsecurity: true });
      assert.equal((await db.query(`SELECT count(*)::integer AS n FROM pg_policies WHERE schemaname='unit_review_synthetic' AND tablename='${cfg.table}'`)).rows[0].n, 0);
      assert.deepEqual((await db.query(`SELECT tgname FROM pg_trigger WHERE tgrelid='${cfg.table}'::regclass AND NOT tgisinternal ORDER BY tgname`)).rows.map(r => r.tgname), [`trg_${cfg.table}_tenant`,`trg_${cfg.table}_updated_at`]);
      // Negative controls are transient savepoints, never changes to canonical source or proposal.
      await db.exec(`SAVEPOINT missing_tenant_control; ALTER TABLE ${cfg.table} DISABLE TRIGGER trg_${cfg.table}_tenant`);
      assert.equal((await db.query(`INSERT INTO ${cfg.table}(group_id,empresa_id,${requiredColumns}) VALUES($1,$2,${requiredValues('BROKEN')}) RETURNING empresa_id`, [g1,e2])).rows[0].empresa_id, e2);
      await db.exec('ROLLBACK TO SAVEPOINT missing_tenant_control; RELEASE SAVEPOINT missing_tenant_control');
      await db.exec(`SAVEPOINT missing_timestamp_control; ALTER TABLE ${cfg.table} DISABLE TRIGGER trg_${cfg.table}_updated_at`);
      assert.equal(new Date((await db.query(`UPDATE ${cfg.table} SET updated_at='1990-01-01' WHERE id=$1 RETURNING updated_at`, [inserted.id])).rows[0].updated_at).getUTCFullYear(), 1990);
      await db.exec('ROLLBACK TO SAVEPOINT missing_timestamp_control; RELEASE SAVEPOINT missing_timestamp_control');
      await db.exec(`SAVEPOINT missing_code_control; DROP INDEX uq_${cfg.table}_group_codigo`);
      assert.equal((await db.query(`INSERT INTO ${cfg.table}(group_id,${requiredColumns},codigo) VALUES($1,${requiredValues('ALT')},'LEGACY-UNIT') RETURNING codigo`, [g1])).rows[0].codigo, 'LEGACY-UNIT');
      await db.exec('ROLLBACK TO SAVEPOINT missing_code_control; RELEASE SAVEPOINT missing_code_control');
      await db.exec('ROLLBACK');
      assert.equal((await db.query(`SELECT to_regclass('unit_review_synthetic.${cfg.table}') AS relation`)).rows[0].relation, null);
      assert.deepEqual((await db.query('SELECT * FROM public.keep_unit_review')).rows, before.rows);
      assert.equal((await db.query("SELECT count(*)::integer AS n FROM pg_indexes WHERE schemaname='public' AND indexname='keep_unit_review_label'")).rows[0].n, 1);
      t.diagnostic('Canonical source fragments in isolated PGlite memory; no restored HML/operational SQL, data backfill, grants, real actor/RBAC or sequence-ledger proof.');
    } finally { await db.close(); }
  });
}

test('produtos: fonte base/master/FKs/material e gate043 preservados em memoria', async t => {
  const require = createRequire(new URL('../server/package.json', import.meta.url));
  const { PGlite } = require('@electric-sql/pglite');
  const { matrix, review, sources } = await loadCanonicalRehearsalSources('produtos');
  const foundation = sources['001_foundation.sql'].match(/CREATE OR REPLACE FUNCTION set_updated_at\(\)[\s\S]*?\$\$ LANGUAGE plpgsql;/)?.[0];
  const tenant = sources['004_tenant_integrity.sql'].match(/CREATE OR REPLACE FUNCTION assert_empresa_belongs_to_group\(\)[\s\S]*?\$\$ LANGUAGE plpgsql;/)?.[0];
  assert.ok(foundation && tenant);
  assert.equal(matrix.canApply, false); assert.equal(review.restoredHmlAttested, false);
  const db = new PGlite();
  try {
    await db.exec("CREATE TABLE public.keep_product_review(id integer PRIMARY KEY,label text); INSERT INTO public.keep_product_review VALUES(1,'SYNTHETIC_KEEP'); CREATE INDEX keep_product_review_label ON public.keep_product_review(label);");
    const before = (await db.query('SELECT * FROM public.keep_product_review')).rows;
    await db.exec(`BEGIN; CREATE SCHEMA product_review_synthetic; SET LOCAL search_path TO product_review_synthetic,pg_catalog;
      CREATE TABLE groups(id uuid PRIMARY KEY); CREATE TABLE empresas(id uuid PRIMARY KEY,group_id uuid NOT NULL REFERENCES groups(id));
      ${foundation}\n${tenant}\n${sources['003_marcas_pilot.sql']}\n${sources['005_cadastros_simples.sql']}
      ${sources['006_produtos_base.sql']}\n${sources['007_produtos_master_data.sql']}\n${sources['008_produtos_fk_tenant.sql']}`);
    const g1 = '11111111-1111-4111-8111-111111111111', g2 = '22222222-2222-4222-8222-222222222222';
    const e1 = '33333333-3333-4333-8333-333333333333', e2 = '44444444-4444-4444-8444-444444444444';
    await db.query('INSERT INTO groups VALUES($1),($2)', [g1,g2]);
    await db.query('INSERT INTO empresas VALUES($1,$2),($3,$4)', [e1,g1,e2,g2]);
    const parents = [];
    for (const group of [g1,g2]) {
      const ids = {};
      for (const [table, columns, values, field] of [
        ['marcas','nome_marca',"'SYNTHETIC BRAND'",'marca_id'],
        ['unidades_medida','sigla,nome_completo',"'UN','SYNTHETIC UNIT'",'unidade_medida_id'],
        ['grupos_produto','nome_grupo',"'SYNTHETIC GROUP'",'grupo_produto_id'],
        ['setores_atividade','nome',"'SYNTHETIC SECTOR'",'setor_atividade_id'],
      ]) ids[field] = (await db.query(`INSERT INTO ${table}(group_id,${columns}) VALUES($1,${values}) RETURNING id`, [group])).rows[0].id;
      parents.push(ids);
    }
    const fields = ['marca_id','unidade_medida_id','grupo_produto_id','setor_atividade_id'];
    const inserted = (await db.query(`INSERT INTO produtos(group_id,empresa_id,codigo,descricao,grupo_legado,ativo,status,codigo_barras,${fields.join(',')},updated_at)
      VALUES($1,$2,'LEGACY-1','SYNTHETIC PRODUCT','SYNTHETIC ORIGIN',false,'Inativo','SYNTHETIC-BARCODE',$3,$4,$5,$6,'2000-01-01') RETURNING *`, [g1,e1,...fields.map(f=>parents[0][f])])).rows[0];
    await db.exec(sources['023_produto_material_norma.sql']);
    const columns = (await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema='product_review_synthetic' AND table_name='produtos' ORDER BY ordinal_position")).rows.map(r=>r.column_name);
    assert.equal(columns.length, 39);
    for (const field of ['origem','codigo_legado','legacy_id','source_system','migration_batch']) assert.equal(columns.includes(field), false, '043 nao foi aplicada');
    const rejected = async (sql, values, code, message = null) => {
      await db.exec('SAVEPOINT rejected_product_case');
      await assert.rejects(db.query(sql, values), error => error.code === code && (!message || error.message.includes(message)));
      await db.exec('ROLLBACK TO SAVEPOINT rejected_product_case; RELEASE SAVEPOINT rejected_product_case');
    };
    for (const field of fields) await rejected(`UPDATE produtos SET ${field}=$1 WHERE id=$2`, [parents[1][field],inserted.id], 'P0001', field);
    await rejected('UPDATE produtos SET empresa_id=$1 WHERE id=$2', [e2,inserted.id], 'P0001', 'TENANT_MISMATCH');
    await rejected('UPDATE produtos SET descricao=NULL WHERE id=$1', [inserted.id], '23502');
    await rejected("INSERT INTO produtos(group_id,codigo,descricao) VALUES($1,'legacy-1','SYNTHETIC DUPLICATE')", [g1], '23505');
    await rejected("INSERT INTO produtos(group_id,descricao,codigo_barras) VALUES($1,'SYNTHETIC DUPLICATE','synthetic-barcode')", [g1], '23505');
    for (const [field,max] of [['material',120],['liga',80],['norma_tecnica',120]]) {
      await rejected(`UPDATE produtos SET ${field}=$1 WHERE id=$2`, ['',inserted.id], '23514');
      await rejected(`UPDATE produtos SET ${field}=$1 WHERE id=$2`, ['x'.repeat(max+1),inserted.id], '23514');
    }
    await db.query("INSERT INTO produtos(group_id,codigo,descricao,codigo_barras) VALUES($1,'LEGACY-1','SYNTHETIC OTHER GROUP','SYNTHETIC-BARCODE')", [g2]);
    const shared = (await db.query("INSERT INTO produtos(group_id,descricao) VALUES($1,'SYNTHETIC SHARED DRAFT') RETURNING *", [g1])).rows[0];
    assert.equal(shared.empresa_id, null); assert.equal(shared.codigo, null);
    for (const field of fields) assert.equal(shared[field], null, 'Nao inventar obrigatoriedade ausente na fonte006');
    assert.equal(shared.ativo, true); assert.equal(shared.tipo_item, 'Revenda'); assert.equal(shared.status, 'Ativo'); assert.equal(shared.eh_bitola, false);
    assert.equal(Number(shared.comprimento_barra_padrao_m), 12); assert.equal(Number(shared.peso_liquido_kg), 0);
    assert.deepEqual(shared.unidades_secundarias, []); assert.deepEqual(shared.fatores_conversao, {});
    for (const field of ['material','liga','norma_tecnica']) assert.equal(shared[field], null);
    await db.query("UPDATE produtos SET descricao='SYNTHETIC RENAMED',updated_at='1990-01-01',material='SYNTHETIC MATERIAL',liga='SYNTHETIC ALLOY',norma_tecnica='SYNTHETIC NORM' WHERE id=$1", [inserted.id]);
    const kept = (await db.query('SELECT * FROM produtos WHERE id=$1', [inserted.id])).rows[0];
    for (const field of ['id','codigo','grupo_legado','ativo','status','codigo_barras',...fields]) assert.equal(kept[field], inserted[field]);
    assert.ok(new Date(kept.updated_at).getUTCFullYear() > 2000);
    assert.deepEqual((await db.query("SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='produtos'::regclass")).rows[0], { relrowsecurity: true, relforcerowsecurity: true });
    assert.equal((await db.query("SELECT count(*)::integer AS n FROM pg_policies WHERE schemaname='product_review_synthetic' AND tablename='produtos'")).rows[0].n, 0);
    assert.deepEqual((await db.query("SELECT tgname FROM pg_trigger WHERE tgrelid='produtos'::regclass AND NOT tgisinternal ORDER BY tgname")).rows.map(r=>r.tgname), ['trg_produtos_fk_tenant','trg_produtos_tenant','trg_produtos_updated_at']);
    // The ORIGINAL043 guard must refuse missing dependencies; never strip it for this rehearsal.
    await db.exec('SAVEPOINT original_identity_gate');
    await assert.rejects(db.exec(sources['043_legado_identidade_compartilhada.sql']), error => error.code === 'P0001' && error.message.includes('LEGACY_IDENTITY_REQUIRES_038_042'));
    await db.exec('ROLLBACK TO SAVEPOINT original_identity_gate; RELEASE SAVEPOINT original_identity_gate');
    assert.deepEqual((await db.query('SELECT * FROM produtos WHERE id=$1', [inserted.id])).rows[0], kept);
    assert.equal((await db.query("SELECT count(*)::integer AS n FROM information_schema.columns WHERE table_schema='product_review_synthetic' AND table_name='produtos'")).rows[0].n, 39);
    //024 reuses the final019 ownership function; no fabricated prerequisite tables.
    const pim = sources['019_produto_relacoes_tenant.sql'].match(/CREATE OR REPLACE FUNCTION assert_produto_pim_tenant_integrity\(\)[\s\S]*?\$\$ LANGUAGE plpgsql;/)?.[0];
    assert.ok(pim);
    await db.exec(`${pim}\n${sources['024_produto_canais_rascunho.sql']}`);
    const e3 = '55555555-5555-4555-8555-555555555555';
    await db.query('INSERT INTO empresas VALUES($1,$2)', [e3,g1]);
    const draft = (await db.query("INSERT INTO produto_canais(group_id,empresa_id,produto_id,canal,sku) VALUES($1,$2,$3,'site','SYNTHETIC-SKU') RETURNING *", [g1,e1,inserted.id])).rows[0];
    assert.equal((await db.query("SELECT count(*)::integer AS n FROM information_schema.columns WHERE table_schema='product_review_synthetic' AND table_name='produto_canais'")).rows[0].n, 14);
    assert.equal(draft.status, 'RASCUNHO'); assert.equal(draft.ativo, true);
    await rejected("UPDATE produto_canais SET status='PUBLICADO' WHERE id=$1", [draft.id], '23514');
    await rejected('UPDATE produto_canais SET empresa_id=$1 WHERE id=$2', [e3,draft.id], 'P0001', 'produto_id');
    await rejected("INSERT INTO produto_canais(group_id,empresa_id,produto_id,canal) VALUES($1,$2,$3,'web')", [g2,e2,inserted.id], 'P0001', 'produto_id');
    await rejected("INSERT INTO produto_canais(group_id,empresa_id,produto_id,canal) VALUES($1,$2,$3,'web')", [g1,e2,shared.id], 'P0001', 'TENANT_MISMATCH');
    await rejected("INSERT INTO produto_canais(group_id,produto_id,canal) VALUES($1,$2,'web')", [g1,shared.id], '23502');
    await rejected("INSERT INTO produto_canais(group_id,empresa_id,produto_id,canal,sku) VALUES($1,$2,$3,'site','synthetic-sku')", [g1,e1,shared.id], '23505');
    await rejected("INSERT INTO produto_canais(group_id,empresa_id,produto_id,canal) VALUES($1,$2,$3,'UPPER')", [g1,e1,shared.id], '23514');
    const sharedDraft = (await db.query("INSERT INTO produto_canais(group_id,empresa_id,produto_id,canal) VALUES($1,$2,$3,'web') RETURNING empresa_id,status", [g1,e3,shared.id])).rows[0];
    assert.deepEqual(sharedDraft, { empresa_id: e3, status: 'RASCUNHO' });
    assert.deepEqual((await db.query("SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='produto_canais'::regclass")).rows[0], { relrowsecurity: true, relforcerowsecurity: true });
    assert.equal((await db.query("SELECT count(*)::integer AS n FROM pg_policies WHERE schemaname='product_review_synthetic' AND tablename='produto_canais'")).rows[0].n, 0);
    await db.exec('SAVEPOINT negative_channel_control; ALTER TABLE produto_canais DISABLE TRIGGER trg_produto_canais_produto');
    assert.equal((await db.query('UPDATE produto_canais SET empresa_id=$1 WHERE id=$2 RETURNING empresa_id', [e3,draft.id])).rows[0].empresa_id, e3);
    await db.exec('ROLLBACK TO SAVEPOINT negative_channel_control; RELEASE SAVEPOINT negative_channel_control');
    for (const [name,sql,values,field,expected] of [
      ['fk','UPDATE produtos SET unidade_medida_id=$1 WHERE id=$2',[parents[1].unidade_medida_id,inserted.id],'unidade_medida_id',parents[1].unidade_medida_id],
      ['tenant','UPDATE produtos SET empresa_id=$1 WHERE id=$2',[e2,inserted.id],'empresa_id',e2],
      ['updated_at',"UPDATE produtos SET updated_at='1990-01-01' WHERE id=$1",[inserted.id],'updated_at',1990],
    ]) {
      await db.exec(`SAVEPOINT negative_product_control; ALTER TABLE produtos DISABLE TRIGGER trg_produtos_${name==='fk'?'fk_tenant':name}`);
      const row = (await db.query(`${sql} RETURNING ${field}`, values)).rows[0];
      assert.equal(field==='updated_at'?new Date(row[field]).getUTCFullYear():row[field], expected);
      await db.exec('ROLLBACK TO SAVEPOINT negative_product_control; RELEASE SAVEPOINT negative_product_control');
    }
    await db.exec('SAVEPOINT negative_product_code; DROP INDEX uq_produtos_group_codigo');
    assert.equal((await db.query("INSERT INTO produtos(group_id,codigo,descricao) VALUES($1,'LEGACY-1','SYNTHETIC CONTROL') RETURNING codigo", [g1])).rows[0].codigo, 'LEGACY-1');
    await db.exec('ROLLBACK TO SAVEPOINT negative_product_code; RELEASE SAVEPOINT negative_product_code; ROLLBACK');
    assert.equal((await db.query("SELECT to_regclass('product_review_synthetic.produtos') AS relation")).rows[0].relation, null);
    assert.equal((await db.query("SELECT to_regclass('product_review_synthetic.produto_canais') AS relation")).rows[0].relation, null);
    assert.deepEqual((await db.query('SELECT * FROM public.keep_product_review')).rows, before);
    assert.equal((await db.query("SELECT count(*)::integer AS n FROM pg_indexes WHERE schemaname='public' AND indexname='keep_product_review_label'")).rows[0].n, 1);
    t.diagnostic('Canonical006/007/008/023 plus019 function/024 draft relation in memory only; original043 refused. Not full PIM/043, restored HML, real RBAC, import, stock/fiscal, external publication or deploy evidence.');
  } finally { await db.close(); }
});



test('bootstrap HML aceita somente opt-in financeiro booleano no arquivo privado', () => {
  assert.equal(validateHmlConfig(fixture()).enablePedidoFinanceiro, undefined);
  for (const enabled of [false, true]) {
    assert.equal(validateHmlConfig({ ...fixture(), enablePedidoFinanceiro: enabled }).enablePedidoFinanceiro, enabled);
  }
  for (const invalid of ['true', 1, null, undefined]) {
    assert.throws(() => validateHmlConfig({ ...fixture(), enablePedidoFinanceiro: invalid }));
  }
  assert.throws(() => validateHmlConfig({ ...fixture(), ENABLE_PEDIDO_FINANCEIRO_HML: true }));
});

function fixture() {
  const expected = { database: 'hml_test', schema: 'hml_test', role: 'hml_app',
    clusterIdentifier: '123456', schemaOid: '17000',
    groupId: '10000000-0000-4000-8000-000000000001',
    profileId: '10000000-0000-4000-8000-000000000002',
    authUserId: '10000000-0000-4000-8000-000000000003' };
  const url = new URL('postgresql://hml_app:synthetic@localhost/hml_test');
  url.searchParams.set('host', '/run/hml-pg');
  url.searchParams.set('options', '-c search_path=hml_test,pg_catalog,pg_temp -c statement_timeout=5000 -c idle_in_transaction_session_timeout=5000');
  return { expected, databaseUrl: url.href, sha: 'a'.repeat(40), origin: 'https://hml.example.test',
    provider: { SUPABASE_URL: 'https://auth.example.test',
      SUPABASE_ANON_KEY: 'synthetic.' + Buffer.from(JSON.stringify({ role: 'anon', exp: 4102444800 })).toString('base64url') + '.signature' } };
}

test('HML config rejects operational/fallback/privileged provider settings', () => {
  assert.equal(validateHmlConfig(fixture()).sha, 'a'.repeat(40));
  for (const change of [v => { v.extra = true; }, v => { v.sha = 'main'; },
    v => { v.expected.database = 'postgres'; }, v => { v.expected.schema = 'public'; },
    v => { v.origin = 'http://hml.example.test'; }, v => { v.databaseUrl += '&options=-c+search_path=public'; },
    v => { v.expected.role = 'postgres'; }, v => { v.expected.profileId = ''; },
    v => { v.provider.SUPABASE_SERVICE_ROLE_KEY = 'synthetic'; },
    v => { v.provider.SUPABASE_URL = 'http://auth.example.test'; },
    v => { v.provider.SUPABASE_ANON_KEY = 'synthetic.' + Buffer.from(JSON.stringify({ role: 'service_role', exp: 4102444800 })).toString('base64url') + '.sig'; }]) {
    const value = fixture(); change(value); assert.throws(() => validateHmlConfig(value));
  }
  assert.throws(() => validateHmlConfig(fixture(), 4102444800001));
});

test('HML A1 opt-in accepts only explicit dedicated config mount without loosening existing identity',()=>{
 const value={...fixture(),a1VaultConfigFile:'/run/a1-config/vault.json'};
 assert.equal(validateHmlConfig(value).a1VaultConfigFile,'/run/a1-config/vault.json');
 for(const file of ['relative.json','/etc/passwd','/run/a1-config/../secret.json','/run/a1-config/link/config.json',null]){
  assert.throws(()=>validateHmlConfig({...value,a1VaultConfigFile:file}));
 }
 assert.throws(()=>validateHmlConfig({...value,extra:true}));
});

test('HML private config checks owner, permissions, symlink and real path', () => {
  const file = '/run/hml/config.json';
  const exercise = options => readHmlConfig(file, {
    lstatSync: () => ({ isFile: () => true, isSymbolicLink: () => options?.link || false,
      uid: options?.uid ?? 1000, mode: options?.mode ?? 0o100600 }),
    realpathSync: () => options?.real || file,
    readFileSync: () => JSON.stringify(fixture()),
  }, 1000);
  assert.equal(exercise().origin, fixture().origin);
  for (const value of [{ link: true }, { uid: 0 }, { mode: 0o100640 }, { real: '/other/config.json' }]) {
    assert.throws(() => exercise(value));
  }
});

test('HML egress allows only real-provider user GET/token POST and refuses redirects', async () => {
  const calls = []; const fetch = hmlAuthFetch(fixture().provider, async (...args) => { calls.push(args); return 'ok'; });
  assert.equal(await fetch('https://auth.example.test/auth/v1/user'), 'ok');
  assert.equal(await fetch(new Request('https://auth.example.test/auth/v1/token?grant_type=password', { method: 'POST' })), 'ok');
  assert.equal(calls.length, 2); assert.ok(calls.every(([, options]) => options.redirect === 'error'));
  for (const [url, method] of [['https://other.test/auth/v1/user', 'GET'],
    ['https://auth.example.test/auth/v1/signup', 'POST'], ['https://auth.example.test/auth/v1/user', 'DELETE'],
    ['https://auth.example.test/auth/v1/token', 'GET'], ['https://auth.example.test/messages', 'POST'],
    ['https://user:password@auth.example.test/auth/v1/user', 'GET']]) {
    assert.throws(() => fetch(url, { method }), /HML_EXTERNAL_EFFECT_BLOCKED/);
  }
  assert.equal(calls.length, 2);
});

function database(changes = {}) {
  const expected = fixture().expected;
  const physical = { database: expected.database, schema: expected.schema, schema_oid: expected.schemaOid,
    role: expected.role, login: expected.role, cluster: expected.clusterIdentifier, rolsuper: false,
    rolbypassrls: false, login_super: false, login_bypass: false, dangerous_memberships: 0, ...changes.physical };
  const profile = { id: expected.profileId, group_id: expected.groupId, auth_user_id: expected.authUserId,
    empresa_id: null, ativo: true, ...changes.profile };
  const queries = [];
  return { queries, withTransaction: fn => fn({ query: async (sql, params) => {
    queries.push([sql, params]);
    if (sql.includes('pg_control_system')) return { rows: changes.absentPhysical ? [] : [physical] };
    if (sql.includes('FROM profiles')) return { rows: changes.absentProfile ? [] : [profile] };
    return { rows: [] };
  } }) };
}

test('HML preflight checks physical identity, direct/inherited privileges and exact group profile', async () => {
  const expected = fixture().expected; const db = database();
  assert.equal((await preflightHml(db, expected)).clusterIdentifier, expected.clusterIdentifier);
  assert.equal(db.queries[0][0], 'SET TRANSACTION READ ONLY');
  assert.deepEqual(db.queries[2][1], [expected.groupId]);
  assert.deepEqual(db.queries[3][1], [expected.profileId, expected.groupId]);
  for (const change of [{ absentPhysical: true }, { absentProfile: true },
    ...['database', 'schema', 'schema_oid', 'role', 'login', 'cluster'].map(k => ({ physical: { [k]: 'wrong' } })),
    ...['rolsuper', 'rolbypassrls', 'login_super', 'login_bypass'].map(k => ({ physical: { [k]: true } })),
    { physical: { dangerous_memberships: 1 } }, { profile: { ativo: false } }, { profile: { empresa_id: expected.groupId } },
    ...['id', 'group_id', 'auth_user_id'].map(k => ({ profile: { [k]: 'wrong' } }))]) {
    await assert.rejects(preflightHml(database(change), expected));
  }
});

test('HML review SQL guards abort in memory and minimal rehearsal preserves existing data and controls', async t => {
  const require = createRequire(new URL('../server/package.json', import.meta.url));
  const { PGlite } = require('@electric-sql/pglite');
  // No path, connection URL, environment or real metadata: an isolated in-memory engine.
  const db = new PGlite();
  const schema = 'hml_proposal_synthetic';
  const instantiate = sql => sql.replaceAll(':"verified_hml_schema"', '"' + schema + '"');
  const minimal = await readFile(new URL('../docs/evidence/hml-existing-five-additive-20261114.proposal.sql', import.meta.url), 'utf8');
  const missing = await readFile(new URL('../docs/evidence/hml-missing-object-additive-20261114.proposal.sql', import.meta.url), 'utf8');
  try {
    await db.exec([
      'CREATE SCHEMA hml_proposal_synthetic;',
      'CREATE TABLE hml_proposal_synthetic.marcas(id integer PRIMARY KEY, nome text);',
      'CREATE TABLE hml_proposal_synthetic.clientes(id integer PRIMARY KEY, contatos jsonb, rg text, ativo boolean);',
      "INSERT INTO hml_proposal_synthetic.marcas VALUES(1,'SYNTHETIC BRAND');",
      "INSERT INTO hml_proposal_synthetic.clientes VALUES(1,NULL,'SYNTHETIC_KEEP',false);",
      'CREATE INDEX keep_synthetic_rg ON hml_proposal_synthetic.clientes(rg);',
      'ALTER TABLE hml_proposal_synthetic.clientes ENABLE ROW LEVEL SECURITY;',
      'ALTER TABLE hml_proposal_synthetic.clientes FORCE ROW LEVEL SECURITY;',
      'CREATE POLICY keep_synthetic_scope ON hml_proposal_synthetic.clientes USING(ativo=false);',
      'CREATE FUNCTION hml_proposal_synthetic.keep_synthetic_trigger() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NEW; END; $$;',
      'CREATE TRIGGER keep_synthetic_trigger BEFORE UPDATE ON hml_proposal_synthetic.clientes FOR EACH ROW EXECUTE FUNCTION hml_proposal_synthetic.keep_synthetic_trigger();',
    ].join('\n'));
    const snapshot = async () => ({
      columns: (await db.query("SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='hml_proposal_synthetic' ORDER BY table_name,ordinal_position")).rows,
      indexes: (await db.query("SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='hml_proposal_synthetic' ORDER BY tablename,indexname")).rows,
      policies: (await db.query("SELECT tablename,policyname,cmd,qual,with_check FROM pg_policies WHERE schemaname='hml_proposal_synthetic' ORDER BY tablename,policyname")).rows,
      triggers: (await db.query("SELECT event_object_table,trigger_name,action_statement FROM information_schema.triggers WHERE trigger_schema='hml_proposal_synthetic' ORDER BY event_object_table,trigger_name")).rows,
      constraints: (await db.query("SELECT table_name,constraint_name,constraint_type FROM information_schema.table_constraints WHERE table_schema='hml_proposal_synthetic' ORDER BY table_name,constraint_name")).rows,
      rows: (await db.query('SELECT id,contatos,rg,ativo FROM hml_proposal_synthetic.clientes ORDER BY id')).rows,
      brands: (await db.query('SELECT id,nome FROM hml_proposal_synthetic.marcas ORDER BY id')).rows,
    });
    const before = await snapshot();
    for (const [sql, message] of [
      [minimal, 'HML_SCHEMA_PROPOSAL_ONLY_NOT_AUTHORIZED'],
      [missing, 'HML_OBJECT_DELTA_PROPOSAL_ONLY_NOT_AUTHORIZED'],
    ]) {
      await assert.rejects(db.exec(instantiate(sql)), error => (
        error.code === 'P0001' && error.message.includes(message)
      ));
      await db.exec('ROLLBACK');
      assert.deepEqual(await snapshot(), before);
    }
    // Only this transient string in this synthetic engine is unguarded; never persist it.
    // This validates the three minimal clauses, NOT the incomplete missing-object overlay.
    const rehearsal = instantiate(minimal)
      .replace(/DO \$review_gate\$[\s\S]*?\$review_gate\$;/, '')
      .replace(/ROLLBACK;\s*$/, '');
    assert.ok(!rehearsal.includes('HML_SCHEMA_PROPOSAL_ONLY_NOT_AUTHORIZED'));
    await db.exec(rehearsal);
    assert.deepEqual((await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema='hml_proposal_synthetic' AND table_name='marcas' AND column_name IN ('codigo','codigo_origem') ORDER BY column_name")).rows,
      [{ column_name: 'codigo' }, { column_name: 'codigo_origem' }]);
    assert.deepEqual((await db.query('SELECT codigo,codigo_origem FROM hml_proposal_synthetic.marcas WHERE id=1')).rows,
      [{ codigo: null, codigo_origem: null }]);
    assert.equal((await db.query("SELECT column_default FROM information_schema.columns WHERE table_schema='hml_proposal_synthetic' AND table_name='clientes' AND column_name='contatos'")).rows[0].column_default, "'[]'::jsonb");
    assert.deepEqual((await db.query('SELECT id,contatos,rg,ativo FROM hml_proposal_synthetic.clientes WHERE id=1')).rows, before.rows);
    await db.exec("INSERT INTO hml_proposal_synthetic.clientes(id,rg,ativo) VALUES(2,'SYNTHETIC_NEW',false)");
    assert.deepEqual((await db.query('SELECT contatos FROM hml_proposal_synthetic.clientes WHERE id=2')).rows[0].contatos, []);
    const during = await snapshot();
    for (const key of ['indexes', 'policies', 'triggers', 'constraints', 'brands']) {
      assert.deepEqual(during[key], before[key]);
    }
    await db.exec('ROLLBACK');
    assert.deepEqual(await snapshot(), before);
    t.diagnostic('Embedded PostgreSQL synthetic memory only; no restored HML, real-role authorization or complete overlay claim.');
  } finally {
    await db.close();
  }
});


test('HML offline contract review follows NULL-CAS and exact scoped definitions, never authorizes DDL', async()=>{
  const {canonicalTable}=await import('./helpers/hmlCanonicalSourceRehearsal.js');
  const {PGlite}=createRequire(new URL('../server/package.json',import.meta.url))('@electric-sql/pglite');
  const sources={contactsNullCas:await readFile(new URL('../server/schema-candidates/cliente_contatos_null_cas.sql',import.meta.url),'utf8'),legacyIdentity:await readFile(new URL('../server/schema-candidates/cliente_legacy_identity.sql',import.meta.url),'utf8')};
  const db=new PGlite();let snapshot;
  try{
    const foundation=(await readFile(new URL('../server/migrations/001_foundation.sql',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
    const clients=(await readFile(new URL('../server/migrations/009_clientes_master_data.sql',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
    await db.exec('CREATE SCHEMA hml_contract;SET search_path=hml_contract,pg_catalog;'+['groups','empresas','profiles'].map(n=>canonicalTable(foundation,n)).join('\n')+canonicalTable(clients,'clientes'));
    await db.exec(await readFile(new URL('../server/migrations/045_clientes_contatos_jsonb.sql',import.meta.url),'utf8'));await db.exec(sources.contactsNullCas);await db.exec(sources.legacyIdentity);
    const column=(await db.query("SELECT udt_name AS type,is_nullable='YES' AS nullable,column_default AS default FROM information_schema.columns WHERE table_schema='hml_contract' AND table_name='clientes' AND column_name='contatos'")).rows[0];
    const contactsConstraint=(await db.query("SELECT n.nspname AS schema,c.relname AS table,k.conname AS name,k.convalidated AS validated,pg_get_constraintdef(k.oid) AS definition FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE k.conrelid='clientes'::regclass AND k.conname='clientes_contatos_array_limit'")).rows[0];
    const legacyIndex=(await db.query("SELECT n.nspname AS schema,c.relname AS table,x.relname AS name,i.indisunique AS unique,i.indisvalid AS valid,i.indisready AS ready,pg_get_indexdef(x.oid) AS definition FROM pg_index i JOIN pg_class x ON x.oid=i.indexrelid JOIN pg_class c ON c.oid=i.indrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE x.oid='clientes_legacy_identity_uidx'::regclass")).rows[0];
    snapshot={kind:'HML_CLIENTE_CONTRACT_METADATA',schema:'hml_contract',observedAt:'2026-11-15T00:00:00Z',receiptSha256:'b'.repeat(64),column,contactsConstraint,legacyIndex};
  }finally{await db.close();}
  const report=reviewHmlClienteContracts(snapshot,sources);assert.equal(report.column,'MATCHES_CURRENT_NULL_CAS');assert.equal(report.columnAction,'PRESERVE_NO_COLUMN_CHANGE_JUSTIFIED');assert.equal(report.contactsConstraint,'MATCHES_CANONICAL_DEFINITION');assert.equal(report.legacyIndex,'MATCHES_CANONICAL_DEFINITION');assert.equal(report.canApply,false);assert.equal(report.targetAttested,false);assert.equal(report.businessRowsRead,0);assert.equal(report.ddlExecuted,false);
  for(const [change,field,status] of [
    [s=>{s.column.nullable=false;},'column','REVIEW_EXISTING_NULL_CAS_CANDIDATE'],[s=>{s.column.default="'[]'::jsonb";},'column','REVIEW_EXISTING_NULL_CAS_CANDIDATE'],[s=>{s.column.type='text';},'column','BLOCKED_TYPE'],
    [s=>{s.contactsConstraint=null;},'contactsConstraint','UNVERIFIED'],[s=>{s.contactsConstraint.schema='hml_foreign';},'contactsConstraint','BLOCKED_SCOPE'],[s=>{s.contactsConstraint.validated=false;},'contactsConstraint','BLOCKED_UNVALIDATED'],[s=>{s.contactsConstraint.definition+=' OR true';},'contactsConstraint','BLOCKED_DEFINITION'],[s=>{s.contactsConstraint.definition=s.contactsConstraint.definition.replace('200','201');},'contactsConstraint','BLOCKED_DEFINITION'],
    [s=>{s.legacyIndex.table='other';},'legacyIndex','BLOCKED_SCOPE'],[s=>{s.legacyIndex.name='same_purpose_different_name';},'legacyIndex','BLOCKED_NAME'],[s=>{s.legacyIndex.unique=false;},'legacyIndex','BLOCKED_INDEX_STATE'],[s=>{s.legacyIndex.valid=false;},'legacyIndex','BLOCKED_INDEX_STATE'],[s=>{s.legacyIndex.ready=false;},'legacyIndex','BLOCKED_INDEX_STATE'],[s=>{s.legacyIndex.definition=s.legacyIndex.definition.replace('group_id','empresa_id');},'legacyIndex','BLOCKED_DEFINITION'],
  ]){const changed=structuredClone(snapshot);change(changed);const result=reviewHmlClienteContracts(changed,sources);assert.equal(result[field],status);assert.equal(result.canApply,false);assert.equal(result.targetAttested,false);}
  const incomplete={...snapshot,schema:null,observedAt:null,receiptSha256:null,contactsConstraint:null,legacyIndex:null};const partial=reviewHmlClienteContracts(incomplete,sources);assert.equal(partial.column,'MATCHES_CURRENT_NULL_CAS');assert.equal(partial.contactsConstraint,'UNVERIFIED');assert.deepEqual(partial.evidencePresent,{schema:false,time:false,receipt:false});assert.equal(partial.canApply,false);
  assert.throws(()=>reviewHmlClienteContracts({...snapshot,canApply:true},sources),/HML_CLIENTE_METADATA_INVALID/);assert.throws(()=>reviewHmlClienteContracts(snapshot,{...sources,contactsNullCas:sources.contactsNullCas+'\n-- altered source'}),/HML_CANONICAL_SOURCE_CHANGED/);assert.throws(()=>reviewHmlClienteContracts(snapshot,{...sources,legacyIdentity:sources.legacyIdentity.replace('UNIQUE INDEX','INDEX')}),/HML_CANONICAL_SOURCE_CHANGED/);
  assert.equal(JSON.stringify(report).includes('hml_contract'),false);assert.equal(JSON.stringify(report).includes('CREATE UNIQUE INDEX'),false);
  const folder=await mkdtemp(path.join(tmpdir(),'hml-offline-contract-'));const file=path.join(folder,'metadata.json');
  try{
    await writeFile(file,JSON.stringify(snapshot));const result=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/vps/hml-bootstrap.mjs',import.meta.url)),'--review-cliente-contracts',file],{encoding:'utf8',env:{PATH:process.env.PATH,NODE_ENV:'production',DATABASE_URL:'postgresql://forbidden.invalid/never'},timeout:5000}));assert.deepEqual(result,report);
    await writeFile(file,JSON.stringify({password:'SYNTHETIC-DO-NOT-ECHO'}));assert.throws(()=>execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/vps/hml-bootstrap.mjs',import.meta.url)),'--review-cliente-contracts',file],{encoding:'utf8',stdio:'pipe',timeout:5000}),err=>err.status===1&&String(err.stderr).includes('HML_CLIENTE_CONTRACT_REVIEW_FAILED')&&!String(err.stderr).includes('SYNTHETIC-DO-NOT-ECHO')&&String(err.stdout)==='');
  }finally{await unlink(file);await rmdir(folder);}
});


test('HML offline overlay binds historical deferred objects and refuses implicit execution', async () => {
  const { reviewHmlOverlayObjects } = await import('../scripts/vps/hml-bootstrap.mjs');
  const matrix = JSON.parse(await readFile(new URL('../docs/evidence/hml-object-review-matrix-20261114.json', import.meta.url), 'utf8'));
  const sources = Object.fromEntries(await Promise.all(matrix.sources.map(async pin => [pin.path, await readFile(new URL(`../${pin.path}`, import.meta.url), 'utf8')])));
  const before = JSON.stringify(matrix);
  const report = reviewHmlOverlayObjects(matrix, sources);
  assert.equal(report.objects.length, 124);
  assert.equal(report.originalObjects, 225);
  assert.equal(report.originalEmitted, 101);
  assert.equal(report.canApply, false);
  assert.equal(report.targetAttested, false);
  assert.equal(report.completeMigration, false);
  assert.equal(report.ddlExecuted, false);
  assert.equal(report.businessRowsRead, 0);
  assert.equal(JSON.stringify(matrix), before);
  for (const object of report.objects) {
    assert.equal(object.historicalStatus, 'DEFER_REVIEW_KEEP_EXISTING');
    assert.equal(object.perStatementAcceptanceProven, false);
    assert.ok(object.sourceReviewReferences.length > 0);
    assert.equal(object.canApply, false);
  }
  const cte = report.objects.filter(x => x.source === '038_cadastros_codigo_registro.sql' && [15,16].includes(x.statement));
  assert.equal(cte.length, 2);
  assert.ok(cte.every(x => x.action === 'HISTORICAL_DATA_WRITE_REQUIRES_SEPARATE_GATE'));
  assert.ok(report.objects.filter(x => x.source === '038_cadastros_codigo_registro.sql' && [10,12,13,18,19,20].includes(x.statement)).every(x => x.action === 'HISTORICAL_DATA_WRITE_REQUIRES_SEPARATE_GATE'));
  const existing = report.objects.filter(x => ['cliente_empresas','cliente_locais','condicoes_pagamento'].includes(x.table) && x.kind !== 'OTHER');
  assert.ok(existing.length > 0);
  assert.ok(existing.every(x => x.action === 'PRESERVE_EXISTING_REQUIRES_RESTORED_DIFF'));
  assert.ok(report.objects.some(x => x.action === 'KEEP_ORIGINAL_GUARDS_TARGET_EVIDENCE_REQUIRED'));
  assert.ok(report.objects.some(x => x.action === 'METADATA_ONLY_NOT_FUNCTIONAL_PROOF'));
  assert.ok(report.objects.some(x => x.action === 'REVIEW_DEFINITION_AND_LEAST_PRIVILEGE_NO_AUTOMATIC_CHANGE'));
  assert.equal(report.sql, undefined);
  assert.equal(report.objects.some(x => Object.hasOwn(x, 'sourceSql')), false);
  for (const change of [m => {m.objects[0].status='APPLIED';}, m => {m.sources[0].sha256='0'.repeat(64);}, m => {m.objects[0].sha256='0'.repeat(64);}, m => {m.objects.pop();}, m => {m.emitted.pop();}]) {
    const altered=structuredClone(matrix);change(altered);
    assert.throws(()=>reviewHmlOverlayObjects(altered,sources),/HML_OVERLAY_MATRIX_CHANGED/);
  }
  assert.throws(()=>reviewHmlOverlayObjects({...matrix,canApply:true},sources),/HML_OVERLAY_NOT_EXECUTABLE/);
  assert.throws(()=>reviewHmlOverlayObjects({...matrix,completeMigration:true},sources),/HML_OVERLAY_NOT_EXECUTABLE/);
  const pin=matrix.sources[0].path;
  assert.throws(()=>reviewHmlOverlayObjects(matrix,{...sources,[pin]:sources[pin]+'\n-- mutation'}),/HML_OVERLAY_SOURCE_CHANGED/);
  assert.throws(()=>reviewHmlOverlayObjects(matrix,{...sources,extra:'SELECT 1'}),/HML_CLIENTE_METADATA_INVALID/);
  const ref=structuredClone(matrix);ref.relationReviews.extra={reviewHead:'a'.repeat(40),sourcePins:[matrix.sources[0]]};
  const extra=reviewHmlOverlayObjects(ref,sources);assert.ok(extra.objects.some(x=>x.sourceReviewReferences.some(r=>r.relation==='extra')));assert.equal(extra.objects[0].perStatementAcceptanceProven,false);
  const cli=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/vps/hml-bootstrap.mjs',import.meta.url)),'--review-overlay'],{encoding:'utf8',env:{PATH:process.env.PATH,NODE_ENV:'production',DATABASE_URL:'postgresql://forbidden.invalid/never'},timeout:5000}));
  assert.deepEqual(cli,report);
  assert.throws(()=>execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/vps/hml-bootstrap.mjs',import.meta.url)),'--review-overlay','SYNTHETIC-DO-NOT-ECHO'],{encoding:'utf8',stdio:'pipe',timeout:5000}),err=>err.status===1&&String(err.stderr).trim()==='HML_OVERLAY_REVIEW_FAILED'&&!String(err.stderr).includes('SYNTHETIC-DO-NOT-ECHO')&&String(err.stdout)==='');
});

test('HML access review validates private credentials and confines network egress', async () => {
  const accessReview = { apiKey: 'synthetic-key', model: 'fixture-model' };
  assert.deepEqual(validateHmlConfig({ ...fixture(), accessReview }).accessReview, accessReview);
  for (const invalid of [{ ...accessReview, origin: 'https://example.com' },
    { ...accessReview, apiKey: 'invalid key' }, { ...accessReview, model: 'invalid model' }]) {
    assert.throws(() => validateHmlConfig({ ...fixture(), accessReview: invalid }));
  }

  const endpoint = 'https://api.openai.com/v1/responses';
  const calls = [];
  const fetchReview = hmlAccessReviewFetch(async (...args) => calls.push(args));
  await fetchReview(endpoint, { method: 'POST', redirect: 'follow' });
  assert.throws(() => fetchReview(endpoint, { method: 'GET' }), /HML_EXTERNAL_EFFECT_BLOCKED/);
  for (const target of [endpoint + '?x=1', endpoint + '/other', 'https://example.com/v1/responses']) {
    assert.throws(() => fetchReview(target, { method: 'POST' }), /HML_EXTERNAL_EFFECT_BLOCKED/);
  }
  assert.deepEqual(calls, [[endpoint, { method: 'POST', redirect: 'error' }]]);
});
