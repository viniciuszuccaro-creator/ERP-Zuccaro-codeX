import {producerPresentationRemainder} from './helpers/producerPresentationRemainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import crypto from 'node:crypto';
import {iaResponseValidationRemainder} from './helpers/iaResponseValidationRemainder.js';

const hashes={
  'src/pages/ProducaoMobile.jsx':'883f842f7858638b1546786663b624fba9c703a8c96400cfd52d5fec8306bea3',
  'src/components/producao/FormularioOrdemProducao.jsx':'b6755cee04fce99fe24888aa4fea29ed292a183713dcb8dae1d74f8d057f8d9e',
  'src/components/producao/KanbanProducaoInteligente.jsx':'519f5f1a4fbfbd1f80568e43d2e49eaa0658aab37f76ce6b675d53b89d89aa5b',
  'src/components/producao/ConfiguracaoProducao.jsx':'2cf1a23c55a464a1f5ca240b3c508cd1dd5fd54c04e1e060bd91b897fea38e96',
  'src/components/cadastros/VisualizadorProdutos.jsx':'f66a24a75f1c50d47b0b8331350dc82f91cd4e2235de676cc5d7aedd9d3cbf57',
  'src/components/producao/SeletorProdutosProducao.jsx':'56d3555641e678e7da1b15eafbf464efc1aaf546088e058e57002986f00a28ba',
};
// Reviewed UI and company-scope edits from PRs #1313 and #1318.
const productionMobileEdits = [
  ["\nimport React, { useState } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\n", "\nimport React, { useState, useEffect } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\n"],
  ["import { useToast } from \"@/components/ui/use-toast\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport ProtectedSection from \"@/components/security/ProtectedSection\";\nimport {\n", "import { useToast } from \"@/components/ui/use-toast\";\nimport {\n"],
  ["  User,\n  QrCode\n", "  User,\n  TrendingUp,\n  QrCode\n"],
  ["\nconst STATUS_ATIVOS_OP = new Set(['Liberada', 'Em Corte', 'Em Dobra', 'Em Armação', 'Aguardando Matéria-Prima']);\n\n/**\n", "\n/**\n"],
  ["  const queryClient = useQueryClient();\n  const { user } = useUser();\n  const { hasPermission, isAdmin, isLoading: loadingPermissions } = usePermissions();\n  const { filtrarPorContexto, contextoCanonico, contextoValido, isLoading: carregandoContexto } = useContextoVisual();\n  const { groupId, empresaId, scopeType } = contextoCanonico;\n\n  const canViewProducao = !loadingPermissions && (\n    isAdmin() ||\n    hasPermission('Produção', null, 'visualizar') ||\n    hasPermission('Produção', null, 'ver') ||\n    hasPermission('Producao', null, 'visualizar') ||\n    hasPermission('Producao', null, 'ver')\n  );\n  const canApontarProducao = !loadingPermissions && (\n    isAdmin() ||\n    hasPermission('Produção', 'Apontamento', 'editar') ||\n    hasPermission('Produção', 'Apontamento', 'criar') ||\n    hasPermission('Produção', 'Ordens Produção', 'editar') ||\n    hasPermission('Producao', 'Apontamento', 'editar') ||\n    hasPermission('Producao', 'OrdemProducao', 'editar')\n  );\n  const canExpedirProducao = !loadingPermissions && (\n    isAdmin() ||\n    hasPermission('Produção', 'Ordens Produção', 'editar') ||\n    hasPermission('Producao', 'OrdemProducao', 'editar') ||\n    hasPermission('Expedição', null, 'criar') ||\n    hasPermission('Expedicao', null, 'criar')\n  );\n\n  const [opSelecionada, setOpSelecionada] = useState(null);\n  const [itemSelecionado, setItemSelecionado] = useState(null);\n\n", "  const queryClient = useQueryClient();\n\n  const [user, setUser] = useState(null);\n  const [opSelecionada, setOpSelecionada] = useState(null);\n  const [itemSelecionado, setItemSelecionado] = useState(null);\n  const [apontamentoAberto, setApontamentoAberto] = useState(false); // NOVO: Estado para controlar se o formulário de apontamento está aberto\n\n"],
  ["\n  const { data: ops = [], isLoading } = useQuery({\n    queryKey: ['ops-mobile', groupId, empresaId, scopeType, user?.id],\n    queryFn: async () => {\n      const todas = await filtrarPorContexto('OrdemProducao', {}, '-created_date', 100);\n      return (todas || []).filter(op => STATUS_ATIVOS_OP.has(op.status));\n    },\n    enabled: canViewProducao && contextoValido && !loadingPermissions && !carregandoContexto,\n  });\n", "\n  useEffect(() => {\n    base44.auth.me().then(setUser).catch(() => {});\n  }, []);\n\n  const { data: ops = [], isLoading } = useQuery({\n    queryKey: ['ops-mobile', user?.empresa_atual_id],\n    queryFn: async () => {\n      const todas = await base44.entities.OrdemProducao.list('-created_date');\n      return todas.filter(op => \n        op.empresa_id === user?.empresa_atual_id &&\n        ['Liberada', 'Em Corte', 'Em Dobra', 'Em Armação', 'Aguardando Matéria-Prima'].includes(op.status)\n      );\n    },\n    enabled: !!user?.empresa_atual_id,\n  });\n"],
  ["    mutationFn: async (/** @type {typeof apontamento} */ dados) => {\n      if (!canApontarProducao) {\n        throw new Error('Sem permissão para registrar apontamento de produção.');\n      }\n      const novoApontamento = {\n", "    mutationFn: async (/** @type {typeof apontamento} */ dados) => {\n      const novoApontamento = {\n"],
  ["        observacoes: dados.observacoes,\n        ...(dados.foto_nome ? { foto_nome: dados.foto_nome } : {}),\n        ...(dados.foto_url ? { foto_url: dados.foto_url } : {}),\n        tipo: \"Andamento\"\n", "        observacoes: dados.observacoes,\n        tipo: \"Andamento\"\n"],
  ["\n      return { sucesso: true };\n", "\n      // Baixa de estoque (se configurado)\n      // TODO: implementar quando configuração estiver ativa\n\n      return { sucesso: true };\n"],
  ["    },\n    onError: (err) => {\n      toast({\n        title: \"Erro ao registrar apontamento\",\n        description: err?.message || \"Não foi possível salvar o apontamento.\",\n        variant: \"destructive\"\n      });\n    },\n  });\n", "    },\n  });\n"],
  ["    mutationFn: async (/** @type {string} */ opId) => {\n      if (!canExpedirProducao) {\n        throw new Error('Sem permissão para finalizar e expedir OP.');\n      }\n      const op = ops.find(o => o.id === opId);\n      if (!op) {\n        throw new Error('Ordem de produção não encontrada no contexto atual.');\n      }\n\n", "    mutationFn: async (/** @type {string} */ opId) => {\n      const op = ops.find(o => o.id === opId);\n\n"],
  ["      const novaEntrega = await base44.entities.Entrega.create({\n        group_id: op.group_id || groupId,\n        empresa_id: op.empresa_id || empresaId,\n        pedido_id: op.pedido_id,\n", "      const novaEntrega = await base44.entities.Entrega.create({\n        group_id: op.group_id,\n        empresa_id: op.empresa_id,\n        pedido_id: op.pedido_id,\n"],
  ["    },\n    onError: (err) => {\n      toast({\n        title: \"Erro ao finalizar OP\",\n        description: err?.message || \"Não foi possível enviar para expedição.\",\n        variant: \"destructive\"\n      });\n    },\n  });\n", "    },\n  });\n"],
  ["    e.preventDefault();\n    if (!canApontarProducao) {\n      toast({\n        title: \"Acesso negado\",\n        description: \"Seu perfil não possui permissão para apontar produção.\",\n        variant: \"destructive\"\n      });\n      return;\n    }\n\n    if (!apontamento.quantidade_produzida || apontamento.quantidade_produzida <= 0) {\n", "    e.preventDefault();\n    \n    if (!apontamento.quantidade_produzida || apontamento.quantidade_produzida <= 0) {\n"],
  ["\n  const renderConteudo = () => {\n  // TELA: Lista de OPs\n", "\n  // TELA: Lista de OPs\n"],
  ["                } transition-all`}\n                onClick={() => {\n                  if (item.apontado) return;\n                  if (!canApontarProducao) {\n                    toast({ title: \"Acesso negado\", description: \"Sem permissão para apontar produção.\", variant: \"destructive\" });\n                    return;\n                  }\n                  setItemSelecionado(item);\n                }}\n              >\n", "                } transition-all`}\n                onClick={() => !item.apontado && setItemSelecionado(item)}\n              >\n"],
  ["              onClick={() => finalizarEEnviarMutation.mutate(opSelecionada.id)}\n              disabled={!canExpedirProducao || finalizarEEnviarMutation.isPending}\n              data-permission=\"Produção.OrdemProducao.editar\"\n            >\n", "              onClick={() => finalizarEEnviarMutation.mutate(opSelecionada.id)}\n              disabled={finalizarEEnviarMutation.isPending}\n            >\n"],
  ["                  value={apontamento.quantidade_produzida}\n                  onChange={(e) => setApontamento({ ...apontamento, quantidade_produzida: parseInt(e.target.value, 10) || 0 })}\n                  className=\"h-14 text-2xl font-bold text-center\"\n", "                  value={apontamento.quantidade_produzida}\n                  onChange={(e) => setApontamento({ ...apontamento, quantidade_produzida: parseInt(e.target.value) })}\n                  className=\"h-14 text-2xl font-bold text-center\"\n"],
  ["                  value={apontamento.peso_produzido_kg}\n                  onChange={(e) => setApontamento({ ...apontamento, peso_produzido_kg: parseFloat(e.target.value) || 0 })}\n                  className=\"h-14 text-2xl font-bold text-center\"\n", "                  value={apontamento.peso_produzido_kg}\n                  onChange={(e) => setApontamento({ ...apontamento, peso_produzido_kg: parseFloat(e.target.value) })}\n                  className=\"h-14 text-2xl font-bold text-center\"\n"],
  ["                  value={apontamento.tempo_minutos}\n                  onChange={(e) => setApontamento({ ...apontamento, tempo_minutos: parseInt(e.target.value, 10) || 0 })}\n                  className=\"h-14 text-xl text-center\"\n", "                  value={apontamento.tempo_minutos}\n                  onChange={(e) => setApontamento({ ...apontamento, tempo_minutos: parseInt(e.target.value) })}\n                  className=\"h-14 text-xl text-center\"\n"],
  ["              className=\"flex-1 h-14 bg-green-600 hover:bg-green-700 text-lg\"\n              disabled={!canApontarProducao || apontarMutation.isPending}\n              data-permission=\"Produção.Apontamento.editar\"\n            >\n", "              className=\"flex-1 h-14 bg-green-600 hover:bg-green-700 text-lg\"\n              disabled={apontarMutation.isPending}\n            >\n"],
  ["  );\n  };\n\n  return (\n    <ProtectedSection module=\"Produção\" action=\"visualizar\">\n      {renderConteudo()}\n    </ProtectedSection>\n  );\n}\n", "  );\n}\n"],
  ["    tempo_minutos: 0,\n    observacoes: \"\",\n    foto_nome: \"\",\n    foto_url: \"\"\n  });\n", "    tempo_minutos: 0,\n    observacoes: \"\"\n  });\n"],
  ["        tempo_minutos: 0,\n        observacoes: \"\",\n        foto_nome: \"\",\n        foto_url: \"\"\n      });\n", "        tempo_minutos: 0,\n        observacoes: \"\"\n      });\n"],
  ["\n              {/* Foto do apontamento */}\n              <div className=\"p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2\">\n                <input\n                  id=\"producaomobile-foto-input\"\n                  type=\"file\"\n                  accept=\"image/*\"\n                  capture=\"environment\"\n                  className=\"hidden\"\n                  onChange={(e) => {\n                    const file = e.target.files?.[0];\n                    if (!file) return;\n                    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) return;\n                    const reader = new FileReader();\n                    reader.onload = () => {\n                      setApontamento((prev) => ({\n                        ...prev,\n                        foto_nome: file.name,\n                        foto_url: typeof reader.result === 'string' ? reader.result : '',\n                      }));\n                    };\n                    reader.readAsDataURL(file);\n                  }}\n                />\n                <Button\n                  type=\"button\"\n                  variant=\"outline\"\n                  className=\"w-full h-12 bg-white\"\n                  onClick={() => document.getElementById('producaomobile-foto-input')?.click()}\n                >\n                  <Camera className=\"w-5 h-5 mr-2\" />\n                  {apontamento?.foto_nome ? 'Trocar Foto' : 'Tirar / Anexar Foto'}\n                </Button>\n                {apontamento?.foto_url ? (\n                  <div className=\"flex items-center justify-between gap-2 rounded bg-white p-2 border border-blue-100\">\n                    <span className=\"text-xs text-slate-700 truncate\">{apontamento.foto_nome || 'Foto anexada'}</span>\n                    <Button\n                      type=\"button\"\n                      size=\"sm\"\n                      variant=\"ghost\"\n                      className=\"h-7 text-xs text-red-600\"\n                      onClick={() => setApontamento((prev) => ({ ...prev, foto_nome: '', foto_url: '' }))}\n                    >\n                      Remover\n                    </Button>\n                  </div>\n                ) : (\n                  <p className=\"text-xs text-blue-700 text-center\">\n                    Anexe uma foto do apontamento (até 5 MB)\n                  </p>\n                )}\n              </div>\n", "\n              {/* Foto (preparado) */}\n              <div className=\"p-4 bg-blue-50 border border-blue-200 rounded-lg\">\n                <Button type=\"button\" variant=\"outline\" className=\"w-full h-12\" disabled>\n                  <Camera className=\"w-5 h-5 mr-2\" />\n                  Tirar Foto (em breve)\n                </Button>\n                <p className=\"text-xs text-blue-700 text-center mt-2\">\n                  Função de foto em desenvolvimento\n                </p>\n              </div>\n"]
];

