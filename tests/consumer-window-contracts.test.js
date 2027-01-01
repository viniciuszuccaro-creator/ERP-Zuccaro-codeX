import { normalizeInvitationEmail } from '../base44/functions/_lib/security/guardCallPolicy/invitationEmail.js';
import { buildIaConfigQueryKey } from '../src/components/lib/iaInvocationPolicy.js';
import { QueryClient } from '@tanstack/react-query';
import {portalDocumentsPresentationRemainder} from './helpers/portalDocumentsPresentationRemainder.js';
import test from 'node:test';
import {assertPortalTituloDoCliente,buildPortalDocumentoLinks} from '../src/components/lib/portalClientePolicy.js';
import {consolidation84Hunks} from './helpers/consolidation84Remainder.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import React from 'react';
import {openCadastroEntityWindow} from '../src/components/cadastros/openCadastroWindow.js';
import {consumerWindowPresentationRemainder,consumerWindowHunks,consumerWindowRemainder} from './helpers/consumerWindowRemainder.js';

const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hashes={
 'src/components/sistema/ConfigCenter.jsx':'4eb6e91900c795d33e28cebdcb5baaa891f2c41a2c36f0f57f3c1ec348fb051f',
 'src/components/administracao-sistema/configuracoes-gerais/IAPanel.jsx':'44f20eae0cb43517e884bdbaabe991948419117365e0ecf9e480d7323ded9a4b',
 'src/components/governanca/PainelGovernanca.jsx':'e97a5f5cd274f1ae5375bca6422b1bd23dbc4017844ece91c4155a6b34481353',
 'src/components/integracoes/TesteGoogleMaps.jsx':'f1724c7be971b0051efdf10330c155a827c28a4fd7eb3fb5afebecd1e3ceb0d6',
 'src/components/financeiro/contas-receber/TabelaReceber.jsx':'08ed6638cff8e41c858ffea4dec28ede0c4d6e0dbbb40a42252636556afee4a3',
 'src/components/cadastros/openCadastroWindow.js':'1e53313d382742926caf005bf60adca98344e59c6473770c32fe2843bf70f3a3',
 'src/components/lib/exportacaoPDF.jsx':'b1e40e79cb6481e9de877b08092575013fc5e61993f2edb0c01c191117b361e9',
 'src/components/portal/DocumentosCliente.jsx':'0e4848aa60436a8ecca32feaa1d5758214261e57bca597915e7c80ba6aeae95c',
};
const options={target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.React,esModuleInterop:true};
function load(file,dependencies={},globals={},source=read(file)){
 const exports={};const code=ts.transpileModule(source,{compilerOptions:options}).outputText;
 new Function('require','exports',...Object.keys(globals),code)(name=>{assert.ok(Object.hasOwn(dependencies,name),name);return dependencies[name];},exports,...Object.values(globals));
 return exports;
}
// Exact presentation and focus wiring reviewed against 79e5a061.
const reviewedPresentation = {
  "src/components/sistema/ConfigCenter.jsx": [
    [
      "      <Tabs defaultValue=\"seguranca\" className=\"w-full space-y-4\">\n        <TabsList className=\"bg-white border\" aria-label=\"Abas do centro de configuração\">\n          <TabsTrigger value=\"seguranca\"><Key className=\"w-4 h-4 mr-2\" />Segurança</TabsTrigger>",
      "      <Tabs defaultValue=\"seguranca\" className=\"w-full space-y-4\">\n        <TabsList className=\"bg-white border\">\n          <TabsTrigger value=\"seguranca\"><Key className=\"w-4 h-4 mr-2\" />Segurança</TabsTrigger>",
    ],
  ],
  "src/components/governanca/PainelGovernanca.jsx": [
    [
      "      <Tabs defaultValue=\"logs\" className=\"space-y-4\">\n        <TabsList aria-label=\"Abas de governança e auditoria\">\n          <TabsTrigger value=\"logs\" data-action=\"Governanca.tab.logs\" data-permission=\"Sistema.Seguranca.visualizar\" data-context-required=\"group-or-company\">Logs de Auditoria</TabsTrigger>",
      "      <Tabs defaultValue=\"logs\" className=\"space-y-4\">\n        <TabsList>\n          <TabsTrigger value=\"logs\" data-action=\"Governanca.tab.logs\" data-permission=\"Sistema.Seguranca.visualizar\" data-context-required=\"group-or-company\">Logs de Auditoria</TabsTrigger>",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela de governança\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela de governança (2)\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "            <CardContent className=\"p-0\">\n              <Table aria-label=\"Tabela de governança (3)\">\n                <TableHeader>",
      "            <CardContent className=\"p-0\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "                  <CheckCircle className=\"w-16 h-16 mx-auto mb-3 opacity-30\" />\n                  <p role=\"status\" aria-live=\"polite\">Nenhuma ação de alto risco detectada</p>\n                </div>",
      "                  <CheckCircle className=\"w-16 h-16 mx-auto mb-3 opacity-30\" />\n                  <p>Nenhuma ação de alto risco detectada</p>\n                </div>",
    ],
  ],
  "src/components/integracoes/TesteGoogleMaps.jsx": [
    [
      "        title: \"Permissao negada\",\n        description: \"Seu perfil não permite executar testes de integrações.\",\n        variant: \"destructive\"",
      "        title: \"Permissao negada\",\n        description: \"Seu perfil nao permite executar testes de integracoes.\",\n        variant: \"destructive\"",
    ],
    [
      "      console.warn(\"[TesteGoogleMaps] Falha na simulacao:\", error);\n      setResultado({ status: 'error', mensagem: 'Não foi possível concluir o teste do Google Maps.' });\n      await auditarTeste(\"Erro Teste Google Maps\", \"Falha no teste simulado de Google Maps.\", { endereco_informado: Boolean(enderecoTeste), tipo_erro: error?.name || 'Error' });",
      "      console.warn(\"[TesteGoogleMaps] Falha na simulacao:\", error);\n      setResultado({ status: 'error', mensagem: 'Nao foi possivel concluir o teste do Google Maps.' });\n      await auditarTeste(\"Erro Teste Google Maps\", \"Falha no teste simulado de Google Maps.\", { endereco_informado: Boolean(enderecoTeste), tipo_erro: error?.name || 'Error' });",
    ],
    [
      "        title: \"Erro no teste\",\n        description: \"Não foi possível concluir o teste do Google Maps.\",\n        variant: \"destructive\"",
      "        title: \"Erro no teste\",\n        description: \"Nao foi possivel concluir o teste do Google Maps.\",\n        variant: \"destructive\"",
    ],
    [
      "              onChange={(e) => setEnderecoTeste(e.target.value)}\n              placeholder=\"Digite um endereço completo…\"\n              maxLength={200}",
      "              onChange={(e) => setEnderecoTeste(e.target.value)}\n              placeholder=\"Digite um endereço completo...\"\n              maxLength={200}",
    ],
  ],
  "src/components/financeiro/contas-receber/TabelaReceber.jsx": [
    [
      "  sortDirection = undefined,\n  onSortChange = undefined,\n  focusedRowId = null,\n}) {",
      "  sortDirection = undefined,\n  onSortChange = undefined\n}) {",
    ],
    [
      "          permission=\"Financeiro.ContasReceber.visualizar\"\n          focusedRowId={focusedRowId}\n        />",
      "          permission=\"Financeiro.ContasReceber.visualizar\"\n        />",
    ],
    [
      "        {contas.length === 0 && (\n          <div className=\"text-center py-12 text-slate-500\" role=\"status\" aria-live=\"polite\" data-testid=\"financeiro-receber-lista-vazia\">\n            <DollarSign className=\"w-16 h-16 mx-auto mb-4 opacity-30\" aria-hidden />\n            <p role=\"status\" aria-live=\"polite\">Nenhuma conta a receber encontrada</p>\n          </div>",
      "        {contas.length === 0 && (\n          <div className=\"text-center py-12 text-slate-500\">\n            <DollarSign className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n            <p>Nenhuma conta a receber encontrada</p>\n          </div>",
    ],
  ],
};

