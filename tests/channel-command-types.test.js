import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import crypto from 'node:crypto';

const multi='src/components/chatbot/ChatbotMulticanal.jsx',config='src/components/chatbot/ConfiguracaoCanais.jsx';
const template='src/components/chatbot/GerenciadorTemplates.jsx',knowledge='src/components/chatbot/BaseConhecimento.jsx';
// Exact interface and copy edits reviewed against 79e5a061.
const reviewedPresentation = new Map([
  [multi, [
    [
      "      if (!canEditCanais) {\n        throw new Error('Usuario sem permissão para alterar canais.');\n      }",
      "      if (!canEditCanais) {\n        throw new Error('Usuario sem permissao para alterar canais.');\n      }",
    ],
    [
      "                      }}\n                      aria-label={`Ativar canal ${canal.nome}`}\n                    />",
      "                      }}\n                    />",
    ],
  ]],
  [config, [
    ["import usePermissions from \"@/components/lib/usePermissions\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport RoteamentoInteligente from \"./RoteamentoInteligente\";\n", "import usePermissions from \"@/components/lib/usePermissions\";\nimport RoteamentoInteligente from \"./RoteamentoInteligente\";\n"],
    ["  const queryClient = useQueryClient();\n  const { contextoCanonico, contextoValido: escopoValido, filterInContext, createInContext, updateInContext } = useContextoVisual();\n  const { user } = useUser();\n  const { hasPermission } = usePermissions();\n", "  const queryClient = useQueryClient();\n  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext } = useContextoVisual();\n  const { hasPermission } = usePermissions();\n"],
    ["  const [abaAtiva, setAbaAtiva] = useState(\"basico\");\n  const { groupId, empresaId, scopeType } = contextoCanonico;\n  const contextKey = JSON.stringify([user?.id ?? null, groupId, empresaId, scopeType]);\n  const contextoValido = Boolean(user?.id && escopoValido);\n  const canViewConfig = hasPermission(\"Sistema\", \"Integracoes\", \"visualizar\") ||\n", "  const [abaAtiva, setAbaAtiva] = useState(\"basico\");\n  const empresaId = empresaAtual?.id;\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id;\n  const contextKey = empresaId || groupId || \"sem-contexto\";\n  const contextoValido = contextKey !== \"sem-contexto\";\n  const canViewConfig = hasPermission(\"Sistema\", \"Integracoes\", \"visualizar\") ||\n"],
    ["  // Buscar configurações\n  const { data: configsConsultadas = [], isLoading, isSuccess } = useQuery({\n    queryKey: ['config-canais', contextKey],\n", "  // Buscar configurações\n  const { data: configs = [], isLoading } = useQuery({\n    queryKey: ['config-canais', contextKey],\n"],
    ["\n  const configs = contextoValido && canViewConfig ? configsConsultadas : [];\n  const configAtual = configs.find(c => c.canal === canalSelecionado);\n  const formKey = JSON.stringify([contextKey, canalSelecionado, configAtual?.id ?? null]);\n  const canSaveConfig = contextoValido && canViewConfig && canEditConfig && isSuccess;\n\n", "\n  const configAtual = configs.find(c => c.canal === canalSelecionado);\n\n"],
    ["    mutationFn: async (/** @type {Record<string, unknown>} */ dados) => {\n      if (!canSaveConfig) {\n        throw new Error(\"Contexto ou permissao insuficiente para salvar configuracao de canal\");\n", "    mutationFn: async (/** @type {Record<string, unknown>} */ dados) => {\n      if (!contextoValido || !canEditConfig) {\n        throw new Error(\"Contexto ou permissao insuficiente para salvar configuracao de canal\");\n"],
    ["        {/* Abas de Configuração */}\n        <TabsUI.Tabs key={formKey} value={abaAtiva} onValueChange={setAbaAtiva} className=\"w-full\">\n          <TabsUI.TabsList className=\"grid grid-cols-5 w-full max-w-2xl\">\n", "        {/* Abas de Configuração */}\n        <TabsUI.Tabs value={abaAtiva} onValueChange={setAbaAtiva} className=\"w-full\">\n          <TabsUI.TabsList className=\"grid grid-cols-5 w-full max-w-2xl\">\n"],
    ['canEdit={canSaveConfig}', 'canEdit={contextoValido && canEditConfig}', 4],
    [
      "            <AlertDescription className=\"text-amber-800\">\n              Selecione grupo/empresa e confirme permissão para configurar canais de atendimento.\n            </AlertDescription>",
      "            <AlertDescription className=\"text-amber-800\">\n              Selecione grupo/empresa e confirme permissao para configurar canais de atendimento.\n            </AlertDescription>",
    ],
    [
      "          data-context-required=\"group-or-company\"\n          aria-label=\"Canal Ativo\" />\n      </div>",
      "          data-context-required=\"group-or-company\"\n        />\n      </div>",
    ],
    [
      "          className=\"w-full px-3 py-2 border rounded-md mt-1\"\n          aria-label=\"Modo de atendimento do canal\"\n        >",
      "          className=\"w-full px-3 py-2 border rounded-md mt-1\"\n        >",
    ],
    [
      "        <div>\n          <Label htmlFor=\"configuracaocanais-mensagem-de-boas-vindas\">Mensagem de Boas-Vindas</Label>\n          <Textarea id=\"configuracaocanais-mensagem-de-boas-vindas\"\n            value={formData.mensagem_boas_vindas}",
      "        <div>\n          <Label>Mensagem de Boas-Vindas</Label>\n          <Textarea\n            value={formData.mensagem_boas_vindas}",
    ],
    [
      "        <div>\n          <Label htmlFor=\"configuracaocanais-mensagem-fora-de-horario\">Mensagem Fora de Horário</Label>\n          <Textarea id=\"configuracaocanais-mensagem-fora-de-horario\"\n            value={formData.mensagem_ausencia}\n            onChange={(e) => setFormData({ ...formData, mensagem_ausencia: e.target.value })}\n            placeholder=\"Estamos fora do horário…\"\n            className=\"mt-1 h-20\"",
      "        <div>\n          <Label>Mensagem Fora de Horário</Label>\n          <Textarea\n            value={formData.mensagem_ausencia}\n            onChange={(e) => setFormData({ ...formData, mensagem_ausencia: e.target.value })}\n            placeholder=\"Estamos fora do horário...\"\n            className=\"mt-1 h-20\"",
    ],
    [
      "        <div>\n          <Label htmlFor=\"configuracaocanais-mensagem-fila-de-espera\">Mensagem Fila de Espera</Label>\n          <Textarea id=\"configuracaocanais-mensagem-fila-de-espera\"\n            value={formData.mensagem_fila_espera}\n            onChange={(e) => setFormData({ ...formData, mensagem_fila_espera: e.target.value })}\n            placeholder=\"Aguarde um momento…\"\n            className=\"mt-1 h-20\"",
      "        <div>\n          <Label>Mensagem Fila de Espera</Label>\n          <Textarea\n            value={formData.mensagem_fila_espera}\n            onChange={(e) => setFormData({ ...formData, mensagem_fila_espera: e.target.value })}\n            placeholder=\"Aguarde um momento...\"\n            className=\"mt-1 h-20\"",
    ],
    [
      "        <div>\n          <Label htmlFor=\"configuracaocanais-mensagem-de-transferencia\">Mensagem de Transferência</Label>\n          <Textarea id=\"configuracaocanais-mensagem-de-transferencia\"\n            value={formData.mensagem_transferencia}\n            onChange={(e) => setFormData({ ...formData, mensagem_transferencia: e.target.value })}\n            placeholder=\"Transferindo para um atendente…\"\n            className=\"mt-1 h-20\"",
      "        <div>\n          <Label>Mensagem de Transferência</Label>\n          <Textarea\n            value={formData.mensagem_transferencia}\n            onChange={(e) => setFormData({ ...formData, mensagem_transferencia: e.target.value })}\n            placeholder=\"Transferindo para um atendente...\"\n            className=\"mt-1 h-20\"",
    ],
    [
      "      <div>\n        <Label htmlFor=\"configuracaocanais-mensagem-de-encerramento\">Mensagem de Encerramento</Label>\n        <Textarea id=\"configuracaocanais-mensagem-de-encerramento\"\n          value={formData.mensagem_encerramento}",
      "      <div>\n        <Label>Mensagem de Encerramento</Label>\n        <Textarea\n          value={formData.mensagem_encerramento}",
    ],
    [
      "      <div>\n        <Label htmlFor=\"configuracaocanais-tempo-de-timeout-minutos\">Tempo de Timeout (minutos)</Label>\n        <Input id=\"configuracaocanais-tempo-de-timeout-minutos\"\n          type=\"number\" inputMode=\"numeric\"\n          value={formData.tempo_timeout_minutos}",
      "      <div>\n        <Label>Tempo de Timeout (minutos)</Label>\n        <Input\n          type=\"number\"\n          value={formData.tempo_timeout_minutos}",
    ],
    [
      "              data-context-required=\"group-or-company\"\n              aria-label={`Ativar horário de ${diasLabels[dia]}`}\n            />",
      "              data-context-required=\"group-or-company\"\n            />",
    ],
    [
      "              className=\"w-28\"\n              aria-label={`Horário início — ${diasLabels[dia]}`}\n            />",
      "              className=\"w-28\"\n            />",
    ],
    [
      "              className=\"w-28\"\n              aria-label={`Horário fim — ${diasLabels[dia]}`}\n            />",
      "              className=\"w-28\"\n            />",
    ],
    [
      "              className=\"w-full mt-1 px-3 py-2 border rounded-md\"\n              aria-label=\"Modelo de IA do canal\"\n            >",
      "              className=\"w-full mt-1 px-3 py-2 border rounded-md\"\n            >",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaocanais-temperatura-ia\">\n              Temperatura ({iaConfig.temperatura})\n            </Label>\n            <input\n              id=\"configuracaocanais-temperatura-ia\"\n              type=\"range\"",
      "          <div>\n            <Label>Temperatura ({iaConfig.temperatura})</Label>\n            <input\n              type=\"range\"",
    ],
    [
      "              className=\"w-full mt-3\"\n              aria-label=\"Temperatura da IA\"\n              aria-valuemin={0}\n              aria-valuemax={1}\n              aria-valuenow={iaConfig.temperatura}\n            />",
      "              className=\"w-full mt-3\"\n            />",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaocanais-max-tokens\">Max Tokens</Label>\n            <Input id=\"configuracaocanais-max-tokens\"\n              type=\"number\" inputMode=\"numeric\"\n              value={iaConfig.max_tokens}",
      "          <div>\n            <Label>Max Tokens</Label>\n            <Input\n              type=\"number\"\n              value={iaConfig.max_tokens}",
    ],
    [
      "        <div>\n          <Label htmlFor=\"configuracaocanais-contexto-do-sistema\">Contexto do Sistema</Label>\n          <Textarea id=\"configuracaocanais-contexto-do-sistema\"\n            value={iaConfig.contexto_sistema}\n            onChange={(e) => setIaConfig({ ...iaConfig, contexto_sistema: e.target.value })}\n            placeholder=\"Instruções de comportamento para a IA…\"\n            className=\"mt-1 h-24\"",
      "        <div>\n          <Label>Contexto do Sistema</Label>\n          <Textarea\n            value={iaConfig.contexto_sistema}\n            onChange={(e) => setIaConfig({ ...iaConfig, contexto_sistema: e.target.value })}\n            placeholder=\"Instruções de comportamento para a IA...\"\n            className=\"mt-1 h-24\"",
    ],
    [
      "              data-context-required=\"group-or-company\"\n              aria-label=\"Usar histórico\" />\n          </div>",
      "              data-context-required=\"group-or-company\"\n            />\n          </div>",
    ],
    [
      "              data-context-required=\"group-or-company\"\n              aria-label=\"Base conhecimento\" />\n          </div>",
      "              data-context-required=\"group-or-company\"\n            />\n          </div>",
    ],
    [
      "              data-context-required=\"group-or-company\"\n              aria-label=\"Detectar idioma\" />\n          </div>",
      "              data-context-required=\"group-or-company\"\n            />\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaocanais-primeira-resposta-min\">Primeira Resposta (min)</Label>\n            <Input id=\"configuracaocanais-primeira-resposta-min\"\n              type=\"number\" inputMode=\"numeric\"\n              value={slaConfig.tempo_primeira_resposta_minutos}",
      "          <div>\n            <Label>Primeira Resposta (min)</Label>\n            <Input\n              type=\"number\"\n              value={slaConfig.tempo_primeira_resposta_minutos}",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaocanais-resolucao-min\">Resolução (min)</Label>\n            <Input id=\"configuracaocanais-resolucao-min\"\n              type=\"number\" inputMode=\"numeric\"\n              value={slaConfig.tempo_resolucao_minutos}",
      "          <div>\n            <Label>Resolução (min)</Label>\n            <Input\n              type=\"number\"\n              value={slaConfig.tempo_resolucao_minutos}",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaocanais-espera-fila-min\">Espera Fila (min)</Label>\n            <Input id=\"configuracaocanais-espera-fila-min\"\n              type=\"number\" inputMode=\"numeric\"\n              value={slaConfig.tempo_espera_fila_maximo_minutos}",
      "          <div>\n            <Label>Espera Fila (min)</Label>\n            <Input\n              type=\"number\"\n              value={slaConfig.tempo_espera_fila_maximo_minutos}",
    ],
    [
      "              data-context-required=\"group-or-company\"\n              aria-label=\"Alertar gestores ao exceder SLA\" />\n          </div>",
      "              data-context-required=\"group-or-company\"\n            />\n          </div>",
    ],
    [
      "              data-context-required=\"group-or-company\"\n              aria-label=\"Escalar automaticamente\" />\n          </div>",
      "              data-context-required=\"group-or-company\"\n            />\n          </div>",
    ],
  ]],
  [template, [
    [
      "        <div className=\"text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3\">\n          Selecione grupo/empresa e confirme permissão para visualizar templates de atendimento.\n        </div>",
      "        <div className=\"text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3\">\n          Selecione grupo/empresa e confirme permissao para visualizar templates de atendimento.\n        </div>",
    ],
    [
      "          <Input\n            type=\"search\"\n            autoComplete=\"off\"\n            spellCheck={false}\n            aria-label=\"Buscar templates por nome, categoria ou conteúdo\"\n            placeholder=\"Buscar templates por nome, categoria ou conteúdo…\"\n            value={busca}",
      "          <Input\n            placeholder=\"Buscar templates por nome, categoria ou conteúdo...\"\n            value={busca}",
    ],
    [
      "            className=\"w-full\"\n            data-action=\"chatbot-gerenciador-templates-busca\"\n          />",
      "            className=\"w-full\"\n          />",
    ],
    [
      "                    data-context-required=\"group-or-company\"\n                   aria-label=\"Copiar\">\n                    <Copy className=\"w-4 h-4\"  aria-hidden />\n                  </Button>",
      "                    data-context-required=\"group-or-company\"\n                  >\n                    <Copy className=\"w-4 h-4\" />\n                  </Button>",
    ],
    [
      "                    data-context-required=\"group-or-company\"\n                   aria-label=\"Editar\">\n                    <Edit2 className=\"w-4 h-4\"  aria-hidden />\n                  </Button>",
      "                    data-context-required=\"group-or-company\"\n                  >\n                    <Edit2 className=\"w-4 h-4\" />\n                  </Button>",
    ],
    [
      "                    className=\"h-8 w-8 text-red-600 hover:text-red-700\"\n                   aria-label=\"Excluir\">\n                    <Trash2 className=\"w-4 h-4\"  aria-hidden />\n                  </Button>",
      "                    className=\"h-8 w-8 text-red-600 hover:text-red-700\"\n                  >\n                    <Trash2 className=\"w-4 h-4\" />\n                  </Button>",
    ],
    [
      "            <div>\n              <Label htmlFor=\"gerenciadortemplat-nome-do-template\">Nome do Template</Label>\n              <Input id=\"gerenciadortemplat-nome-do-template\"\n                value={formData.nome}",
      "            <div>\n              <Label>Nome do Template</Label>\n              <Input\n                value={formData.nome}",
    ],
    [
      "                className=\"mt-1 w-full px-3 py-2 border border-slate-300 rounded-md\"\n               aria-label=\"Categoria do template\">\n                {categorias.map(cat => (",
      "                className=\"mt-1 w-full px-3 py-2 border border-slate-300 rounded-md\"\n              >\n                {categorias.map(cat => (",
    ],
    [
      "            <div>\n              <Label htmlFor=\"gerenciadortemplat-conteudo-da-mensagem\">Conteúdo da Mensagem</Label>\n              <Textarea id=\"gerenciadortemplat-conteudo-da-mensagem\"\n                value={formData.conteudo}\n                onChange={(e) => setFormData({ ...formData, conteudo: e.target.value })}\n                placeholder=\"Digite o template aqui… Use {{variavel}} para campos dinâmicos\"\n                className=\"mt-1 h-32\"",
      "            <div>\n              <Label>Conteúdo da Mensagem</Label>\n              <Textarea\n                value={formData.conteudo}\n                onChange={(e) => setFormData({ ...formData, conteudo: e.target.value })}\n                placeholder=\"Digite o template aqui... Use {{variavel}} para campos dinâmicos\"\n                className=\"mt-1 h-32\"",
    ],
  ]],
  [knowledge, [
    [
      "      if (!contextoValido || !canEditBase) {\n        throw new Error('Contexto ou permissão insuficiente para salvar conhecimento');\n      }",
      "      if (!contextoValido || !canEditBase) {\n        throw new Error('Contexto ou permissao insuficiente para salvar conhecimento');\n      }",
    ],
    [
      "            <div className=\"text-sm text-amber-800 mb-3\">\n              Selecione grupo/empresa e confirme permissão para visualizar a base de conhecimento.\n            </div>",
      "            <div className=\"text-sm text-amber-800 mb-3\">\n              Selecione grupo/empresa e confirme permissao para visualizar a base de conhecimento.\n            </div>",
    ],
    [
      "          <Input\n            type=\"search\"\n            autoComplete=\"off\"\n            spellCheck={false}\n            aria-label=\"Buscar na base de conhecimento\"\n            placeholder=\"Buscar na base de conhecimento…\"\n            value={busca}\n            onChange={(e) => setBusca(e.target.value)}\n            data-action=\"chatbot-base-conhecimento-busca\"\n          />",
      "          <Input\n            placeholder=\"Buscar na base de conhecimento...\"\n            value={busca}\n            onChange={(e) => setBusca(e.target.value)}\n          />",
    ],
    [
      "                    setDialogAberto(true);\n                  }} aria-label=\"Editar\">\n                    <Edit2 className=\"w-4 h-4\"  aria-hidden />\n                  </Button>",
      "                    setDialogAberto(true);\n                  }}>\n                    <Edit2 className=\"w-4 h-4\" />\n                  </Button>",
    ],
    [
      "                value={form.pergunta}\n                onChange={(e) => setForm({ ...form, pergunta: e.target.value })} aria-label=\"Pergunta\" />\n            </div>",
      "                value={form.pergunta}\n                onChange={(e) => setForm({ ...form, pergunta: e.target.value })}\n              />\n            </div>",
    ],
    [
      "                className=\"h-24\"\n                aria-label=\"Resposta\"\n              />",
      "                className=\"h-24\"\n              />",
    ],
    [
      "                className=\"w-full px-3 py-2 border rounded-md\"\n               aria-label=\"Categoria da base de conhecimento\">\n                <option>Geral</option>",
      "                className=\"w-full px-3 py-2 border rounded-md\"\n              >\n                <option>Geral</option>",
    ],
  ]],
]);

