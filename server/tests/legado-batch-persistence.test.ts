import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_IDS as ID } from '../scripts/seedDevIds.ts';
import { persistirPlanoClientesLegado } from '../../scripts/legado/staging-checkpoint.mjs';
import {localCrmFixture} from './helpers/crmFixture.ts';
import {batchDependencies,nestedPgliteClient,syntheticBatch,sha} from './helpers/legadoBatchFixture.ts';
import {persistirLoteClientesLegado,reverterLoteClientesLegado,prepararPersistenciaClientesLegado}
  from '../../scripts/legado/staging-persistence.mjs';

test('canonical migration receipt: failures, replay, source derivation and bounded reversal (PGlite)',async()=>{
  const f=await localCrmFixture();
  try {
    const deps=batchDependencies(nestedPgliteClient(f.admin));
    const input=await syntheticBatch(deps,3);
    const count=async()=>Number((await f.admin.query('SELECT count(*)::int AS n FROM clientes')).rows[0].n);
    const before=await count();
    const fail=()=>{throw Error('SYNTHETIC_INTERRUPT');};
    await assert.rejects(persistirLoteClientesLegado(input,{...deps,hooks:{beforeTransaction:fail}}),/SYNTHETIC_INTERRUPT/);
    assert.equal(await count(),before);
    await assert.rejects(persistirLoteClientesLegado(input,{...deps,hooks:{afterWrite:fail}}),/SYNTHETIC_INTERRUPT/);
    assert.equal(await count(),before);
    const badAudit={append:async()=>{throw Error('SYNTHETIC_AUDIT_FAILURE');},listByEntity:deps.audit.listByEntity.bind(deps.audit)};
    await assert.rejects(persistirLoteClientesLegado(input,{...deps,audit:badAudit}),/SYNTHETIC_AUDIT_FAILURE/);
    assert.equal(await count(),before);
    await assert.rejects(persistirLoteClientesLegado(input,{...deps,hooks:{afterCommit:fail}}),/SYNTHETIC_INTERRUPT/);
    assert.equal(await count(),before+3);
    await assert.rejects(persistirLoteClientesLegado(input,{...deps,hooks:{checkpoint:fail}}),/SYNTHETIC_INTERRUPT/);
    assert.equal(await count(),before+3);
    const applied=await persistirLoteClientesLegado(input,deps);
    assert.equal(applied.replayed,true);assert.equal(applied.items.length,3);
    assert(applied.items.every(item=>item.pending.some(x=>x.field==='COMENTARIO')));
    const altered=JSON.parse(input.sourceBytes.toString());altered.rows.cliente[0].nome='Changed';
    const bytes=Buffer.from(JSON.stringify(altered));
    assert.throws(()=>prepararPersistenciaClientesLegado({...input,sourceBytes:bytes,sourceSha256:sha(bytes)},deps.schemas),/SOURCE_DERIVATION/);
    assert.throws(()=>prepararPersistenciaClientesLegado({...input,sourceBytes:bytes},deps.schemas),/SOURCE_BYTES/);
    await assert.rejects(persistirLoteClientesLegado({...input,manifestSha256:'0'.repeat(64)},deps),/MANIFEST_CHANGED/);
    const changedRun={...input,batchSize:1,batchIndex:1};
    const changedPlan=prepararPersistenciaClientesLegado(changedRun,deps.schemas);
    await assert.rejects(persistirLoteClientesLegado({...changedRun,manifestSha256:changedPlan.manifestSha256},deps),/MANIFEST_CHANGED/);
    const wrongTarget={...input,target:{...input.target,schemaOid:input.target.schemaOid+1}};
    const wrongPlan=prepararPersistenciaClientesLegado(wrongTarget,deps.schemas);
    await assert.rejects(persistirLoteClientesLegado({...wrongTarget,manifestSha256:wrongPlan.manifestSha256},deps),/PHYSICAL_TARGET/);
    const id=applied.items[0].id;
    assert.equal((await f.admin.query('SELECT telefone FROM clientes WHERE id=$1',[id])).rows[0].telefone,'001100000000');
    await deps.db.withTenantContext!(input.ctx,()=>deps.service.update(input.ctx,id,{telefone:'AUTHORIZED_MANUAL_CHANGE'}));
    await assert.rejects(persistirLoteClientesLegado(input,deps),/POSTIMAGE_CHANGED/);
    await assert.rejects(reverterLoteClientesLegado(input,deps),/POSTIMAGE_CHANGED/);
    assert.equal(await count(),before+3);
    const reverseInput=await syntheticBatch(deps,2,100);
    const second=await persistirLoteClientesLegado(reverseInput,deps);
    const reversed=await reverterLoteClientesLegado(reverseInput,deps);
    assert.equal(reversed.items.length,2);assert.equal(reversed.replayed,false);
    assert.equal((await reverterLoteClientesLegado(reverseInput,deps)).replayed,true);
    await assert.rejects(persistirLoteClientesLegado(reverseInput,deps),/BATCH_REVERSED/);
    for(const item of second.items)assert.equal((await f.admin.query('SELECT ativo FROM clientes WHERE id=$1',[item.id])).rows[0].ativo,false);
    assert.equal((await f.admin.query('SELECT telefone FROM clientes WHERE id=$1',[id])).rows[0].telefone,'AUTHORIZED_MANUAL_CHANGE');
    const overlap=await syntheticBatch(deps,3);
    const preserved=await persistirLoteClientesLegado(overlap,deps);
    assert.equal(preserved.items.filter(x=>x.outcome==='PREEXISTING_COMPATIBLE').length,2);
    assert.equal(preserved.items.filter(x=>x.outcome==='TARGET_CONFLICT').length,1);
    assert.equal(preserved.items.filter(x=>x.outcome==='INSERTED').length,0);
    assert.equal((await reverterLoteClientesLegado(overlap,deps)).items.length,0);
    const revocation=await syntheticBatch(deps,1,300);
    let revoked=false;
    const revokeGuard={assertAllowed:async(...args:Parameters<typeof deps.rbac.assertAllowed>)=>{
      if(revoked)throw Error('SYNTHETIC_REVOKED');return deps.rbac.assertAllowed(...args);
    }};
    const beforeRevocation=await count();
    await assert.rejects(persistirLoteClientesLegado(revocation,{...deps,rbac:revokeGuard,
      hooks:{afterWrite:()=>{revoked=true;}}}),/REVOKED/);
    assert.equal(await count(),beforeRevocation);
    const denied={...deps,rbac:{assertAllowed:async()=>{throw Error('SYNTHETIC_PERMISSION_DENIED');}}};
    await assert.rejects(persistirLoteClientesLegado(input,denied),/PERMISSION_DENIED/);
    await assert.rejects(persistirLoteClientesLegado({...input,ctx:{...input.ctx,empresaId:'00000000-0000-4000-8000-000000000001'}},deps),/GROUP_CONTEXT/);
  } finally {await f.close();}
});