for(const file of Object.keys(hashes))test(`${file}: complete stage60 source preserved outside counted consumer hunks`,()=>{
 let source = read(file);
 if (file === 'src/components/portal/DocumentosCliente.jsx') source = portalDocumentsPresentationRemainder(source);
 for (const [current, previous] of reviewedPresentation[file] || []) {
  assert.equal(source.split(current).length, 2, current);
  source = source.replace(current, () => previous);
 }
 const before=consumerWindowRemainder(file,consumerWindowPresentationRemainder(file,source));
 assert.equal(crypto.createHash('sha256').update(before).digest('hex'),hashes[file]);
 for(const [historical] of consumerWindowHunks[file]){
  const after=[historical,...(consolidation84Hunks[file]?.hunks||[]).map(h=>h[0])].find(h=>source.includes(h));assert.ok(after);
  assert.throws(()=>consumerWindowRemainder(file,source.replace(after,'')));
  assert.throws(()=>consumerWindowRemainder(file,source.replace(after,after+after)));
 }
});
const pdf='src/components/lib/exportacaoPDF.jsx';
const pedido={numero_pedido:'SYNTHETIC',cliente_nome:'Synthetic',data_pedido:'2026-01-01',status:'Rascunho',valor_total:1};
function printer(before=false,blocked=false,now='2026-01-01T12:00:00.000Z'){
 const calls=[],timers=[],popup={opener:{synthetic:true},document:{write:html=>calls.push(['write',html]),close:()=>calls.push(['close'])},print:()=>calls.push(['print'])};
 const window={open:(...args)=>{calls.push(['open',...args]);return blocked?null:popup;}};
 const source=before?consumerWindowRemainder(pdf,read(pdf)):read(pdf);
 // Compare both implementations at the same instant, including the complete footer.
 const Clock=class extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return new Date(now).getTime();}};
 const module=load(pdf,{}, {window,Date:Clock,setTimeout:(fn,delay)=>timers.push({fn,delay})},source);
 return {run:module.gerarPDFPedido,popup,calls,timers};
}
test('Pedido print blocked-popup counterproof: no null dereference and false result',()=>{
 const old=printer(true,true);assert.throws(()=>old.run(pedido),TypeError);
 const current=printer(false,true);assert.equal(current.run(pedido),false);
 assert.deepEqual(current.calls,[['open','', '_blank']]);assert.equal(current.timers.length,0);
});
test('Pedido print absent record does not open a window',()=>{
 const current=printer();assert.equal(current.run(null),false);assert.equal(current.run(undefined),false);assert.deepEqual(current.calls,[]);
});
test('Pedido print success returns true, severs opener and retains full original HTML and timer',()=>{
 // Congela o relógio: HTML embute toLocaleString; 1s entre current/old quebrava CI (#544 flake).
 const fixedMs=Date.parse('2026-01-15T15:30:00.000Z');
 const RealDate=globalThis.Date;
 function FakeDate(...args){if(new.target){return args.length?Reflect.construct(RealDate,args):new RealDate(fixedMs);}return RealDate(...args);}
 FakeDate.now=()=>fixedMs;FakeDate.parse=RealDate.parse;FakeDate.UTC=RealDate.UTC;FakeDate.prototype=RealDate.prototype;
 globalThis.Date=FakeDate;
 try{
  const current=printer(),old=printer(true);assert.equal(current.run(pedido,{nome_fantasia:'Synthetic'}),true);
  assert.equal(old.run(pedido,{nome_fantasia:'Synthetic'}),undefined);
  assert.deepEqual(current.calls,old.calls);assert.equal(current.popup.opener,null);
  current.popup.onload();old.popup.onload();assert.equal(current.timers[0].delay,250);
  assert.equal(current.calls.filter(c=>c[0]==='print').length,0);
  current.timers[0].fn();old.timers[0].fn();assert.deepEqual(current.calls,old.calls);
 }finally{globalThis.Date=RealDate;}
});
test('Pedido print write failure propagates instead of returning a success receipt',()=>{
 const current=printer();current.popup.document.write=()=>{throw Error('synthetic failure');};
 assert.throws(()=>current.run(pedido),/synthetic failure/);
});
test('Pedido print full comparison still detects a different generation timestamp',()=>{
 const current=printer(),old=printer(true,false,'2026-01-01T12:00:01.000Z');
 current.run(pedido);old.run(pedido);
 assert.notDeepEqual(current.calls,old.calls);
 assert.throws(()=>assert.deepEqual(current.calls,old.calls),assert.AssertionError);
});
test('Cadastro missing arguments/component never calls window manager',()=>{
 let calls=0;const open=()=>{calls++;return 'synthetic-window';};
 for(const args of [undefined,null,{}, {component:null,entityName:'Synthetic',title:'Synthetic'}])assert.throws(()=>openCadastroEntityWindow(open,args),TypeError);
 assert.equal(calls,0);
});
test('Cadastro valid open preserves unique key, dimensions, return ID and microtask release after failure',async()=>{
 const args={component:'Synthetic',entityName:'Synthetic',title:'Synthetic',props:{id:'synthetic'},width:700,height:500};
 const calls=[];const open=(...values)=>{calls.push(values);return 'synthetic-id';};
 assert.equal(openCadastroEntityWindow(open,args),'synthetic-id');assert.equal(openCadastroEntityWindow(open,args),'synthetic-id');
 assert.deepEqual(calls[0],['Synthetic',{id:'synthetic'},{title:'Synthetic',width:700,height:500,uniqueKey:'Cadastros.Synthetic.visualizador'}]);
 assert.deepEqual(calls[0],calls[1]);await Promise.resolve();
 assert.throws(()=>openCadastroEntityWindow(()=>{throw Error('synthetic');},args),/synthetic/);await Promise.resolve();
 assert.equal(openCadastroEntityWindow(open,args),'synthetic-id');
});
function find(source,predicate){
 const root=ts.createSourceFile('synthetic.jsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX),result=[];
 const visit=node=>{if(predicate(node))result.push(node.getText(root));ts.forEachChild(node,visit);};visit(root);return result;
}
test('actual portal link handler validates captured URL again on click without coercion or stale outer guard',()=>{
 const source=read('src/components/portal/DocumentosCliente.jsx');
 const handlers=find(source,node=>ts.isJsxAttribute(node)&&node.name.getText()==='onClick'&&node.getText().includes('const url = conta.url_fatura;'));
 assert.equal(handlers.length,1);const text=handlers[0].slice('onClick={'.length,-1);
 const utils=read('src/lib/utils.js');const guards=find(utils,node=>ts.isFunctionDeclaration(node)&&node.name?.getText()==='isSafeHttpUrl');assert.equal(guards.length,1);
 const guardSource=ts.transpileModule(guards[0].replace('export ',''),{compilerOptions:options}).outputText;
 const safe=new Function(guardSource+';return isSafeHttpUrl;')();
 let coerced=false;const opaque={toString(){coerced=true;throw Error('unexpected coercion');}};
 for(const url of [undefined,null,42,opaque,'javascript:alert(1)','data:text/plain,synthetic','https://u:p@example.invalid/a','/relative','https://example.invalid/a','http://example.invalid/a']){
  const calls=[],conta={id:'synthetic-title',cliente_id:'synthetic-client',url_fatura:'https://example.invalid/initial'};
  const onClick=new Function('conta','window','isSafeHttpUrl','assertPortalTituloDoCliente','clienteId','toast',`return (${text});`)(conta,{open:(...args)=>calls.push(args)},safe,assertPortalTituloDoCliente,'synthetic-client',{error:()=>{}});
  conta.url_fatura=url;onClick();
  assert.deepEqual(calls,safe(url)?[[url,'_blank','noopener,noreferrer']]:[]);
 }
 assert.equal(coerced,false);
});
const noop=()=>assert.fail('Unexpected side effect');
const stubModule=new Proxy({}, {get:(_,name)=>name==='__esModule'?true:(props)=>React.createElement('synthetic-'+String(name).toLowerCase(),null,props?.children)});
function componentHarness(file,context={},before=false,permission=()=>false,queryData=()=>[]){
 const queries=[],hooks={...React,useState:value=>[value,noop],useMemo:fn=>fn(),useEffect:noop};
 const dependencies={react:hooks,'@tanstack/react-query':{useQuery:options=>{queries.push(options);return {data:queryData(options.queryKey),refetch:noop,isFetching:false};},useQueryClient:()=>({invalidateQueries:noop})},
  '@/api/base44Client':{base44:{}},'@/components/lib/useContextoVisual':{useContextoVisual:()=>context},
  '@/components/lib/iaInvocationPolicy':{buildIaConfigQueryKey},
  '@/components/lib/usePermissions':()=>({hasPermission:permission,isAdmin:()=>false,user:{id:'synthetic-user'}}),
  '@/components/lib/UserContext':{useUser:()=>({user:null})},'@/components/ui/use-toast':{useToast:()=>({toast:noop})},
  '@/components/lib/useToggleConfig':{loadScopedConfiguracaoSistema:noop,useToggleConfig:()=>({saving:false,handleToggle:noop,getToggleValue:()=>false})},
  'lucide-react':stubModule,'@/components/sistema/ToggleRow':'SyntheticToggle','@/components/ProtectedAction':stubModule,
  '../EstagiosRecebimentoWidget':'SyntheticEstagios','@/components/ui/erp/DataTable':'SyntheticTable'};
 for(const module of ['card','badge','tabs','table','button','input','label','alert','checkbox','scroll-area'])dependencies['@/components/ui/'+module]=stubModule;
 const source=before?consumerWindowRemainder(file,read(file)):read(file);
 return {component:load(file,dependencies,{localStorage:{getItem:()=>null}},source).default,queries};
}
const normalized=tree=>JSON.parse(JSON.stringify(tree,(_,value)=>typeof value==='function'?'[function]':typeof value==='symbol'?String(value):value));
for(const file of ['src/components/sistema/ConfigCenter.jsx','src/components/integracoes/TesteGoogleMaps.jsx'])test(`${file}: optional metadata keeps actual render and query scope identical`,()=>{
 for(const context of [{},{grupoAtual:{id:'synthetic-g'}},{grupoAtual:{id:'synthetic-g'},empresaAtual:{id:'synthetic-e',group_id:'synthetic-g'}}]){
  const current=componentHarness(file,context),old=componentHarness(file,context,true);
  assert.deepEqual(normalized(current.component({})),normalized(old.component({})));
  assert.deepEqual(current.queries.map(q=>({key:q.queryKey,enabled:q.enabled})),old.queries.map(q=>({key:q.queryKey,enabled:q.enabled})));
 }
});
test('TabelaReceber omitted sort props retain existing no-op guard; explicit sort callback receives the original arguments',()=>{
 const file='src/components/financeiro/contas-receber/TabelaReceber.jsx';
 const props={contas:[],empresas:[],statusColors:{},contasSelecionadas:[],configsCobranca:[],toggleSelecao:noop};
 function tables(tree){if(!tree||typeof tree!=='object')return [];if(tree.type==='SyntheticTable')return [tree];return [tree.props?.children].flat(Infinity).flatMap(tables);}
 for(const overrides of [{},{sortField:'valor',sortDirection:'desc'}]){
  const current=componentHarness(file),old=componentHarness(file,{},true);
  const tree=current.component({...props,...overrides});assert.deepEqual(normalized(tree),normalized(old.component({...props,...overrides})));
  const [table]=tables(tree);assert.ok(table);assert.equal(table.props.onSortChange('valor','asc'),undefined);
 }
 const calls=[],current=componentHarness(file);
 const [table]=tables(current.component({...props,onSortChange:(...args)=>calls.push(args)}));table.props.onSortChange('valor','desc');
 assert.deepEqual(calls,[['valor','desc']]);
});

const portalDocuments = 'src/components/portal/DocumentosCliente.jsx';
function documentAction(name, bindings) {
 const [handler, duplicate] = find(read(portalDocuments), node =>
  ts.isVariableDeclaration(node) && node.name.getText() === name);
 assert.ok(handler);
 assert.equal(duplicate, undefined);
 return new Function(...Object.keys(bindings), handler + '; return ' + name)(...Object.values(bindings));
}

test('portal XML opens only a safe URL for the current client and reports missing XML', async () => {
 const opened = [], errors = [];
 const [guard] = find(read('src/lib/utils.js'), node =>
  ts.isFunctionDeclaration(node) && node.name?.getText() === 'isSafeHttpUrl');
 const isSafeHttpUrl = new Function(guard.replace('export ', '') + '; return isSafeHttpUrl')();
 const download = documentAction('handleDownloadNFe', {
  clienteId: 'client-a', buildPortalDocumentoLinks, isSafeHttpUrl,
  window: {open: (...args) => opened.push(args)}, toast: {error: message => errors.push(message)},
 });
 for (const nfe of [
  {id: 'invoice', cliente_id: 'client-a'},
  {id: 'invoice', cliente_id: 'client-b', xml_url: 'https://example.invalid/invoice.xml'},
  {id: 'invoice', cliente_id: 'client-a', xml_url: 'data:text/plain,synthetic'},
 ]) await download(nfe);
 assert.deepEqual(opened, []);
 assert.equal(errors.length, 3);
 assert.equal(errors[0], 'XML não disponível');
 await download({id: 'invoice', cliente_id: 'client-a', xml_url: 'https://example.invalid/invoice.xml'});
 assert.deepEqual(opened, [['https://example.invalid/invoice.xml', '_blank', 'noopener,noreferrer']]);
});

test('portal PIX refuses blank or foreign data before touching the clipboard', async () => {
 const copied = [], errors = [], requested = [];
 const title = {id: 'title', cliente_id: 'client-a'};
 let returned = {...title, cliente_id: 'client-b', pix_copia_cola: 'synthetic-foreign'};
 const copy = documentAction('handleCopiarPix', {
  clienteId: 'client-a', assertPortalTituloDoCliente,
  emitirSegundaVia: {mutateAsync: async row => { requested.push(row); return returned; }},
  navigator: {clipboard: {writeText: async value => copied.push(value)}},
  toast: {error: message => errors.push(message), success: () => {}},
 });
 await copy({...title, cliente_id: 'client-b'});
 await copy({...title, pix_copia_cola: '   '});
 await copy(title);
 returned = title;
 await copy(title);
 assert.deepEqual(copied, []);
 assert.deepEqual(requested, [title, title]);
 assert.equal(errors.length, 4);
 await copy({...title, pix_copia_cola: 'synthetic-existing'});
 assert.deepEqual(copied, ['synthetic-existing']);
});

test('portal document context rejects a changed session before fetching the linked client', async () => {
 const [query, duplicate] = find(read(portalDocuments), node =>
  ts.isPropertyAssignment(node) && node.name.getText() === 'queryFn'
    && node.getText().includes('base44.auth.me()'));
 assert.ok(query);
 assert.equal(duplicate, undefined);
 const resolve = new Function('sessionUser', 'authLoading', 'authError', 'base44',
  'return ({' + query + '}).queryFn')(
  {id: 'session-a'}, false, null, {
   auth: {me: async () => ({id: 'session-b'})},
   entities: {Cliente: {filter: () => assert.fail('Should not query a changed session')}},
  });
 await assert.rejects(resolve, /Sessão do portal alterada/);
});

test('Governança só consulta o contexto autenticado e recusa parâmetros de outro grupo', () => {
 const file = 'src/components/governanca/PainelGovernanca.jsx';
 const context = { contextoValido: true, contextoCanonico: { groupId: 'g1', empresaId: 'e1', scopeType: 'empresa' } };
 const allowed = componentHarness(file, context, false, () => true);
 allowed.component({ empresaId: 'e1', grupoId: 'g1' });
 assert.equal(allowed.queries.length, 3);
 assert.ok(allowed.queries.every(query => query.enabled && query.queryKey[1] === JSON.stringify(['synthetic-user', 'g1', 'e1', 'empresa'])));
 const foreign = componentHarness(file, context, false, () => true);
 foreign.component({ grupoId: 'g2' });
 assert.ok(foreign.queries.every(query => !query.enabled));
});

test('ConfigCenter scopes IA reads to the authorized actor, group and company', () => {
 const file = 'src/components/sistema/ConfigCenter.jsx';
 const context = {
  contextoValido: true,
  contextoCanonico: { groupId: 'g', empresaId: 'e', scopeType: 'company' },
 };
 const cachedIA = key => key[0] === 'configs-ia'
  ? [{ id: 'cached', modulo: 'Comercial', funcionalidade: 'Configuração anteriormente autorizada' }]
  : [];
 const restricted = componentHarness(file, context, false, (_module, section) => section === 'Configuracoes', cachedIA);
 const restrictedTree = JSON.stringify(normalized(restricted.component({})));
 assert.doesNotMatch(restrictedTree, /Configuração anteriormente autorizada|IA Preditiva de Vendas/);
 assert.deepEqual(restricted.queries.map(q => q.enabled), [true, false]);

 const allowed = componentHarness(file, context, false, () => true, cachedIA);
 assert.match(JSON.stringify(normalized(allowed.component({}))), /Configuração anteriormente autorizada/);
 assert.deepEqual(allowed.queries.map(q => q.enabled), [true, true]);
 assert.deepEqual(allowed.queries[1].queryKey, ['configs-ia', 'e', 'g', 'synthetic-user', 'company', '-updated_date', 500]);

 const mismatched = componentHarness(file, context, false, () => true);
 mismatched.component({ empresaId: 'outra' });
 assert.deepEqual(mismatched.queries.map(q => q.enabled), [false, false]);
});

test('IAConfig invalidation refreshes both views only for the mutation scope', async () => {
 const client = new QueryClient();
 const scope = buildIaConfigQueryKey('e', 'g', 'actor', 'company');
 const adminList = [...scope, '-created_date', 999];
 const centerList = [...scope, '-updated_date', 500];
 const otherActorList = [...buildIaConfigQueryKey('e', 'g', 'other', 'company'), '-updated_date', 500];
 const otherCompanyList = [...buildIaConfigQueryKey('other', 'g', 'actor', 'company'), '-updated_date', 500];

 for (const key of [adminList, centerList, otherActorList, otherCompanyList]) client.setQueryData(key, []);
 await client.invalidateQueries({ queryKey: scope });
 assert.equal(client.getQueryState(adminList).isInvalidated, true);
 assert.equal(client.getQueryState(centerList).isInvalidated, true);
 assert.equal(client.getQueryState(otherActorList).isInvalidated, false);
 assert.equal(client.getQueryState(otherCompanyList).isInvalidated, false);
 client.clear();
});

test('IA default creation stops after a context change and refreshes the partially written scope', async () => {
 const source = read('src/components/administracao-sistema/IAOtimizacaoIndex.jsx');
 const start = source.indexOf('  const criarConfigsPadraoMutation = useMutation(');
 const end = source.indexOf('  if (carregandoContexto || carregandoPermissoes)', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function(
  'useMutation', 'contextoValido', 'podeCriarIA', 'versaoCriacao', 'filterInContext',
  'createInContext', 'IA_CONFIGS_PADRAO', 'eId', 'gId', 'user', 'queryClient', 'iaConfigQueryKey',
  source.slice(start, end) + '\nreturn criarConfigsPadraoMutation;',
 );
 const version = { current: 1 };
 const writes = [];
 const invalidations = [];
 const scopeKey = buildIaConfigQueryKey('e', 'g', 'user', 'company');
 const mutation = build(
  options => options, true, true, version, async (_entity, criteria) => {
   assert.deepEqual(criteria, { group_id: 'g', empresa_id: 'e' });
   return [
    { modulo: 'Já aplicado', funcionalidade: 'Padrao', group_id: 'g', empresa_id: 'e' },
    { modulo: 'A', funcionalidade: 'A', group_id: 'g', empresa_id: 'outra' },
   ];
  },
  async (entity, payload) => {
   writes.push([entity, payload.empresa_id, payload.modulo]);
   version.current += 1;
   return { id: 'fixture', ...payload };
  },
  [{ modulo: 'Já aplicado', funcionalidade: 'Padrao' }, { modulo: 'A', funcionalidade: 'A' }, { modulo: 'B', funcionalidade: 'B' }],
  'e', 'g', { id: 'user' },
  { invalidateQueries: async ({ queryKey }) => invalidations.push(queryKey) }, scopeKey,
 );
 await assert.rejects(mutation.mutationFn(), /contexto de IA mudou/);
 assert.deepEqual(writes, [['IAConfig', 'e', 'A']]);
 assert.deepEqual(invalidations, [scopeKey]);
});

test('embedded ConfigCenter omits the second IAConfig list and keeps IA toggles read-only without edit permission', () => {
 const context = {
  contextoValido: true,
  contextoCanonico: { groupId: 'g', empresaId: 'e', scopeType: 'company' },
 };
 const cache = key => key[0] === 'configs-ia'
  ? [{ id: 'cached', modulo: 'Comercial', funcionalidade: 'Lista já exibida no painel' }]
  : [];
 const view = componentHarness('src/components/sistema/ConfigCenter.jsx', context, false,
  (_module, _section, action) => action === 'visualizar', cache);
 const rendered = JSON.stringify(normalized(view.component({ showIaConfigList: false })));
 assert.deepEqual(view.queries.map(q => q.enabled), [true, false]);
 assert.doesNotMatch(rendered, /Lista já exibida no painel/);
 assert.match(rendered, /"chave":"cc_ia_preditiva_vendas"[^}]*"disabled":true/);
});

test('profile history scopes cached audit details and hides them when permission is denied', () => {
 const file = 'src/components/sistema/HistoricoAlteracoesPerfil.jsx';
 const context = {
  contextoValido: true,
  contextoCanonico: { groupId: 'g', empresaId: 'e', scopeType: 'empresa' },
 };
 const cache = () => [{ id: 'audit', descricao: 'Detalhe de auditoria em cache' }];
 const denied = componentHarness(file, context, false, () => false, cache);
 assert.doesNotMatch(JSON.stringify(normalized(denied.component({ perfilId: 'p' }))), /Detalhe de auditoria em cache/);
 assert.equal(denied.queries[0].enabled, false);
 const allowed = componentHarness(file, context, false, () => true, cache);
 assert.match(JSON.stringify(normalized(allowed.component({ perfilId: 'p' }))), /Detalhe de auditoria em cache/);
 assert.deepEqual(allowed.queries[0].queryKey, ['auditoria-perfil', 'p', 'synthetic-user', 'g', 'e', 'empresa']);
});

test('profile history queries matching profile events before limiting results', async () => {
 const file = 'src/components/sistema/HistoricoAlteracoesPerfil.jsx';
 const matching = { id: 'ok', entidade: 'PerfilAcesso', registro_id: 'profile' };
 const view = componentHarness(file, {
  contextoValido: true,
  contextoCanonico: { groupId: 'g', empresaId: 'e', scopeType: 'empresa' },
  filterInContext: async (entity, criteria, sort, limit) => {
   assert.equal(entity, 'AuditLog');
   assert.equal(sort, '-created_date');
   assert.equal(limit, 50);
   assert.deepEqual(criteria, { $and: [
    { $or: [{ entity_type: 'PerfilAcesso' }, { entidade: 'PerfilAcesso' }, { entity_name: 'PerfilAcesso' }] },
    { $or: [{ entity_id: 'profile' }, { entidade_id: 'profile' }, { registro_id: 'profile' }] },
   ] });
   return [matching, { ...matching, registro_id: 'other' }, { ...matching, entidade: 'User' }];
  },
 }, false, () => true);
 view.component({ perfilId: 'profile' });
 assert.deepEqual(await view.queries[0].queryFn(), [matching]);
});

test('profile audit refreshes its scoped history after the audit write completes', async () => {
 const source = read('src/components/sistema/GerenciamentoAcessosCompleto.jsx');
 const start = source.indexOf('  const registrarAuditoriaAcesso =');
 const end = source.indexOf('  const empresasDoUsuario =', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function('createInContext', 'user', 'empresaAtivaId', 'grupoAtivoId', 'contexto',
  'queryClient', source.slice(start, end) + '\nreturn registrarAuditoriaAcesso;');
 const calls = [];
 let completeWrite;
 const write = new Promise(resolve => { completeWrite = resolve; });
 const audit = build((entity, record, scopeField) => {
  calls.push([entity, record.registro_id, scopeField]);
  return write;
 }, { id: 'actor' }, null, 'g', 'grupo', {
  invalidateQueries: options => calls.push(options),
 });
 const pending = audit({ acao: 'Edicao', registro_id: 'p' });
 assert.deepEqual(calls, [['AuditLog', 'p', 'group_id']]);
 completeWrite();
 await pending;
 assert.deepEqual(calls[1], {
  queryKey: ['auditoria-perfil', 'p', 'actor', 'g', null, 'grupo'],
  exact: true,
 });
});

test('old profile save completion refreshes data without closing the new context form', () => {
 const source = read('src/components/sistema/GerenciamentoAcessosCompleto.jsx');
 const start = source.indexOf('  const salvarPerfilMutation = useMutation(');
 const end = source.indexOf('  const salvarPermissaoEmpresaMutation', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function(
  'useMutation', 'revisaoPerfil', 'invalidarConsultasPerfil', 'queryClient',
  'setPerfilDialogContext', 'setEditingPerfil', 'resetFormPerfil', 'toast',
  source.slice(start, end) + '\nreturn salvarPerfilMutation;',
 );
 const revision = { current: 1 };
 const calls = [];
 const options = build(
  value => value, revision, id => calls.push(['refresh', id]),
  { invalidateQueries: () => calls.push('refresh-audit') },
  () => calls.push('close'), () => calls.push('clear'), () => calls.push('reset'),
  { success: () => calls.push('success'), error: () => calls.push('error') },
 );
 const originalRevision = options.onMutate();
 revision.current += 1;
 options.onSuccess({ registroId: 'p', acao: 'Edicao' }, {}, originalRevision);
 options.onError(new Error('old context'), {}, originalRevision);
 assert.deepEqual(calls, [['refresh', 'p'], 'refresh-audit']);

 options.onSuccess({ registroId: 'p2', acao: 'Criacao' }, {}, options.onMutate());
 assert.deepEqual(calls.slice(-4), ['close', 'clear', 'reset', 'success']);
});

test('late access mutations invalidate the originating company without altering the current form', () => {
 const source = read('src/components/sistema/GerenciamentoAcessosCompleto.jsx');
 const start = source.indexOf('  const salvarPermissaoEmpresaMutation =');
 const end = source.indexOf('  const excluirPerfilMutation =', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function('useMutation', 'revisaoPerfil', 'scopeKey', 'queryClient',
  'setPermissaoDialogContext', 'toast',
  source.slice(start, end) + '\nreturn [salvarPermissaoEmpresaMutation, atualizarUsuarioMutation];');
 const calls = [];
 const revision = { current: 1 };
 const dependencies = [
  { invalidateQueries: ({ queryKey }) => calls.push(queryKey) },
  () => calls.push('close'),
  { success: () => calls.push('success'), error: () => calls.push('error') },
 ];
 const past = build(options => options, revision, 'empresa-origem', ...dependencies);
 const origins = past.map(options => options.onMutate());
 revision.current++;
 const current = build(options => options, revision, 'empresa-atual', ...dependencies);
 const input = { usuario_id: 'user', empresa_id: 'empresa-origem' };
 current.forEach((options, index) => {
  options.onSuccess({}, input, origins[index]);
  options.onError(new Error('resposta anterior'), input, origins[index]);
 });
 assert.deepEqual(calls, [
  ['permissoes-empresa', 'empresa-origem'],
  ['permissoes-empresa', 'user', 'empresa-origem'],
  ['usuarios', 'empresa-origem'],
 ]);
});

test('user editor discards selection when access or context changes', () => {
 const source = read('src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx');
 const start = source.indexOf('  const podeExibirEditor =');
 const end = source.indexOf('  const dadosContextoConvite', start);
 assert.ok(start >= 0 && end > start);
 const render = new Function('contextoValido', 'podeEditarUsuarios', 'selecaoUsuario', 'scopeKey',
  'usuarios', 'setSelecaoUsuario', source.slice(start, end) + '\nreturn selectedUser;');
 const user = { id: 'u' };
 for (const [valid, edit, scope, users] of [
  [false, true, 'a', [user]], [true, false, 'a', [user]], [true, true, 'b', [user]], [true, true, 'a', []],
 ]) {
  const updates = [];
  assert.ok(!render(valid, edit, { id: 'u', scopeKey: 'a' }, scope, users, (next) => updates.push(next)));
  assert.deepEqual(updates, [null]);
 }
 assert.equal(render(true, true, { id: 'u', scopeKey: 'a' }, 'a', [user], () => assert.fail()), user);
});

test('invitation requires backend confirmation for its original company and suppresses stale feedback', async () => {
 const source = read('src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx');
 const start = source.indexOf('  const handleInvite =');
 const end = source.indexOf('  const filtered =', start);
 assert.ok(start >= 0 && end > start);
 const build = new Function('convitePendente', 'podeConvidar', 'contextoValido',
  'toast', 'auditarUsuario', 'dadosContextoConvite', 'prompt', 'normalizeInvitationEmail', 'revisaoConvite', 'contexto', 'empresaId', 'setConvidando', 'base44',
  'grupoAtivoId', 'qc', 'scopeKey', source.slice(start, end) + '\nreturn handleInvite;');
 const calls = [];
 const inflight = { current: false };
 const revision = { current: 0 };
 const run = (invoke) => build(inflight, true, true,
  { success: (message) => calls.push(message), error: () => calls.push('error'), warning: () => calls.push('warning') },
  async () => calls.push('audit'), x => x, () => 'fixture@example.test', normalizeInvitationEmail,
  revision, 'empresa', 'e', () => {}, { functions: { invoke } }, 'g',
  { invalidateQueries: ({ queryKey }) => calls.push(queryKey) }, 'original-scope')();

 await run(async () => ({ data: { ok: true, group_id: 'g', empresa_id: 'outside' } }));
 assert.deepEqual(calls, ['audit', 'error']);
 assert.equal(inflight.current, false);

 calls.length = 0;
 await run(async () => {
  revision.current++;
  return { data: { ok: true, group_id: 'g', empresa_id: 'e' } };
 });
 assert.deepEqual(calls, [['usuarios', 'original-scope']]);
 assert.equal(inflight.current, false);
 calls.length = 0;
 await run(async () => ({ data: { ok: true, audit_recorded: false, group_id: 'g', empresa_id: 'e' } }));
 assert.deepEqual(calls, [['usuarios', 'original-scope'], 'warning']);
 assert.equal(inflight.current, false);
 calls.length = 0;
 await run(async () => ({ data: { ok: true, local: true, enviado: false, group_id: 'g', empresa_id: 'e' } }));
 assert.deepEqual(calls, [['usuarios', 'original-scope'], 'Usuário criado no modo local. Nenhum e-mail foi enviado.']);
});

test('invite local reuses an identical account only in the authorized context', async () => {
 const source = read('src/api/localBase44Client.js');
 const start = source.indexOf("        const existente = getEntityStore(loadDb(), 'User').find");
 const end = source.indexOf("      case 'verifyTotp':", start);
 assert.ok(start > source.indexOf("case 'adminInviteUser'") && end > start);
 const evaluate = new Function('getEntityStore', 'loadDb', 'entities', 'normalizeInvitationEmail',
  'email', 'groupId', 'empresaId', 'role', 'return (async () => {' + source.slice(start, end).trimEnd() + ')();');
 const rows = [{ id: 'other', email: 'pessoa@example.test', role: 'user', group_id: 'g', empresa_id: 'b', convite_local: true }];
 let writes = 0;
 const entities = { User: { create: async (record) => {
  const row = { id: 'new', ...record };
  rows.push(row);
  writes++;
  return row;
 } } };
 const run = (role = 'user') => evaluate(() => rows, () => ({}), entities, normalizeInvitationEmail,
  'pessoa@example.test', 'g', 'a', role);
 assert.equal((await run()).data.reutilizado, false);
 const repeat = (await run()).data;
 assert.equal(repeat.reutilizado, true);
 assert.equal(repeat.user_id, 'new');
 assert.equal(repeat.enviado, false);
 await assert.rejects(run('admin'), /Já existe/);
 assert.equal(writes, 1);
});

test('configuração multiempresa distingue falha total de uma lista vazia', async () => {
  const offline = new Error('Configuração indisponível');
  const filterResults = [];
  const { loadScopedConfiguracaoSistema } = load('src/components/lib/useToggleConfig.jsx', {
    react: React,
    '@tanstack/react-query': { QueryClient },
    '@/api/base44Client': {
      base44: {
        entities: {
          ConfiguracaoSistema: { filter: async () => filterResults.shift()() },
        },
      },
    },
    sonner: {},
    '@/components/lib/usePermissions': {},
    '@/components/lib/configPersistPolicy.js': {},
  });
  const fail = () => { throw offline; };
  const company = { empresaId: 'e' };

  filterResults.push(fail);
  await assert.rejects(loadScopedConfiguracaoSistema(company), error => error === offline);

  filterResults.push(() => []);
  assert.deepEqual(await loadScopedConfiguracaoSistema(company), []);

  const existing = { id: 'config-e', empresa_id: 'e', ativa: true };
  filterResults.push(() => [existing], fail);
  assert.deepEqual(await loadScopedConfiguracaoSistema({ ...company, includeGlobal: true }), [existing]);
});

test('TabelaReceber only offers simulation when the current parent scope permits the title', () => {
  const file = 'src/components/financeiro/contas-receber/TabelaReceber.jsx';
  const row = { id: 'title', status: 'Pendente', status_cobranca: 'gerada_simulada', empresa_id: 'company-a' };
  const effects = [];
  const props = {
    contas: [row], empresas: [], statusColors: {}, contasSelecionadas: [], configsCobranca: [],
    toggleSelecao: noop, onSimularPagamento: (titulo) => effects.push(titulo),
  };
  function find(tree, predicate) {
    if (!tree || typeof tree !== 'object') return undefined;
    if (predicate(tree)) return tree;
    return [tree.props?.children].flat(Infinity).map(child => find(child, predicate)).find(Boolean);
  }
  const { component } = componentHarness(file);
  for (const permitted of [false, true]) {
    const table = find(component({ ...props, podeSimularPagamento: (titulo) => permitted && titulo === row }),
      element => element.type === 'SyntheticTable');
    const actions = table.props.columns.find(column => column.key === 'actions').render(row);
    const button = find(actions, element => element.props?.['data-permission'] === 'Financeiro.ContasReceber.simular_pagamento');
    assert.equal(Boolean(button), permitted);
    if (button) button.props.onClick();
  }
  assert.deepEqual(effects, [row]);
});

test('convite só normaliza maiúsculas e espaços externos', () => {
 assert.equal(normalizeInvitationEmail('  Pessoa+erp@Empresa.Test  '), 'pessoa+erp@empresa.test');
 for (const value of [42, 'pess oa@empresa.test', '<pessoa@empresa.test>', 'pessoa@empresa.test,', 'pessoa@empresa.' + 'x'.repeat(250)]) {
  assert.equal(normalizeInvitationEmail(value), null);
 }
});

test('local invitation checks the active company before authorization and persistence', () => {
 const source = read('src/api/localBase44Client.js');
 const start = source.indexOf('        const contextoAtivo = getCurrentContext();', source.indexOf("case 'adminInviteUser'"));
 const end = source.indexOf('        const guard =', start);
 assert.ok(start >= 0 && end > start);
 const scope = new Function('payload', 'getCurrentContext', source.slice(start, end) + '\nreturn { groupId, empresaId };');
 const company = () => ({ groupId: 'g', empresaId: 'a', contexto: 'empresa' });
 assert.deepEqual(scope({}, company), { groupId: 'g', empresaId: 'a' });
 assert.throws(() => scope({ empresa_id: null }, company), /contexto de destino/);
 assert.throws(() => scope({ empresa_id: 'b' }, company), /contexto de destino/);
 assert.throws(() => scope({ group_id: 'outro' }, company), /contexto de destino/);
 assert.deepEqual(scope({ empresa_id: null }, () => ({ groupId: 'g', empresaId: null, contexto: 'grupo' })),
  { groupId: 'g', empresaId: null });
});

test('advanced access panel stops deletion before API for foreign or assigned profiles', async () => {
 const source = read('src/components/sistema/GerenciamentoAcessosCompleto.jsx');
 const start = source.indexOf('  const excluirPerfilMutation =');
 const end = source.indexOf('  // Reset form', start);
 assert.ok(start >= 0 && end > start);
 const bind = new Function('useMutation', 'buildPerfilDeleteBlock', 'contexto', 'contextoValido',
  'podeExcluirPerfil', 'perfis', 'perfilGravavelNoContexto', 'usuarios', 'deleteInContext', 'registrarAuditoriaAcesso',
  source.slice(start, end) + '\nreturn excluirPerfilMutation.mutationFn;');
 const writes = [];
 const run = (usuarios) => bind(x => x, () => null, 'empresa', true, true, [{ id: 'local' }, { id: 'fora' }],
  p => p?.id === 'local', usuarios, async (_entity, id) => writes.push(id), async () => {});
 await assert.rejects(run([])('fora'), /não está disponível/);
 await assert.rejects(run([{ perfil_acesso_id: 'local' }])('local'), /não está disponível/);
 assert.deepEqual(writes, []);
 await run([])('local');
 assert.deepEqual(writes, ['local']);
});

test('profile import counts confirmed writes and interrupts on failure or context change', async () => {
 const source = read('src/components/sistema/GerenciamentoAcessosCompleto.jsx');
 const start = source.indexOf('  const importarPerfisNoContexto =');
 const end = source.indexOf('  // Submit do formulário de perfil', start);
 assert.ok(start >= 0 && end > start);
 const bind = new Function('contextoValido', 'podeCriarPerfil', 'importacaoPerfilPendente',
  'salvarPerfilMutation', 'revisaoPerfil', 'grupoAtivoId', 'empresaAtivaId',
  source.slice(start, end) + '\nreturn importarPerfisNoContexto;');
 const pending = { current: false };
 const revision = { current: 0 };
 const requests = [];
 const payloads = ['Primeiro', 'Segundo', 'Terceiro'].map((nome_perfil) => ({ nome_perfil, group_id: 'externo' }));
 const run = (mutateAsync) => bind(true, true, pending, { mutateAsync }, revision, 'g', 'e')(payloads);
 assert.equal(await run(async (payload) => {
  requests.push(payload);
  if (payload.nome_perfil === 'Segundo') throw new Error('sem confirmação');
 }), 1);
 assert.deepEqual(requests.map((p) => [p.nome_perfil, p.group_id, p.empresa_id]), [
  ['Primeiro', 'g', 'e'], ['Segundo', 'g', 'e'],
 ]);
 assert.equal(pending.current, false);
 requests.length = 0;
 assert.equal(await run(async (payload) => { requests.push(payload); revision.current++; }), null);
 assert.equal(requests.length, 1);
 assert.equal(pending.current, false);
});

test('profile cloning resolves the current authorized source by id', () => {
 const source = read('src/components/sistema/GerenciamentoAcessosCompleto.jsx');
 const start = source.indexOf('  const origemClonagem =');
 const end = source.indexOf('  const { data: usuarios', start);
 assert.ok(start >= 0 && end > start);
 const resolve = new Function('clonarPerfilOpen', 'podeCriarPerfil', 'perfis', 'perfilIdParaClonar',
  'setClonarPerfilContext', 'setPerfilIdParaClonar', source.slice(start, end) + '\nreturn origemClonagem;');
 const changes = [];
 const clear = (value) => changes.push(value);
 const fresh = { id: 'origem', permissoes: { Fiscal: { nfe: ['visualizar'] } } };
 assert.equal(resolve(true, true, [fresh], 'origem', clear, clear), fresh);
 assert.deepEqual(changes, []);
 assert.equal(resolve(true, true, [{ id: 'outro' }], 'origem', clear, clear), undefined);
 assert.equal(resolve(true, false, [fresh], 'origem', clear, clear), null);
 assert.deepEqual(changes, [null, null, null, null]);
});
