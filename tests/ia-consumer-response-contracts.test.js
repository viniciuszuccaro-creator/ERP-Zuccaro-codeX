import {filePickerConsumerRemainder} from './helpers/filePickerConsumerRemainder.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import {
  validarPosicoesCorteDobraIA, validarOrcamentoProjetoIA, validarPrecificacaoTabelaIA,
  validarSelecaoProducaoIA, validarSugestoesAtendimentoIA,
} from '../src/components/lib/iaResponsePolicy.js';
import {iaResponseValidationRemainder} from './helpers/iaResponseValidationRemainder.js';

const entries = {
  cut: ['comercial/CorteDobraIATab', '9fdbbbc78b46ad2a3ce3b311ad63c1b25671546ac631ddc7a9b649efbf975f25', 'handleUploadIA'],
  quote: ['site/OrcamentoAutomaticoIA', 'bb5a5b347a1e9e0f1c621d187837daad06b2b3d1339641c9e282d4879e5f3c23', 'processarComIA'],
  price: ['cadastros/TabelaPrecoFormCompleto', '21da898394fe93c4ec4b442600cebcfad106ed2801c2e9132f90bf4737303324', 'handleSugerirPrecosIA'],
  production: ['cadastros/ConversaoProducaoMassa', 'c9fd2adcd6ee64ad24bd200782e183db672ccb919f753f3823ff1bb6a016259f', 'analisarComIA'],
  support: ['chatbot/SugestoesIA', 'cc18e8d8932ba75e50cda8d86e707762ddc4db7bcb237f347899cfaa7517c83f', null],
};
const file = key => 'src/components/' + entries[key][0] + '.jsx';
const read = key => fs.readFileSync(file(key), 'utf8').replace(/\r\n/g, '\n');
test('previous shared response validators remain executable-identical to stage43', () => {
  const source=fs.readFileSync('src/components/lib/iaResponsePolicy.js','utf8').replace(/\r\n/g,'\n');
  const marker='\nconst projectQuoteSchema =';assert.equal(source.split(marker).length,2);
  const output=ts.transpileModule(source.split(marker)[0],{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(output).digest('hex'),'066c71407d970086796db1596578b3bdec27a2877f07053afd02db949af17334');
});
function actual(key, handler = entries[key][2]) {
  const tree = ts.createSourceFile(file(key), read(key), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX); let fn;
  function visit(node) {
    if (handler && ts.isVariableDeclaration(node) && node.name.getText(tree) === handler) {assert.ok(fn === undefined); fn = node.initializer;}
    if (!handler && ts.isPropertyAssignment(node) && node.name.getText(tree) === 'queryFn') {assert.ok(fn === undefined); fn = node.initializer;}
    ts.forEachChild(node, visit);
  }
  visit(tree); assert.ok(fn, key); return {tree, fn};
}
function bind(key, deps, handler) {const {tree,fn}=actual(key, handler);return new Function(...Object.keys(deps), `return (${fn.getText(tree)});`)(...Object.values(deps));}
// Reviewed presentation changes against 79e5a061. Validators and command behavior are tested on current source.
const reviewedPresentation = {
  cut: [
    [
      "                  <div>\n                    <Label htmlFor=\"cortedobraia-codigo\" className=\"text-xs\">Código</Label>\n                    <Input id=\"cortedobraia-codigo\"\n                      placeholder=\"Ex: N1\"",
      "                  <div>\n                    <Label className=\"text-xs\">Código</Label>\n                    <Input\n                      placeholder=\"Ex: N1\"",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"cortedobraia-quantidade\" className=\"text-xs\">Quantidade</Label>\n                    <Input id=\"cortedobraia-quantidade\"\n                      type=\"number\" inputMode=\"numeric\"\n                      min=\"1\"",
      "                  <div>\n                    <Label className=\"text-xs\">Quantidade</Label>\n                    <Input\n                      type=\"number\"\n                      min=\"1\"",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"cortedobraia-bitola\" className=\"text-xs\">Bitola</Label>\n                    <Select",
      "                  <div>\n                    <Label className=\"text-xs\">Bitola</Label>\n                    <Select",
    ],
    [
      "                    >\n                      <SelectTrigger id=\"cortedobraia-bitola\">\n                        <SelectValue placeholder=\"Selecione\" />",
      "                    >\n                      <SelectTrigger>\n                        <SelectValue placeholder=\"Selecione\" />",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"cortedobraia-formato\" className=\"text-xs\">Formato</Label>\n                    <Select",
      "                  <div>\n                    <Label className=\"text-xs\">Formato</Label>\n                    <Select",
    ],
    [
      "                    >\n                      <SelectTrigger id=\"cortedobraia-formato\">\n                        <SelectValue />",
      "                    >\n                      <SelectTrigger>\n                        <SelectValue />",
    ],
    [
      "                  >\n                    <SelectTrigger aria-label=\"Seleção — Corte Dobra IATab: Selecione\">\n                      <SelectValue placeholder=\"Selecione\" />",
      "                  >\n                    <SelectTrigger>\n                      <SelectValue placeholder=\"Selecione\" />",
    ],
    [
      "                        <Input\n                          type=\"number\" inputMode=\"decimal\"\n                          step=\"0.1\"",
      "                        <Input\n                          type=\"number\"\n                          step=\"0.1\"",
    ],
    [
      "              <div className=\"max-h-96 overflow-auto\">\n                <Table aria-label=\"Tabela Corte Dobra IA\">\n                  <TableHeader>",
      "              <div className=\"max-h-96 overflow-auto\">\n                <Table>\n                  <TableHeader>",
    ],
    [
      "                            className=\"text-red-600\"\n                           aria-label=\"Excluir\">\n                            <Trash2 className=\"w-4 h-4\"  aria-hidden />\n                          </Button>",
      "                            className=\"text-red-600\"\n                          >\n                            <Trash2 className=\"w-4 h-4\" />\n                          </Button>",
    ],
    [
      "                <Upload className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                <p role=\"status\" aria-live=\"polite\">Nenhuma posição adicionada</p>\n                <p className=\"text-sm mt-1\">Use IA ou adicione manualmente</p>",
      "                <Upload className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                <p>Nenhuma posição adicionada</p>\n                <p className=\"text-sm mt-1\">Use IA ou adicione manualmente</p>",
    ],
  ],
  quote: [
    [
      "              <div>\n                <Label htmlFor=\"orcamentoautomatic-seu-nome\">Seu Nome *</Label>\n                <Input id=\"orcamentoautomatic-seu-nome\"\n                  value={dados.nome}",
      "              <div>\n                <Label>Seu Nome *</Label>\n                <Input\n                  value={dados.nome}",
    ],
    [
      "              <div>\n                <Label htmlFor=\"orcamentoautomatic-e-mail\">E-mail *</Label>\n                <Input id=\"orcamentoautomatic-e-mail\"\n                  type=\"email\" autoComplete=\"email\"\n                  value={dados.email}",
      "              <div>\n                <Label>E-mail *</Label>\n                <Input\n                  type=\"email\"\n                  value={dados.email}",
    ],
    [
      "              <div>\n                <Label htmlFor=\"orcamentoautomatic-telefone-whatsapp\">Telefone/WhatsApp *</Label>\n                <Input id=\"orcamentoautomatic-telefone-whatsapp\"\n                  value={dados.telefone}",
      "              <div>\n                <Label>Telefone/WhatsApp *</Label>\n                <Input\n                  value={dados.telefone}",
    ],
    [
      "              <div>\n                <Label htmlFor=\"orcamentoautomatic-cpf-cnpj-opcional\">CPF/CNPJ (opcional)</Label>\n                <Input id=\"orcamentoautomatic-cpf-cnpj-opcional\"\n                  value={dados.cpf_cnpj}",
      "              <div>\n                <Label>CPF/CNPJ (opcional)</Label>\n                <Input\n                  value={dados.cpf_cnpj}",
    ],
    [
      "            <div>\n              <Label htmlFor=\"orcamentoautomatic-descreva-o-que-voce-precisa-opcional\">Descreva o que você precisa (opcional)</Label>\n              <Textarea id=\"orcamentoautomatic-descreva-o-que-voce-precisa-opcional\"\n                value={dados.descricao}\n                onChange={(e) => setDados({...dados, descricao: e.target.value})}\n                placeholder=\"Ex: Preciso de 50 colunas de 3m x 20cm, bitola 10mm…\"\n                rows={4}",
      "            <div>\n              <Label>Descreva o que você precisa (opcional)</Label>\n              <Textarea\n                value={dados.descricao}\n                onChange={(e) => setDados({...dados, descricao: e.target.value})}\n                placeholder=\"Ex: Preciso de 50 colunas de 3m x 20cm, bitola 10mm...\"\n                rows={4}",
    ],
  ],
  price: [
    [
      "    if (!podeExcluir) {\n      toast.error('Seu perfil não permite excluir tabelas de preço');\n      return;",
      "    if (!podeExcluir) {\n      toast.error('Seu perfil nao permite excluir tabelas de preco');\n      return;",
    ],
    [
      "    if (!contextoValido) {\n      toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preço');\n      return;",
      "    if (!contextoValido) {\n      toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preco');\n      return;",
    ],
    [
      "    if (tabela?.id ? !podeEditar : !podeCriar) {\n      toast.error('Seu perfil não permite salvar tabelas de preço');\n      return;",
      "    if (tabela?.id ? !podeEditar : !podeCriar) {\n      toast.error('Seu perfil nao permite salvar tabelas de preco');\n      return;",
    ],
    [
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col\">\n        <TabsList className=\"grid w-full grid-cols-3\" aria-label=\"Abas da tabela de preço\">\n          <TabsTrigger value=\"config\">",
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col\">\n        <TabsList className=\"grid w-full grid-cols-3\">\n          <TabsTrigger value=\"config\">",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"tabelaprecoform-nome-da-tabela\">Nome da Tabela *</Label>\n                  <Input id=\"tabelaprecoform-nome-da-tabela\"\n                    value={formData.nome}",
      "                <div>\n                  <Label>Nome da Tabela *</Label>\n                  <Input\n                    value={formData.nome}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"tabelaprecoform-codigo-da-tabela-no-erp-antigo\">Codigo da tabela no ERP antigo</Label>\n                  <Input id=\"tabelaprecoform-codigo-da-tabela-no-erp-antigo\"\n                    value={formData.codigo_tabela_legado || ''}",
      "                <div>\n                  <Label>Codigo da tabela no ERP antigo</Label>\n                  <Input\n                    value={formData.codigo_tabela_legado || ''}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"tabelaprecoform-descricao\">Descrição</Label>\n                  <Input id=\"tabelaprecoform-descricao\"\n                    value={formData.descricao}",
      "                <div>\n                  <Label>Descrição</Label>\n                  <Input\n                    value={formData.descricao}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"tabelaprecoform-tipo-de-tabela\">Tipo de Tabela *</Label>\n                  <Select value={formData.tipo} onValueChange={(v) => setFormData({...formData, tipo: v})}>\n                    <SelectTrigger data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"selecionar-tipo-tabela-preco\" data-sensitive id=\"tabelaprecoform-tipo-de-tabela\">\n                      <SelectValue />",
      "                <div>\n                  <Label>Tipo de Tabela *</Label>\n                  <Select value={formData.tipo} onValueChange={(v) => setFormData({...formData, tipo: v})}>\n                    <SelectTrigger data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"selecionar-tipo-tabela-preco\" data-sensitive>\n                      <SelectValue />",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"tabelaprecoform-data-inicio\">Data Início *</Label>\n                    <Input id=\"tabelaprecoform-data-inicio\"\n                      type=\"date\"",
      "                  <div>\n                    <Label>Data Início *</Label>\n                    <Input\n                      type=\"date\"",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"tabelaprecoform-data-fim-opcional\">Data Fim (Opcional)</Label>\n                    <Input id=\"tabelaprecoform-data-fim-opcional\"\n                      type=\"date\"",
      "                  <div>\n                    <Label>Data Fim (Opcional)</Label>\n                    <Input\n                      type=\"date\"",
    ],
    [
      "                    data-sensitive\n                    aria-label=\"Compartilhar com Grupo\" />\n                </div>",
      "                    data-sensitive\n                  />\n                </div>",
    ],
    [
      "                    data-sensitive\n                    aria-label=\"Tabela Ativa\" />\n                </div>",
      "                    data-sensitive\n                  />\n                </div>",
    ],
    [
      "                  <Input\n                    type=\"search\"\n                    autoComplete=\"off\"\n                    spellCheck={false}\n                    aria-label=\"Buscar produto para incluir na tabela de preço\"\n                    placeholder=\"Digite para buscar…\"\n                    value={searchProduto}",
      "                  <Input\n                    placeholder=\"Digite para buscar...\"\n                    value={searchProduto}",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"tabelaprecoform-setor-de-atividade\" className=\"text-xs\">Setor de Atividade</Label>\n                      <Select value={filtroLote.setor_id} onValueChange={(v) => setFiltroLote({...filtroLote, setor_id: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-setor-tabela-preco\" id=\"tabelaprecoform-setor-de-atividade\">\n                          <SelectValue placeholder=\"Todos\" />",
      "                    <div>\n                      <Label className=\"text-xs\">Setor de Atividade</Label>\n                      <Select value={filtroLote.setor_id} onValueChange={(v) => setFiltroLote({...filtroLote, setor_id: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-setor-tabela-preco\">\n                          <SelectValue placeholder=\"Todos\" />",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"tabelaprecoform-grupo-linha\" className=\"text-xs\">Grupo/Linha</Label>\n                      <Select value={filtroLote.grupo_id} onValueChange={(v) => setFiltroLote({...filtroLote, grupo_id: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-grupo-tabela-preco\" id=\"tabelaprecoform-grupo-linha\">\n                          <SelectValue placeholder=\"Todos\" />",
      "                    <div>\n                      <Label className=\"text-xs\">Grupo/Linha</Label>\n                      <Select value={filtroLote.grupo_id} onValueChange={(v) => setFiltroLote({...filtroLote, grupo_id: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-grupo-tabela-preco\">\n                          <SelectValue placeholder=\"Todos\" />",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"tabelaprecoform-marca\" className=\"text-xs\">Marca</Label>\n                      <Select value={filtroLote.marca_id} onValueChange={(v) => setFiltroLote({...filtroLote, marca_id: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-marca-tabela-preco\" id=\"tabelaprecoform-marca\">\n                          <SelectValue placeholder=\"Todas\" />",
      "                    <div>\n                      <Label className=\"text-xs\">Marca</Label>\n                      <Select value={filtroLote.marca_id} onValueChange={(v) => setFiltroLote({...filtroLote, marca_id: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-marca-tabela-preco\">\n                          <SelectValue placeholder=\"Todas\" />",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"tabelaprecoform-ncm-inicio\" className=\"text-xs\">NCM (Início)</Label>\n                      <Input id=\"tabelaprecoform-ncm-inicio\"\n                        className=\"h-9\"",
      "                    <div>\n                      <Label className=\"text-xs\">NCM (Início)</Label>\n                      <Input\n                        className=\"h-9\"",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"tabelaprecoform-curva-abc\" className=\"text-xs\">Curva ABC</Label>\n                      <Select value={filtroLote.curva_abc} onValueChange={(v) => setFiltroLote({...filtroLote, curva_abc: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-curva-abc-tabela-preco\" id=\"tabelaprecoform-curva-abc\">\n                          <SelectValue placeholder=\"Todos\" />",
      "                    <div>\n                      <Label className=\"text-xs\">Curva ABC</Label>\n                      <Select value={filtroLote.curva_abc} onValueChange={(v) => setFiltroLote({...filtroLote, curva_abc: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-curva-abc-tabela-preco\">\n                          <SelectValue placeholder=\"Todos\" />",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"tabelaprecoform-tipo\" className=\"text-xs\">Tipo</Label>\n                      <Select value={filtroLote.eh_bitola} onValueChange={(v) => setFiltroLote({...filtroLote, eh_bitola: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-tipo-produto-tabela-preco\" id=\"tabelaprecoform-tipo\">\n                          <SelectValue placeholder=\"Todos\" />",
      "                    <div>\n                      <Label className=\"text-xs\">Tipo</Label>\n                      <Select value={filtroLote.eh_bitola} onValueChange={(v) => setFiltroLote({...filtroLote, eh_bitola: v})}>\n                        <SelectTrigger className=\"h-9\" data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"filtrar-tipo-produto-tabela-preco\">\n                          <SelectValue placeholder=\"Todos\" />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"tabelaprecoform-base-de-calculo\">Base de Cálculo</Label>\n                  <Select value={regraCalculo.base} onValueChange={(v) => setRegraCalculo({...regraCalculo, base: v})}>\n                    <SelectTrigger data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"selecionar-base-calculo-tabela-preco\" data-sensitive id=\"tabelaprecoform-base-de-calculo\">\n                      <SelectValue />",
      "                <div>\n                  <Label>Base de Cálculo</Label>\n                  <Select value={regraCalculo.base} onValueChange={(v) => setRegraCalculo({...regraCalculo, base: v})}>\n                    <SelectTrigger data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"selecionar-base-calculo-tabela-preco\" data-sensitive>\n                      <SelectValue />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"tabelaprecoform-tipo-de-calculo\">Tipo de Cálculo</Label>\n                  <Select value={regraCalculo.tipo} onValueChange={(v) => setRegraCalculo({...regraCalculo, tipo: v})}>\n                    <SelectTrigger data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"selecionar-tipo-calculo-tabela-preco\" data-sensitive id=\"tabelaprecoform-tipo-de-calculo\">\n                      <SelectValue />",
      "                <div>\n                  <Label>Tipo de Cálculo</Label>\n                  <Select value={regraCalculo.tipo} onValueChange={(v) => setRegraCalculo({...regraCalculo, tipo: v})}>\n                    <SelectTrigger data-permission=\"Cadastros.TabelaPreco.editar\" data-action=\"selecionar-tipo-calculo-tabela-preco\" data-sensitive>\n                      <SelectValue />",
    ],
    [
      "                  <Input\n                    type=\"number\" inputMode=\"decimal\"\n                    step=\"0.01\"",
      "                  <Input\n                    type=\"number\"\n                    step=\"0.01\"",
    ],
    [
      "                    data-action=\"editar-valor-calculo-tabela-preco\"\n                    data-sensitive aria-label=\"30\" />\n                  <p className=\"text-xs text-slate-500 mt-1\">",
      "                    data-action=\"editar-valor-calculo-tabela-preco\"\n                    data-sensitive\n                  />\n                  <p className=\"text-xs text-slate-500 mt-1\">",
    ],
  ],
  production: [
    [
      "      await auditConversao({ acao: 'Produto.conversao_producao_ia_negada', sucesso: false, motivo: 'Permissao negada para editar produtos.', dados: { etapa: 'ia' } });\n      toast.error('Sem permissão para editar produtos.');\n      return;",
      "      await auditConversao({ acao: 'Produto.conversao_producao_ia_negada', sucesso: false, motivo: 'Permissao negada para editar produtos.', dados: { etapa: 'ia' } });\n      toast.error('Sem permissao para editar produtos.');\n      return;",
    ],
    [
      "      await auditConversao({ acao: 'Produto.conversao_producao_negada', sucesso: false, motivo: 'Permissao negada para editar produtos.', dados: { total_produtos: produtosSelecionados.length } });\n      toast.error('Sem permissão para editar produtos.');\n      return;",
      "      await auditConversao({ acao: 'Produto.conversao_producao_negada', sucesso: false, motivo: 'Permissao negada para editar produtos.', dados: { total_produtos: produtosSelecionados.length } });\n      toast.error('Sem permissao para editar produtos.');\n      return;",
    ],
    [
      "            </div>\n            <Progress value={progresso} className=\"h-2\" aria-label=\"Progresso da conversão em massa\" />\n          </CardContent>",
      "            </div>\n            <Progress value={progresso} className=\"h-2\" />\n          </CardContent>",
    ],
    [
      "                          data-action=\"selecionar-produto-conversao-producao\"\n                          aria-label={produto.descricao} />\n                        ",
      "                          data-action=\"selecionar-produto-conversao-producao\"\n                        />\n                        ",
    ],
  ],
  support: [
    [
      "- Sentimento detectado: ${sanitizePromptText(conversa.sentimento_geral || 'Neutro', 80)}\n- Intent principal: ${sanitizePromptText(conversa.intent_principal || 'não identificado', 120)}\n- Status: ${sanitizePromptText(conversa.status, 80)}",
      "- Sentimento detectado: ${sanitizePromptText(conversa.sentimento_geral || 'Neutro', 80)}\n- Intent principal: ${sanitizePromptText(conversa.intent_principal || 'nao identificado', 120)}\n- Status: ${sanitizePromptText(conversa.status, 80)}",
    ],
    [
      "                    <p className=\"text-xs text-slate-700 flex-1\">{resp.texto}</p>\n                    <button type=\"button\" className=\"min-h-11 min-w-11 inline-flex items-center justify-center rounded hover:bg-yellow-50\" aria-label=\"Copiar resposta\" onClick={() => copiarResposta(resp.texto)}>\n                      <Copy className=\"w-3 h-3 text-slate-400\" />",
      "                    <p className=\"text-xs text-slate-700 flex-1\">{resp.texto}</p>\n                    <button type=\"button\" className=\"min-h-11 min-w-11 inline-flex items-center justify-center rounded hover:bg-yellow-50\" onClick={() => copiarResposta(resp.texto)}>\n                      <Copy className=\"w-3 h-3 text-slate-400\" />",
    ],
  ],
};

for (const [key, [,hash]] of Object.entries(entries)) test(`${key}: only exact validator boundary and grounded price sample; rest of executable code preserved`, () => {
  let source = read(key);
  for (const [current, previous] of reviewedPresentation[key]) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  source = iaResponseValidationRemainder(file(key), filePickerConsumerRemainder(file(key), source));
  const output = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2022,module: ts.ModuleKind.ESNext,jsx: ts.JsxEmit.React,removeComments: true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(output).digest('hex'), hash);
});
const quote = () => ({pecas:[{tipo:'Synthetic beam',quantidade:2,comprimento:3,peso_kg:4,preco_total:20}],resumo:{total_pecas:2,peso_total_kg:4,valor_estimado:20,prazo_dias:3},confianca:80});
const price = () => ({markup_sugerido_geral:20,markup_por_setor:{Synthetic:25},produtos_promocao:['synthetic-product'],estrategia:'Synthetic suggestion'});
const support = () => ({respostas_sugeridas:[{texto:'Synthetic response',tom:'formal'}],acoes_recomendadas:['Synthetic action'],alerta:{tem_alerta:false,tipo:'info'}});
const validators = [
  ['quote',validarOrcamentoProjetoIA,quote],
  ['price',response => validarPrecificacaoTabelaIA(response,[{produto_id:'synthetic-product'}]),price],
  ['production',response => validarSelecaoProducaoIA(response,2),()=>({indices_producao:[0,1],justificativa:'Synthetic suggestion'})],
  ['support',validarSugestoesAtendimentoIA,support],
];
for (const [name,validate,valid] of validators) {
  test(`${name}: validates object/JSON and preserves extension metadata without coercing fields`, () => {
    const response={...valid(),synthetic_extension:{unchanged:true}};
    assert.deepEqual(validate(response),response); assert.deepEqual(validate(JSON.stringify(response)),response);
  });
  test(`${name}: rejects non-object, malformed/oversized JSON with a fixed sanitized error`, () => {
    for (const input of [null,[],true,123,'SYNTHETIC_PRIVATE_CONTENT','{', ' '.repeat(1000001)]) assert.throws(()=>validate(input),error => /invalida/.test(error.message) && !error.message.includes('SYNTHETIC_PRIVATE_CONTENT'));
  });
}
test('project rejects missing summary, zero quantity, nonfinite/negative measures or money, and out-of-range confidence', () => {
  const mutations=[r=>{delete r.resumo;},r=>{r.pecas[0].quantidade=0;},r=>{r.pecas[0].quantidade='2';},r=>{r.pecas[0].comprimento=-1;},r=>{r.pecas[0].preco_total=Infinity;},r=>{r.resumo.valor_estimado=-1;},r=>{r.confianca=101;},r=>{r.pecas=Array(501).fill(r.pecas[0]);}];
  for(const mutate of mutations){const r=quote();mutate(r);assert.throws(()=>validarOrcamentoProjetoIA(r),/invalida/);}
  const zero=quote();zero.confianca=0;zero.pecas[0].preco_total=0;assert.equal(validarOrcamentoProjetoIA(zero).confianca,0);
});
test('price rejects ungrounded, duplicate or ambiguous promotion IDs, nonfinite markup and coercible strings', () => {
  for(const items of [[],[{produto_id:123}],[{produto_id:'synthetic-product'},{produto_id:'synthetic-product'}]])assert.throws(()=>validarPrecificacaoTabelaIA(price(),items),/invalida/);
  for(const patch of [{produtos_promocao:['synthetic-product','synthetic-product']},{markup_sugerido_geral:'20'},{markup_por_setor:{Synthetic:NaN}},{produtos_promocao:[123]}])assert.throws(()=>validarPrecificacaoTabelaIA({...price(),...patch},[{produto_id:'synthetic-product'}]),/invalida/);
});
test('production indices must be unique integers within the exact sent sample, never the unsent tail', () => {
  for(const indices of [[-1],[0.5],[0,0],[2],['0'],[Infinity]])assert.throws(()=>validarSelecaoProducaoIA({indices_producao:indices},2),/invalida/);
  for(const count of [-1,21,1.5,NaN])assert.throws(()=>validarSelecaoProducaoIA({indices_producao:[]},count),/invalida/);
  assert.deepEqual(validarSelecaoProducaoIA({},0),{});assert.deepEqual(validarSelecaoProducaoIA({indices_producao:[19]},20).indices_producao,[19]);
});
test('support validates optional structures and enum values, not invented content', () => {
  assert.deepEqual(validarSugestoesAtendimentoIA({}),{});
  for(const patch of [{respostas_sugeridas:[{texto:123}]},{respostas_sugeridas:[{texto:'Synthetic',tom:'invalid'}]},{alerta:{tem_alerta:'false'}},{acoes_recomendadas:[{}]}])assert.throws(()=>validarSugestoesAtendimentoIA(patch),/invalida/);
});
function environment(response, overrides={}) {
  const states=[],writes=[],requests=[],notices=[];
  const setters={};for(const name of ['setProcessandoIA','setFormData','setProcessando','setErro','setEtapa','setOrcamentoGerado','setItensTabela','setRegraCalculo','setCalculando','setAnalisandoIA','setProdutosSelecionados'])setters[name]=value=>states.push([name,value]);
  const toast=Object.assign(value=>notices.push(value),{success:value=>notices.push(value),error:value=>notices.push(value),info:value=>notices.push(value)});
  const deps={...setters,toast,calculando:false,revisaoPrecificacao:{current:0},console:{error(){},warn(){}},setTimeout(){throw new Error('Unexpected delayed callback');},
    base44:{integrations:{Core:{UploadFile:async()=>({file_url:'synthetic-file-url'}),InvokeLLM:async request=>{requests.push(request);return response;}}}},
    validarPosicoesCorteDobraIA,validarOrcamentoProjetoIA,validarPrecificacaoTabelaIA,validarSelecaoProducaoIA,validarSugestoesAtendimentoIA,
    bitolas:[],calcularPesoPosicao:()=>4,etapasObra:[],
    empresaAtual:{id:'synthetic-company',group_id:'synthetic-group'},grupoAtual:{id:'synthetic-group'},
    dados:{arquivo:{name:'synthetic-project.pdf'},nome:'Synthetic customer',email:'synthetic@example.invalid',descricao:'Synthetic description'},
    filterInContext:async()=>[],createInContext:async(entity,data)=>{writes.push([entity,data]);return{id:'synthetic-created',...data};},
    matchClienteSite:()=>null,stampSiteOrigem:data=>data,buildSiteLeadPayload:data=>data,onOrcamentoCriado:()=>states.push(['onOrcamentoCriado']),
    itensTabela:[{produto_id:'synthetic-product',produto_descricao:'Synthetic product',setor_atividade_nome:'Synthetic',custo_base:10,preco:10}],formData:{nome:'Synthetic table',tipo:'Venda'},
    produtosConversiveis:[{id:'synthetic-product',descricao:'Synthetic product'}],contextoValido:true,podeEditarProduto:true,auditConversao:async()=>{},
    conversa:{id:'synthetic-conversation',canal:'Synthetic'},mensagens:[{tipo_remetente:'Cliente',mensagem:'Synthetic message'}],canUseIA:true,groupId:'synthetic-group',empresaId:'synthetic-company',sanitizePromptText:value=>String(value||''),...overrides};
  return{deps,states,writes,requests,notices};
}
test('cut consumer applies validated JSON only; malformed response cannot append positions or project metadata', async () => {
  const valid={posicoes:[{codigo:'SYNTHETIC',bitola:'6.3',formato:'reto',quantidade:2,medidas:{A:10}}],confianca:80};
  for(const [response,applies] of [[JSON.stringify(valid),true],[{posicoes:'invalid'},false]]){
    const e=environment(response);await bind('cut',e.deps)({target:{files:[{name:'synthetic.pdf'}]}});
    const edits=e.states.filter(([name])=>name==='setFormData');assert.equal(edits.length,applies?1:0);assert.deepEqual(e.states.at(-1),['setProcessandoIA',false]);
    if(applies){const data=edits[0][1]({itens_corte_dobra:[],projetos_ia:[]});assert.equal(data.itens_corte_dobra.length,1);assert.equal(data.projetos_ia[0].pecas_detectadas,1);}
  }
});
test('site validates before any entity creation; invalid response returns to first step with no generated quote', async () => {
  const denied=environment({resumo:{valor_estimado:20}});await bind('quote',denied.deps)();assert.deepEqual(denied.writes,[]);assert.equal(denied.states.some(([name])=>name==='setOrcamentoGerado'),false);assert.ok(denied.states.some(([name,value])=>name==='setEtapa'&&value===1));
  const e=environment(JSON.stringify(quote()));await bind('quote',e.deps)();assert.deepEqual(e.writes.map(row=>row[0]),['OrcamentoSite','Oportunidade','AuditoriaIA','Notificacao']);assert.equal(e.writes[2][1].empresa_id,'synthetic-company');assert.equal(e.states.find(([name])=>name==='setOrcamentoGerado')[1].produtos[0].preco_unitario,10);
  const missing=environment(quote(),{empresaAtual:null});await bind('quote',missing.deps)();assert.deepEqual(missing.writes,[]);assert.deepEqual(missing.requests,[]);
});
test('price sends source IDs and refuses unseen promotions before modifying prices or calculation rules', async () => {
  for(const [response,applies] of [[JSON.stringify(price()),true],[{...price(),produtos_promocao:['synthetic-unseen']},false]]){
    const e=environment(response);await bind('price',e.deps)();const changes=e.states.filter(([name])=>name==='setItensTabela');assert.equal(changes.length,applies?1:0);
    assert.ok(e.requests[0].prompt.includes('synthetic-product'));assert.equal(e.states.filter(([name])=>name==='setRegraCalculo').length,applies?1:0);if(applies)assert.equal(changes[0][1][0].preco,12.5);
  }
  const e=environment({...price(),produtos_promocao:['synthetic-tail']},{itensTabela:Array.from({length:16},(_,i)=>({produto_id:i===15?'synthetic-tail':`synthetic-${i}`,custo_base:10,setor_atividade_nome:'Synthetic'}))});await bind('price',e.deps)();assert.equal(e.states.some(([name])=>name==='setItensTabela'),false);
});
test('production retains context/permission gates and blocks invalid or unsent selection indices', async () => {
  for(const override of [{contextoValido:false},{podeEditarProduto:false}]){const e=environment({indices_producao:[0]},override);await bind('production',e.deps)();assert.deepEqual(e.requests,[]);assert.equal(e.states.some(([name])=>name==='setProdutosSelecionados'),false);}
  for(const [response,applies] of [[{indices_producao:[0]},true],[{indices_producao:[1]},false]]){const e=environment(response);await bind('production',e.deps)();const changes=e.states.filter(([name])=>name==='setProdutosSelecionados');assert.equal(changes.length,applies?1:0);if(applies)assert.deepEqual(changes[0][1],['synthetic-product']);}
});
test('support query validates before success audit; existing canned failure fallback remains distinct from provider success', async () => {
  const e=environment(JSON.stringify(support()));assert.deepEqual(await bind('support',e.deps)(),support());assert.equal(e.writes[0][0],'AuditLog');
  const invalid=environment({respostas_sugeridas:'invalid'});const fallback=await bind('support',invalid.deps)();assert.equal(fallback.respostas_sugeridas.length,3);assert.equal(fallback.respostasProntas,true);assert.deepEqual(invalid.writes,[]);
  const denied=environment(support(),{canUseIA:false});assert.equal(await bind('support',denied.deps)(),null);assert.deepEqual(denied.requests,[]);
});
test('provider rejection cannot create site records or apply cut/price/production suggestions; support preserves its old canned fallback', async () => {
  for(const key of Object.keys(entries)){
    const e=environment(null);e.deps.base44.integrations.Core.InvokeLLM=async()=>{throw new Error('Synthetic provider unavailable');};
    const result=await bind(key,e.deps)(...key==='cut'?[{target:{files:[{name:'synthetic.pdf'}]}}]:[]);
    assert.deepEqual(e.writes,[]);
    assert.equal(e.states.some(([name])=>['setFormData','setItensTabela','setProdutosSelecionados','setOrcamentoGerado'].includes(name)),false);
    if(key==='support')assert.equal(result.respostas_sugeridas.length,3);
  }
});
test('remainder helper rejects missing validation, changed source scope, duplicate wrappers and unrelated edits', () => {
  const source=read('production');
  for(const changed of [source.replace('Math.min(produtosConversiveis.length, 20)','produtosConversiveis.length'),source.replace('validarSelecaoProducaoIA(await','other(await'),source.replace('const indicados =','validarSelecaoProducaoIA(await base44.integrations.Core.InvokeLLM({}), Math.min(produtosConversiveis.length, 20)); const indicados =')])assert.throws(()=>iaResponseValidationRemainder(file('production'),changed));
  const restored=iaResponseValidationRemainder(file('production'),source.replace("setProdutosSelecionados(produtosIndicados)","setProdutosSelecionados([])"));
  const output=ts.transpileModule(restored,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.notEqual(crypto.createHash('sha256').update(output).digest('hex'),entries.production[1]);
});

test('support omits tenant identifiers and discards a cancelled response before audit', async () => {
  const abort = new AbortController();
  const e = environment(support());
  const invoke = e.deps.base44.integrations.Core.InvokeLLM;
  e.deps.base44.integrations.Core.InvokeLLM = async (request) => {
    const result = await invoke(request);
    abort.abort();
    return result;
  };
  assert.equal(await bind('support', e.deps)({ signal: abort.signal }), null);
  assert.deepEqual(e.writes, []);
  assert.doesNotMatch(e.requests[0].prompt, /synthetic-(group|company)/);
});

test('price applies sector markup zero and keeps the margin finite for zero cost', async () => {
  const response = { ...price(), markup_por_setor: { Synthetic: 0 } };
  const e = environment(response, { itensTabela: [
    { produto_id: 'synthetic-product', custo_base: 10, setor_atividade_nome: 'Synthetic' },
    { produto_id: 'synthetic-zero', custo_base: 0, setor_atividade_nome: 'Synthetic' },
    { produto_id: 'synthetic-general', custo_base: 10, setor_atividade_nome: 'Other' },
  ] });
  await bind('price', e.deps)();
  const [, items] = e.states.find(([name]) => name === 'setItensTabela');
  assert.deepEqual(items.map(item => item.preco), [10, 0, 12]);
  assert.deepEqual(items.map(item => item.markup_aplicado_ia), [0, 0, 20]);
  assert.deepEqual(items.map(item => item.margem_percentual), [0, 0, 20]);
});

test('recalculation preserves the whole table when any sector has an invalid margin', () => {
  const itensTabela = [
    { produto_id: 'first', custo_base: 100, preco: 100, setor_atividade_nome: 'Allowed' },
    { produto_id: 'second', custo_base: 100, preco: 100, setor_atividade_nome: 'Blocked' },
  ];
  for (const invalid of [100, 105, NaN]) {
    const regraCalculo = { tipo: 'margem', valor: 20, aplicar_por_setor: true,
      markup_por_setor: { Allowed: 0, Blocked: invalid } };
    const e = environment(null, { regraCalculo, itensTabela });
    bind('price', e.deps, 'handleRecalcularPrecos')();
    assert.equal(e.states.some(([name]) => name === 'setItensTabela'), false);
    assert.deepEqual(e.states.at(-1), ['setCalculando', false]);
    assert.match(e.notices.at(-1), /margem precisa ser menor que 100%/);
  }
  const allowed = environment(null, { itensTabela, regraCalculo: {
    tipo: 'margem', valor: 20, aplicar_por_setor: true, markup_por_setor: { Allowed: 0 },
  } });
  bind('price', allowed.deps, 'handleRecalcularPrecos')();
  const [, items] = allowed.states.find(([name]) => name === 'setItensTabela');
  assert.deepEqual(items.map(item => item.preco), [100, 125]);
});

test('price discards the entire AI suggestion if a resulting price is negative or nonfinite', async () => {
  for (const [custo, markup] of [[10, -101], [Number.MAX_VALUE, 100]]) {
    const e = environment({ ...price(), markup_por_setor: { Invalid: markup } }, { itensTabela: [
      { produto_id: 'synthetic-product', custo_base: 10, preco: 12, setor_atividade_nome: 'General' },
      { produto_id: 'synthetic-invalid', custo_base: custo, preco: 45, setor_atividade_nome: 'Invalid' },
    ] });
    await bind('price', e.deps)();
    assert.equal(e.states.some(([name]) => ['setItensTabela', 'setRegraCalculo'].includes(name)), false);
    assert.deepEqual(e.states.at(-1), ['setCalculando', false]);
    assert.match(e.notices.at(-1), /preços ou margens inválidos/);
  }
});

test('price drops an AI response when the table was changed while waiting', async () => {
  const e = environment(null);
  let finish;
  e.deps.base44.integrations.Core.InvokeLLM = () => new Promise(resolve => { finish = resolve; });
  const pending = bind('price', e.deps)();
  e.deps.revisaoPrecificacao.current++;
  finish(price());
  await pending;
  assert.equal(e.states.some(([name]) => ['setItensTabela', 'setRegraCalculo'].includes(name)), false);
  assert.deepEqual(e.states.at(-1), ['setCalculando', false]);
  assert.deepEqual(e.notices, []);
});