for(const [file,hash] of [
  [multi,'e4c83f9d976c5795865b9b84eacbee8ebf680512c177ac5b38057726db571098'],
  [config,'e80058eaa8cba102d8a81fe3fba001cb22ae274c82dfe6cee17585471de7e1f1'],
  [template,'abcda3aab8e5758bce66da52153e2e990bf02ed7b5cd67f6cf9a18f4924ddf32'],
  [knowledge,'19f78b512602af947d422027d0701a8c6464d9dd7523c3c1f4c9e242cb003995'],
])test(`${file}: complete runtime unchanged by command contracts`,()=>{
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  for (const [current, previous, count = 1] of reviewedPresentation.get(file)) {
    assert.equal(source.split(current).length - 1, count, current);
    source = source.split(current).join(previous);
  }
  const emitted=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),hash);
});
function parse(file){return ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);}
function command(file,name){
  const ast=parse(file);let fn;
  function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(ast)===name){assert.equal(fn,undefined);fn=node.initializer.arguments[0].properties.find(p=>p.name?.getText(ast)==='mutationFn').initializer;}ts.forEachChild(node,visit);}
  visit(ast);assert.ok(fn);return {ast,fn};
}
function bind(file,name,deps){const {ast,fn}=command(file,name);return new Function(...Object.keys(deps),`return (${fn.getText(ast)});`)(...Object.values(deps));}
function initial(file,name){
  const ast=parse(file);let result;
  function visit(node){if(ts.isVariableDeclaration(node)&&ts.isArrayBindingPattern(node.name)&&node.name.elements[0]?.getText(ast)===name)result=node.initializer.arguments[0].getText(ast);ts.forEachChild(node,visit);}
  visit(ast);assert.ok(result);return result;
}
const newTemplate=()=>new Function(`return (${initial(template,'formData')});`)();
const newKnowledge=()=>new Function(`return (${initial(knowledge,'form')});`)();

