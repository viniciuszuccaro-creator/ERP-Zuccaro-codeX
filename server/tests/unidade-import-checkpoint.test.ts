import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';import {bindUnidadeImport} from '../../scripts/legado/unidade-import-checkpoint.mjs';import {PostgresUnidadeRepository} from '../src/repositories/postgresCadastroRepositories.ts';import {PostgresAuditRepository} from '../src/audit/auditRepository.ts';import {TenantCrudService} from '../src/services/tenantCrudService.ts';import {unidadeCreateSchemaWithCodigo,unidadeUpdateSchema} from '../src/repositories/cadastroTypes.ts';
function bindSyntheticUnits(ids: unknown[], codes: string[], overrides: Record<string, unknown>[] = []) {
  const ctx = { groupId: '11111111-1111-4111-8111-111111111111', actorId: '77777777-1111-4111-8111-777777777777' };
  const rows = ids.map((id, i) => ({ id, group_id: 'fixture-group', sigla: codes[i], codigo: 'UT'+codes[i],
    nome_completo: 'Synthetic unit '+codes[i], ativo: true, usa_em_producao: false, ...overrides[i] }));
  const bytes = Buffer.from(JSON.stringify({ destination: { groupId: ctx.groupId },
    source: { entity: 'UnidadeMedida', count: rows.length }, rows }));
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const unexpected = () => assert.fail('Invalid manifest reached a transaction or write');
  return bindUnidadeImport({ ctx, bytes, sha256,
    db: { withTenantContext: unexpected, withTransaction: unexpected },
    service: {
      isCreatePayloadValid: (payload: unknown) => unidadeCreateSchemaWithCodigo.safeParse(payload).success,
      create: unexpected,
    }, audit: { append: unexpected }, rbacGuard: { assertAllowed: unexpected },
  });
}

for (const invalid of [
  { nome_completo: '   ' }, { sigla: 'A'.repeat(21) }, { codigo: '0'.repeat(65) }, { usa_em_vendas: 'false' },
]) {
  for (const index of [0, 1]) {
    test(`Unit import rejects invalid ${Object.keys(invalid)[0]} in row ${index + 1} before transactions`, () => {
      const overrides = index === 0 ? [invalid, {}] : [{}, invalid];
      assert.throws(() => bindSyntheticUnits(['0012', '12'], ['A', 'B'], overrides),
        { message: 'UNIT_IMPORT_MANIFEST_INVALID' });
    });
  }
}

test('Unit import accepts creation limits after trimming', () => {
  assert.doesNotThrow(() => bindSyntheticUnits(['0012', '12'], ['A', 'B'], [{
    nome_completo: ' ' + 'N'.repeat(120), sigla: 'A'.repeat(20) + ' ', codigo: '0'.repeat(64), usa_em_vendas: false,
  }]));
});

for (const id of [['0012'], { code: '0012' }]) {
  for (const codes of [['A', 'B'], ['B', 'A']]) {
    test(`Unit import rejects repeated ${Array.isArray(id) ? 'array' : 'object'} IDs before writes (${codes.join(',')})`, () => {
      assert.throws(() => bindSyntheticUnits([id, id], codes), { message: 'UNIT_IMPORT_MANIFEST_INVALID' });
    });
  }
}

test('Unit import validates each source ID without coercing literal codes', () => {
  const bind = (id: unknown) => bindSyntheticUnits(['0012', '12', id], ['A', 'B', 'C']);
  for (const id of [true, '   ', 0, 1.5, Number.MAX_SAFE_INTEGER + 1, '12', ['12'], { code: '12' }]) {
    assert.throws(() => bind(id), { message: 'UNIT_IMPORT_MANIFEST_INVALID' });
  }
  assert.doesNotThrow(() => bind(12));
});

