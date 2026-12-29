import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {bindMarcaImport} from '../../scripts/legado/marca-import-checkpoint.mjs';
import {createApp} from '../src/app.ts';
import {loadConfig} from '../src/config/env.ts';
import {authColumnGrants} from './helpers/authBootstrapFixture.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {realCrmFixture} from './helpers/crmPostgresFixture.ts';
import {localCrmFixture,ROLE} from './helpers/crmFixture.ts';
import {MarcaService} from '../src/services/marcaService.ts';
import { marcaCreateSchema, marcaUpdateSchema } from '../src/repositories/marcaTypes.ts';
import {PostgresMarcaRepository} from '../src/repositories/postgresMarcaRepository.ts';
import {PostgresAuditRepository} from '../src/audit/auditRepository.ts';
import {PostgresTenantGuard} from '../src/db/tenantGuard.ts';
import {PostgresRbacGuard} from '../src/db/rbacGuard.ts';
import {createPoolDbClient} from '../src/db/client.ts';
import {SEED_IDS as I} from '../scripts/seedDevIds.ts';
async function prove(f:any,role:string){try{
 await f.exec(`GRANT SELECT,INSERT,UPDATE ON marcas TO ${role};GRANT SELECT ON empresas TO ${role};CREATE POLICY fixture_marca ON marcas FOR ALL TO ${role} USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid) WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid);CREATE POLICY fixture_empresa_marca ON empresas FOR SELECT TO ${role} USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid);`);
 const s=new MarcaService(new PostgresMarcaRepository(f.data),new PostgresAuditRepository(f.data),new PostgresTenantGuard(f.data),new PostgresRbacGuard(f.data),f.data);
 const ctx={groupId:I.groupA,empresaId:I.empresaA,actorId:I.runtimeActorA,requestId:'synthetic-atomic'};
 const row=await s.create(ctx,{nome_marca:'Atomic',pais_origem:'Brasil'});
 assert((await s.list(ctx,{groupId:I.groupB,empresaId:I.empresaB} as any)).some(item=>item.id===row.id));
 const before=(await f.admin.query('SELECT next_value FROM entity_code_sequences WHERE group_id=$1 AND entity_name=$2',[I.groupA,'Marca'])).rows[0].next_value;
 await f.exec(`CREATE FUNCTION fixture_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.entity='Marca' THEN RAISE EXCEPTION 'synthetic audit failure'; END IF; RETURN NEW; END $$;CREATE TRIGGER fixture_fail BEFORE INSERT ON audit_logs FOR EACH ROW EXECUTE FUNCTION fixture_fail_audit();`);
 await assert.rejects(()=>s.create(ctx,{nome_marca:'Must rollback'}),/synthetic audit failure/);
 assert.equal((await f.admin.query("SELECT count(*)::int n FROM marcas WHERE nome_marca='Must rollback'")).rows[0].n,0);
 assert.equal((await f.admin.query('SELECT next_value FROM entity_code_sequences WHERE group_id=$1 AND entity_name=$2',[I.groupA,'Marca'])).rows[0].next_value,before);
 const auditBefore=(await f.admin.query("SELECT count(*)::int n FROM audit_logs WHERE entity='Marca'" )).rows[0].n;
 await assert.rejects(()=>s.softDelete(ctx,row.id),/synthetic audit failure/);
 assert.equal((await f.admin.query('SELECT ativo FROM marcas WHERE id=$1',[row.id])).rows[0].ativo,true);
 assert.equal((await f.admin.query("SELECT count(*)::int n FROM audit_logs WHERE entity='Marca'")).rows[0].n,auditBefore);
 await assert.rejects(()=>s.update(ctx,row.id,{descricao:'Must rollback'}),/synthetic audit failure/);
 assert.equal((await f.admin.query('SELECT descricao FROM marcas WHERE id=$1',[row.id])).rows[0].descricao,null);
 await f.exec('DROP TRIGGER fixture_fail ON audit_logs');await s.update(ctx,row.id,{descricao:'Preserved'});
 await f.exec(`REVOKE UPDATE ON marcas FROM ${role}; GRANT UPDATE(ativo) ON marcas TO ${role};`);
 await s.softDelete(ctx,row.id);
 await f.exec(`GRANT UPDATE ON marcas TO ${role};`);
 const persisted=(await f.admin.query('SELECT * FROM marcas WHERE id=$1',[row.id])).rows[0];assert.equal(persisted.ativo,false);assert.equal(persisted.pais_origem,'Brasil');assert.equal(persisted.descricao,'Preserved');
 await s.update(ctx,row.id,{ativo:true});
 const reopened=(await f.admin.query('SELECT * FROM marcas WHERE id=$1',[row.id])).rows[0];
 assert.equal(reopened.ativo,true);assert.equal(reopened.codigo,row.codigo);assert.equal(reopened.pais_origem,'Brasil');assert.equal(reopened.descricao,'Preserved');
 assert.equal((await f.admin.query("SELECT count(*)::int n FROM audit_logs WHERE entity='Marca' AND entity_id=$1",[row.id])).rows[0].n,4);
 await Promise.all([s.update(ctx,row.id,{descricao:'Concurrent description'}),s.update(ctx,row.id,{pais_origem:'Concurrent country'})]);
 const edited=(await f.admin.query('SELECT descricao,pais_origem FROM marcas WHERE id=$1',[row.id])).rows[0];
 assert.equal(edited.descricao,'Concurrent description');assert.equal(edited.pais_origem,'Concurrent country');
 const concurrent=await Promise.all([s.create(ctx,{nome_marca:'Concurrent A'}),s.create(ctx,{nome_marca:'Concurrent B'})]);
 assert.notEqual(concurrent[0].codigo,concurrent[1].codigo);assert.notEqual(concurrent[0].id,concurrent[1].id);
 assert.equal((await f.admin.query("SELECT count(*)::int n FROM marcas WHERE nome_marca LIKE 'Concurrent %'")).rows[0].n,2);
 await assert.rejects(()=>s.create({...ctx,groupId:I.groupB},{nome_marca:'Cross tenant'}),e=>e.code==='TENANT_MISMATCH'||e.code==='PERMISSION_DENIED');
 assert.equal((await f.admin.query("SELECT count(*)::int n FROM marcas WHERE nome_marca='Cross tenant'")).rows[0].n,0);
 await proveHttp(f,role);
 await f.exec(`CREATE POLICY fixture_marca_group_audit ON audit_logs FOR INSERT TO ${role}
   WITH CHECK (group_id=NULLIF(current_setting('app.group_id',true),'')::uuid
     AND empresa_id IS NULL AND NULLIF(current_setting('app.empresa_id',true),'') IS NULL
     AND actor_id='${I.runtimeActorA}' AND entity='Marca' AND action='create');`);
 await f.admin.query("INSERT INTO empresas(id,group_id,razao_social) VALUES ($1,$2,'Synthetic second company') ON CONFLICT(id) DO NOTHING",[I.empresaA2,I.groupA]);
 const shared=await s.create({...ctx,empresaId:null},{nome_marca:'Shared group brand'});
 assert.equal(shared.empresa_id,null);
 for(const empresaId of [I.empresaA,I.empresaA2]){
  const companyCtx={...ctx,empresaId};
  assert.equal((await s.list(companyCtx,{})).filter(item=>item.id===shared.id).length,1);
  assert.equal((await s.get(companyCtx,shared.id)).id,shared.id);
  await assert.rejects(()=>s.softDelete(companyCtx,shared.id),e=>e.code==='MARCA_NOT_FOUND');
 }
 assert(!(await s.list({...ctx,groupId:I.groupB,empresaId:I.empresaB,actorId:I.runtimeActorB},{})).some(item=>item.id===shared.id));
 }finally{await f.close();}
}
test('Marca persistent rollback restores record and code sequence',async()=>prove(await localCrmFixture(),ROLE));
if(process.env.DATABASE_URL)test('Marca PostgreSQL real isolated persistence audit rollback and sequence',async()=>{const f=await realCrmFixture(process.env.DATABASE_URL!);await prove(f,f.role);});

