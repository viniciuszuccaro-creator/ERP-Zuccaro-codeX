import {portalDocumentsPresentationRemainder} from './helpers/portalDocumentsPresentationRemainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {resolvePortalClienteId,resolvePortalClienteVinculado,assertPortalClienteScope,resolvePortalSessionState,applyPortalReadScope} from '../src/components/lib/portalClientePolicy.js';
import {consolidation82Hunks,consolidation82Remainder,restoreDashboardFinanceSource} from './helpers/consolidation82Remainder.js';
import {consolidation83Hunks} from './helpers/consolidation83Remainder.js';
import {consolidation84Hunks} from './helpers/consolidation84Remainder.js';
import {filtrarTitulosPortal} from '../src/components/lib/portalClientePolicy.js';
import {portalOrdersScope,selectPortalScopeRows} from '../src/components/portal/portalOrdersScope.js';
import {applyLocalEntityUpdateTransitions} from '../src/api/localEntityUpdateTransitions.js';

const user={id:'synthetic-user'},client={id:'synthetic-client',portal_usuario_id:user.id};
const files=['src/pages/PortalCliente.jsx','src/components/portal/DashboardCliente.jsx','src/components/portal/DashboardClienteInterativo.jsx','src/components/portal/DocumentosCliente.jsx'];
function queries(file){
 const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX),result=[];
 const visit=node=>{if(ts.isCallExpression(node)&&node.expression.getText(ast)==='useQuery')result.push(Object.fromEntries(node.arguments[0].properties.filter(ts.isPropertyAssignment).map(p=>[p.name.getText(ast),p.initializer.getText(ast)])));ts.forEachChild(node,visit);};visit(ast);return result;
}
const bind=(source,deps)=>new Function(...Object.keys(deps),`return (${source});`)(...Object.values(deps));
for(const file of Object.keys(consolidation82Hunks))test(file+': complete prior source outside precisely counted binding hunks',()=>{
 let source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
 if(file===files[3])source=portalDocumentsPresentationRemainder(source);
 const dashboardHunks={
  [files[1]]:[
   [' role="status" aria-live="polite">Nenhum pedido recente','>Nenhum pedido recente'],
   [' role="status" aria-live="polite">Nenhuma entrega em andamento','>Nenhuma entrega em andamento'],
  ],
  [files[2]]:[
   [' aria-label="Progresso do indicador" />',' />'],
   [' role="status" aria-live="polite">Nenhum pedido ativo','>Nenhum pedido ativo'],
   [' role="status" aria-live="polite">Nenhuma atividade recente','>Nenhuma atividade recente'],
  ],
 };
 if(dashboardHunks[file]){
  for(const [current,previous] of [['Sessão do portal indisponível.','Sessao do portal indisponivel.'],...dashboardHunks[file]]){
   assert.equal(source.split(current).length,2,current);
   source=source.replace(current,previous);
  }
 }
 consolidation82Remainder(file,source);
 assert.throws(()=>consolidation82Remainder(file,source+'\n// unrelated'));
 source=restoreDashboardFinanceSource(file,source);
 for(const [historical] of consolidation82Hunks[file].hunks){const after=[historical,...(consolidation83Hunks[file]?.hunks||[]).map(h=>h[0]),...(consolidation84Hunks[file]?.hunks||[]).map(h=>h[0])].find(h=>source.includes(h));assert.ok(after);assert.throws(()=>consolidation82Remainder(file,source.replace(after,'')));assert.throws(()=>consolidation82Remainder(file,source+after));}
});
test('unique binding preserves canonical ID; absence remains absence for internal callers',()=>{
 assert.equal(resolvePortalClienteVinculado([client],user),client);
 assert.equal(resolvePortalClienteId([client],user),client.id);
 assert.equal(resolvePortalClienteId([client],{id:'synthetic-employee'}),null);
 assert.equal(resolvePortalClienteId([],{id:user.id}),null);
 assert.equal(resolvePortalClienteId([client],{}),null);
 const numeric={id:23,portal_usuario_id:17};assert.equal(resolvePortalClienteId([numeric],{id:17}),23);
});
test('ambiguous links throw rather than degrading to unrestricted local reads',()=>{
 for(const records of [[client,{...client,id:'synthetic-second'}],[client,client]]){
  assert.throws(()=>resolvePortalClienteId(records,user),/ambiguo/);
  assert.throws(()=>applyPortalReadScope({entityName:'Pedido',records:[],portalClienteId:resolvePortalClienteId(records,user)}),/ambiguo/);
 }
 assert.throws(()=>resolvePortalClienteVinculado(null,user),/invalida/);
 assert.throws(()=>resolvePortalClienteVinculado([{portal_usuario_id:user.id}],user),/Identidade/);
});
test('counterproof: preserved policy selected first duplicate and accepted missing owner',()=>{
 const file='src/components/lib/portalClientePolicy.js',previous=consolidation82Remainder(file,fs.readFileSync(file,'utf8'));
 const exports={};new Function('exports',ts.transpileModule(previous,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(exports);
 assert.equal(exports.resolvePortalClienteId([client,{...client,id:'synthetic-second'}],user),client.id);
 assert.equal(exports.assertPortalClienteScope({user,cliente:{id:client.id}}),true);
 assert.throws(()=>resolvePortalClienteId([client,{...client,id:'synthetic-second'}],user),/ambiguo/);
 assert.throws(()=>assertPortalClienteScope({user,cliente:{id:client.id}}),/nao vinculado/);
});
test('actual local read and financial transition cannot pass ambiguity as absence of scope',()=>{
 const file='src/api/localBase44Client.js',ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);let expression;
 const visit=node=>{if(ts.isVariableDeclaration(node)&&node.name.getText(ast)==='applyLocalPortalReadScope')expression=node.initializer.getText(ast);ts.forEachChild(node,visit);};visit(ast);assert.ok(expression);
 let scopeCalls=0,decisionCalls=0;const records=[client,{...client,id:'synthetic-second'}];
 const read=bind(expression,{resolvePortalClienteId,getEntityStore:()=>records,readUser:()=>user,applyPortalReadScope:()=>{scopeCalls++;}});
 assert.throws(()=>read({},'Pedido',[]),/ambiguo/);assert.equal(scopeCalls,0);
 const dependencies={isTituloFinanceiro:()=>true,resolvePortalClienteId,getStore:()=>records,readUser:()=>user,assertTituloOnUpdate:()=>{decisionCalls++;},assertPortalTituloWrite:()=>{decisionCalls++;}};
 assert.throws(()=>applyLocalEntityUpdateTransitions({db:{},entityName:'ContaReceber',id:'synthetic-title',before:{},payload:{},initialRecord:{},dependencies}),/ambiguo/);assert.equal(decisionCalls,0);
});
test('ready state requires proven ownership; administrative preview remains explicit and requires identity',()=>{
 for(const cliente of [{id:client.id},{...client,portal_usuario_id:'other'},{...client,portal_usuario_id:[user.id]}]){
  assert.throws(()=>assertPortalClienteScope({user,cliente}));
  assert.equal(resolvePortalSessionState({user,vinculoCliente:cliente}).state,'sem_permissao');
 }
 assert.equal(resolvePortalSessionState({user,vinculoCliente:client}).state,'pronto');
 assert.equal(resolvePortalSessionState({user:{},vinculoCliente:client,adminMode:true}).state,'sem_permissao');
 const preview={id:'synthetic-preview'};
 assert.equal(resolvePortalClienteVinculado([preview],user,{requestedClienteId:preview.id,adminMode:true}),preview);
 assert.equal(resolvePortalClienteVinculado([preview],user,{requestedClienteId:preview.id}),null);
 assert.throws(()=>resolvePortalClienteVinculado([preview,preview],user,{requestedClienteId:preview.id,adminMode:true}),/ambiguo/);
 assert.equal(resolvePortalSessionState({user,vinculoError:new Error('synthetic-sensitive-detail')}).message.includes('synthetic-sensitive-detail'),false);
});
for(const file of files)test(file+': real binding callback guards auth, rejects ambiguity and preserves unique association',async()=>{
 const query=queries(file)[0],docs=file.endsWith('DocumentosCliente.jsx');let calls=0;
 const deps={user,sessionUser:user,authLoading:false,authError:null,requestedClienteId:null,adminMode:false,resolvePortalClienteVinculado,base44:{auth:{me:async()=>user},entities:{Cliente:{filter:async filter=>{calls++;assert.deepEqual(filter,{portal_usuario_id:user.id});return [client];}}}}};
 assert.equal(bind(query.enabled,deps),true);
 const result=await bind(query.queryFn,deps)();assert.equal(docs?result.cliente:result,client);
 for(const invalid of [{user:null,sessionUser:null},{authLoading:true},{authError:new Error('synthetic')}]){
  const changed={...deps,...invalid};const before=calls;assert.equal(bind(query.enabled,changed),false);await assert.rejects(bind(query.queryFn,changed)());assert.equal(calls,before);
 }
 deps.base44.entities.Cliente.filter=async()=>[client,{...client,id:'synthetic-second'}];await assert.rejects(bind(query.queryFn,deps)(),/ambiguo/);
 deps.base44.entities.Cliente.filter=async()=>{throw new Error('synthetic-query-failure');};await assert.rejects(bind(query.queryFn,deps)(),/synthetic-query-failure/);
 if(!docs&&!file.includes('Interativo')){
  deps.requestedClienteId='synthetic-preview';deps.adminMode=true;deps.base44.entities.Cliente.filter=async filter=>{assert.deepEqual(filter,{id:deps.requestedClienteId});return [{id:deps.requestedClienteId}];};assert.equal((await bind(query.queryFn,deps)()).id,deps.requestedClienteId);
 }
 if(docs){let fetched=false;deps.base44.auth.me=async()=>({id:'synthetic-other-user'});deps.base44.entities.Cliente.filter=async()=>{fetched=true;return[client];};await assert.rejects(bind(query.queryFn,deps)(),/alterada/);assert.equal(fetched,false);}
});
test('document query cache is actor-bound and disabled query callbacks do not read unrestricted data',async()=>{
 const [context,...children]=queries(files[3]);assert.notDeepEqual(bind(context.queryKey,{sessionUser:user}),bind(context.queryKey,{sessionUser:{id:'other'}}));
 for(const query of children){const deps={clienteId:null,escopoDocumentos:null,sessionUser:user,base44:{entities:new Proxy({},{get(){assert.fail('unrestricted query');}})}};assert.equal(bind(query.enabled,deps),false);assert.deepEqual(await bind(query.queryFn,deps)(),[]);assert.notDeepEqual(bind(query.queryKey,deps),bind(query.queryKey,{...deps,sessionUser:{id:'other'}}));}
});

test('document queries require the linked company and reject records outside the three-part scope', async () => {
  const [, notes, titles] = queries(files[3]);
  const scope = { cliente_id: client.id, group_id: 'group-one', empresa_id: 'company-one' };
  const calls = [];
  const rows = [
    { ...scope, id: 'valid', cliente_fornecedor_id: client.id, visivel_no_portal: true },
    { ...scope, id: 'other-group', group_id: 'group-two', cliente_fornecedor_id: client.id, visivel_no_portal: true },
    { ...scope, id: 'other-company', empresa_id: 'company-two', cliente_fornecedor_id: client.id, visivel_no_portal: true },
    { ...scope, id: 'other-customer', cliente_id: 'another', cliente_fornecedor_id: 'another', visivel_no_portal: true },
  ];
  const deps = {
    clienteId: client.id, sessionUser: user, escopoDocumentos: scope,
    selectPortalScopeRows, applyPortalReadScope, filtrarTitulosPortal,
    base44: { entities: {
      NotaFiscal: { filter: async (...args) => { calls.push(args); return [...rows, { ...rows[0], id: 'conflict', cliente_fornecedor_id: 'another' }]; } },
      ContaReceber: { filter: async (...args) => { calls.push(args); return rows; } },
    } },
  };
  assert.deepEqual((await bind(notes.queryFn, deps)()).map(item => item.id), ['valid']);
  assert.deepEqual((await bind(titles.queryFn, deps)()).map(item => item.id), ['valid']);
  assert.deepEqual(calls, [
    [{ cliente_fornecedor_id: client.id, group_id: scope.group_id, empresa_id: scope.empresa_id }, '-data_emissao', 100],
    [scope, '-data_vencimento', 100],
  ]);
  for (const query of [notes, titles]) {
    const otherCompany = { ...deps, escopoDocumentos: { ...scope, empresa_id: 'company-two' } };
    assert.notDeepEqual(bind(query.queryKey, deps), bind(query.queryKey, otherCompany));
  }
});

test('Dashboard finance query keeps bank titles and its cache within the linked company', async () => {
 const query = queries(files[1]).find(option => option.queryKey.includes("'minhas-contas'"));
 const keys = [];
 const seen = [];
 for (const company of ['EMP01', 'EMP03', null]) {
  const cliente = { id: 'shared-customer', group_id: 'group', empresa_id: company };
  const user = { id: 'dashboard-user' };
  const escopoContas = portalOrdersScope(cliente, user.id);
  const base44 = { entities: { ContaReceber: { filter: async scope => {
   seen.push(scope);
   return [
    { ...scope, id: 'visible', visivel_no_portal: true },
    { ...scope, id: 'foreign', visivel_no_portal: true, empresa_id: 'unscoped' },
    { ...scope, id: 'hidden', visivel_no_portal: false },
   ];
  } } } };
  keys.push(bind(query.queryKey, { cliente, user, escopoContas }));
  assert.equal(bind(query.enabled, { escopoContas }), Boolean(company));
  const result = await bind(query.queryFn, { escopoContas, base44, selectPortalScopeRows, filtrarTitulosPortal })();
  assert.deepEqual(result.map(row => row.id), company ? ['visible'] : []);
 }
 assert.notDeepEqual(keys[0], keys[1]);
 assert.deepEqual(seen.map(scope => scope.empresa_id), ['EMP01', 'EMP03']);
});