for(const [file,hash] of Object.entries(hashes))test(`${file}: full emitted runtime unchanged by command annotations`,()=>{
  let source=fs.readFileSync(file,'utf8');
  if (file === 'src/pages/ProducaoMobile.jsx' && source.includes('const canViewProducao =')) {
    source = source.replace(/\r\n/g, '\n');
    for (const [current, previous] of productionMobileEdits) {
      assert.equal(source.split(current).length, 2, `Exact mobile production change: ${current.slice(0, 120)}`);
      source = source.replace(current, () => previous);
    }
  }
  source=iaResponseValidationRemainder(file,producerPresentationRemainder(file,source));
  // Git uses LF; the untagged prompt template has CRLF in this Windows checkout.
  if(file.endsWith('/FormularioOrdemProducao.jsx'))source=source.replaceAll('\r\n','\n');
  const emitted=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,
    module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),hash);
});

test('JavaScript normalizes CRLF in untagged prompt templates to LF',()=>{
  const crlf=new Function('return `synthetic\r\nprompt`;')();
  const lf=new Function('return `synthetic\nprompt`;')();
  assert.equal(crlf,lf);assert.equal(crlf,'synthetic\nprompt');
});

function parse(file){return ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);}
function find(ast,name){
  let result;
  function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(ast)===name){assert.equal(result,undefined);result=node;}ts.forEachChild(node,visit);}
  visit(ast);assert.ok(result);return result;
}
function mutation(file,name){const ast=parse(file),config=find(ast,name).initializer.arguments[0];
  const fn=config.properties.find(p=>p.name?.getText(ast)==='mutationFn').initializer;return {ast,fn};}