if(process.env.DATABASE_URL)test('Marca Grupo: origem, checkpoint, replay e reversao no login restrito',async()=>{
 const f=await realCrmFixture(process.env.DATABASE_URL!,{restrictedLogin:true});
 try {
  const role=f.role;
  await f.admin.query("INSERT INTO empresas(id,group_id,razao_social) VALUES ($1,$2,'Synthetic second company') ON CONFLICT(id) DO NOTHING",[I.empresaA2,I.groupA]);
  await f.exec(`GRANT SELECT,INSERT,UPDATE ON marcas TO ${role}; GRANT SELECT(id,group_id) ON empresas TO ${role};
   CREATE POLICY marca_shared_scope ON marcas FOR ALL TO ${role}
     USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid AND empresa_id IS NULL)
     WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid AND empresa_id IS NULL);
   CREATE POLICY marca_origin_read ON empresas FOR SELECT TO ${role}
     USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid);
   CREATE POLICY marca_group_audit ON audit_logs FOR ALL TO ${role}
     USING(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid AND empresa_id IS NULL AND entity='Marca')
     WITH CHECK(group_id=NULLIF(current_setting('app.group_id',true),'')::uuid AND empresa_id IS NULL
       AND entity='Marca' AND actor_id='${I.runtimeActorA}' AND action IN ('create','link','soft_delete','inactivate'));`);
  assert.ok(f.data.pool);
  const db=createPoolDbClient(f.data.pool);
  const rbacGuard=new PostgresRbacGuard(db), audit=new PostgresAuditRepository(db);
  const service=new MarcaService(new PostgresMarcaRepository(db),audit,new PostgresTenantGuard(db),rbacGuard,db);
  const ctx={groupId:I.groupA,empresaId:null,actorId:I.runtimeActorA};
  const privateMarks=()=>f.admin.query('SELECT to_jsonb(m) AS row FROM marcas m WHERE group_id=$1 AND empresa_id IS NOT NULL ORDER BY id',[I.groupA]);
  const privateBefore=(await privateMarks()).rows;
  const rows=Array.from({length:6},(_,i)=>({id:'source-'+i,codigo:String(i+1).padStart(3,'0'),
   nome_marca:'Shared '+i,ativo:i!==5,targetEmpresaId:null,sourceGroupId:'source-group',
   sourceCompanyId:i<2?'source-a':'source-b',originEmpresaId:i<2?I.empresaA:I.empresaA2}));
  type ManifestRow=Omit<typeof rows[number],'originEmpresaId'> & {originEmpresaId:unknown};
  const options=(records:ManifestRow[],executable=true)=>{
   const bytes=Buffer.from(JSON.stringify({executable,destination:{groupId:I.groupA,empresaId:null,scope:'group'},
    source:{system:'Base44',entity:'Marca',count:records.length},rows:records}));
   return {db,service,audit,rbacGuard,ctx,bytes,sha256:createHash('sha256').update(bytes).digest('hex')};
  };
  const bind=(records:ManifestRow[]=rows,executable=true)=>bindMarcaImport(options(records,executable));
  assert.throws(()=>bind(rows,false),/MARCA_IMPORT_MANIFEST_INVALID/);
  for(const originEmpresaId of [[I.empresaA],[[I.empresaA]]]){
   const invalid={...rows[0],originEmpresaId};
   assert.throws(()=>bind([invalid,rows[1]]),/MARCA_IMPORT_MANIFEST_INVALID/);
   assert.throws(()=>bind([rows[1],invalid]),/MARCA_IMPORT_MANIFEST_INVALID/);
  }
  const wrong={...rows[0],originEmpresaId:I.empresaB};
  await assert.rejects(()=>bind([wrong]).apply(wrong.id),/MARCA_IMPORT_ORIGIN_OUTSIDE_GROUP/);
  const effects=async()=>(await f.admin.query(`SELECT
   (SELECT count(*)::int FROM marcas WHERE group_id=$1) AS brands,
   (SELECT count(*)::int FROM audit_logs WHERE group_id=$1 AND entity='Marca') AS audits`,[I.groupA])).rows;
  const before=await effects();
  const receipts:string[]=[];
  const apply={mode:'apply',onCommitted:(r:{id:string})=>{receipts.push(r.id);}};
  for(const bad of [{nome_marca:'   '},{nome_marca:'X'.repeat(201)},{codigo:'9'.repeat(65)},{categoria:'Y'.repeat(121)}]){
   const invalid={...rows[1],...bad};
   for(const records of [[rows[0],invalid],[invalid,rows[0]]]){
    assert.throws(()=>bind(records).runManifest(apply),/MARCA_IMPORT_MANIFEST_INVALID/);
   }
  }
  assert.deepEqual(receipts,[]);
  assert.deepEqual(await effects(),before);
  rows[0].nome_marca='A'.repeat(200);
  const job=bind();
  await assert.rejects(()=>job.runManifest({mode:'apply',onCommitted:()=>{throw Error('SIMULATED_RECEIPT_LOSS');}}),/SIMULATED_RECEIPT_LOSS/);
  assert.deepEqual(await job.runManifest({mode:'apply'}),{reused:1,inserted:5});
  assert.deepEqual(await job.runManifest({mode:'apply'}),{reused:6});
  const marks=(await f.admin.query("SELECT codigo,empresa_id,ativo FROM marcas WHERE group_id=$1 AND empresa_id IS NULL ORDER BY codigo",[I.groupA])).rows;
  assert.deepEqual(marks,rows.map(r=>({codigo:r.codigo,empresa_id:null,ativo:r.ativo})));
  const origins=(await f.admin.query("SELECT after_data FROM audit_logs WHERE group_id=$1 AND entity='Marca' AND action='link' ORDER BY after_data->>'codigo'",[I.groupA])).rows;
  assert.deepEqual(origins.map(r=>r.after_data.originEmpresaId),rows.map(r=>r.originEmpresaId));
  const applied=await job.apply(rows[0].id);
  assert.equal((await f.admin.query('SELECT nome_marca FROM marcas WHERE id=$1',[applied.id])).rows[0].nome_marca,rows[0].nome_marca);
  await f.admin.query("UPDATE marcas SET descricao='Manual edit' WHERE id=$1",[applied.id]);
  await f.exec(`REVOKE UPDATE ON marcas FROM ${role}; GRANT UPDATE(ativo) ON marcas TO ${role};`);
  assert.deepEqual(await job.runManifest({mode:'reverse'}),{changed:1,reversed:5});
  assert.deepEqual(await job.runManifest({mode:'reverse'}),{changed:1,reversed:5});
  assert.deepEqual((await f.admin.query('SELECT descricao,ativo FROM marcas WHERE id=$1',[applied.id])).rows[0],{descricao:'Manual edit',ativo:true});

  // Reproduce the old per-row validation with the real create service and original bytes.
  const first={...rows[0],id:'legacy-a',codigo:'007',nome_marca:'M'.repeat(200)};
  const second={...rows[1],id:'legacy-b',codigo:'008',nome_marca:' '};
  const original=options([first,second]);
  const legacy=bindMarcaImport({...original,service:{isCreatePayloadValid:()=>true,create:service.create.bind(service)}});
  await assert.rejects(legacy.runManifest(apply),/Invalid marca payload/);
  assert.equal(receipts.length,1);
  const recovery={...original,reverseOnly:true};
  const partial=await effects();
  assert.throws(()=>bindMarcaImport({...recovery,sha256:'0'.repeat(64)}),/MARCA_IMPORT_SCOPE_OR_HASH/);
  const denied=bindMarcaImport({...recovery,ctx:{...ctx,actorId:I.runtimeActorB}});
  await assert.rejects(()=>denied.reverse(first.id),{code:'PERMISSION_DENIED'});
  const fixed=bind([first,{...second,nome_marca:'Corrected'}]);
  await assert.rejects(()=>fixed.reverse(first.id),/MARCA_IMPORT_MANIFEST_CHANGED/);
  const rollback=bindMarcaImport(recovery);
  assert.throws(()=>rollback.apply(first.id),/MARCA_IMPORT_REVERSE_ONLY/);
  await assert.rejects(rollback.runManifest(apply),/MARCA_IMPORT_REVERSE_ONLY/);
  assert.equal(receipts.length,1);
  assert.deepEqual(await effects(),partial);
  for(let i=0;i<2;i++)assert.deepEqual(await bindMarcaImport(recovery).runManifest({mode:'reverse'}),{reversed:1,not_applied:1});
  assert.deepEqual((await f.admin.query("SELECT nome_marca,ativo FROM marcas WHERE group_id=$1 AND codigo IN ('007','008') AND empresa_id IS NULL",[I.groupA])).rows,
   [{nome_marca:first.nome_marca,ativo:false}]);
  assert.equal((await f.admin.query("SELECT count(*)::int n FROM audit_logs WHERE entity='Marca' AND entity_id=$1 AND action='inactivate'",[receipts[0]])).rows[0].n,1);

  for(const [index,originEmpresaId] of [[I.empresaA],[[I.empresaA]]].entries()){
   const valid={...rows[1],id:'valid-'+index,codigo:index===0?'009':'011',nome_marca:'Prior '+index};
   const invalid={...rows[2],id:'invalid-'+index,codigo:index===0?'010':'012',originEmpresaId};
   const history=options([valid,invalid]);
   assert.throws(()=>bindMarcaImport(history),/MARCA_IMPORT_MANIFEST_INVALID/);
   // Seed only the committed first row, recording the original two-row hash in its link.
   const historicalAudit:Pick<typeof audit,'append'>={append:(entry,q)=>{
    assert.equal(entry.action,'link');
    return audit.append({...entry,afterData:{...(entry.afterData as object),manifest:history.sha256}},q);
   }};
   const seeded=await bindMarcaImport({...options([valid]),audit:historicalAudit}).apply(valid.id);
   assert.equal(seeded.state,'inserted');
   const snapshot=await effects();
   const recoveryOptions={...history,reverseOnly:true};
   const recover=bindMarcaImport(recoveryOptions);
   const unauthorized=bindMarcaImport({...recoveryOptions,ctx:{...ctx,actorId:I.runtimeActorB}});
   for(const id of [valid.id,invalid.id]){
    await assert.rejects(()=>unauthorized.reverse(id),{code:'PERMISSION_DENIED'});
    assert.throws(()=>recover.apply(id),/MARCA_IMPORT_REVERSE_ONLY/);
   }
   await assert.rejects(recover.runManifest(apply),/MARCA_IMPORT_REVERSE_ONLY/);
   await assert.rejects(()=>bind([valid]).reverse(valid.id),/MARCA_IMPORT_MANIFEST_CHANGED/);
   const conflict=bindMarcaImport({...options([{...valid,originEmpresaId}]),reverseOnly:true});
   await assert.rejects(()=>conflict.reverse(valid.id),/MARCA_IMPORT_CHECKPOINT_CONFLICT/);
   assert.deepEqual(await recover.reverse(invalid.id),{state:'not_applied'});
   assert.deepEqual(await effects(),snapshot);
   for(let i=0;i<2;i++)assert.deepEqual(await bindMarcaImport(recoveryOptions).runManifest({mode:'reverse'}),{reversed:1,not_applied:1});
   assert.deepEqual((await f.admin.query('SELECT id,ativo FROM marcas WHERE group_id=$1 AND codigo IN ($2,$3) AND empresa_id IS NULL',[I.groupA,valid.codigo,invalid.codigo])).rows,
    [{id:seeded.id,ativo:false}]);
   assert.equal((await f.admin.query("SELECT count(*)::int n FROM audit_logs WHERE entity='Marca' AND entity_id=$1 AND action='inactivate'",[seeded.id])).rows[0].n,1);
  }
  assert.deepEqual((await privateMarks()).rows,privateBefore);
 }finally{await f.close();}
});