test('five actual command parameter contracts accept existing payloads and reject malformed known fields',()=>{
  const cases=[
    [multi,'toggleCanalMutation',"{canalId:'Portal',ativo:false}","{canalId:'Portal',ativo:'false'}"],
    [config,'salvarConfigMutation','{ativo:false,custom:{value:1}}','123'],
    [template,'salvarTemplateMutation','formData',"{...formData,ativo:'false'}"],
    [template,'excluirTemplateMutation',"{canal_config_id:'synthetic-config',template_id:'synthetic-template'}","{template_id:'synthetic-template'}"],
    [knowledge,'salvarMutation','form',"{...form,resposta:123}"],
  ];
  let source=`import {useMutation} from '@tanstack/react-query';\nconst formData=${initial(template,'formData')};\nconst form=${initial(knowledge,'form')};\n`;
  for(const [i,[file,name,good]] of cases.entries()){
    const {ast,fn}=command(file,name);assert.equal(fn.parameters.length,1);
    source+=`const c${i}=useMutation({mutationFn:async (${fn.parameters[0].getFullText(ast)})=>{}});\nc${i}.mutate(${good});\n`;
  }
  const firstNegative=source.split('\n').length-1;
  for(const [i,[,,,bad]] of cases.entries())source+=`c${i}.mutate(${bad});\n`;
  const filename=path.resolve('tests/synthetic-channel-command.js'),options={allowJs:true,checkJs:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true};
  const host=ts.createCompilerHost(options),read=host.readFile;host.readFile=file=>path.resolve(file)===filename?source:read(file);
  const errors=ts.createProgram([filename],options,host).getSemanticDiagnostics().filter(e=>e.file&&path.resolve(e.file.fileName)===filename);
  assert.equal(errors.length,5,JSON.stringify(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n'))));
  assert.deepEqual(errors.map(e=>e.file.getLineAndCharacterOfPosition(e.start).line),cases.map((_,i)=>firstNegative+i));
});

function dependencies(overrides={}){
  const calls=[];
  return {calls,deps:{contextoValido:true,canEditCanais:true,canEditConfig:true,canSaveConfig:true,canEditTemplates:true,canEditBase:true,
    configsCanais:[],configAtual:null,canalSelecionado:'Portal',templateEditando:null,editando:null,
    filterInContext:async(...args)=>{calls.push(['filter',...args]);return [];},
    createInContext:async(...args)=>{calls.push(['create',...args]);return {id:'synthetic-config',...args[1]};},
    updateInContext:async(...args)=>{calls.push(['update',...args]);return {id:args[1]};},...overrides}};
}
const commands=[
  [multi,'toggleCanalMutation','canEditCanais',()=>({canalId:'Portal',ativo:false})],
  [config,'salvarConfigMutation','canSaveConfig',()=>({ativo:false})],
  [template,'salvarTemplateMutation','canEditTemplates',newTemplate],
  [template,'excluirTemplateMutation','canEditTemplates',()=>({canal_config_id:'synthetic-config',template_id:'synthetic-template'})],
  [knowledge,'salvarMutation','canEditBase',newKnowledge],
];
test('all five actual commands deny missing context or edit permission before any read/write',async()=>{
  for(const [file,name,permission,payload] of commands)for(const override of [{contextoValido:false,canSaveConfig:false},{[permission]:false}]){
    const {calls,deps}=dependencies(override);await assert.rejects(bind(file,name,deps)(payload()));assert.deepEqual(calls,[]);
  }
});

test('channel toggle keeps existing-ID update and new-channel creation distinct',async()=>{
  for(const existing of [false,true]){
    const {calls,deps}=dependencies({configsCanais:existing?[{id:'synthetic-config',canal:'Portal'}]:[]});
    await bind(multi,'toggleCanalMutation',deps)({canalId:'Portal',ativo:false});assert.equal(calls.length,1);
    assert.equal(calls[0][0],existing?'update':'create');assert.equal(calls[0][1],'ConfiguracaoCanal');assert.equal(calls[0].at(-1).ativo,false);
    if(existing){assert.equal(calls[0][2],'synthetic-config');assert.deepEqual(calls[0][3],{ativo:false});}
    else{assert.equal(calls[0][2].canal,'Portal');assert.equal(typeof calls[0][2].mensagem_boas_vindas,'string');}
  }
});

test('configuration save forwards extensible fields and retains selected-channel ownership on creation',async()=>{
  for(const existing of [false,true]){
    const {calls,deps}=dependencies({configAtual:existing?{id:'synthetic-config'}:null});
    const payload={ativo:false,custom:{value:1}};
    await bind(config,'salvarConfigMutation',deps)(payload);assert.equal(calls.length,1);
    assert.equal(calls[0][0],existing?'update':'create');assert.equal(calls[0][1],'ConfiguracaoCanal');
    if(existing)assert.equal(calls[0][3],payload);else assert.deepEqual(calls[0][2],{...payload,canal:'Portal'});
  }
});

test('template save preserves existing update/append logic and other template entries',async()=>{
  for(const editing of [false,true]){
    const other={template_id:'synthetic-other',nome:'Synthetic other'},old={template_id:'synthetic-template',nome:'Synthetic old'};
    const {calls,deps}=dependencies({templateEditando:editing?old:null,filterInContext:async()=>[{id:'synthetic-config',templates_mensagens:[old,other]}]});
    const result=await bind(template,'salvarTemplateMutation',deps)({...newTemplate(),nome:'Synthetic changed'});
    const items=calls[0][3].templates_mensagens;assert.equal(calls[0][2],'synthetic-config');assert.ok(items.includes(other));
    assert.equal(items.length,editing?2:3);assert.equal(result.nome,'Synthetic changed');
    if(editing)assert.equal(result.template_id,old.template_id);else assert.match(result.template_id,/^tpl-\d+$/);
  }
});

test('template deletion reads the requested config ID, preserves unrelated entries and rejects absent config',async()=>{
  const other={template_id:'synthetic-other'};
  const {calls,deps}=dependencies({filterInContext:async(...args)=>{calls.push(['filter',...args]);return [{id:'synthetic-config',templates_mensagens:[{template_id:'synthetic-template'},other]}];}});
  await bind(template,'excluirTemplateMutation',deps)({canal_config_id:'synthetic-config',template_id:'synthetic-template'});
  assert.deepEqual(calls[0],['filter','ConfiguracaoCanal',{id:'synthetic-config'},'canal',1]);
  assert.deepEqual(calls[1],['update','ConfiguracaoCanal','synthetic-config',{templates_mensagens:[other]}]);
  const missing=dependencies();await assert.rejects(bind(template,'excluirTemplateMutation',missing.deps)({canal_config_id:'synthetic-missing',template_id:'synthetic-template'}));
  assert.equal(missing.calls.length,1);assert.equal(missing.calls[0][0],'filter');
});

test('knowledge save preserves append/edit identity and new Portal-config branch',async()=>{
  for(const editing of [false,true]){
    const old={id:'synthetic-entry',pergunta:'Synthetic old'},other={id:'synthetic-other'};
    const {calls,deps}=dependencies({editando:editing?old:null,filterInContext:async()=>[{id:'synthetic-config',base_conhecimento:[old,other]}]});
    await bind(knowledge,'salvarMutation',deps)({...newKnowledge(),pergunta:'Synthetic changed'});
    const entries=calls[0][3].base_conhecimento;assert.equal(entries.length,editing?2:3);assert.ok(entries.includes(other));
    const changed=entries.find(row=>row.pergunta==='Synthetic changed');assert.ok(changed);
    if(editing)assert.equal(changed.id,old.id);else assert.match(changed.id,/^kb-\d+$/);
  }
  const created=dependencies();await bind(knowledge,'salvarMutation',created.deps)(newKnowledge());
  assert.equal(created.calls[1][0],'create');assert.equal(created.calls[1][2].canal,'Portal');assert.equal(created.calls[2][0],'update');
});

test('all five actual commands propagate storage failures',async()=>{
  for(const [file,name,,payload] of commands){
    const fail=async()=>{throw new Error('synthetic storage failure');};
    const {deps}=dependencies({createInContext:fail,updateInContext:fail,filterInContext:fail});
    await assert.rejects(bind(file,name,deps)(payload()),/synthetic storage failure/);
  }
});

test('channel form starts fresh for an unconfigured channel or a different tenant', () => {
  const source = fs.readFileSync(config, 'utf8');
  const expression = source.match(/const formKey = (JSON\.stringify\(\[[^\n]+\]\));/)?.[1];
  assert.ok(expression);
  const formKey = new Function('contextKey', 'canalSelecionado', 'configAtual', `return ${expression};`);
  const current = formKey('tenant-a', 'WhatsApp', { id: 'config-a' });
  assert.equal(formKey('tenant-a', 'WhatsApp', { id: 'config-a' }), current);
  assert.notEqual(formKey('tenant-a', 'Email', undefined), current);
  assert.notEqual(formKey('tenant-b', 'WhatsApp', { id: 'config-a' }), current);
  assert.notEqual(formKey('tenant-a', 'WhatsApp', undefined), current);
  assert.match(source, /<TabsUI\.Tabs key=\{formKey\}/);
  assert.match(source, /const canSaveConfig = contextoValido && canViewConfig && canEditConfig && isSuccess;/);
});