test('Unit import keeps committed checkpoints and preserves later edits', async t => {
const group='11111111-1111-4111-8111-111111111111';
const m={destination:{groupId:group},source:{entity:'UnidadeMedida',count:14},
rows:Array.from({length:14},(_,i)=>({id:i===1?'0012':String(i),group_id:'fixture-group',sigla:'UT'+i,codigo:'UT'+i,
nome_completo:'Synthetic unit '+i,ativo:true,usa_em_producao:false}))};
const bytes=Buffer.from(JSON.stringify(m)),sha256=createHash('sha256').update(bytes).digest('hex');
const pg=new PGlite();
try{
for(const f of ['001_foundation.sql','003_marcas_pilot.sql','004_tenant_integrity.sql','005_cadastros_simples.sql','009_clientes_master_data.sql'])await pg.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8').replace(/CREATE EXTENSION IF NOT EXISTS pgcrypto;/i,''));
await pg.query('insert into groups(id,nome_do_grupo) values($1,$2)',[group,'TEST']);
await pg.exec(`ALTER TABLE unidades_medida ADD codigo text; CREATE UNIQUE INDEX unit_code ON unidades_medida(group_id,lower(codigo));
CREATE ROLE unit_test NOLOGIN NOSUPERUSER NOBYPASSRLS;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY; ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY;
GRANT SELECT,INSERT ON unidades_medida,entity_code_sequences,audit_logs TO unit_test;
GRANT UPDATE(ativo) ON unidades_medida TO unit_test;
GRANT UPDATE(next_value,updated_at) ON entity_code_sequences TO unit_test;
GRANT EXECUTE ON FUNCTION reserve_entity_codigo(uuid,text,int) TO unit_test;
CREATE POLICY unit_test ON unidades_medida TO unit_test USING (group_id = current_setting('app.group_id')::uuid AND empresa_id IS NULL);
CREATE POLICY unit_test ON audit_logs TO unit_test USING (group_id = current_setting('app.group_id')::uuid AND entity='UnidadeMedida' AND empresa_id IS NULL);
CREATE POLICY unit_test ON entity_code_sequences TO unit_test USING (group_id = current_setting('app.group_id')::uuid AND entity_name='UnidadeMedida');`);
let tx;const db={query:(s,p)=>tx.query(s,p),withTenantContext:(_c,fn)=>fn(),withTransaction:fn=>pg.transaction(async t=>{tx=t;await t.query('SET LOCAL ROLE unit_test');await t.query("SELECT set_config('app.group_id',$1,true)",[group]);try{return await fn(t)}finally{tx=undefined}})};
const audit=new PostgresAuditRepository(db);const service=new TenantCrudService(new PostgresUnidadeRepository(db),audit,{assertEmpresaInGroup:async(_g,e)=>assert.equal(e,undefined)}, {entityName:'UnidadeMedida',notFoundCode:'UNIDADE_NOT_FOUND',createSchema:unidadeCreateSchemaWithCodigo,updateSchema:unidadeUpdateSchema,getEmpresaId:r=>r.empresa_id,resolveEmpresaIdFromCreate:r=>r.empresa_id,resolveEmpresaIdFromUpdate:r=>r.empresa_id});
const bind=()=>bindUnidadeImport({db,service,audit,rbacGuard:{assertAllowed:async(c,m,s,a)=>{assert.equal(c.groupId,group);assert.equal(m,'Cadastros');assert.equal(s,'unidade_medida');assert.ok(['criar','inativar'].includes(a))}},ctx:{groupId:group,actorId:'77777777-1111-4111-8111-777777777777'},bytes,sha256});
await assert.rejects(async () => {
  const first = bind();
  for (const row of m.rows.slice(0, 7)) assert.equal((await first.apply(row.id)).state, 'inserted');
  throw new Error('simulated failure after the seventh commit');
}, /failure after the seventh commit/);
const a = bind();
const ids = [];
for (const [index, row] of m.rows.entries()) {
  const result = await a.apply(row.id);
  assert.equal(result.state, index < 7 ? 'reused' : 'inserted');
  ids.push(result.id);
}
assert.notEqual(ids[1], ids[12]);
for (const [index, row] of m.rows.entries()) {
  assert.deepEqual(await a.apply(row.id), { state: 'reused', id: ids[index] });
}
await pg.query("update unidades_medida set nome_completo='edicao posterior' where id=$1",[ids[0]]);assert.equal((await a.reverse(m.rows[0].id)).state,'changed');for(const r of m.rows.slice(1)){assert.equal((await a.reverse(r.id)).state,'reversed');assert.equal((await a.reverse(r.id)).state,'reversed')}
const rows=(await pg.query("select count(*)::int n,count(*) filter(where ativo)::int active from unidades_medida")).rows[0];assert.equal(rows.n,14);assert.equal(rows.active,1);assert.equal((await pg.query("select count(*)::int n from audit_logs")).rows[0].n,41);

await t.test('Unit import reverses only unchanged checkpoints of a partially committed legacy manifest', async () => {
  const legacyRows = ['0012', '12', '13'].map((id, i) => ({
    ...m.rows[i], id, codigo: 'HX' + i, sigla: 'HX' + i, nome_completo: i === 2 ? ' ' : 'History ' + i,
  }));
  const original = Buffer.from(JSON.stringify({ ...m, source: { ...m.source, count: 3 }, rows: legacyRows }));
  const digest = createHash('sha256').update(original).digest('hex');
  const options = {
    db, service, audit, ctx: { groupId: group, actorId: '77777777-1111-4111-8111-777777777777' },
    bytes: original, sha256: digest,
    rbacGuard: { assertAllowed: async (ctx, module, section, action) => {
      assert.deepEqual([ctx.groupId, module, section, action], [group, 'Cadastros', 'unidade_medida', 'inativar']);
    } },
  };
  // The old importer validated each row only at creation. Keep the real service and transactions.
  const legacy = bindUnidadeImport({ ...options,
    service: { isCreatePayloadValid: () => true, create: service.create.bind(service) },
    rbacGuard: { assertAllowed: async (_ctx, _module, _section, action) => assert.equal(action, 'criar') },
  });
  const committed: string[] = [];
  await assert.rejects(legacy.runManifest({ mode: 'apply', onCommitted: r => committed.push(r.id) }),
    /Invalid UnidadeMedida payload/);
  assert.equal(committed.length, 2);
  await pg.query("UPDATE unidades_medida SET nome_completo='Later edit' WHERE id=$1", [committed[1]]);
  assert.throws(() => bindUnidadeImport(options), /UNIT_IMPORT_MANIFEST_INVALID/);
  const recovery = { ...options, reverseOnly: true };
  assert.throws(() => bindUnidadeImport({ ...recovery, sha256 }), /UNIT_IMPORT_SCOPE_OR_HASH/);
  const denied = bindUnidadeImport({ ...recovery,
    rbacGuard: { assertAllowed: async () => { throw new Error('RBAC_DENIED'); } },
  });
  await assert.rejects(async () => denied.reverse('0012'), /RBAC_DENIED/);
  const job = bindUnidadeImport(recovery);
  await assert.rejects(async () => job.apply('0012'), /UNIT_IMPORT_REVERSE_ONLY/);
  await assert.rejects(async () => job.runManifest({ mode: 'apply' }), /UNIT_IMPORT_REVERSE_ONLY/);
  const totals = { reversed: 1, changed: 1, not_applied: 1 };
  assert.deepEqual(await job.runManifest({ mode: 'reverse' }), totals);
  assert.deepEqual(await bindUnidadeImport(recovery).runManifest({ mode: 'reverse' }), totals);
  assert.deepEqual((await pg.query("SELECT ativo,nome_completo FROM unidades_medida WHERE sigla LIKE 'HX%' ORDER BY sigla")).rows,
    [{ ativo: false, nome_completo: 'History 0' }, { ativo: true, nome_completo: 'Later edit' }]);
  const key = 'legacy-unit:' + createHash('sha256').update(JSON.stringify([group, digest, '0012'])).digest('hex');
  assert.deepEqual((await pg.query("SELECT entity_id FROM audit_logs WHERE request_id=$1 AND action='inactivate'", [key])).rows,
    [{ entity_id: committed[0] }]);
});

for (const [index, { invalidId, edited = false, repeated = false }] of [
  { invalidId: ['0012'] }, { invalidId: '   ' }, { invalidId: true }, { invalidId: { code: '0012' }, edited: true },
  { invalidId: ['legacy'], repeated: true },
].entries()) {
  await t.test(`Unit rollback keeps the original hash with a later invalid ID (${JSON.stringify(invalidId)})`, async () => {
    const ctx = { groupId: group, actorId: '77777777-1111-4111-8111-777777777777' };
    const first = { ...m.rows[0], id: '0012', codigo: 'RX' + index, sigla: 'RX' + index };
    const second = { ...m.rows[1], id: invalidId, codigo: 'RY' + index, sigla: 'RY' + index };
    const rows = [first, second];
    if (repeated) rows.push({ ...second, codigo: 'RZ' + index, sigla: 'RZ' + index });
    const original = Buffer.from(JSON.stringify({ ...m, source: { ...m.source, count: rows.length }, rows }));
    const digest = createHash('sha256').update(original).digest('hex');
    const options = { db, service, audit, ctx, bytes: original, sha256: digest,
      rbacGuard: { assertAllowed: async (c, module, section, action) => {
        assert.deepEqual([c.groupId, module, section, action], [group, 'Cadastros', 'unidade_medida', 'inativar']);
      } },
    };
    assert.throws(() => bindUnidadeImport(options), /UNIT_IMPORT_MANIFEST_INVALID/);

    // Recreate the old first commit, keyed by the original manifest.
    const requestId = 'legacy-unit:' + createHash('sha256').update(JSON.stringify([group, digest, first.id])).digest('hex');
    const createCheckpoint = (row: Pick<typeof first, 'codigo' | 'sigla' | 'nome_completo' | 'ativo'>, requestId: string) => db.withTransaction(async q => {
      await q.query("SET LOCAL TIME ZONE 'UTC'");
      const { codigo, sigla, nome_completo, ativo } = row;
      const created = await service.create({ ...ctx, requestId }, { codigo, sigla, nome_completo, ativo });
      const image = (await q.query('SELECT to_jsonb(u)::text AS image FROM unidades_medida u WHERE id=$1', [created.id])).rows[0].image;
      await audit.append({ ...ctx, requestId, entity: 'UnidadeMedida', entityId: created.id, action: 'link',
        afterData: { fingerprint: createHash('sha256').update(image).digest('hex') } }, q);
      return created;
    });
    const unit = await createCheckpoint(first, requestId);
    const recovery = { ...options, reverseOnly: true };
    const denied = bindUnidadeImport({ ...recovery, rbacGuard: { assertAllowed: async () => { throw new Error('RBAC_DENIED'); } } });
    await assert.rejects(async () => denied.reverse(first.id), /RBAC_DENIED/);
    const job = bindUnidadeImport(recovery);
    assert.throws(() => job.apply(first.id), /UNIT_IMPORT_REVERSE_ONLY/);
    await assert.rejects(job.runManifest({ mode: 'apply' }), /UNIT_IMPORT_REVERSE_ONLY/);
    const changedBytes = Buffer.concat([original, Buffer.from('\n')]);
    const changed = bindUnidadeImport({ ...recovery, bytes: changedBytes, sha256: createHash('sha256').update(changedBytes).digest('hex') });
    assert.deepEqual(await changed.reverse(first.id), { state: 'not_applied' });
    if (edited) await pg.query("UPDATE unidades_medida SET nome_completo='Later edit' WHERE id=$1", [unit.id]);
    const expected = { [edited ? 'changed' : 'reversed']: 1, not_applied: rows.length - 1 };
    for (let attempt = 0; attempt < 2; attempt++) {
      assert.deepEqual(await bindUnidadeImport(recovery).runManifest({ mode: 'reverse' }), expected);
    }
    assert.deepEqual((await pg.query('SELECT id,ativo FROM unidades_medida WHERE codigo IN ($1,$2)', [first.codigo, second.codigo])).rows,
      [{ id: unit.id, ativo: edited }]);
    assert.deepEqual((await pg.query("SELECT entity_id FROM audit_logs WHERE request_id=$1 AND action='inactivate'", [requestId])).rows,
      edited ? [] : [{ entity_id: unit.id }]);
    if (repeated) {
      const sharedKey = 'legacy-unit:' + createHash('sha256').update(JSON.stringify([group, digest, second.id])).digest('hex');
      const ambiguous = await createCheckpoint(second, sharedKey);
      await assert.rejects(job.runManifest({ mode: 'reverse' }), /UNIT_IMPORT_CHECKPOINT_CONFLICT/);
      assert.equal((await pg.query('SELECT ativo FROM unidades_medida WHERE id=$1', [ambiguous.id])).rows[0].ativo, true);
    }
  });
}
}finally{await pg.close()}
});