test('one migration RUN may exceed 1000 while each transaction remains bounded',async()=>{
  const f=await localCrmFixture();
  try {
    const deps=batchDependencies(nestedPgliteClient(f.admin));
    const source=await syntheticBatch(deps,1001,4000);
    const plan=prepararPersistenciaClientesLegado({...source,batchSize:500},deps.schemas);
    assert.deepEqual(plan.batches.map(batch=>batch.items.length),[500,500,1]);
    assert.equal(new Set(plan.batches.map(batch=>batch.id)).size,3);
    assert.throws(()=>prepararPersistenciaClientesLegado({...source,limit:1002},deps.schemas),/EXCEEDS_SOURCE/);
    assert.throws(()=>prepararPersistenciaClientesLegado({...source,batchSize:1001},deps.schemas),/SELECTION_INVALID/);
  }finally{await f.close();}
});

test('Client plan resumes after the first committed batch and can reverse only the last batch', async () => {
  const f = await localCrmFixture();
  try {
    const deps = batchDependencies(nestedPgliteClient(f.admin));
    const source = { ...await syntheticBatch(deps, 3, 2000), batchSize: 2 };
    const plan = prepararPersistenciaClientesLegado(source, deps.schemas);
    const input = { ...source, manifestSha256: plan.manifestSha256 };
    const approval = {
      partialMastersOnly: true,
      manifestSha256: plan.manifestSha256,
      sourceSha256: plan.manifest.sourceSha256,
      maxRecords: 3,
    };
    const countActive = async (batchId: string) =>
      (await f.admin.query('SELECT count(*)::int AS n FROM clientes WHERE migration_batch=$1 AND ativo', [batchId])).rows[0].n;
    const [first, last] = plan.batches;

    await assert.rejects(persistirPlanoClientesLegado(input, {
      ...deps, hooks: { afterCommit: () => { throw new Error('SYNTHETIC_COMMIT_GAP'); } },
    }, approval), /SYNTHETIC_COMMIT_GAP/);
    assert.equal(await countActive(first.id), 2);
    assert.equal(await countActive(last.id), 0);

    const resumed = await persistirPlanoClientesLegado(input, deps, approval);
    assert.equal(resumed.replayedBatches, 1);
    assert.equal(resumed.newlyInserted, 1);
    const replay = await persistirPlanoClientesLegado(input, deps, approval);
    assert.equal(replay.newlyInserted, 0);
    assert.equal(replay.replayedBatches, 2);
    assert.deepEqual(resumed.receipts.map(r => r.replayed), [true, false]);
    const expected = plan.manifest.selection.map(s => ['INSERTED', s.index, s.nativeKey, s.payloadSha256]);
    for (const result of [resumed, replay]) {
      const items = result.receipts.flatMap(r => r.items);
      assert.equal(new Set(items.map(i => i.id)).size, 3);
      assert.deepEqual(items.map(i => [i.outcome, i.sourceIndex, i.nativeKey, i.payloadSha256]), expected);
      assert.deepEqual(items.map(i => i.appliedPayloadSha256), plan.batches.flatMap(b =>
        b.items.map(({payload}) => sha(JSON.stringify(payload, Object.keys(payload).sort())))));
    }
    assert.equal(await countActive(first.id), 2);
    assert.equal(await countActive(last.id), 1);

    // Simulate a pre-fix receipt on read only. Never rewrite the audit row.
    const audit = deps.audit;
    let corrupt = false;
    const oldAudit = {
      append: audit.append.bind(audit),
      async listByEntity(...args: Parameters<typeof audit.listByEntity>) {
        const entries = await audit.listByEntity(...args);
        if (args[0] === 'LegacyClientImportBatch' && args[1] === first.id) {
          const stored = entries.filter(e => e.action === 'create');
          assert.equal(stored.length, 1);
          const receipt = structuredClone(stored[0].afterData) as typeof resumed.receipts[number];
          assert.deepEqual(receipt.items, resumed.receipts[0].items);
          for (const item of receipt.items) {
            item.payloadSha256 = corrupt ? '0'.repeat(64) : item.appliedPayloadSha256;
            delete item.appliedPayloadSha256;
          }
          return [{...stored[0], afterData: receipt}];
        }
        return entries;
      },
    };
    const oldDeps = {...deps, audit: oldAudit};
    const legacy = await persistirPlanoClientesLegado(input, oldDeps, approval);
    assert.deepEqual(legacy.receipts, replay.receipts);
    corrupt = true;
    await assert.rejects(persistirPlanoClientesLegado(input, oldDeps, approval), /LEGACY_BATCH_RECEIPT_MISMATCH/);
    await assert.rejects(reverterLoteClientesLegado({...input, batchIndex: first.index}, oldDeps),
      /LEGACY_BATCH_RECEIPT_MISMATCH/);
    const reversal = { ...input, batchIndex: last.index };
    assert.equal((await reverterLoteClientesLegado(reversal, deps)).items.length, 1);
    assert.equal((await reverterLoteClientesLegado(reversal, deps)).replayed, true);
    assert.equal(await countActive(first.id), 2);
    assert.equal(await countActive(last.id), 0);
  } finally {
    await f.close();
  }
});

