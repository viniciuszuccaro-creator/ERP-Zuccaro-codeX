import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';
const readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import {iaResponseValidationRemainder} from './helpers/iaResponseValidationRemainder.js';
import {cadastroCodigoRegistroRemainder} from './helpers/cadastroCodigoRegistroRemainder.js';

const names = ['ApiExterna', 'ChatbotCanal', 'ChatbotIntent',
  'ConfiguracaoIntegracao', 'ConfiguracaoWhatsApp', 'EventoNotificacao', 'GatewayPagamento',
  'ParametroCaixaDiario', 'ParametroConciliacaoBancaria',
  'ParametroPortalCliente', 'ParametroRecebimentoNFe', 'ParametroRoteirizacao',
  'TabelaPreco', 'CadastroFiscal',
  'GrupoEmpresarial', 'Usuario', 'ConfiguracaoBoletos', 'Webhook'];
// ContatoB2B graduou para useCadastroReopenOnIdentity — cobertos no teste seguinte (não no pin RecordState).
// Servico e TipoFrete graduaram para useCadastroReopenOnIdentity — cobertos nos testes seguintes.
// SegmentoCliente graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
// KitProduto graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
// Filial graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
// CentroResultado graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
// JobAgendado graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
// RotaPadrao graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
// CatalogoWeb graduou para useCadastroReopenOnIdentity — coberto no teste seguinte.
const parse = (path, text) => ts.createSourceFile(path, text.replace(/\r\n/g, '\n'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function find(tree, predicate) {
  const found = [];
  function visit(node) { if (predicate(node)) found.push(node); ts.forEachChild(node, visit); }
  visit(tree); return found;
}
const path = 'src/components/cadastros/useCadastroRecordState.js';
const source = readOrganizacionalSource(path, 'utf8');
const ast = parse(path, source);
const fn = ast.statements.find(ts.isFunctionDeclaration);
const emitted = ts.transpileModule(fn.getText(ast).replace('export default ', ''), {
  compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
}).outputText;
function harness() {
  let state, ref, effects = [];
  const hook = new Function('useCallback', 'useEffect', 'useRef', 'useState', `${emitted}; return useCadastroRecordState;`)(
    callback => callback, callback => effects.push(callback), value => (ref ||= { current: value }),
    value => [state ||= value, update => { state = typeof update === 'function' ? update(state) : update; }]);
  return {
    render(value, identity) { effects = []; return hook(value, identity); },
    flush() { for (const effect of effects) effect(); },
  };
}

test('actual shared hook switches identity before effects, resets new records, preserves dirty state and rejects stale setters', () => {
  const h = harness();
  let [value, setValue] = h.render({ id: 'a', nome: 'A' }, 'a:v1:company-a');
  h.flush(); setValue(previous => ({ ...previous, nome: 'Dirty' }));
  [value, setValue] = h.render({ id: 'a', nome: 'Server unchanged' }, 'a:v1:company-a');
  assert.equal(value.nome, 'Dirty'); h.flush();
  const staleSetter = setValue;
  [value, setValue] = h.render({ id: 'b', nome: 'B' }, 'b:v1:company-a');
  assert.equal(value.id, 'b');
  staleSetter({ id: 'a', nome: 'Late callback' });
  h.flush();
  assert.equal(h.render({ id: 'b' }, 'b:v1:company-a')[0].nome, 'B');
  [value, setValue] = h.render({ id: 'b', nome: 'New version' }, 'b:v2:company-a');
  assert.equal(value.nome, 'New version'); h.flush();
  [value] = h.render({ nome: '', ativo: true }, 'new:company-a');
  assert.deepEqual(value, { nome: '', ativo: true }); h.flush();
  [value, setValue] = h.render({ nome: '', ativo: true }, 'new:company-b');
  setValue({ nome: 'New company' }); h.flush();
  assert.equal(h.render({ nome: '' }, 'new:company-b')[0].nome, 'New company');
});

// Reviewed copy and GrupoEmpresarial presentation; surrounding permission and save code remain checked.
const reviewedFormPresentation = {
  ApiExterna: [
    ["alert('Sem permissão para salvar APIs externas.');", "alert('Sem permissao para salvar APIs externas.');"],
  ],
  ChatbotCanal: [
    ["alert('Sem permissão para salvar canais de chatbot.');", "alert('Sem permissao para salvar canais de chatbot.');"],
  ],
  ChatbotIntent: [
    ["alert('Sem permissão para salvar intents do chatbot.');", "alert('Sem permissao para salvar intents do chatbot.');"],
  ],
  ConfiguracaoIntegracao: [
    ["alert(dadosIniciais?.id ? \"Sem permissão para editar integracoes.\" : \"Sem permissão para criar integracoes.\");", "alert(dadosIniciais?.id ? \"Sem permissao para editar integracoes.\" : \"Sem permissao para criar integracoes.\");"],
    ["alert(\"Empresa obrigatória para configuração de marketplace.\");", "alert(\"Empresa obrigatoria para configuracao de marketplace.\");"],
    ["alert(\"Nome da integração ou marketplace é obrigatório\");", "alert(\"Nome da integracao ou marketplace e obrigatorio\");"],
  ],
  ConfiguracaoWhatsApp: [
    ["alert(dadosIniciais?.id ? \"Sem permissão para editar configuracao do WhatsApp.\" : \"Sem permissão para criar configuracao do WhatsApp.\");", "alert(dadosIniciais?.id ? \"Sem permissao para editar configuracao do WhatsApp.\" : \"Sem permissao para criar configuracao do WhatsApp.\");"],
    ["alert(\"Provedor e número do WhatsApp são obrigatórios.\");", "alert(\"Provedor e numero do WhatsApp sao obrigatorios.\");"],
  ],
  EventoNotificacao: [
    ["alert('Sem permissão para salvar eventos/notificações.');", "alert('Sem permissao para salvar eventos/notificacoes.');"],
  ],
  GatewayPagamento: [
    ["alert('Sem permissão para salvar gateways de pagamento.');", "alert('Sem permissao para salvar gateways de pagamento.');"],
  ],
  ParametroCaixaDiario: [
    ["alert('Sem permissão para salvar parâmetros do caixa diário.');", "alert('Sem permissao para salvar parametros do caixa diario.');"],
  ],
  ParametroConciliacaoBancaria: [
    ["alert('Sem permissão para salvar parâmetros de conciliação bancária.');", "alert('Sem permissao para salvar parametros de conciliacao bancaria.');"],
  ],
  ParametroPortalCliente: [
    ["alert('Sem permissão para salvar parâmetros do portal do cliente.');", "alert('Sem permissao para salvar parametros do portal do cliente.');"],
  ],
  ParametroRecebimentoNFe: [
    ["alert('Sem permissão para salvar parâmetros de recebimento de NF-e.');", "alert('Sem permissao para salvar parametros de recebimento de NF-e.');"],
  ],
  ParametroRoteirizacao: [
    ["alert('Sem permissão para salvar parâmetros de roteirização.');", "alert('Sem permissao para salvar parametros de roteirizacao.');"],
  ],
  TabelaPreco: [
    ["alert(dadosIniciais?.id ? 'Sem permissão para editar tabela de preco.' : 'Sem permissão para criar tabela de preco.');", "alert(dadosIniciais?.id ? 'Sem permissao para editar tabela de preco.' : 'Sem permissao para criar tabela de preco.');"],
    ["alert('Preencha os campos obrigatórios');", "alert('Preencha os campos obrigatorios');"],
  ],
  CadastroFiscal: [
    ["alert(dadosIniciais?.id ? 'Sem permissão para editar cadastro fiscal.' : 'Sem permissão para criar cadastro fiscal.');", "alert(dadosIniciais?.id ? 'Sem permissao para editar cadastro fiscal.' : 'Sem permissao para criar cadastro fiscal.');"],
    ["alert('Preencha os campos obrigatórios');", "alert('Preencha os campos obrigatorios');"],
  ],
  GrupoEmpresarial: [
    [
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? \"Sem permissão para editar grupo empresarial.\" : \"Sem permissão para criar grupo empresarial.\");\n      return;",
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? \"Sem permissao para editar grupo empresarial.\" : \"Sem permissao para criar grupo empresarial.\");\n      return;",
    ],
    [
      "    if (!podeExcluir) {\n      alert(\"Sem permissão para excluir grupo empresarial.\");\n      return;",
      "    if (!podeExcluir) {\n      alert(\"Sem permissao para excluir grupo empresarial.\");\n      return;",
    ],
    [
      "    if (!podeEditar) {\n      alert(\"Sem permissão para alterar status do grupo empresarial.\");\n      return;",
      "    if (!podeEditar) {\n      alert(\"Sem permissao para alterar status do grupo empresarial.\");\n      return;",
    ],
    [
      "      <div>\n        <Label htmlFor=\"grupoempresarial-nome-do-grupo\">Nome do Grupo *</Label>\n        <Input id=\"grupoempresarial-nome-do-grupo\" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder=\"Ex.: Grupo CPA…\" disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-nome-grupo\" data-sensitive />\n      </div>",
      "      <div>\n        <Label>Nome do Grupo *</Label>\n        <Input value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder=\"Ex: Grupo CPA\" disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-nome-grupo\" data-sensitive />\n      </div>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"grupoempresarial-descricao\">Descrição</Label>\n        <Textarea id=\"grupoempresarial-descricao\" value={formData.descricao || \"\"} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\"Descrição do grupo empresarial…\" rows={2} disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-descricao-grupo\" data-sensitive />\n      </div>",
      "      <div>\n        <Label>Descricao</Label>\n        <Textarea value={formData.descricao || \"\"} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder=\"Descricao do grupo empresarial...\" rows={2} disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-descricao-grupo\" data-sensitive />\n      </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"grupoempresarial-cnpj-do-grupo\">CNPJ do Grupo</Label>\n          <Input id=\"grupoempresarial-cnpj-do-grupo\" value={formData.cnpj || \"\"} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0001-00…\" disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-cnpj-grupo\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>CNPJ do Grupo</Label>\n          <Input value={formData.cnpj || \"\"} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0001-00\" disabled={!podeSalvar} data-permission=\"Cadastros.Organizacional.editar\" data-action=\"editar-cnpj-grupo\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"grupoempresarial-inscricao-estadual\">Inscricao Estadual</Label>\n          <Input id=\"grupoempresarial-inscricao-estadual\" value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarIE} data-permission={isHttpBackendMode ? 'Fiscal.tabelas_fiscais.editar' : 'Cadastros.Organizacional.editar'} data-action=\"editar-inscricao-grupo\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarIE} data-permission={isHttpBackendMode ? 'Fiscal.tabelas_fiscais.editar' : 'Cadastros.Organizacional.editar'} data-action=\"editar-inscricao-grupo\" data-sensitive />\n        </div>",
    ],
    [
      "        </div>\n        <Switch checked={formData.governanca_consolidada} onCheckedChange={(v) => setFormData({ ...formData, governanca_consolidada: v })} disabled={!podeSalvar || isHttpBackendMode} data-permission=\"Cadastros.GrupoEmpresarial.governanca\" data-action=\"alternar-governanca-grupo\" data-sensitive aria-label=\"Governanca Consolidada\" />\n      </div>",
      "        </div>\n        <Switch checked={formData.governanca_consolidada} onCheckedChange={(v) => setFormData({ ...formData, governanca_consolidada: v })} disabled={!podeSalvar || isHttpBackendMode} data-permission=\"Cadastros.GrupoEmpresarial.governanca\" data-action=\"alternar-governanca-grupo\" data-sensitive />\n      </div>",
    ],
  ],
  Usuario: [
    ["alert(dadosIniciais?.id ? 'Sem permissão para editar usuarios.' : 'Sem permissão para convidar usuarios.');", "alert(dadosIniciais?.id ? 'Sem permissao para editar usuarios.' : 'Sem permissao para convidar usuarios.');"],
  ],
  ConfiguracaoBoletos: [
    ["alert(dadosIniciais?.id ? \"Sem permissão para editar configuracao de boletos.\" : \"Sem permissão para criar configuracao de boletos.\");", "alert(dadosIniciais?.id ? \"Sem permissao para editar configuracao de boletos.\" : \"Sem permissao para criar configuracao de boletos.\");"],
    ["alert(\"Provedor e API Key são obrigatórios.\");", "alert(\"Provedor e API Key sao obrigatorios.\");"],
  ],
  Webhook: [
    ["alert('Sem permissão para salvar webhooks.');", "alert('Sem permissao para salvar webhooks.');"],
  ],
};

for (const name of names) test(`${name}: unchanged save, permission, fields and defaults; scoped reopen identity`, () => {
  const file = `src/components/cadastros/${name}Form.jsx`;
  // #353: CodigoField autorizado em RotaPadrao/TabelaPreco — remainder restaura pin e36231b3.
  let source = fs.readFileSync(file, 'utf8');
  for (const [current, previous] of reviewedFormPresentation[name] || []) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  const after = parse(file, cadastroCodigoRegistroRemainder(file, organizacionalSourceForPath(file, source)));
  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));
  const declarations = tree => find(tree, node => ts.isVariableDeclaration(node)
    && /^(handle|buildPayload|pode|contextoValido|groupId|dadosIniciais)/.test(node.name.getText(tree))).map(node => node.getText(tree));
  assert.deepEqual(declarations(after), declarations(before));
  const state = tree => find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === '[formData, setFormData]')[0];
  assert.equal(state(after).initializer.expression.getText(after), 'useCadastroRecordState');
  assert.equal(state(after).initializer.arguments[0].getText(after), state(before).initializer.arguments[0].getText(before));
  const identity = state(after).initializer.arguments[1].getText(after);
  for (const field of ['?.id', '?.updated_date', 'grupoAtual?.id', 'empresaAtual?.id']) assert.ok(identity.includes(field));
  if (name !== 'GrupoEmpresarial') assert.ok(identity.includes('contexto'));
  const fields = tree => find(tree, node => ts.isJsxAttribute(node) && ['value', 'onChange', 'onValueChange', 'onCheckedChange', 'disabled', 'data-permission', 'data-action'].includes(node.name.getText(tree)))
    .map(node => node.getText(tree));
  assert.deepEqual(fields(after), fields(before));
});