function bind(file,name,dependencies){const {ast,fn}=mutation(file,name);
  return new Function(...Object.keys(dependencies),`return (${fn.getText(ast)});`)(...Object.values(dependencies));}
function compile(filename,source,checkJs){
  const options={allowJs:true,checkJs,noEmit:true,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ESNext,
    module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true,
    baseUrl:process.cwd(),paths:{'@/*':['./src/*']}};
  const host=ts.createCompilerHost(options),read=host.readFile;
  host.readFile=file=>path.resolve(file)===filename?source:read(file);
  return ts.createProgram([filename],options,host).getSemanticDiagnostics()
    .filter(error=>error.file&&path.resolve(error.file.fileName)===filename);
}

test('seven actual production command parameters reject invalid IDs, values, flags and record shapes',()=>{
  const cases=[
    ['src/pages/ProducaoMobile.jsx','apontarMutation','apontamento',"{...apontamento,peso_produzido_kg:'invalid'}"],
    ['src/pages/ProducaoMobile.jsx','finalizarEEnviarMutation',"'synthetic-op'",'123'],
    ['src/components/producao/FormularioOrdemProducao.jsx','saveMutation',"{empresa_id:'synthetic-company',status:'Planejada',itens:[]}","{empresa_id:123}"],
    ['src/components/producao/KanbanProducaoInteligente.jsx','updateStatusMutation',"{id:'synthetic-op',status:'Em Corte'}","{id:'synthetic-op'}"],
    ['src/components/producao/ConfiguracaoProducao.jsx','saveMutation',"{empresa_id:'synthetic-company',preco_aco_kg:8}",'123'],
    ['src/components/producao/ConfiguracaoProducao.jsx','toggleBloquear','false',"'false'"],
    ['src/components/cadastros/VisualizadorProdutos.jsx','updateSetorMutation',"{setorId:'synthetic-sector',setorNome:'Synthetic'}","{setorId:123}"],
  ];
  const mobile=parse(cases[0][0]);
  let initial;
  function visit(node){
    if(ts.isVariableDeclaration(node)&&ts.isArrayBindingPattern(node.name)&&node.name.elements[0]?.getText(mobile)==='apontamento')initial=node.initializer.arguments[0].getText(mobile);
    ts.forEachChild(node,visit);
  }
  visit(mobile);assert.ok(initial);
  let source=`import {useMutation} from '@tanstack/react-query';\nconst apontamento=${initial};\n`;
  for(const [i,[file,name,good]] of cases.entries()){
    const {ast,fn}=mutation(file,name);assert.equal(fn.parameters.length,1);
    source+=`const command${i}=useMutation({mutationFn:async (${fn.parameters[0].getFullText(ast)})=>{}});\ncommand${i}.mutate(${good});\n`;
  }
  const firstNegative=source.split('\n').length-1;
  for(const [i,[,,,bad]] of cases.entries())source+=`command${i}.mutate(${bad});\n`;
  const errors=compile(path.resolve('tests/synthetic-production-commands.js'),source,true);
  assert.equal(errors.length,cases.length,JSON.stringify(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n'))));
  assert.deepEqual(errors.map(e=>e.file.getLineAndCharacterOfPosition(e.start).line),cases.map((_,i)=>firstNegative+i));
  assert.ok(errors.every(e=>[2322,2345].includes(e.code)));
});

test('production selector keeps callback required and quantity optional/numeric',()=>{
  const filename=path.resolve('tests/synthetic-production-selector.tsx');
  const source=`import Selector from '../src/components/producao/SeletorProdutosProducao';
const good=<><Selector onSelecionarProduto={produto=>String(produto.id)}/><Selector onSelecionarProduto={()=>{}} quantidadeNecessaria={5}/></>;
const missing=<Selector/>;
const invalid=<Selector onSelecionarProduto={()=>{}} quantidadeNecessaria="invalid"/>;`;
  assert.deepEqual(compile(filename,source,false).map(e=>e.code),[2741,2322]);
});

test('actual Kanban command preserves context, move/progress/approval gates, history and audit calls',async()=>{
  const file='src/components/producao/KanbanProducaoInteligente.jsx';
  for(const scenario of [
    {override:{contextoValido:false},status:'Planejada',denied:true},
    {override:{canMoverOP:false},status:'Planejada',denied:true},
    {override:{canAprovarOP:false},status:'Concluida',denied:true},
    {override:{canApontarOP:false,canEditOP:false,canAprovarOP:false},status:'Em Corte',denied:true},
    {override:{},status:'Em Corte',denied:false},
  ]){
    const writes=[],audits=[],row={id:'synthetic-op',group_id:'synthetic-group',empresa_id:'synthetic-a',status:'Planejada',historico_mudancas_status:[]};
    const deps={ops:[row],contextoValido:true,canMoverOP:true,canAprovarOP:true,canApontarOP:true,canEditOP:true,
      groupId:'synthetic-group',empresaId:'synthetic-a',user:{id:'synthetic-user'},
      auditarKanban:async data=>audits.push(data),updateInContext:async(...args)=>{writes.push(args);return {id:'synthetic-op'};},...scenario.override};
    const run=bind(file,'updateStatusMutation',deps);
    if(scenario.denied){await assert.rejects(run({id:row.id,status:scenario.status}));assert.equal(writes.length,0);continue;}
    assert.deepEqual(await run({id:row.id,status:scenario.status}),{id:row.id});
    assert.equal(writes.length,1);assert.equal(audits.length,1);
    const [entity,id,data]=writes[0];assert.equal(entity,'OrdemProducao');assert.equal(id,row.id);
    assert.equal(data.group_id,row.group_id);assert.equal(data.empresa_id,row.empresa_id);
    assert.equal(data.status,scenario.status);assert.equal(data.historico_mudancas_status[0].status_anterior,row.status);
    assert.equal(data.historico_mudancas_status[0].status_novo,scenario.status);
  }
});

test('actual OP save command preserves mandatory company, creation/edit/approval checks and context stamping',async()=>{
  const file='src/components/producao/FormularioOrdemProducao.jsx';
  const payload={empresa_id:'synthetic-a',group_id:'synthetic-group',status:'Planejada',numero_op:'synthetic-op'};
  for(const scenario of [
    {override:{contextoValido:false},data:payload,denied:true},
    {override:{},data:{status:'Planejada'},denied:true},
    {override:{},data:{...payload,empresa_id:'synthetic-b'},denied:true},
    {override:{canCreateOP:false},data:payload,denied:true},
    {override:{op:{id:'synthetic-op'},canEditOP:false,canAprovarOP:false},data:payload,denied:true},
    {override:{canAprovarOP:false},data:{...payload,status:'Concluida'},denied:true},
    {override:{},data:payload,denied:false},
  ]){
    const writes=[],audits=[];
    const write=async(...args)=>{writes.push(args);return {id:'synthetic-op'};};
    const deps={contextoValido:true,op:null,canCreateOP:true,canEditOP:true,canAprovarOP:true,empresaId:'synthetic-a',scopeType:'empresa',groupId:'synthetic-group',
      createInContext:write,updateInContext:write,auditarOP:async data=>audits.push(data),...scenario.override};
    const run=bind(file,'saveMutation',deps);
    if(scenario.denied){await assert.rejects(run(scenario.data));assert.equal(writes.length,0);continue;}
    assert.deepEqual(await run(scenario.data),{id:'synthetic-op'});
    assert.equal(writes.length,1);assert.equal(audits.length,1);
    assert.equal(writes[0][0],'OrdemProducao');assert.equal(writes[0][1].empresa_id,'synthetic-a');
    assert.equal(writes[0][1].group_id,'synthetic-group');assert.equal(writes[0][1].grupo_id,'synthetic-group');
  }
});