test('Client import keeps the approved UUID spelling across SQL replay and reversal (PGlite)', async () => {
  const f = await localCrmFixture();
  try {
    const deps = batchDependencies(nestedPgliteClient(f.admin));
    const permissions = {Cadastros:{cliente:['visualizar','criar','importar','inativar']}};
    const actions = async (entity:string, id:string) =>
      (await deps.audit.listByEntity(entity,id)).map(e=>e.action).sort();
    for (const [offset,groupId] of [[6000,ID.groupA],[6001,ID.groupA.toUpperCase()]] as const) {
      const source = await syntheticBatch(deps,1,offset);
      const ctx = {...source.ctx, actorId:source.ctx.actorId.toUpperCase(), groupId};
      deps.rbac.link({...ctx, permissions});
      const plan = prepararPersistenciaClientesLegado({...source,ctx},deps.schemas);
      const {manifestSha256} = plan;
      const input = {...source,ctx,manifestSha256};
      assert.equal(plan.manifest.context.actorId,ctx.actorId);
      assert.equal(plan.manifest.context.groupId,ctx.groupId);
      await assert.rejects(persistirLoteClientesLegado(input,{...deps,
        hooks:{afterCommit:()=>{throw Error('COMMIT_GAP');}}}),/COMMIT_GAP/);
      const resumed = await persistirLoteClientesLegado(input,deps);
      assert.equal(resumed.replayed,true);
      assert.equal(resumed.manifestSha256,manifestSha256);
      assert.equal(resumed.items[0].outcome,'INSERTED');
      await assert.rejects(reverterLoteClientesLegado({...input,ctx:source.ctx},deps),/LEGACY_MANIFEST_CHANGED/);
      for (const [otherGroup,reason] of [[groupId,/LEGACY_RECEIPT_ACTOR_MISMATCH/],
        [ID.groupB,/LEGACY_RUN_NOT_FOUND/]] as const) {
        const other = {...source,ctx:{...ctx,actorId:ID.runtimeActorB,groupId:otherGroup}};
        deps.rbac.link({...other.ctx,permissions});
        const otherPlan = prepararPersistenciaClientesLegado(other,deps.schemas);
        await assert.rejects(reverterLoteClientesLegado({...other,manifestSha256:otherPlan.manifestSha256},deps),reason);
      }
      deps.rbac.link({...ctx,permissions:{Cadastros:{cliente:['visualizar','importar']}}});
      await assert.rejects(reverterLoteClientesLegado(input,deps),{code:'PERMISSION_DENIED'});
      deps.rbac.link({...ctx,permissions});
      for (const replayed of [false,true]) {
        const rev = await reverterLoteClientesLegado(input,deps);
        assert.equal(rev.replayed,replayed);
        assert.equal(rev.manifestSha256,manifestSha256);
      }
      const batchId = plan.batches[0].id;
      assert.deepEqual(await actions('LegacyClientImportRun',input.runId),['create']);
      assert.deepEqual(await actions('LegacyClientImportBatch',batchId),['create','inactivate']);
      assert.deepEqual(await actions('Cliente',resumed.items[0].id),['create','soft_delete']);
      const rows = await f.admin.query('SELECT id,ativo FROM clientes WHERE migration_batch=$1',[batchId]);
      assert.deepEqual(rows.rows,[{id:resumed.items[0].id,ativo:false}]);
    }
  } finally { await f.close(); }
});