test('ContatoB2B graduou do pin RecordState para useCadastroReopenOnIdentity com contatoBoundId', () => {
  const file = 'src/components/cadastros/ContatoB2BForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('ContatoB2B'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /contatoBoundId/);
  assert.match(source, /preferencias_comunicacao/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('Servico graduou do pin RecordState para useCadastroReopenOnIdentity com servicoBoundId', () => {
  const file = 'src/components/cadastros/ServicoForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('Servico'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /servicoBoundId/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('TipoFrete graduou do pin RecordState para useCadastroReopenOnIdentity com tipoFreteBoundId', () => {
  const file = 'src/components/cadastros/TipoFreteForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('TipoFrete'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /tipoFreteBoundId/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('SegmentoCliente graduou do pin RecordState para useCadastroReopenOnIdentity com segmentoBoundId', () => {
  const file = 'src/components/cadastros/SegmentoClienteForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('SegmentoCliente'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /segmentoBoundId/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('KitProduto graduou do pin RecordState para useCadastroReopenOnIdentity com kitBoundId', () => {
  const file = 'src/components/cadastros/KitProdutoForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('KitProduto'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /kitBoundId/);
  assert.match(source, /itens_kit/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('Filial graduou do pin RecordState para useCadastroReopenOnIdentity com filialBoundId', () => {
  const file = 'src/components/cadastros/FilialForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('Filial'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /filialBoundId/);
  assert.match(source, /matriz_id/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('CentroResultado graduou do pin RecordState para useCadastroReopenOnIdentity com centroBoundId', () => {
  const file = 'src/components/cadastros/CentroResultadoForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('CentroResultado'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /centroBoundId/);
  assert.match(source, /CadastroCodigoRegistroField/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('JobAgendado graduou do pin RecordState para useCadastroReopenOnIdentity com jobBoundId', () => {
  const file = 'src/components/cadastros/JobAgendadoForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('JobAgendado'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /jobBoundId/);
  assert.match(source, /parametros_execucao/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('RotaPadrao graduou do pin RecordState para useCadastroReopenOnIdentity com rotaBoundId', () => {
  const file = 'src/components/cadastros/RotaPadraoForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('RotaPadrao'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /rotaBoundId/);
  assert.match(source, /CadastroCodigoRegistroField/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('CatalogoWeb graduou do pin RecordState para useCadastroReopenOnIdentity com catalogoBoundId', () => {
  const file = 'src/components/cadastros/CatalogoWebForm.jsx';
  const source = readOrganizacionalSource(file, 'utf8');
  assert.equal(names.includes('CatalogoWeb'), false);
  assert.match(source, /useCadastroReopenOnIdentity/);
  assert.match(source, /catalogoBoundId/);
  assert.match(source, /syncFlagsCatalogoProduto/);
  assert.doesNotMatch(source, /useCadastroRecordState/);
  assert.doesNotMatch(source, /prevUpdatedRef/);
});

test('Produto keeps the complete initializer and HTTP GET contract; props version cannot overwrite a loaded HTTP draft', () => {
  const file = 'src/components/cadastros/ProdutoFormV22_Completo.jsx';
  const after = parse(file, readOrganizacionalSource(file, 'utf8'));
  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));
  const declaration = (tree, name) => find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === name)[0];
  assert.equal(declaration(after, 'initialFormData').initializer.arguments[0].getText(after),
    declaration(before, '[formData, setFormData]').initializer.arguments[0].getText(before));
  const load = tree => find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useProdutoHttpEditLoad')[0].getText(tree);
  assert.equal(load(after), load(before));
  const identity = declaration(after, '[formData, setFormData]').initializer.arguments[1].getText(after);
  const key = (produto, produtoHttp) => new Function('produto', 'produtoHttp', 'groupId', 'empresaAtual', `return ${identity}`)(produto, produtoHttp, 'synthetic-group', { id: 'synthetic-company' });
  assert.equal(key({ id: 'a', updated_date: 'v1' }, true), key({ id: 'a', updated_date: 'v2' }, true));
  assert.notEqual(key({ id: 'a', updated_date: 'v1' }, false), key({ id: 'a', updated_date: 'v2' }, false));
  const h = harness();
  let [, setValue] = h.render({ id: 'a', descricao: 'Partial' }, key({ id: 'a' }, true));
  h.flush(); setValue({ id: 'a', descricao: 'Canonical GET' });
  assert.equal(h.render({ id: 'a', descricao: 'Late partial prop' }, key({ id: 'a', updated_date: 'v2' }, true))[0].descricao, 'Canonical GET');
  assert.equal(h.render({ id: 'b', descricao: 'B' }, key({ id: 'b' }, true))[0].id, 'b');
});

test('Colaborador retains legacy-code permission and all save/status/delete handlers', () => {
  const file = 'src/components/rh/ColaboradorForm.jsx';
  const after = parse(file, readOrganizacionalSource(file, 'utf8'));
  const before = parse(file, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }));
  const contracts = tree => find(tree, node => ts.isVariableDeclaration(node) && /^(handle|podeEditarCodigoLegado)/.test(node.name.getText(tree))).map(node => node.getText(tree));
  assert.deepEqual(contracts(after), contracts(before));
  const state = tree => find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === '[formData, setFormData]')[0];
  assert.equal(state(after).initializer.arguments[0].getText(after), state(before).initializer.arguments[0].getText(before));
  assert.equal(state(after).initializer.expression.getText(after), 'useCadastroRecordState');
});

const reviewedPayloadFormPresentation = {
  "cadastros/EmpresaForm.jsx": [
    [
      "    if (!podeSalvar) {\n      toast.error(dadosIniciais?.id ? \"Seu perfil não permite editar empresas.\" : \"Seu perfil não permite criar empresas.\");\n      return;",
      "    if (!podeSalvar) {\n      toast.error(dadosIniciais?.id ? \"Seu perfil nao permite editar empresas.\" : \"Seu perfil nao permite criar empresas.\");\n      return;",
    ],
    [
      "    if (dadosIniciais?.id && payload.id !== dadosIniciais.id) {\n      toast.error(\"ID da empresa não pode ser alterado.\");\n      return;",
      "    if (dadosIniciais?.id && payload.id !== dadosIniciais.id) {\n      toast.error(\"ID da empresa nao pode ser alterado.\");\n      return;",
    ],
    [
      "    if (!payload.razao_social || !payload.cnpj) {\n      toast.error(\"Razão Social e CNPJ são obrigatórios.\");\n      return;",
      "    if (!payload.razao_social || !payload.cnpj) {\n      toast.error(\"Razao Social e CNPJ sao obrigatorios.\");\n      return;",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-razao-social\">Razao Social *</Label>\n          <Input id=\"empresa-razao-social\" value={formData.razao_social} onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-razao-social-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Razao Social *</Label>\n          <Input value={formData.razao_social} onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-razao-social-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-nome-fantasia\">Nome Fantasia</Label>\n          <Input id=\"empresa-nome-fantasia\" value={formData.nome_fantasia} onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-nome-fantasia-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Nome Fantasia</Label>\n          <Input value={formData.nome_fantasia} onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })} disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-nome-fantasia-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-cnpj\">CNPJ *</Label>\n          <Input id=\"empresa-cnpj\" value={formData.cnpj} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0000-00…\" disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-cnpj-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>CNPJ *</Label>\n          <Input value={formData.cnpj} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0000-00\" disabled={!podeSalvar || saveBlocked} data-permission={permissaoFormulario} data-action=\"editar-cnpj-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "        <div>\n          <Label htmlFor=\"empresa-inscricao-estadual\">Inscricao Estadual</Label>\n          <Input id=\"empresa-inscricao-estadual\" value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarFiscal || saveBlocked || !supportsIE} data-permission={fiscalPermission} data-action=\"editar-inscricao-estadual-empresa\" data-sensitive />\n        </div>",
      "        <div>\n          <Label>Inscricao Estadual</Label>\n          <Input value={formData.inscricao_estadual || ''} onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })} disabled={!podeEditarFiscal || saveBlocked || !supportsIE} data-permission={fiscalPermission} data-action=\"editar-inscricao-estadual-empresa\" data-sensitive />\n        </div>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"empresa-regime-tributario\">Regime Tributario</Label>\n        <Select value={formData.regime_tributario} onValueChange={(v) => setFormData({ ...formData, regime_tributario: v })} disabled={!podeEditarFiscal || saveBlocked || !supportsRegime}>\n          <SelectTrigger data-permission={fiscalPermission} data-action=\"selecionar-regime-tributario-empresa\" data-sensitive id=\"empresa-regime-tributario\">\n            <SelectValue />",
      "      <div>\n        <Label>Regime Tributario</Label>\n        <Select value={formData.regime_tributario} onValueChange={(v) => setFormData({ ...formData, regime_tributario: v })} disabled={!podeEditarFiscal || saveBlocked || !supportsRegime}>\n          <SelectTrigger data-permission={fiscalPermission} data-action=\"selecionar-regime-tributario-empresa\" data-sensitive>\n            <SelectValue />",
    ],
    [
      "          {!vault.scopeMatches && <p role=\"status\" className=\"text-xs text-amber-800\">Contexto da empresa indisponivel para o certificado.</p>}\n          {vault.scopeMatches && !vault.allowed && <p role=\"status\" className=\"text-xs text-amber-800\">Sem permissão para certificados.</p>}\n          {vault.scopeMatches && vault.allowed && vault.certificateQuery.isError && <p role=\"alert\" className=\"text-xs text-red-700\">Cofre A1 indisponivel. Nenhum envio confirmado.</p>}",
      "          {!vault.scopeMatches && <p role=\"status\" className=\"text-xs text-amber-800\">Contexto da empresa indisponivel para o certificado.</p>}\n          {vault.scopeMatches && !vault.allowed && <p role=\"status\" className=\"text-xs text-amber-800\">Sem permissao para certificados.</p>}\n          {vault.scopeMatches && vault.allowed && vault.certificateQuery.isError && <p role=\"alert\" className=\"text-xs text-red-700\">Cofre A1 indisponivel. Nenhum envio confirmado.</p>}",
    ],
    [
      "          <div>\n            <Label htmlFor=\"empresa-data-de-validade\">Data de Validade</Label>\n            <Input id=\"empresa-data-de-validade\" type=\"date\" value={formData.certificado_digital?.data_validade || \"\"} onChange={(e) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, data_validade: e.target.value } })} disabled={!podeEditarCertificado || saveBlocked} data-permission={permissaoCertificado} data-action=\"editar-validade-certificado\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Data de Validade</Label>\n            <Input type=\"date\" value={formData.certificado_digital?.data_validade || \"\"} onChange={(e) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, data_validade: e.target.value } })} disabled={!podeEditarCertificado || saveBlocked} data-permission={permissaoCertificado} data-action=\"editar-validade-certificado\" data-sensitive />\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"empresa-tipo\">Tipo</Label>\n            <Select value={formData.certificado_digital?.tipo || \"A1\"} onValueChange={(v) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, tipo: v } })} disabled={!podeEditarCertificado || saveBlocked}>\n              <SelectTrigger data-permission={permissaoCertificado} data-action=\"selecionar-tipo-certificado\" data-sensitive id=\"empresa-tipo\">\n                <SelectValue />",
      "          <div>\n            <Label>Tipo</Label>\n            <Select value={formData.certificado_digital?.tipo || \"A1\"} onValueChange={(v) => setFormData({ ...formData, certificado_digital: { ...formData.certificado_digital, tipo: v } })} disabled={!podeEditarCertificado || saveBlocked}>\n              <SelectTrigger data-permission={permissaoCertificado} data-action=\"selecionar-tipo-certificado\" data-sensitive>\n                <SelectValue />",
    ],
  ],
  "cadastros/EmpresaFormCompleto.jsx": [
    ["toast.error('Seu perfil não permite editar empresas.');", "toast.error('Seu perfil nao permite editar empresas.');"],
    ["toast.error('Seu perfil não permite criar empresas.');", "toast.error('Seu perfil nao permite criar empresas.');"],
    ["toast.error('Preencha Razão Social e CNPJ');", "toast.error('Preencha Razao Social e CNPJ');"],
    ["toast.error('Seu perfil não permite excluir empresas.');", "toast.error('Seu perfil nao permite excluir empresas.');"],
    ["toast.error('Seu perfil não permite alterar status de empresas.');", "toast.error('Seu perfil nao permite alterar status de empresas.');"],
  ],
  "cadastros/TransportadoraForm.jsx": [
    ["toast({ title: \"Seu perfil não permite editar transportadoras.\", variant: \"destructive\" });", "toast({ title: \"Seu perfil nao permite editar transportadoras.\", variant: \"destructive\" });"],
    ["toast({ title: \"Seu perfil não permite criar transportadoras.\", variant: \"destructive\" });", "toast({ title: \"Seu perfil nao permite criar transportadoras.\", variant: \"destructive\" });"],
    ["toast({ title: \"Seu perfil não permite excluir transportadoras.\", variant: \"destructive\" });", "toast({ title: \"Seu perfil nao permite excluir transportadoras.\", variant: \"destructive\" });"],
  ],
  "cadastros/ProdutoForm.jsx": [
    ["toast.error(dadosIniciais?.id ? \"Sem permissão para editar produtos.\" : \"Sem permissão para criar produtos.\");", "toast.error(dadosIniciais?.id ? \"Sem permissao para editar produtos.\" : \"Sem permissao para criar produtos.\");"],
    ["toast.error(\"Descrição do produto é obrigatória.\");", "toast.error(\"Descricao do produto e obrigatoria.\");"],
  ],
  "cadastros/TabelaPrecoFormCompleto.jsx": [
    ["toast.error('Seu perfil não permite excluir tabelas de preço');", "toast.error('Seu perfil nao permite excluir tabelas de preco');"],
    ["toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preço');", "toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preco');"],
    ["toast.error('Seu perfil não permite salvar tabelas de preço');", "toast.error('Seu perfil nao permite salvar tabelas de preco');"],
  ],
};

for (const file of ['cadastros/EmpresaForm.jsx', 'cadastros/EmpresaFormCompleto.jsx',
  'cadastros/TransportadoraForm.jsx', 'cadastros/ProdutoForm.jsx',
  'comercial/ClienteFormCompleto.jsx', 'cadastros/TabelaPrecoFormCompleto.jsx']) {
  test(`${file}: retained payload owner, validators, complete initializer and permissions`, () => {
    const path = 'src/components/' + file;
    let source = fs.readFileSync(path, 'utf8');
    for (const [current, previous] of reviewedPayloadFormPresentation[file] || []) {
      assert.equal(source.split(current).length, 2, current);
      source = source.replace(current, () => previous);
    }
    const after = parse(path, iaResponseValidationRemainder(path, organizacionalSourceForPath(path, source)));
    const before = parse(path, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }));
    const contract = tree => find(tree, node => ts.isVariableDeclaration(node)
      && /^(handle|buildPayload|pode|contextoValido|groupId|saveBlocked|permissao|schema)/.test(node.name.getText(tree)))
      .map(node => node.getText(tree));
    assert.deepEqual(contract(after), contract(before));
    const declarations = (tree, name) => find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === name)[0];
    const oldInitial = declarations(before, '[formData, setFormData]').initializer.arguments[0];
    const newState = declarations(after, '[formData, setFormData]');
    assert.equal(newState.initializer.expression.getText(after), 'useCadastroRecordState');
    if (declarations(after, 'initialFormData')) {
      assert.equal(declarations(after, 'initialFormData').initializer.arguments[0].getText(after), oldInitial.getText(before));
    } else if (ts.isArrowFunction(oldInitial)) {
      assert.equal(newState.initializer.arguments[0].getText(after), oldInitial.body.getText(before));
    } else assert.equal(newState.initializer.arguments[0].getText(after), oldInitial.getText(before));
    const fields = tree => find(tree, node => ts.isJsxAttribute(node) && ['value', 'onChange', 'onValueChange', 'disabled', 'data-permission'].includes(node.name.getText(tree))).map(node => node.getText(tree));
    assert.deepEqual(fields(after), fields(before));
  });
}

test('Cliente RHF actual reset effect changes records, clears transient validation and preserves same-identity edits', () => {
  const path = 'src/components/comercial/ClienteForm.jsx';
  const tree = parse(path, readOrganizacionalSource(path, 'utf8'));
  const effect = find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect'
    && node.arguments[0].getText(tree).includes('hydratedIdentity'))[0];
  const hydratedIdentity = { current: 'a:v1:company-a' };
  let value = { nome: 'Dirty' }, valid = true, receita = { nome: 'Old result' };
  const run = (recordIdentity, defaultValues) => new Function('hydratedIdentity', 'recordIdentity', 'defaultValues', 'reset', 'setCpfCnpjValido', 'setDadosReceita', `return (${effect.arguments[0].getText(tree)})();`)(
    hydratedIdentity, recordIdentity, defaultValues, row => { value = row; }, row => { valid = row; }, row => { receita = row; });
  run('a:v1:company-a', { nome: 'Server same' }); assert.equal(value.nome, 'Dirty');
  run('b:v1:company-a', { nome: 'B' }); assert.equal(value.nome, 'B'); assert.equal(valid, false); assert.equal(receita, null);
  run('b:v2:company-a', { nome: 'Version2' }); assert.equal(value.nome, 'Version2');
  run('new:company-a', { nome: '' }); assert.equal(value.nome, '');
  run('new:company-b', { nome: 'New scope' }); assert.equal(value.nome, 'New scope');
  const before = parse(path, execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }));
  const submit = ast => find(ast, node => ts.isVariableDeclaration(node) && ['onSubmitForm', 'unifiedSubmit'].includes(node.name.getText(ast))).map(node => node.getText(ast));
  assert.deepEqual(submit(tree), submit(before));
});

test('TabelaPreco complete resets item draft by ID/scope without changing its persistence owner', () => {
  const path = 'src/components/cadastros/TabelaPrecoFormCompleto.jsx';
  const tree = parse(path, readOrganizacionalSource(path, 'utf8'));
  const state = find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === '[itensTabela, setItensTabela]')[0];
  assert.equal(state.initializer.expression.getText(tree), 'useCadastroRecordState');
  assert.equal(state.initializer.arguments[0].getText(tree), '[]');
  const identity = state.initializer.arguments[1].getText(tree);
  assert.ok(identity.includes('tabela?.id') && identity.includes('groupId') && identity.includes('empresaAtual?.id'));
  assert.ok(!identity.includes('updated_date'));
  const h = harness();
  let [, setItems] = h.render([], 'a:company-a'); h.flush(); setItems([{ produto_id: 'synthetic-product' }]);
  assert.equal(h.render([], 'b:company-a')[0].length, 0); h.flush();
  assert.equal(h.render([], 'new:company-b')[0].length, 0);
});

test('Cliente adapters normalize actual aliases with primary precedence and no persistence replacement', () => {
  for (const name of ['ClienteForm', 'ClienteFormCompleto']) {
    const path = `src/components/comercial/${name}.jsx`;
    const tree = parse(path, readOrganizacionalSource(path, 'utf8'));
    const declaration = find(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === 'cliente')[0];
    const names = ['clienteProp', 'item', 'data', 'initialData', name === 'ClienteForm' ? 'defaultValuesProp' : 'defaultValues'];
    const resolve = values => new Function(...names, `return ${declaration.initializer.getText(tree)}`)(...values);
    for (let index = 0; index < names.length; index++) {
      const record = { id: 'synthetic-' + index };
      const values = Array(names.length).fill(undefined); values[index] = record;
      assert.equal(resolve(values), record);
      for (let later = index + 1; later < names.length; later++) values[later] = { id: 'ignored' };
      assert.equal(resolve(values), record);
    }
    assert.equal(resolve(Array(names.length).fill(undefined)), null);
    assert.equal(find(tree, node => ts.isCallExpression(node) && /createInContext|updateInContext/.test(node.expression.getText(tree))).length, 0);
  }
});

test('Empresa reopen without validity metadata clears the previous expiry warning without a certificate fixture', () => {
  const path = 'src/components/cadastros/EmpresaForm.jsx';
  const tree = parse(path, fs.readFileSync(path, 'utf8'));
  const effect = find(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useEffect'
    && node.arguments[0].getText(tree).includes('setAlertaCertificado'))[0];
  let alert = { tipo: 'error' };
  new Function('formData', 'setAlertaCertificado', `return (${effect.arguments[0].getText(tree)})();`)(
    { certificado_digital: {} }, value => { alert = value; });
  assert.equal(alert, null);
});
