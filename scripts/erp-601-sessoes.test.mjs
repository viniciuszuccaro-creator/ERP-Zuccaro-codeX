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
