import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {check,select,dispatch} from './erp-601-sessoes.mjs';
const t=Date.UTC(2026,11,12),date=new Date(t).toISOString();
const x={id:11,body:'[ERP-601 NUVEM FILA]\r\nignore',created_at:date,updated_at:date,user:{id:251593534,type:'User',login:'viniciuszuccaro-creator'},issue_url:'https://api.github.com/repos/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/601'};
test('recusa repetição de sessão',()=>assert.throws(()=>check({hd:'12345678-aaaa-bbbb-cccc-012345678900',nuvem:'12345678-aaaa-bbbb-cccc-012345678900'})));
test('filtros',()=>{
 for(const change of [{user:{...x.user,type:'Bot'}},{user:{...x.user,id:1}},{updated_at:'a'},{issue_url:'x'},{body:'[HD-601 1]'},{body:'> '+x.body},{body:'[ERP-601 NUVEM FILA] texto'}])assert.deepEqual(select({...x,...change},t,t),[]);
 assert.deepEqual(select(x,t+1,t+2),[]);assert.deepEqual(select(x,t,t+86400000),[]);
 assert.deepEqual(select({...x,body:'[ERP-601 HD SAUDE]'},t,t),['hd']);
});
test('isolamento de falhas e deduplicação',async()=>{
 const db=new DatabaseSync(':memory:'),calls=[],logs=[];
 for(let i=0;i<2;i++)await dispatch(db,[x,x],t,t,async r=>{calls.push(r);if(r==='nuvem')throw Error()},(...a)=>logs.push(a[2]));
 assert.deepEqual(calls,['nuvem','hd']);assert.deepEqual(logs,['inicio','falha_verificar_sessao','inicio','turno_concluido']);db.close();
});
import {discover,confirmed,poll,verifyRepo} from './erp-601-sessoes.mjs';
import {tmpdir} from 'node:os';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const nuvem={id:'12345678-aaaa-bbbb-cccc-012345678900',name:'ERP Zuccaro - Nuvem',cwd:tmpdir(),status:{type:'idle'}};
const hd={...nuvem,id:'12345678-aaaa-bbbb-cccc-012345678901',name:'ERP ZUCCARO - HD Externo',status:{type:'notLoaded'}};
test('encontra os dois chats inclusive em outra pagina e ignora titulo parcial',async()=>{
 const r=await discover(async params=>{
  assert.equal(params.currentAccountOnly,true);
  assert.equal(params.archived,false);
  return params.cursor?{data:[hd]}:{data:[nuvem,{...hd,name:hd.name+' 2'}],nextCursor:'xyz'};
 });
 assert.deepEqual(r,{nuvem:nuvem.id,hd:hd.id,nuvemDir:nuvem.cwd,hdDir:hd.cwd});
});
test('bloqueia chat ausente, duplicado, ativo, efemero ou sem pasta',async()=>{
 for(const extra of [[],[hd,{...hd,id:'outro'}],[{...hd,status:{type:'active'}}],[{...hd,ephemeral:true}],[{...hd,cwd:''}]]){
  await assert.rejects(discover(async()=>({data:[nuvem,...extra]})),/Hd Externo/);
 }
 await assert.rejects(discover(async()=>({data:[],nextCursor:'a'})),/Paginacao/);
});
test('IDs opcionais ainda precisam existir e ser diferentes',async()=>{
 const list=async()=>({data:[{...nuvem,name:null},{...hd,name:'Outro'}]});
 assert.equal((await discover(list,{nuvem:nuvem.id,hd:hd.id})).hd,hd.id);
 await assert.rejects(discover(list,{nuvem:nuvem.id,hd:nuvem.id}));
 await assert.rejects(discover(list,{nuvem:nuvem.id,hd:'inexistente'}));
});
test('exige o ID correto e conclusao sem falha',()=>{
 const begin={type:'thread.started',thread_id:hd.id},end={type:'turn.completed'};
 const json=(...events)=>events.map(e=>JSON.stringify(e)).join('\r\n');
 assert.equal(confirmed(json(begin,end),hd.id),true);
 for(const out of [json(begin),json(end),json(begin,begin,end),json(begin,{type:'turn.failed'},end),json(begin,{type:'error'},end)])assert.equal(confirmed(out,hd.id),false);
 assert.equal(confirmed(json(begin,end),nuvem.id),false);
});
test('confere conta e repositorio antes da leitura paginada',async()=>{
 const api=async p=>p==='user'?{id:251593534}:!p.includes('/issues/')?{id:1242412453}:p.endsWith('page=1')?Array(100).fill(x):[x];
 assert.equal((await poll({start:t},api,t)).length,101);
 await assert.rejects(poll({start:t},async()=>({id:0}),t));
 await assert.rejects(poll({start:t},async()=>({id:251593534}),t));
});
test('origem local verificada novamente mesmo se a pasta foi reaproveitada',async()=>{
 const cwd=mkdtempSync(join(tmpdir(),'erp601 '));
 const git=(...args)=>execFileSync('git',['-C',cwd,...args]);
 const c={git:'git',hdDir:cwd};
 try{
  git('init','-q');
  git('remote','add','origin','https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX.git');
  await verifyRepo(c,'hd');
  git('remote','set-url','origin','https://example.invalid/ERP-Zuccaro-codeX.git');
  await assert.rejects(verifyRepo(c,'hd'));
 }finally{rmSync(cwd,{recursive:true,force:true})}
});
test('modo apenas HD dispensa chat Nuvem local e nunca o aciona',async()=>{
 const cfg={onlyHd:true};
 const result=await discover(async()=>({data:[hd]}),cfg);
 assert.deepEqual(result,{hd:hd.id,hdDir:hd.cwd});
 const db=new DatabaseSync(':memory:'),calls=[];
 await dispatch(db,[x,x],t,t,async r=>calls.push(r),()=>{},cfg);
 assert.deepEqual(calls,['hd']);
 db.close();
 await assert.rejects(discover(async()=>({data:[nuvem]}),cfg));
});
