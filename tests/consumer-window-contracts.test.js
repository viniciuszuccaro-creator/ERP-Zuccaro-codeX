import test from 'node:test';
import {assertPortalTituloDoCliente,buildPortalDocumentoLinks} from '../src/components/lib/portalClientePolicy.js';
import {consolidation84Hunks} from './helpers/consolidation84Remainder.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import React from 'react';
import {openCadastroEntityWindow} from '../src/components/cadastros/openCadastroWindow.js';
import {consumerWindowHunks,consumerWindowRemainder} from './helpers/consumerWindowRemainder.js';

const read=file=>fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hashes={
 'src/components/sistema/ConfigCenter.jsx':'3ddfab5dc8b0e278750073b99196d82b9b824664294503fa9b29a224b4f8f17f',
 'src/components/administracao-sistema/configuracoes-gerais/IAPanel.jsx':'6fbf7e601792a4200599b7a87cc2f456a7abc49cc085ac9586c275f162358e57',
 'src/components/governanca/PainelGovernanca.jsx':'441e26b4be0430503b0021f4805be396028ec5ae3e409c8ff43a8efbbda678b0',
 'src/components/integracoes/TesteGoogleMaps.jsx':'f1724c7be971b0051efdf10330c155a827c28a4fd7eb3fb5afebecd1e3ceb0d6',
 'src/components/financeiro/contas-receber/TabelaReceber.jsx':'08ed6638cff8e41c858ffea4dec28ede0c4d6e0dbbb40a42252636556afee4a3',
 'src/components/cadastros/openCadastroWindow.js':'453624c5a33c0e3d0e8017a854cd41ddd6ae0a792d18928b98b9b4698c6ee5db',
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
      "  if (!podeVerGovernanca) {\n    return <div className=\"p-4 text-sm text-slate-500\">Sem permissão para visualizar governanca.</div>;\n  }",
      "  if (!podeVerGovernanca) {\n    return <div className=\"p-4 text-sm text-slate-500\">Sem permissao para visualizar governanca.</div>;\n  }",
    ],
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
  "src/components/lib/exportacaoPDF.jsx": [
    [
      "    <div class=\"title\">PROPOSTA COMERCIAL</div><section class=\"grid\"><div class=\"box\"><strong>Cliente</strong><br>${escapeDocumentText(clienteNome)}</div><div class=\"box\"><strong>Condição de pagamento</strong><br>${escapeDocumentText(condicaoPagamento)}<br><strong>Validade</strong>: ${escapeDocumentText(new Date(orcamento.validade_em).toLocaleDateString('pt-BR'))}</div></section>\n    <table aria-label=\"Tabela do PDF exportado\"><thead><tr><th>Item</th><th>Descrição</th><th>Un.</th><th class=\"right\">Quantidade</th><th class=\"right\">Preço</th><th class=\"right\">Desconto</th><th class=\"right\">Total</th></tr></thead><tbody>${(orcamento.itens || []).map((item, index) => `<tr><td>${index + 1}</td><td>${escapeDocumentText(item.descricao)}</td><td>${escapeDocumentText(item.unidade_sigla)}</td><td class=\"right\">${escapeDocumentText(item.quantidade)}</td><td class=\"right\">${escapeDocumentText(formatDocumentMoney(item.preco_unitario))}</td><td class=\"right\">${escapeDocumentText(formatDocumentMoney(item.desconto))}</td><td class=\"right\">${escapeDocumentText(formatDocumentMoney(item.total))}</td></tr>`).join('')}</tbody></table>\n    <div class=\"totals\"><div>Subtotal: <span style=\"float:right\">${escapeDocumentText(formatDocumentMoney(orcamento.subtotal))}</span></div><div>Desconto: <span style=\"float:right\">${escapeDocumentText(formatDocumentMoney(orcamento.desconto))}</span></div><div class=\"total\">Total: <span style=\"float:right\">${escapeDocumentText(formatDocumentMoney(orcamento.total))}</span></div></div>",
      "    <div class=\"title\">PROPOSTA COMERCIAL</div><section class=\"grid\"><div class=\"box\"><strong>Cliente</strong><br>${escapeDocumentText(clienteNome)}</div><div class=\"box\"><strong>Condição de pagamento</strong><br>${escapeDocumentText(condicaoPagamento)}<br><strong>Validade</strong>: ${escapeDocumentText(new Date(orcamento.validade_em).toLocaleDateString('pt-BR'))}</div></section>\n    <table><thead><tr><th>Item</th><th>Descrição</th><th>Un.</th><th class=\"right\">Quantidade</th><th class=\"right\">Preço</th><th class=\"right\">Desconto</th><th class=\"right\">Total</th></tr></thead><tbody>${(orcamento.itens || []).map((item, index) => `<tr><td>${index + 1}</td><td>${escapeDocumentText(item.descricao)}</td><td>${escapeDocumentText(item.unidade_sigla)}</td><td class=\"right\">${escapeDocumentText(item.quantidade)}</td><td class=\"right\">${escapeDocumentText(formatDocumentMoney(item.preco_unitario))}</td><td class=\"right\">${escapeDocumentText(formatDocumentMoney(item.desconto))}</td><td class=\"right\">${escapeDocumentText(formatDocumentMoney(item.total))}</td></tr>`).join('')}</tbody></table>\n    <div class=\"totals\"><div>Subtotal: <span style=\"float:right\">${escapeDocumentText(formatDocumentMoney(orcamento.subtotal))}</span></div><div>Desconto: <span style=\"float:right\">${escapeDocumentText(formatDocumentMoney(orcamento.desconto))}</span></div><div class=\"total\">Total: <span style=\"float:right\">${escapeDocumentText(formatDocumentMoney(orcamento.total))}</span></div></div>",
    ],
    [
      "        <h3 style=\"margin-top: 25px; color: #2563eb;\">Itens de Revenda</h3>\n        <table aria-label=\"Tabela do PDF exportado (2)\">\n          <thead>",
      "        <h3 style=\"margin-top: 25px; color: #2563eb;\">Itens de Revenda</h3>\n        <table>\n          <thead>",
    ],
    [
      "        <h3 style=\"margin-top: 25px; color: #2563eb;\">Itens de Produção</h3>\n        <table aria-label=\"Tabela do PDF exportado (3)\">\n          <thead>",
      "        <h3 style=\"margin-top: 25px; color: #2563eb;\">Itens de Produção</h3>\n        <table>\n          <thead>",
    ],
    [
      "      \n      <table aria-label=\"Tabela do PDF exportado (4)\">\n        <thead>",
      "      \n      <table>\n        <thead>",
    ],
    [
      "      \n      <table style=\"margin-top: 10px;\" aria-label=\"Tabela do PDF exportado (5)\">\n        <thead>",
      "      \n      <table style=\"margin-top: 10px;\">\n        <thead>",
    ],
    [
      "      <h3 style=\"color: #7c3aed; margin-top: 20px;\">ITENS A PRODUZIR</h3>\n      <table aria-label=\"Tabela do PDF exportado (6)\">\n        <thead>",
      "      <h3 style=\"color: #7c3aed; margin-top: 20px;\">ITENS A PRODUZIR</h3>\n      <table>\n        <thead>",
    ],
    [
      "      \n      <table aria-label=\"Tabela do PDF exportado (7)\">\n        <thead>",
      "      \n      <table>\n        <thead>",
    ],
  ],
  'src/components/portal/DocumentosCliente.jsx': [
    ['Sessão do portal alterada.', 'Sessao do portal alterada.'],
    ['Sessão do portal indisponível.', 'Sessao do portal indisponivel.'],
    ['Visualização da fatura bloqueada.', 'Visualizacao da fatura bloqueada.'],
    ['Usuário sem vínculo de cliente no portal.', 'Usuario sem vinculo de cliente no portal.'],
    [' aria-label="Abas de documentos do cliente"', ''],
    [' role="status" aria-live="polite" aria-busy="true">Carregando documentos do portal...', '>Carregando documentos do portal...'],
    [' role="status" aria-live="polite" aria-busy="true">Carregando notas fiscais...', '>Carregando notas fiscais...'],
    [' role="status" aria-live="polite" aria-busy="true">Carregando boletos...', '>Carregando boletos...'],
    [' role="status" aria-live="polite">Nenhuma nota fiscal encontrada', '>Nenhuma nota fiscal encontrada'],
    [' role="status" aria-live="polite">Nenhum boleto encontrado', '>Nenhum boleto encontrado'],
    ['w-5 h-5" aria-hidden />', 'w-5 h-5" />'],
    ['type="search"\n            autoComplete="off"\n            spellCheck={false}\n            aria-label="Buscar documentos do portal"\n            placeholder="Buscar documentos…"', 'placeholder="Buscar documentos..."'],
    ['\n            data-action="portal-documentos-busca"', ''],
    ['Código PIX copiado', 'Codigo PIX copiado'],
    ['XML não disponível', 'XML nao disponivel'],
    ["'PIX não disponível.'", "'PIX nao disponivel.'"],
    ["'PIX não disponível'", "'PIX nao disponivel'"],
  ],
};

