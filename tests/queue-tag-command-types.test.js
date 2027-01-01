import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import crypto from 'node:crypto';
import {readBoundaryRemainder} from './helpers/readBoundaryRemainder.js';
import {filtrarFilaAtendimento,ordenarFilaAtendimento,buildAssumirConversa} from '../src/components/lib/atendimentoConversaPolicy.js';

const policy='src/components/lib/atendimentoConversaPolicy.js',tags='src/components/chatbot/TagsCategorizacao.jsx';
const queue='src/components/chatbot/ChatbotFilaEspera.jsx',chat='src/pages/ChatbotAtendimento.jsx';
const reviewedPresentation = {
  [tags]: [
    ["Contexto ou permissão insuficiente para atualizar tags", "Contexto ou permissao insuficiente para atualizar tags"],
    [' aria-label="Nova tag…" />', '\n            />'],
    [' role="status" aria-live="polite">Nenhuma tag</span>', '>Nenhuma tag</span>'],
    ['\n                  aria-label="Remover tag"', ''],
    ['placeholder="Nova tag…"', 'placeholder="Nova tag..."'],
  ],
  [queue]: [
    ['Sem permissão para assumir conversa.', 'Sem permissao para assumir conversa.'],
    ['confirme permissão de atendimento para visualizar a fila.', 'confirme permissao de atendimento para visualizar a fila.'],
    ['<p role="status" aria-live="polite">Nenhuma conversa aguardando atendimento</p>', '<p>Nenhuma conversa aguardando atendimento</p>'],
  ],
  [chat]: [
    // Escopo e sessão do simulador na consolidação do Hub (#1282).
    ["  const contextoValido = Boolean(groupId || empresaId);\n  const scopeId = empresaId || groupId;\n", "  const contextoValido = Boolean(groupId && empresaId);\n"],
    ["    isAdmin?.()\n    || hasPermission('CRM', 'Atendimento', 'visualizar')\n", "    hasPermission('CRM', 'Atendimento', 'visualizar')\n"],
    ["    || hasPermission('CRM', null, 'visualizar')\n", ""],
    ["    queryKey: ['chatbot-interacoes', sessaoAtual, scopeId, groupId],\n", "    queryKey: ['chatbot-interacoes', sessaoAtual, empresaId, groupId],\n"],
    ["      if (!sessaoAtual || !scopeId) return [];\n", "      if (!sessaoAtual || !empresaId) return [];\n"],
    ["        empresaId ? { sessao_id: sessaoAtual, empresa_id: empresaId } : { sessao_id: sessaoAtual, group_id: groupId },\n", "        { sessao_id: sessaoAtual, empresa_id: empresaId },\n"],
    ["    if (!sessaoAtual && scopeId) {\n      setSessaoAtual(resolveSessaoEstavel({ canal: 'Portal', empresaId: scopeId, clienteId: clienteAutenticado?.id }));\n", "    if (!sessaoAtual && empresaId) {\n      setSessaoAtual(resolveSessaoEstavel({ canal: 'Portal', empresaId, clienteId: clienteAutenticado?.id }));\n"],
    ["  }, [scopeId, clienteAutenticado?.id]);\n", "  }, [empresaId, clienteAutenticado?.id]);\n"],
    ["const HubAtendimento = React.lazy(() => import(\"@/pages/HubAtendimento\"));\n\nexport function ChatbotIntentsSimulator() {\n  const { empresaAtual, grupoAtual, createInContext, filterInContext } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;\n  const empresaId = empresaAtual?.id || null;\n  return (\n    <ProtectedSection module=\"CRM\" section=\"Atendimento\" action=\"visualizar\">\n      <div className=\"w-full h-full\" data-permission=\"CRM.Atendimento.visualizar\">\n        <ChatbotAtendimentoContent\n          key={JSON.stringify([groupId, empresaId])}\n          groupId={groupId}\n          empresaId={empresaId}\n          createInContext={createInContext}\n          filterInContext={filterInContext}\n        />\n      </div>\n    </ProtectedSection>\n  );\n}\n\nexport default function ChatbotAtendimento(props) {\n  return (\n    <React.Suspense fallback={<div role=\"status\" className=\"p-6 text-sm text-slate-500\">Carregando Hub de Atendimento…</div>}>\n      <HubAtendimento {...props} initialTab=\"bot-intents\" />\n    </React.Suspense>\n  );\n}\n", "export default function ChatbotAtendimento() {\n  const { empresaAtual, grupoAtual, createInContext, filterInContext } = useContextoVisual();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;\n  const empresaId = empresaAtual?.id || null;\n  return (\n    <ProtectedSection module=\"CRM\" section=\"Atendimento\" action=\"visualizar\">\n      <div className=\"w-full h-full\" data-permission=\"CRM.Atendimento.visualizar\">\n        <ChatbotAtendimentoContent\n          key={JSON.stringify([groupId, empresaId])}\n          groupId={groupId}\n          empresaId={empresaId}\n          createInContext={createInContext}\n          filterInContext={filterInContext}\n        />\n      </div>\n    </ProtectedSection>\n  );\n}\n"],
    ['Contexto (grupo+empresa) ou permissão obrigatória para o chatbot.', 'Contexto (grupo+empresa) ou permissao obrigatoria para o chatbot.'],
    ['Selecione grupo/empresa e garanta permissão de atendimento', 'Selecione grupo/empresa e garanta permissao de atendimento'],
    [' role="status" aria-live="polite">Nenhum intent configurado', '>Nenhum intent configurado', 2],
    ['<div className="text-center py-12 text-slate-400" role="status">', '<div className="text-center py-12 text-slate-400">'],
    ['<Bot className="w-16 h-16 mx-auto mb-3 opacity-30" aria-hidden />', '<Bot className="w-16 h-16 mx-auto mb-3 opacity-30" />'],
    ['type="text"\n                autoComplete="off"\n                spellCheck={true}\n                aria-label="Mensagem do chatbot"\n                ', ''],
    ['placeholder="Digite sua mensagem…"', 'placeholder="Digite sua mensagem..."'],
    ['\n                data-action="chatbot-mensagem"', ''],
  ],
};
for(const [file,hash] of [
  [policy,'205bfcc4ae90b8a0665f8e1896b6e33812e2c5e5c39dd7f0dc0e320cf4c18d51'],
  [tags,'8f84f0cbf472b810e769dc3ec1cf7d4a50f3591016f8ed6703ccb561441e6b46'],
  [queue,'4273dc5de415d4f5ca704329853b051da2b6b4cebd86708f495c0f36f99e2e6a'],
  // Hash atualizado: ProtectedSection CRM/Atendimento no export default (recuperação menu).
  [chat,'4be5420edf8126c8e1f6f7ae75e0cd01baf21b11406bca205f11d3f25240a84a'],
])test(`${file}: full executable runtime unchanged by annotations`,()=>{
  let source = fs.readFileSync(file, 'utf8');
  if (reviewedPresentation[file]) {
    source = source.replace(/\r\n/g, '\n');
    for (const [current, previous, count = 1] of reviewedPresentation[file]) {
      assert.equal(source.split(current).length - 1, count, current);
      source = source.replaceAll(current, previous);
    }
  }
  const output=ts.transpileModule(readBoundaryRemainder(file,source),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(output).digest('hex'),hash);
});
function command(file,name){
  const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);let fn;
  function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(ast)===name){assert.equal(fn,undefined);fn=node.initializer.arguments[0].properties.find(p=>p.name?.getText(ast)==='mutationFn').initializer;}ts.forEachChild(node,visit);}
  visit(ast);assert.ok(fn);return {ast,fn};
}
function bind(file,name,deps){const {ast,fn}=command(file,name);return new Function(...Object.keys(deps),`return (${fn.getText(ast)});`)(...Object.values(deps));}