test('Client import binds every batch to one run UUID, including historical mixed-case receipts (PGlite)', async () => {
  const f = await localCrmFixture();
  try {
    const deps = batchDependencies(nestedPgliteClient(f.admin));
    const runEntity = 'LegacyClientImportRun';
    for (const [offset,runId] of [[7000,'abcdef01-abcd-4000-8000-abcdefabcdef'],
      [7002,'ABCDEF02-ABCD-4000-8000-ABCDEFABCDEF'],[7004,'AbCDef03-AbCd-4000-8000-ABCdefABCdef']] as const) {
      const source = {...await syntheticBatch(deps,2,offset),runId,batchSize:1};
      const plan = prepararPersistenciaClientesLegado(source,deps.schemas);
      const input = {...source,manifestSha256:plan.manifestSha256};
      assert.equal(plan.manifest.runId,runId);
      // Older versions wrote the literal UUID to entity_id. Keep that receipt intact.
      const audit = deps.audit;
      const historical = {
        listByEntity: audit.listByEntity.bind(audit),
        append: (entry: Parameters<typeof audit.append>[0], q?: Parameters<typeof audit.append>[1]) =>
          audit.append(entry.entity === runEntity ? {...entry,entityId:runId} : entry,q),
      };
      const first = await persistirLoteClientesLegado(input,{...deps,audit:historical});
      assert.equal(first.items[0].outcome,'INSERTED');
      const alias = {...input,batchIndex:1,runId:runId === runId.toLowerCase() ? runId.toUpperCase() : runId.toLowerCase()};
      const changed = prepararPersistenciaClientesLegado(alias,deps.schemas);
      assert.notEqual(changed.manifestSha256,input.manifestSha256);
      assert.equal(changed.batches[1].id,plan.batches[1].id);
      let writes = 0;
      await assert.rejects(persistirLoteClientesLegado({...alias,manifestSha256:changed.manifestSha256},
        {...deps,hooks:{afterWrite:()=>{writes++;}}}),/LEGACY_MANIFEST_CHANGED/);
      assert.equal(writes,0);
      assert.deepEqual(await audit.listByEntity('LegacyClientImportBatch',plan.batches[1].id),[]);
      assert.equal((await persistirLoteClientesLegado(input,deps)).replayed,true);
      const next = {...input,batchIndex:1};
      assert.equal((await persistirLoteClientesLegado(next,deps)).items[0].outcome,'INSERTED');
      for (const batch of [next,input]) {
        const reversal = await reverterLoteClientesLegado(batch,deps);
        assert.equal(reversal.manifestSha256,input.manifestSha256);
        assert.equal((await reverterLoteClientesLegado(batch,deps)).replayed,true);
      }
      const receipts = await f.admin.query(
        'SELECT entity_id FROM audit_logs WHERE group_id=$1 AND entity=$2 AND lower(entity_id)=$3',
        [input.ctx.groupId,runEntity,runId.toLowerCase()]);
      assert.deepEqual(receipts.rows,[{entity_id:runId}]);
    }
  } finally { await f.close(); }
});