for(const file of Object.keys(hashes))test(`${file}: complete stage60 source preserved outside counted consumer hunks`,()=>{
 let source = read(file);
 for (const [current, previous] of reviewedPresentation[file] || []) {
  assert.equal(source.split(current).length, 2, current);
  source = source.replace(current, () => previous);
 }
 const before=consumerWindowRemainder(file,source);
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
function componentHarness(file,context={},before=false){
 const queries=[],hooks={...React,useState:value=>[value,noop],useMemo:fn=>fn(),useEffect:noop};
 const dependencies={react:hooks,'@tanstack/react-query':{useQuery:options=>{queries.push(options);return {data:[],refetch:noop,isFetching:false};},useQueryClient:()=>({invalidateQueries:noop})},
  '@/api/base44Client':{base44:{}},'@/components/lib/useContextoVisual':{useContextoVisual:()=>context},
  '@/components/lib/usePermissions':()=>({hasPermission:()=>false,isAdmin:()=>false}),
  '@/components/lib/UserContext':{useUser:()=>({user:null})},'@/components/ui/use-toast':{useToast:()=>({toast:noop})},
  '@/components/lib/useToggleConfig':{loadScopedConfiguracaoSistema:noop,useToggleConfig:()=>({saving:false,handleToggle:noop,getToggleValue:()=>false})},
  'lucide-react':stubModule,'@/components/sistema/ToggleRow':'SyntheticToggle','@/components/ProtectedAction':stubModule,
  '../EstagiosRecebimentoWidget':'SyntheticEstagios','@/components/ui/erp/DataTable':'SyntheticTable'};
 for(const module of ['card','badge','tabs','table','button','input','label','alert','checkbox'])dependencies['@/components/ui/'+module]=stubModule;
 const source=before?consumerWindowRemainder(file,read(file)):read(file);
 return {component:load(file,dependencies,{localStorage:{getItem:()=>null}},source).default,queries};
}
const normalized=tree=>JSON.parse(JSON.stringify(tree,(_,value)=>typeof value==='function'?'[function]':typeof value==='symbol'?String(value):value));
for(const file of ['src/components/sistema/ConfigCenter.jsx','src/components/governanca/PainelGovernanca.jsx','src/components/integracoes/TesteGoogleMaps.jsx'])test(`${file}: optional metadata keeps actual render and query scope identical`,()=>{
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
