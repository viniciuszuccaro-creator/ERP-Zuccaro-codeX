import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { httpMirrorAnnotationRemainder } from './helpers/httpMirrorAnnotationRemainder.js';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MASTER_CODE_SPECS } from '../src/api/localCadastroMasterPolicy.js';
import { clienteNavigationRemainder } from './helpers/clienteNavigationRemainder.js';
import { perfilPolicyRemainder, perfilViewerRemainder } from './helpers/perfilGateRemainder.js';
import { scopeListCacheRemainder } from './helpers/scopeListCacheRemainder.js';
import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';

// Coorte ID-only restante (golden e36231b3). Operador/Condicao/MoedaIndice/ContatoB2B
// graduaram para useCadastroReopenOnIdentity — cobertos no teste seguinte.
const forms = ['CadastroFiscal', 'CentroOperacao', 'GrupoEmpresarial', 'Usuario',
  'ConfiguracaoBoletos', 'Webhook'];
const graduatedReopen = {
  OperadorCaixa: 'operadorBoundId',
  CondicaoComercial: 'condicaoBoundId',
  MoedaIndice: 'moedaBoundId',
  ContatoB2B: 'contatoBoundId',
};
const read = path => {
  const source = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  return organizacionalSourceForPath(path, source);
};
const head = path => execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${path}`], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
const tree = (path, source) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
const emit = source => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.React, module: ts.ModuleKind.ESNext, removeComments: true } }).outputText;
const fieldPath = 'src/components/cadastros/CadastroCodigoRegistroField.jsx';
function field(source) {
  const ast = tree(fieldPath, source);
  const fn = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'CadastroCodigoRegistroField');
  assert.ok(fn);
  return new Function('React', 'Input', 'Label', `${emit(fn.getText(ast).replace('export default ', ''))};return CadastroCodigoRegistroField;`)(
    React, props => React.createElement('input', props), props => React.createElement('label', props));
}
const markup = (component, props) => renderToStaticMarkup(React.createElement(component, props));

test('Cursor ID-only retains literal identity and never fabricates a master code', () => {
  const current = field(read(fieldPath));
  for (const id of ['0007', 0, '0', 'synthetic-uuid-like-id']) {
    const html = markup(current, { idOnly: true, hasId: true, entityId: id, value: 'DO-NOT-USE-AS-ID', action: 'id-tecnico-synthetic' });
    assert.ok(html.includes(`value="${id}"`));
    assert.ok(html.includes('readonly=""') && html.includes('disabled=""'));
    assert.ok(!html.includes('DO-NOT-USE-AS-ID') && !html.includes('Código de registro'));
    assert.equal((html.match(/<input/g) || []).length, 1);
    assert.ok(!html.includes('id-tecnico-id-tecnico-'));
  }
  for (const entityId of [null, undefined, '', ' ']) {
    const html = markup(current, { idOnly: true, hasId: true, entityId, action: 'id-tecnico-synthetic' });
    assert.ok(!html.includes('<input') && !html.includes('Código de registro'));
  }
});

test('legacy MASTER_CODE readonly rendering remains equivalent by default', () => {
  const before = field(head(fieldPath)), after = field(read(fieldPath));
  for (const props of [{ action: 'codigo-registro-synthetic' },
    { action: 'codigo-registro-synthetic', hasId: true, entityId: '0007', value: '000012' },
    { action: 'codigo-registro-synthetic', hasId: true, entityId: 0, value: 0 },
    { action: 'synthetic', hasId: true, entityId: null, value: '' }]) {
    const html = markup(after, props);
    const controlIds = [...html.matchAll(/<input id="([^"]+)"/g)].map(match => match[1]);
    const labelIds = [...html.matchAll(/<label for="([^"]+)"/g)].map(match => match[1]);
    assert.equal(controlIds.length, (html.match(/<input/g) || []).length);
    assert.deepEqual(labelIds, controlIds);
    const withoutAssociations = html.replace(/(<label) for="[^"]+"|(<input) id="[^"]+"/g,
      (_, label, input) => label || input);
    assert.equal(withoutAssociations, markup(before, props));
  }
  const together = renderToStaticMarkup(React.createElement('div', null,
    React.createElement(after, { action: 'codigo-registro-synthetic', hasId: true, entityId: 'a' }),
    React.createElement(after, { action: 'codigo-registro-synthetic', hasId: true, entityId: 'b' })));
  const ids = [...together.matchAll(/<input id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, ids.length);
  assert.doesNotMatch(read(fieldPath), /localStorage|sessionStorage|fetch\(|InvokeLLM|createInContext|updateInContext/);
});

// Exact copy and accessibility additions reviewed against 79e5a061.
const reviewedIdFormPresentation = {
  CadastroFiscal: [
    [
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? 'Sem permissão para editar cadastro fiscal.' : 'Sem permissão para criar cadastro fiscal.');\n      return;",
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? 'Sem permissao para editar cadastro fiscal.' : 'Sem permissao para criar cadastro fiscal.');\n      return;",
    ],
    [
      "    if (!payload.tipo_cadastro || !payload.codigo) {\n      alert('Preencha os campos obrigatórios');\n      return;",
      "    if (!payload.tipo_cadastro || !payload.codigo) {\n      alert('Preencha os campos obrigatorios');\n      return;",
    ],
    [
      "      <div>\n        <Label htmlFor=\"cadastrofiscal-tipo-de-cadastro\">Tipo de Cadastro *</Label>\n        <Select value={formData.tipo_cadastro} onValueChange={(v) => setFormData({...formData, tipo_cadastro: v})} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Cadastros.CadastroFiscal.editar\" data-action=\"editar-tipo-cadastro-fiscal\" data-sensitive id=\"cadastrofiscal-tipo-de-cadastro\">\n            <SelectValue />",
      "      <div>\n        <Label>Tipo de Cadastro *</Label>\n        <Select value={formData.tipo_cadastro} onValueChange={(v) => setFormData({...formData, tipo_cadastro: v})} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Cadastros.CadastroFiscal.editar\" data-action=\"editar-tipo-cadastro-fiscal\" data-sensitive>\n            <SelectValue />",
    ],
    [
      "      <div>\n        <Label htmlFor=\"cadastrofiscal-codigo\">Codigo *</Label>\n        <Input id=\"cadastrofiscal-codigo\"\n          value={formData.codigo}",
      "      <div>\n        <Label>Codigo *</Label>\n        <Input\n          value={formData.codigo}",
    ],
    [
      "      <div>\n        <Label htmlFor=\"cadastrofiscal-descricao\">Descrição *</Label>\n        <Textarea id=\"cadastrofiscal-descricao\"\n          value={formData.descricao}",
      "      <div>\n        <Label>Descricao *</Label>\n        <Textarea\n          value={formData.descricao}",
    ],
    [
      "          rows={2}\n          placeholder=\"Descrição completa\"\n          disabled={!podeSalvar}",
      "          rows={2}\n          placeholder=\"Descricao completa\"\n          disabled={!podeSalvar}",
    ],
    [
      "        <div>\n          <Label htmlFor=\"cadastrofiscal-aliquota-padrao-ipi\">Aliquota Padrao IPI (%)</Label>\n          <Input id=\"cadastrofiscal-aliquota-padrao-ipi\"\n            type=\"number\" inputMode=\"decimal\"\n            step=\"0.01\"",
      "        <div>\n          <Label>Aliquota Padrao IPI (%)</Label>\n          <Input\n            type=\"number\"\n            step=\"0.01\"",
    ],
    [
      "      <div>\n        <Label htmlFor=\"cadastrofiscal-observacoes\">Observações</Label>\n        <Textarea id=\"cadastrofiscal-observacoes\"\n          value={formData.observacoes}",
      "      <div>\n        <Label>Observacoes</Label>\n        <Textarea\n          value={formData.observacoes}",
    ],
  ],
  CentroOperacao: [
    [
      "    if (!podeSalvar) {\n      toast.error(dadosIniciais?.id ? 'Sem permissão para editar centro de operacao.' : 'Sem permissão para criar centro de operacao.');\n      return;",
      "    if (!podeSalvar) {\n      toast.error(dadosIniciais?.id ? 'Sem permissao para editar centro de operacao.' : 'Sem permissao para criar centro de operacao.');\n      return;",
    ],
    [
      "      <div>\n        <Label htmlFor=\"centrooperacao-nome-do-centro\">Nome do Centro *</Label>\n        <Input id=\"centrooperacao-nome-do-centro\" value={formData.nome_centro} onChange={(e) => setFormData({ ...formData, nome_centro: e.target.value })} placeholder=\"Ex.: CD Guarulhos, Obra Cliente X…\" disabled={!podeSalvar} data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"editar-nome-centro-operacao\" data-sensitive />\n      </div>",
      "      <div>\n        <Label>Nome do Centro *</Label>\n        <Input value={formData.nome_centro} onChange={(e) => setFormData({ ...formData, nome_centro: e.target.value })} placeholder=\"Ex: CD Guarulhos, Obra Cliente X\" disabled={!podeSalvar} data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"editar-nome-centro-operacao\" data-sensitive />\n      </div>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"centrooperacao-tipo\">Tipo *</Label>\n        <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"selecionar-tipo-centro-operacao\" data-sensitive id=\"centrooperacao-tipo\"><SelectValue /></SelectTrigger>\n          <SelectContent>",
      "      <div>\n        <Label>Tipo *</Label>\n        <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"selecionar-tipo-centro-operacao\" data-sensitive><SelectValue /></SelectTrigger>\n          <SelectContent>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"centrooperacao-responsavel\">Responsavel</Label>\n        <Select value={formData.responsavel_id} onValueChange={(value) => { const colab = colaboradores.find(c => c.id === value); setFormData({ ...formData, responsavel_id: value, responsavel_nome: colab?.nome_completo }); }} disabled={!podeSalvar || !contextoValido}>\n          <SelectTrigger data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"selecionar-responsavel-centro-operacao\" data-sensitive id=\"centrooperacao-responsavel\"><SelectValue placeholder=\"Selecione o responsavel\" /></SelectTrigger>\n          <SelectContent>",
      "      <div>\n        <Label>Responsavel</Label>\n        <Select value={formData.responsavel_id} onValueChange={(value) => { const colab = colaboradores.find(c => c.id === value); setFormData({ ...formData, responsavel_id: value, responsavel_nome: colab?.nome_completo }); }} disabled={!podeSalvar || !contextoValido}>\n          <SelectTrigger data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"selecionar-responsavel-centro-operacao\" data-sensitive><SelectValue placeholder=\"Selecione o responsavel\" /></SelectTrigger>\n          <SelectContent>",
    ],
    [
      "      <div className=\"flex items-center space-x-2 p-3 border rounded-lg\">\n        <Checkbox checked={formData.permite_estoque} onCheckedChange={(checked) => setFormData({ ...formData, permite_estoque: checked })} disabled={!podeSalvar} data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"alternar-estoque-centro-operacao\" data-sensitive aria-label=\"Permite controle de estoque\" />\n        <Label>Permite controle de estoque</Label>",
      "      <div className=\"flex items-center space-x-2 p-3 border rounded-lg\">\n        <Checkbox checked={formData.permite_estoque} onCheckedChange={(checked) => setFormData({ ...formData, permite_estoque: checked })} disabled={!podeSalvar} data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"alternar-estoque-centro-operacao\" data-sensitive />\n        <Label>Permite controle de estoque</Label>",
    ],
    [
      "      <div>\n        <Label htmlFor=\"centrooperacao-observacoes\">Observações</Label>\n        <Textarea id=\"centrooperacao-observacoes\" value={formData.observacoes || ''} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={3} disabled={!podeSalvar} data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"editar-observacoes-centro-operacao\" data-sensitive />\n      </div>",
      "      <div>\n        <Label>Observacoes</Label>\n        <Textarea value={formData.observacoes || ''} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={3} disabled={!podeSalvar} data-permission=\"Cadastros.CentroOperacao.editar\" data-action=\"editar-observacoes-centro-operacao\" data-sensitive />\n      </div>",
    ],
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
    [
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? 'Sem permissão para editar usuarios.' : 'Sem permissão para convidar usuarios.');\n      return;",
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? 'Sem permissao para editar usuarios.' : 'Sem permissao para convidar usuarios.');\n      return;",
    ],
    [
      "      <div>\n        <Label htmlFor=\"usuario-nome-completo\">Nome Completo *</Label>\n        <Input id=\"usuario-nome-completo\"\n          value={formData.full_name}",
      "      <div>\n        <Label>Nome Completo *</Label>\n        <Input\n          value={formData.full_name}",
    ],
    [
      "      <div>\n        <Label htmlFor=\"usuario-e-mail\">E-mail *</Label>\n        <Input id=\"usuario-e-mail\"\n          type=\"email\" autoComplete=\"email\"\n          value={formData.email}",
      "      <div>\n        <Label>E-mail *</Label>\n        <Input\n          type=\"email\"\n          value={formData.email}",
    ],
    [
      "      <div>\n        <Label htmlFor=\"usuario-nivel-de-acesso\">Nivel de Acesso</Label>\n        <Select value={formData.role} onValueChange={(v) => setFormData({...formData, role: v})} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Sistema.Usuario.editar\" data-action=\"editar-nivel-usuario\" data-sensitive id=\"usuario-nivel-de-acesso\">\n            <SelectValue />",
      "      <div>\n        <Label>Nivel de Acesso</Label>\n        <Select value={formData.role} onValueChange={(v) => setFormData({...formData, role: v})} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Sistema.Usuario.editar\" data-action=\"editar-nivel-usuario\" data-sensitive>\n            <SelectValue />",
    ],
    [
      "      <div>\n        <Label htmlFor=\"usuario-perfil-de-acesso\">Perfil de Acesso</Label>\n        <Select value={formData.perfil_acesso_id} onValueChange={(v) => setFormData({...formData, perfil_acesso_id: v})} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Sistema.Usuario.editar\" data-action=\"editar-perfil-usuario\" data-sensitive id=\"usuario-perfil-de-acesso\">\n            <SelectValue placeholder=\"Selecione o perfil\" />",
      "      <div>\n        <Label>Perfil de Acesso</Label>\n        <Select value={formData.perfil_acesso_id} onValueChange={(v) => setFormData({...formData, perfil_acesso_id: v})} disabled={!podeSalvar}>\n          <SelectTrigger data-permission=\"Sistema.Usuario.editar\" data-action=\"editar-perfil-usuario\" data-sensitive>\n            <SelectValue placeholder=\"Selecione o perfil\" />",
    ],
    [
      "        <div>\n          <Label>Usuário Ativo</Label>\n          <p className=\"text-xs text-slate-500\">Permite login no sistema</p>",
      "        <div>\n          <Label>Usuario Ativo</Label>\n          <p className=\"text-xs text-slate-500\">Permite login no sistema</p>",
    ],
    [
      "          data-sensitive\n          aria-label=\"Usuário Ativo\" />\n      </div>",
      "          data-sensitive\n        />\n      </div>",
    ],
  ],
  ConfiguracaoBoletos: [
    [
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? \"Sem permissão para editar configuracao de boletos.\" : \"Sem permissão para criar configuracao de boletos.\");\n      return;",
      "    if (!podeSalvar) {\n      alert(dadosIniciais?.id ? \"Sem permissao para editar configuracao de boletos.\" : \"Sem permissao para criar configuracao de boletos.\");\n      return;",
    ],
    [
      "    if (!payload.provedor || !payload.api_key) {\n      alert(\"Provedor e API Key são obrigatórios.\");\n      return;",
      "    if (!payload.provedor || !payload.api_key) {\n      alert(\"Provedor e API Key sao obrigatorios.\");\n      return;",
    ],
    [
      "            <DollarSign className=\"w-5 h-5 text-green-600\" />\n            Configuração Boletos & PIX\n          </CardTitle>",
      "            <DollarSign className=\"w-5 h-5 text-green-600\" />\n            Configuracao Boletos & PIX\n          </CardTitle>",
    ],
    [
      "            <div>\n              <Label htmlFor=\"configuracaobole-provedor\">Provedor *</Label>\n              <Select value={formData.provedor} onValueChange={(val) => setFormData({ ...formData, provedor: val })} disabled={!podeSalvar}>\n                <SelectTrigger data-permission=\"Sistema.Boletos.editar\" data-action=\"selecionar-provedor-boletos\" data-sensitive id=\"configuracaobole-provedor\">\n                  <SelectValue />",
      "            <div>\n              <Label>Provedor *</Label>\n              <Select value={formData.provedor} onValueChange={(val) => setFormData({ ...formData, provedor: val })} disabled={!podeSalvar}>\n                <SelectTrigger data-permission=\"Sistema.Boletos.editar\" data-action=\"selecionar-provedor-boletos\" data-sensitive>\n                  <SelectValue />",
    ],
    [
      "            <div>\n              <Label htmlFor=\"configuracaobole-ambiente\">Ambiente</Label>\n              <Select value={formData.ambiente} onValueChange={(val) => setFormData({ ...formData, ambiente: val })} disabled={!podeSalvar}>\n                <SelectTrigger data-permission=\"Sistema.Boletos.editar\" data-action=\"selecionar-ambiente-boletos\" data-sensitive id=\"configuracaobole-ambiente\">\n                  <SelectValue />",
      "            <div>\n              <Label>Ambiente</Label>\n              <Select value={formData.ambiente} onValueChange={(val) => setFormData({ ...formData, ambiente: val })} disabled={!podeSalvar}>\n                <SelectTrigger data-permission=\"Sistema.Boletos.editar\" data-action=\"selecionar-ambiente-boletos\" data-sensitive>\n                  <SelectValue />",
    ],
    [
      "                  <SelectItem value=\"Sandbox\">Sandbox (Testes)</SelectItem>\n                  <SelectItem value=\"Producao\">Produção</SelectItem>\n                </SelectContent>",
      "                  <SelectItem value=\"Sandbox\">Sandbox (Testes)</SelectItem>\n                  <SelectItem value=\"Producao\">Producao</SelectItem>\n                </SelectContent>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaoboleto-url-da-api\">URL da API</Label>\n            <Input id=\"configuracaoboleto-url-da-api\" value={formData.api_url} onChange={(e) => setFormData({ ...formData, api_url: e.target.value })} placeholder=\"https://www.asaas.com/api/v3…\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-url-api-boletos\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>URL da API</Label>\n            <Input value={formData.api_url} onChange={(e) => setFormData({ ...formData, api_url: e.target.value })} placeholder=\"https://www.asaas.com/api/v3\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-url-api-boletos\" data-sensitive />\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaoboleto-api-key\">API Key *</Label>\n            <Input id=\"configuracaoboleto-api-key\" type=\"password\" autoComplete=\"off\" value={formData.api_key} onChange={(e) => setFormData({ ...formData, api_key: e.target.value })} placeholder=\"Insira a chave da API…\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-api-key-boletos\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>API Key *</Label>\n            <Input type=\"password\" value={formData.api_key} onChange={(e) => setFormData({ ...formData, api_key: e.target.value })} placeholder=\"Insira a chave da API\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-api-key-boletos\" data-sensitive />\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaoboleto-wallet-id\">Wallet ID</Label>\n            <Input id=\"configuracaoboleto-wallet-id\" value={formData.wallet_id} onChange={(e) => setFormData({ ...formData, wallet_id: e.target.value })} placeholder=\"ID da carteira (se aplicável)…\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-wallet-boletos\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Wallet ID</Label>\n            <Input value={formData.wallet_id} onChange={(e) => setFormData({ ...formData, wallet_id: e.target.value })} placeholder=\"ID da carteira (se aplicavel)\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-wallet-boletos\" data-sensitive />\n          </div>",
    ],
    [
      "          <div className=\"grid grid-cols-2 md:grid-cols-4 gap-4\">\n            <div><Label htmlFor=\"configuracaoboleto-dias-vencimento\">Dias Vencimento</Label><Input id=\"configuracaoboleto-dias-vencimento\" type=\"number\" inputMode=\"numeric\" value={formData.dias_vencimento_padrao} onChange={(e) => setFormData({ ...formData, dias_vencimento_padrao: parseInt(e.target.value, 10) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-dias-vencimento\" data-sensitive /></div>\n            <div><Label htmlFor=\"configuracaoboleto-multa\">Multa (%)</Label><Input id=\"configuracaoboleto-multa\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={formData.multa_percentual} onChange={(e) => setFormData({ ...formData, multa_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-multa-boletos\" data-sensitive /></div>\n            <div><Label htmlFor=\"configuracaoboleto-juros-dia\">Juros/Dia (%)</Label><Input id=\"configuracaoboleto-juros-dia\" type=\"number\" inputMode=\"decimal\" step=\"0.001\" value={formData.juros_diario_percentual} onChange={(e) => setFormData({ ...formData, juros_diario_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-juros-boletos\" data-sensitive /></div>\n            <div><Label htmlFor=\"configuracaoboleto-desc-antec\">Desc. Antec. (%)</Label><Input id=\"configuracaoboleto-desc-antec\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={formData.desconto_antecipacao_percentual} onChange={(e) => setFormData({ ...formData, desconto_antecipacao_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-desconto-boletos\" data-sensitive /></div>\n          </div>",
      "          <div className=\"grid grid-cols-2 md:grid-cols-4 gap-4\">\n            <div><Label>Dias Vencimento</Label><Input type=\"number\" value={formData.dias_vencimento_padrao} onChange={(e) => setFormData({ ...formData, dias_vencimento_padrao: parseInt(e.target.value, 10) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-dias-vencimento\" data-sensitive /></div>\n            <div><Label>Multa (%)</Label><Input type=\"number\" step=\"0.01\" value={formData.multa_percentual} onChange={(e) => setFormData({ ...formData, multa_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-multa-boletos\" data-sensitive /></div>\n            <div><Label>Juros/Dia (%)</Label><Input type=\"number\" step=\"0.001\" value={formData.juros_diario_percentual} onChange={(e) => setFormData({ ...formData, juros_diario_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-juros-boletos\" data-sensitive /></div>\n            <div><Label>Desc. Antec. (%)</Label><Input type=\"number\" step=\"0.01\" value={formData.desconto_antecipacao_percentual} onChange={(e) => setFormData({ ...formData, desconto_antecipacao_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-desconto-boletos\" data-sensitive /></div>\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaoboleto-webhook-url\">Webhook URL</Label>\n            <Input id=\"configuracaoboleto-webhook-url\" value={formData.webhook_url} onChange={(e) => setFormData({ ...formData, webhook_url: e.target.value })} placeholder=\"https://seusite.com/webhook/pagamentos…\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-webhook-boletos\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Webhook URL</Label>\n            <Input value={formData.webhook_url} onChange={(e) => setFormData({ ...formData, webhook_url: e.target.value })} placeholder=\"https://seusite.com/webhook/pagamentos\" disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-webhook-boletos\" data-sensitive />\n          </div>",
    ],
    [
      "          <div className=\"space-y-3 border-t pt-4\">\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Gerar Boleto Automaticamente</Label><Switch checked={formData.gerar_boleto_automatico} onCheckedChange={(val) => setFormData({ ...formData, gerar_boleto_automatico: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-boleto-automatico\" data-sensitive aria-label=\"Gerar Boleto Automaticamente\" /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Gerar PIX Automaticamente</Label><Switch checked={formData.gerar_pix_automatico} onCheckedChange={(val) => setFormData({ ...formData, gerar_pix_automatico: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-pix-automatico\" data-sensitive aria-label=\"Gerar PIX Automaticamente\" /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Enviar Email com Cobranca</Label><Switch checked={formData.enviar_email_cobranca} onCheckedChange={(val) => setFormData({ ...formData, enviar_email_cobranca: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-email-cobranca\" data-sensitive aria-label=\"Enviar Email com Cobranca\" /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Enviar WhatsApp com Cobranca</Label><Switch checked={formData.enviar_whatsapp_cobranca} onCheckedChange={(val) => setFormData({ ...formData, enviar_whatsapp_cobranca: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-whatsapp-cobranca\" data-sensitive aria-label=\"Enviar WhatsApp com Cobranca\" /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Configuração Ativa</Label><Switch checked={formData.ativo} onCheckedChange={(val) => setFormData({ ...formData, ativo: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-configuracao-boletos\" data-sensitive aria-label=\"Configuração Ativa\" /></div>\n          </div>",
      "          <div className=\"space-y-3 border-t pt-4\">\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Gerar Boleto Automaticamente</Label><Switch checked={formData.gerar_boleto_automatico} onCheckedChange={(val) => setFormData({ ...formData, gerar_boleto_automatico: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-boleto-automatico\" data-sensitive /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Gerar PIX Automaticamente</Label><Switch checked={formData.gerar_pix_automatico} onCheckedChange={(val) => setFormData({ ...formData, gerar_pix_automatico: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-pix-automatico\" data-sensitive /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Enviar Email com Cobranca</Label><Switch checked={formData.enviar_email_cobranca} onCheckedChange={(val) => setFormData({ ...formData, enviar_email_cobranca: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-email-cobranca\" data-sensitive /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Enviar WhatsApp com Cobranca</Label><Switch checked={formData.enviar_whatsapp_cobranca} onCheckedChange={(val) => setFormData({ ...formData, enviar_whatsapp_cobranca: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-whatsapp-cobranca\" data-sensitive /></div>\n            <div className=\"flex items-center justify-between p-3 bg-slate-50 rounded\"><Label>Configuracao Ativa</Label><Switch checked={formData.ativo} onCheckedChange={(val) => setFormData({ ...formData, ativo: val })} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.alterarStatus\" data-action=\"alternar-configuracao-boletos\" data-sensitive /></div>\n          </div>",
    ],
    [
      "          <div>\n            <Label htmlFor=\"configuracaoboleto-observacoes\">Observações</Label>\n            <Textarea id=\"configuracaoboleto-observacoes\" value={formData.observacoes} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={2} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-observacoes-boletos\" data-sensitive />\n          </div>",
      "          <div>\n            <Label>Observacoes</Label>\n            <Textarea value={formData.observacoes} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={2} disabled={!podeSalvar} data-permission=\"Sistema.Boletos.editar\" data-action=\"editar-observacoes-boletos\" data-sensitive />\n          </div>",
    ],
    [
      "            <h2 className=\"text-2xl font-bold text-slate-900\">\n              {dadosIniciais ? \"Editar Configuração Boletos & PIX\" : \"Nova Configuração Boletos & PIX\"}\n            </h2>",
      "            <h2 className=\"text-2xl font-bold text-slate-900\">\n              {dadosIniciais ? \"Editar Configuracao Boletos & PIX\" : \"Nova Configuracao Boletos & PIX\"}\n            </h2>",
    ],
  ],
  Webhook: [
    [
      "    if (!podeSalvar) {\n      alert('Sem permissão para salvar webhooks.');\n      return;",
      "    if (!podeSalvar) {\n      alert('Sem permissao para salvar webhooks.');\n      return;",
    ],
    [
      "      <div>\n        <Label htmlFor=\"webhook-nome-do-webhook\">Nome do Webhook *</Label>\n        <Input id=\"webhook-nome-do-webhook\"\n          value={formData.nome_webhook}",
      "      <div>\n        <Label>Nome do Webhook *</Label>\n        <Input\n          value={formData.nome_webhook}",
    ],
    [
      "        <div>\n          <Label htmlFor=\"webhook-evento-gatilho\">Evento Gatilho *</Label>\n          <Select value={formData.evento_gatilho} onValueChange={(v) => setFormData({ ...formData, evento_gatilho: v })} disabled={!podeSalvar}>\n            <SelectTrigger data-permission=\"Cadastros.Webhook.editar\" data-action=\"editar-evento-webhook\" data-sensitive id=\"webhook-evento-gatilho\">\n              <SelectValue />",
      "        <div>\n          <Label>Evento Gatilho *</Label>\n          <Select value={formData.evento_gatilho} onValueChange={(v) => setFormData({ ...formData, evento_gatilho: v })} disabled={!podeSalvar}>\n            <SelectTrigger data-permission=\"Cadastros.Webhook.editar\" data-action=\"editar-evento-webhook\" data-sensitive>\n              <SelectValue />",
    ],
    [
      "        <div>\n          <Label htmlFor=\"webhook-metodo-http\">Método HTTP</Label>\n          <Select value={formData.metodo_http} onValueChange={(v) => setFormData({ ...formData, metodo_http: v })} disabled={!podeSalvar}>\n            <SelectTrigger data-permission=\"Cadastros.Webhook.editar\" data-action=\"editar-metodo-webhook\" data-sensitive id=\"webhook-metodo-http\">\n              <SelectValue />",
      "        <div>\n          <Label>Método HTTP</Label>\n          <Select value={formData.metodo_http} onValueChange={(v) => setFormData({ ...formData, metodo_http: v })} disabled={!podeSalvar}>\n            <SelectTrigger data-permission=\"Cadastros.Webhook.editar\" data-action=\"editar-metodo-webhook\" data-sensitive>\n              <SelectValue />",
    ],
    [
      "      <div>\n        <Label htmlFor=\"webhook-url-de-destino\">URL de Destino *</Label>\n        <Input id=\"webhook-url-de-destino\"\n          value={formData.url_destino}",
      "      <div>\n        <Label>URL de Destino *</Label>\n        <Input\n          value={formData.url_destino}",
    ],
    [
      "      <div>\n        <Label htmlFor=\"webhook-descricao\">Descrição</Label>\n        <Textarea id=\"webhook-descricao\"\n          value={formData.descricao}",
      "      <div>\n        <Label>Descrição</Label>\n        <Textarea\n          value={formData.descricao}",
    ],
    [
      "          data-sensitive\n          aria-label=\"Webhook Ativo\" />\n      </div>",
      "          data-sensitive\n        />\n      </div>",
    ],
  ],
};

test('remaining ID-only additions retain every existing handler context permission and field', () => {
  for (const name of forms) {
    assert.equal(Object.hasOwn(MASTER_CODE_SPECS, name), false, `Master code contract must not be hidden: ${name}`);
    const path = `src/components/cadastros/${name}Form.jsx`;
    let source = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    for (const [current, previous] of reviewedIdFormPresentation[name]) {
      assert.equal(source.split(current).length, 2, current);
      source = source.replace(current, () => previous);
    }
    const ast = tree(path, organizacionalSourceForPath(path, source));
    const reopened = ['CadastroFiscal', 'CentroOperacao', 'GrupoEmpresarial', 'Usuario', 'ConfiguracaoBoletos', 'Webhook'].includes(name);
    const found = { imports: 0, fields: 0, reopenImports: 0, reopenCalls: 0 };
    const transform = context => {
      const visit = node => {
        if (ts.isImportDeclaration(node) && node.importClause?.name?.text === 'useCadastroRecordState') {
          assert.ok(reopened); found.reopenImports++; return undefined;
        }
        if (ts.isCallExpression(node) && node.expression.getText(ast) === 'useCadastroRecordState') {
          assert.ok(reopened); assert.equal(node.arguments.length, 2); found.reopenCalls++;
          return ts.factory.createCallExpression(ts.factory.createIdentifier('useState'), undefined, [node.arguments[0]]);
        }
        if (ts.isImportDeclaration(node) && node.importClause?.name?.text === 'CadastroCodigoRegistroField') { found.imports++; return undefined; }
        if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === 'CadastroCodigoRegistroField') {
          const attrs = node.attributes.properties;
          assert.ok(attrs.some(a => a.name?.getText(ast) === 'idOnly' && !a.initializer));
          assert.equal(attrs.find(a => a.name?.getText(ast) === 'entityId').initializer.expression.getText(ast), 'dadosIniciais?.id');
          found.fields++; return undefined;
        }
        return ts.visitEachChild(node, visit, context);
      };
      return root => ts.visitNode(root, visit);
    };
    const transformed = ts.transform(ast, [transform]);
    try {
      assert.deepEqual(found, { imports: 1, fields: 1, reopenImports: Number(reopened), reopenCalls: Number(reopened) }, name);
      let expected = head(path);
      if (name === 'Webhook') {
        for (const [before, after] of [
          ['"w-full bg-indigo-600 hover:bg-indigo-700"', '"w-full bg-sky-600 hover:bg-sky-700"'],
          ['"flex items-center gap-3 p-4 border-b bg-gradient-to-r from-indigo-50 to-indigo-100"', '"flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100"'],
          ['"w-6 h-6 text-indigo-600"', '"w-6 h-6 text-sky-600"'],
        ]) {
          assert.equal(expected.split(before).length, 2);
          expected = expected.replace(before, after);
        }
      }
      if (name === 'GrupoEmpresarial') {
        // Delta autorizado: Empresa via filterInContext (sem list unscoped).
        for (const [before, after] of [
          ['import { base44 } from "@/api/base44Client";\n', ''],
          [
            '  const { empresaAtual, grupoAtual } = useContextoVisual();\n',
            '  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();\n',
          ],
          [
            '  const { data: empresas = [] } = useQuery({\n    queryKey: ["empresas", groupId || "sem-grupo"],\n    queryFn: () => base44.entities.Empresa.list(),\n  });\n',
            "  // Escopo multiempresa: Empresa via filterInContext (group_id). Sem list unscoped.\n  // enabled exige contexto; erro ≠ zero KPI fabricado.\n  const { data: empresas = [], isError: isErrorEmpresas } = useQuery({\n    queryKey: [\"empresas\", groupId || \"sem-grupo\"],\n    queryFn: () => filterInContext('Empresa', groupId ? { group_id: groupId } : {}, 'razao_social', 500),\n    enabled: contextoValido,\n  });\n",
          ],
          [
            '            {empresasDoGrupo.length === 0 && (\n              <p className="text-sm text-slate-500 text-center py-4">\n                Nenhuma empresa cadastrada\n              </p>\n            )}\n',
            "            {empresasDoGrupo.length === 0 && (\n              <p className=\"text-sm text-slate-500 text-center py-4\">\n                {isErrorEmpresas\n                  ? 'Contagem de empresas indisponível (erro de carga ≠ zero).'\n                  : 'Nenhuma empresa cadastrada'}\n              </p>\n            )}\n",
          ],
        ]) {
          assert.equal(expected.split(before).length, 2, `GrupoEmpresarial expected hunk missing: ${before.slice(0, 60)}`);
          expected = expected.replace(before, after);
        }
      }
      if (name === 'CentroOperacao') {
        // Preserva a comparação histórica fora dos trechos corrigidos de CEP, GPS e responsáveis.
        for (const [before, after] of [
          ["import React, { useState } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\n", "import React from \"react\";\nimport { base44 } from \"@/api/base44Client\";\n"],
          ["const sanitizeEndereco = (endereco = {}) => Object.fromEntries(Object.entries(endereco || {}).map(([key, value]) => [key, sanitizeText(value, 180)]));\nconst sanitizeGeo = (geo = {}) => ({\n  latitude: Number.isFinite(Number(geo?.latitude)) ? Number(geo.latitude) : null,\n  longitude: Number.isFinite(Number(geo?.longitude)) ? Number(geo.longitude) : null,\n  google_maps_url: sanitizeText(geo?.google_maps_url, 500)\n", "const sanitizeEndereco = (endereco = {}) => Object.fromEntries(Object.entries(endereco || {}).map(([key, value]) => [key, sanitizeText(value, 180)]));\nconst sanitizeCoordinate = (value) => {\n  if (value == null || String(value).trim() === \"\") return null;\n  const coordinate = Number(value);\n  return Number.isFinite(coordinate) ? coordinate : null;\n};\nconst sanitizeGeo = (geo = {}) => ({\n  latitude: sanitizeCoordinate(geo?.latitude),\n  longitude: sanitizeCoordinate(geo?.longitude),\n  google_maps_url: sanitizeText(geo?.google_maps_url, 500)\n"],
          ["\n  const handleCEPFound = async (endereco) => {\n    if (!podeSalvar) return;\n    const enderecoLimpo = sanitizeEndereco(endereco);\n    setFormData({ ...formData, endereco: enderecoLimpo });\n    const enderecoCompleto = enderecoLimpo.logradouro + \", \" + (enderecoLimpo.numero || \"s/n\") + \" - \" + enderecoLimpo.cidade + \", \" + enderecoLimpo.estado;\n    toast.info('IA buscando coordenadas GPS...');\n    setTimeout(() => {\n      setFormData(prev => ({\n        ...prev,\n        geolocalizacao: {\n          latitude: -23.550520,\n          longitude: -46.633308,\n          google_maps_url: \"https://www.google.com/maps/search/?api=1&query=\" + encodeURIComponent(enderecoCompleto)\n        }\n      }));\n      toast.success('Coordenadas GPS salvas automaticamente');\n    }, 1000);\n  };\n\n", "\n  const handleCEPFound = (endereco) => {\n    if (!podeSalvar) return;\n    const enderecoLimpo = sanitizeEndereco(endereco);\n    const busca = [enderecoLimpo.logradouro, enderecoLimpo.numero, enderecoLimpo.cidade, enderecoLimpo.estado, enderecoLimpo.cep]\n      .filter(Boolean).join(\", \");\n    setFormData(prev => ({\n      ...prev,\n      endereco: enderecoLimpo,\n      geolocalizacao: {\n        latitude: null,\n        longitude: null,\n        google_maps_url: busca ? \"https://www.google.com/maps/search/?api=1&query=\" + encodeURIComponent(busca) : \"\"\n      }\n    }));\n  };\n  const { latitude, longitude } = sanitizeGeo(formData.geolocalizacao);\n\n"],
          ["\n      {formData.geolocalizacao?.latitude && (\n        <Card className=\"border-green-200 bg-green-50\"><CardContent className=\"p-3\"><div className=\"flex items-center gap-2\"><MapPin className=\"w-4 h-4 text-green-600\" /><p className=\"text-sm\"><strong>GPS:</strong> {formData.geolocalizacao.latitude.toFixed(6)}, {formData.geolocalizacao.longitude.toFixed(6)}</p></div></CardContent></Card>\n      )}\n", "\n      {latitude !== null && longitude !== null && (\n        <Card className=\"border-green-200 bg-green-50\"><CardContent className=\"p-3\"><div className=\"flex items-center gap-2\"><MapPin className=\"w-4 h-4 text-green-600\" /><p className=\"text-sm\"><strong>GPS:</strong> {latitude.toFixed(6)}, {longitude.toFixed(6)}</p></div></CardContent></Card>\n      )}\n"],
          ["import { base44 } from \"@/api/base44Client\";\n", ""],
          ["  const { canCreate, canEdit } = usePermissions();\n  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();\n", "  const { canCreate, canEdit, user } = usePermissions();\n  const { empresaAtual, grupoAtual, contexto, contextoCanonico, contextoValido: contextoAutorizado, filterInContext } = useContextoVisual();\n"],
          ["  const { data: colaboradores = [] } = useQuery({\n", "  const podeConsultarResponsaveis = contextoAutorizado && podeSalvar && Boolean(user?.id);\n  const { data: colaboradores = [] } = useQuery({\n"],
          ["    queryKey: ['colaboradores-centro-operacao', groupId, empresaAtual?.id],\n    queryFn: () => base44.entities.Colaborador.list(),\n    enabled: contextoValido,\n", "    queryKey: ['colaboradores-centro-operacao', contextoCanonico?.scopeType, contextoCanonico?.groupId, contextoCanonico?.empresaId, user?.id],\n    queryFn: () => filterInContext('Colaborador', contextoCanonico.scopeType === 'empresa' ? { empresa_alocada_id: contextoCanonico.empresaId } : {}, 'nome_completo', 200),\n    enabled: podeConsultarResponsaveis,\n"],
          ["            {colaboradores.map(c => (<SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>))}\n", "            {(podeConsultarResponsaveis ? colaboradores : []).map(c => (<SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>))}\n"],
          ["import { useQuery } from \"@tanstack/react-query\";", "import { useQuery } from \"@tanstack/react-query\";\nimport useCadastroFormScopeGuard from './hooks/useCadastroFormScopeGuard';"],
          ["  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);", "  const { isCurrent } = useCadastroFormScopeGuard(contextoCanonico?.groupId, contextoCanonico?.empresaId);\n  const contextoValido = contextoAutorizado && isCurrent();"],
          ["const podeConsultarResponsaveis = contextoAutorizado &&", "const podeConsultarResponsaveis = contextoValido &&"],
          ["    if (!podeSalvar) return;", "    if (!podeSalvar || !contextoValido || !isCurrent()) return;"],
          ["    if (!contextoValido) {\n      toast.error('Selecione um grupo ou empresa antes de salvar.');", "    if (!contextoValido || !isCurrent()) {\n      toast.error('Reabra o cadastro no grupo ou empresa ativos antes de salvar.');"],
          ["  return (\n    <form onSubmit={handleSubmit}", "  if (!contextoValido) {\n    return <p role=\"status\">Selecione um contexto autorizado e reabra o cadastro.</p>;\n  }\n\n  return (\n    <form onSubmit={handleSubmit}"],
        ]) {
          assert.equal(expected.split(before).length, 2, 'Trecho histórico do Centro de Operação ausente');
          expected = expected.replace(before, after);
        }
      }
      assert.equal(emit(ts.createPrinter().printFile(transformed.transformed[0])), emit(expected), name);
    } finally { transformed.dispose(); }
  }
});

test('OperadorCaixa CondicaoComercial MoedaIndice e ContatoB2B graduaram ID-only → reopen canônico com boundId', () => {
  for (const [name, boundId] of Object.entries(graduatedReopen)) {
    assert.equal(Object.hasOwn(MASTER_CODE_SPECS, name), false, `Master code contract must not be hidden: ${name}`);
    const path = `src/components/cadastros/${name}Form.jsx`;
    const source = read(path);
    const ast = tree(path, source);
    assert.match(source, /useCadastroReopenOnIdentity/);
    assert.match(source, new RegExp(boundId));
    assert.doesNotMatch(source, /prevUpdatedRef/);
    assert.doesNotMatch(source, /useCadastroRecordState/);
    let fields = 0;
    const visit = (node) => {
      if (ts.isJsxSelfClosingElement(node) && node.tagName.getText(ast) === 'CadastroCodigoRegistroField') {
        const attrs = node.attributes.properties;
        assert.ok(attrs.some(a => a.name?.getText(ast) === 'idOnly' && !a.initializer));
        assert.equal(attrs.find(a => a.name?.getText(ast) === 'entityId').initializer.expression.getText(ast), boundId);
        assert.equal(attrs.find(a => a.name?.getText(ast) === 'hasId').initializer.expression.getText(ast), `Boolean(${boundId})`);
        fields++;
      }
      ts.forEachChild(node, visit);
    };
    visit(ast);
    assert.equal(fields, 1, name);
  }
});

test('visualizer retains existing contracts after exact alias labels and initial-ID integration hunks', () => {
  const path = 'src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx';
  let source = clienteNavigationRemainder(perfilViewerRemainder(scopeListCacheRemainder(read(path))));
  // Reconhece somente as classes do modal alteradas na #1292.
  const reviewedModalLayout = [
    ["              className=\"bg-white rounded-xl w-full max-w-5xl h-[90vh] max-h-[92vh] overflow-hidden shadow-2xl pointer-events-auto flex flex-col\"\n", "              className=\"bg-white rounded-xl w-full max-w-4xl max-h-[92vh] overflow-auto shadow-2xl pointer-events-auto flex flex-col\"\n"],
    ["              <div className=\"p-6 flex-1 min-h-0 overflow-auto flex flex-col\">\n", "              <div className=\"p-6 flex-1 overflow-auto\">\n"],
  ];
  for (const [current, previous] of reviewedModalLayout) {
    assert.equal(source.split(current).length, 2, 'exact visualizer modal layout change');
    source = source.replace(current, () => previous);
  }
  const ast = tree(path, source);
  const aliases = ['cadastroFiscal', 'comissao', 'notaFiscal'];
  const found = { aliases: 0, labels: 0, fallback: 0 };
  const transform = context => {
    const visit = node => {
      if (ts.isVariableStatement(node) && node.declarationList.declarations.some(d => d.name.getText(ast) === 'FIELD_LABELS')) { found.labels++; return undefined; }
      if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'FORM_ALIASES') {
        const elements = node.initializer.elements.filter(element => {
          if (ts.isStringLiteral(element) && aliases.includes(element.text)) { found.aliases++; return false; }
          return true;
        });
        const retained = ts.factory.createNodeArray(elements, node.initializer.elements.hasTrailingComma);
        return ts.factory.updateVariableDeclaration(node, node.name, node.exclamationToken, node.type, ts.factory.updateArrayLiteralExpression(node.initializer, retained));
      }
      if (ts.isBinaryExpression(node) && node.left.getText(ast) === 'FIELD_LABELS[c]') { found.fallback++; return node.right; }
      return ts.visitEachChild(node, visit, context);
    };
    return root => ts.visitNode(root, visit);
  };
  const transformed = ts.transform(ast, [transform]);
  try {
    assert.deepEqual(found, { aliases: 3, labels: 1, fallback: 1 });
    const printer = ts.createPrinter();
    assert.equal(emit(printer.printFile(transformed.transformed[0])), emit(printer.printFile(tree(path, head(path)))));
  } finally { transformed.dispose(); }
});

test('operational routes and sensitive infrastructure remain unchanged by this cohort', () => {
  for (const path of ['server/src/app.ts', 'server/src/api/router.ts',
    'src/api/localCadastroMasterPolicy.js']) assert.equal(clienteConferenciaRemainder(path, read(path)), head(path));
  assert.equal(httpMirrorAnnotationRemainder(read('src/api/localBase44Client.js')), head('src/api/localBase44Client.js'));
  const path = 'src/components/cadastros/cadastroEditLoadPolicy.js';
  const annotation = ' * @param {{entityName?: string, expectedId?: string | number,\n'
    + ' * listRow?: Record<string, unknown> | null, fullRecord?: Record<string, unknown> | null,\n'
    + ' * loadError?: unknown}} [options]\n';
  const current = read(path);
  assert.equal(current.split(annotation).length, 2);
  assert.equal(perfilPolicyRemainder(current.replace(annotation, '')), head(path).replace(/\r\n/g, '\n'));
});