/** Uses the real persistent app and verified provider with a separate SELECT-only fixture role.
 * SET LOCAL ROLE proves SQL/RLS authorization; actual LOGIN startup is covered in TENANT_CONTEXT.
 */
async function proveHttp(f:any,role:string) {
 const authRole=role+'_auth';
 const owner='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
 const branch='bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb';
 const provider=createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  if(req.headers.authorization==='Bearer invalid'){res.statusCode=401;res.end('{}');return;}
  res.end(JSON.stringify({id:req.headers.authorization==='Bearer restricted'?branch:owner,email:'synthetic@example.test'}));
 }).listen(0);
 await new Promise<void>(resolve=>provider.once('listening',resolve));
 let server:any;
 try {
  await f.exec(`CREATE ROLE ${authRole} NOSUPERUSER NOBYPASSRLS NOLOGIN;GRANT USAGE ON SCHEMA ${f.schema ?? 'public'} TO ${authRole};${authColumnGrants(authRole)}`);
  const flags=(await f.admin.query('SELECT rolsuper,rolbypassrls FROM pg_roles WHERE rolname=$1',[authRole])).rows[0];
  assert.equal(flags.rolsuper,false);assert.equal(flags.rolbypassrls,false);
  await f.admin.query('UPDATE profiles SET auth_user_id=$1 WHERE id=$2',[owner,I.runtimeActorA]);
  await f.admin.query(`INSERT INTO profiles(id,auth_user_id,group_id,empresa_id,role,ativo,permissoes,email,full_name) VALUES($1,$2,$3,$4,'user',true,$5::jsonb,'restricted@example.test','Synthetic restricted')`,[branch,branch,I.groupA,I.empresaA,JSON.stringify({Cadastros:{marca:['visualizar']}})]);
  const authDb={query:f.data.query,withAuthIdentity:(id:string,fn:any)=>f.admin.withTransaction(async(q:any)=>{
   await q.query(`SET LOCAL ROLE ${authRole}`);
   await q.query("SELECT set_config('app.auth_user_id',$1,true)",[id]);return fn(q);
  })};
  const address=provider.address();assert(address&&typeof address!=='string');
  const config=loadConfig({NODE_ENV:'test',ERP_ENV:'dev',ERP_AUTH_MODE:'supabase_user',SUPABASE_URL:`http://127.0.0.1:${address.port}`,SUPABASE_ANON_KEY:'synthetic',DATABASE_URL:'postgres://synthetic/fixture',AUTH_DATABASE_URL:'postgres://synthetic/fixture-auth'});
  const app=createApp({config,db:f.data,authDb,useMemory:false});
  server=app.app.listen(0);await new Promise<void>(resolve=>server.once('listening',resolve));
  const endpoint=server.address();const base=`http://127.0.0.1:${endpoint.port}/api/v1/marcas`;
  const headers={authorization:'Bearer owner','x-group-id':I.groupA,'x-empresa-id':I.empresaA,'Content-Type':'application/json'};
  const created=await fetch(base,{method:'POST',headers,body:JSON.stringify({nome_marca:'HTTP persistent',pais_origem:'Brasil'})});
  assert.equal(created.status,201,JSON.stringify(await created.clone().json()));const row=(await created.json()).data;
  assert.equal((await fetch(`${base}/${row.id}`,{headers})).status,200);
  assert.equal((await fetch(base,{headers})).status,200);
  const restricted={...headers,authorization:'Bearer restricted'};
  assert.equal((await fetch(`${base}/${row.id}`,{headers:restricted})).status,200);
  assert.equal((await fetch(`${base}/${row.id}`,{method:'PATCH',headers:restricted,body:JSON.stringify({descricao:'Denied'})})).status,403);
  assert.equal((await fetch(base,{headers:{...headers,authorization:'Bearer invalid'}})).status,401);
  assert.equal((await fetch(base,{headers:{...restricted,'x-empresa-id':I.empresaA2}})).status,403);
  assert.equal((await fetch(`${base}/${row.id}`,{method:'PATCH',headers,body:JSON.stringify({descricao:'Edited'})})).status,200);
  assert.equal((await fetch(`${base}/${row.id}`,{method:'DELETE',headers})).status,200);
  assert.equal((await fetch(`${base}/${row.id}`,{method:'PATCH',headers,body:JSON.stringify({ativo:true})})).status,200);
  const reopened=await fetch(`${base}/${row.id}`,{headers});const saved=(await reopened.json()).data;
  assert.equal(saved.ativo,true);assert.equal(saved.codigo,row.codigo);assert.equal(saved.descricao,'Edited');assert.equal(saved.pais_origem,'Brasil');
  assert.equal((await f.admin.query("SELECT count(*)::int n FROM audit_logs WHERE entity='Marca' AND entity_id=$1",[row.id])).rows[0].n,4);
 } finally {
  if(server)await new Promise<void>(resolve=>server.close(()=>resolve()));
  await new Promise<void>(resolve=>provider.close(()=>resolve()));
  await f.exec(`DROP OWNED BY ${authRole};DROP ROLE ${authRole}`);
 }
}


test('brand patch does not reactivate a brand or clear certifications by omission', () => {
  assert.deepEqual(marcaUpdateSchema.parse({ nome_marca: ' Marca ' }), { nome_marca: 'Marca' });
  assert.deepEqual(marcaUpdateSchema.parse({ ativo: false, certificacoes: [] }), { ativo: false, certificacoes: [] });
  assert.deepEqual(marcaCreateSchema.parse({ nome_marca: 'Marca' }), { nome_marca: 'Marca', ativo: true, certificacoes: [] });
});