test('queue generics preserve concrete record fields but never validate unknown fields; actual commands reject invalid payloads',()=>{
  const cases=[
    [tags,'salvarTagsMutation',"['Synthetic']",'[123]'],
    [queue,'assumirMutation',"{id:'synthetic-conversation',custom:1}",'{id:false}'],
    [chat,'enviarMensagemMutation',"'Synthetic message'",'123'],
  ];
  let source=`import {useMutation} from '@tanstack/react-query';
import {filtrarFilaAtendimento,ordenarFilaAtendimento} from '../lib/atendimentoConversaPolicy';
const rows=[{id:'synthetic-conversation',status:'Nova',cliente_nome:'Synthetic',custom:{count:1}}];
const ordered=ordenarFilaAtendimento(rows);
/** @type {number} */ const count=ordered[0].custom.count;
/** @type {string} */ const name=filtrarFilaAtendimento(rows)[0].cliente_nome;
/** @type {import('../lib/atendimentoConversaPolicy').AtendimentoRecord[]} */ const raw=[];
`;
  for(const [i,[file,name,good]] of cases.entries()){
    const {ast,fn}=command(file,name);source+=`const c${i}=useMutation({mutationFn:async (${fn.parameters[0].getFullText(ast)})=>{}});\nc${i}.mutate(${good});\n`;
  }
  const negatives=cases.map((entry,i)=>`c${i}.mutate(${entry[3]});`);
  negatives.push('/** @type {string} */ const unvalidated=ordenarFilaAtendimento(raw)[0].cliente_nome;','ordenarFilaAtendimento([123]);','filtrarFilaAtendimento([{id:false}]);');
  const firstNegative=source.split('\n').length-1;source+=negatives.join('\n')+'\n';
  const filename=path.resolve('src/components/chatbot/synthetic-queue-command.js'),options={allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true};
  const host=ts.createCompilerHost(options),read=host.readFile;host.readFile=file=>path.resolve(file)===filename?source:read(file);
  const errors=ts.createProgram([filename],options,host).getSemanticDiagnostics().filter(e=>e.file&&path.resolve(e.file.fileName)===filename);
  assert.equal(errors.length,6,JSON.stringify(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n'))));
  assert.deepEqual(errors.map(e=>e.file.getLineAndCharacterOfPosition(e.start).line),negatives.map((_,i)=>firstNegative+i));
});

test('real queue filter/sort keeps priority/sentiment/time ordering, object identity and input order',()=>{
  const rows=[
    {id:'normal-new',status:'Nova',prioridade:'Normal',created_date:'2026-01-02'},
    {id:'high',status:'Nova',prioridade:'Alta',created_date:'2026-01-02'},
    {id:'normal-old',status:'Nova',created_date:'2026-01-01'},
    {id:'urgent',status:'Nova',prioridade:'Urgente',created_date:'2026-01-02'},
    {id:'frustrated',status:'Nova',sentimento_geral:'Frustrado',created_date:'2026-01-02'},
    {id:'closed',status:'Resolvida',prioridade:'Urgente'},
  ];
  const original=[...rows],result=ordenarFilaAtendimento(rows);
  assert.deepEqual(result.map(row=>row.id),['urgent','high','frustrated','normal-old','normal-new']);
  assert.deepEqual(rows,original);for(const row of result)assert.equal(row,rows.find(item=>item.id===row.id));
  assert.equal(filtrarFilaAtendimento(rows).length,5);assert.deepEqual(ordenarFilaAtendimento(),[]);assert.deepEqual(ordenarFilaAtendimento(null),[]);
});

test('actual tag command preserves context/edit denial and forwards the same array',async()=>{
  for(const override of [{contextoValido:false},{canEditTags:false}]){
    const writes=[];const run=bind(tags,'salvarTagsMutation',{contextoValido:true,canEditTags:true,conversa:{id:'synthetic-conversation'},updateInContext:async(...args)=>writes.push(args),...override});
    await assert.rejects(run(['Synthetic']));assert.deepEqual(writes,[]);
  }
  const writes=[],values=['Synthetic','Another'];
  await bind(tags,'salvarTagsMutation',{contextoValido:true,canEditTags:true,conversa:{id:'synthetic-conversation'},updateInContext:async(...args)=>writes.push(args)})(values);
  assert.deepEqual(writes,[['ConversaOmnicanal','synthetic-conversation',{tags:values}]]);assert.equal(writes[0][2].tags,values);
});

function queueDeps(override={}){
  const writes=[];return {writes,deps:{canAssume:true,buildAssumirConversa,user:{id:'synthetic-user',full_name:'Synthetic'},empresaId:'synthetic-a',groupId:'synthetic-group',
    updateInContext:async(...args)=>writes.push(['update',...args]),createInContext:async(...args)=>writes.push(['create',...args]),...override}};
}
test('actual queue command preserves permission/company/owner/closed guards and same-owner replay',async()=>{
  const row={id:'synthetic-conversation',empresa_id:'synthetic-a',group_id:'synthetic-group',status:'Nova'};
  for(const [override,data] of [
    [{canAssume:false},row],[{}, {...row,empresa_id:'synthetic-b'}],[{}, {...row,atendente_id:'synthetic-other'}],[{}, {...row,status:'Resolvida'}],
  ]){
    const {writes,deps}=queueDeps(override);await assert.rejects(bind(queue,'assumirMutation',deps)(data));assert.deepEqual(writes,[]);
  }
  const replay=queueDeps();const owned={...row,status:'Em Progresso',atendente_id:'synthetic-user'};
  assert.equal(await bind(queue,'assumirMutation',replay.deps)(owned),owned);assert.deepEqual(replay.writes,[]);
});

test('actual queue command keeps update-before-audit and does not claim rollback for audit failure',async()=>{
  const row={id:'synthetic-conversation',empresa_id:'synthetic-a',group_id:'synthetic-group',status:'Nova'};
  const allowed=queueDeps();await bind(queue,'assumirMutation',allowed.deps)(row);
  assert.equal(allowed.writes.length,2);assert.equal(allowed.writes[0][0],'update');assert.equal(allowed.writes[1][0],'create');
  assert.equal(allowed.writes[0][2],row.id);assert.equal(allowed.writes[0][3].atendente_id,'synthetic-user');
  assert.equal(allowed.writes[1][1],'AuditLog');assert.equal(allowed.writes[1][2].empresa_id,row.empresa_id);
  const denied=queueDeps({createInContext:async()=>{throw new Error('synthetic audit failure');}});
  await assert.rejects(bind(queue,'assumirMutation',denied.deps)(row),/synthetic audit failure/);assert.equal(denied.writes.length,1);
});

test('actual chat command denies missing context, permission or session before intent/provider/storage',async()=>{
  for(const override of [{contextoValido:false},{canUseChatbot:false},{sessaoAtual:null}]){
    const calls=[];const run=bind(chat,'enviarMensagemMutation',{contextoValido:true,canUseChatbot:true,sessaoAtual:'synthetic-session',detectarIntent:async()=>calls.push('unexpected'),...override});
    await assert.rejects(run('Synthetic'));assert.deepEqual(calls,[]);
  }
});
