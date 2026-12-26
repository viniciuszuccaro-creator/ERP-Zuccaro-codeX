import {logisticsReportPresentationHunks} from './helpers/logisticsReportPresentationHunks.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import { metricReportRemainder } from './helpers/metricReportRemainder.js';

const bi = 'src/components/dashboard/DashboardOperacionalBI.jsx';
const logistics = 'src/components/expedicao/RelatoriosLogistica.jsx';
const picking = 'src/components/expedicao/SeparacaoConferenciaIA.jsx';
const rh = 'src/components/rh/DashboardRHRealtime.jsx';
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const hashes = {
  [bi]: 'eef0c77b4b48d31df561a6ee3f0f2dd366477f559440c01bf49a17a500bedf4a',
  [logistics]: 'e553909519dd92f5f526922cfe5063fed64f279b5a33a9dc8c04e94e634039a7',
  [picking]: '91cec6af6fe41b90575f7041c85d3c381b3f7a787c711a735b3747fe353fbf2b',
  [rh]: '43b11e0913df1361434aca075f54b9d406031b5ed2cc258f70b0f61b804a156e',
};
function once(text, after, before) {
  assert.equal(text.split(after).length, 2, 'exactly one approved hunk');
  return text.replace(after, before);
}
const reviewedPickingHunks = [
  ["      console.warn(\"Falha ao auditar separação/conferência IA:\", auditError);", "      console.warn(\"Falha ao auditar separacao/conferencia IA:\", auditError);"],
  ["        throw new Error(\"Contexto e permissão são obrigatórios para validar por IA.\");", "        throw new Error(\"Contexto e permissao sao obrigatorios para validar por IA.\");"],
  ["        prompt: `Analise a separação do item de forma objetiva e segura.", "        prompt: `Analise a separacao do item de forma objetiva e segura."],
  ["Peso Conferido: ${item.peso_conferido == null ? 'não medido' : Number(item.peso_conferido) + ' kg'}", "Peso Conferido: ${item.peso_conferido == null ? 'nao medido' : Number(item.peso_conferido) + ' kg'}"],
  ["Identifique divergências e sugira ações operacionais:\n1. Há divergência de quantidade?\n2. Há divergência de peso significativa acima de 5%? Se o peso não foi medido, não assuma divergência.", "Identifique divergencias e sugira acoes operacionais:\n1. Ha divergencia de quantidade?\n2. Ha divergencia de peso significativa acima de 5%? Se o peso nao foi medido, nao assuma divergencia."],
  ["        throw new Error(\"Contexto e permissão são obrigatórios para otimizar rota.\");", "        throw new Error(\"Contexto e permissao sao obrigatorios para otimizar rota.\");"],
  ["        prompt: `Otimize a rota de picking para separação de ${itens.length} itens.", "        prompt: `Otimize a rota de picking para separacao de ${itens.length} itens."],
  ["          localizacao: sanitizeText(i.localizacao || \"Não definida\")", "          localizacao: sanitizeText(i.localizacao || \"Nao definida\")"],
  ["      }), itens.map(i => ({ produto: sanitizeText(i.produto_descricao || i.descricao), localizacao: sanitizeText(i.localizacao || \"Não definida\") })));", "      }), itens.map(i => ({ produto: sanitizeText(i.produto_descricao || i.descricao), localizacao: sanitizeText(i.localizacao || \"Nao definida\") })));"],
  ["      if (!pedido) throw new Error(\"Pedido não encontrado para separação.\");", "      if (!pedido) throw new Error(\"Pedido nao encontrado para separacao.\");"],
  ["        throw new Error(\"Contexto multiempresa obrigatório para finalizar separação.\");", "        throw new Error(\"Contexto multiempresa obrigatorio para finalizar separacao.\");"],
  ["        throw new Error(\"Sem permissão para finalizar separação/conferência.\");", "        throw new Error(\"Sem permissao para finalizar separacao/conferencia.\");"],
  ["      if (!window.confirm(\"Confirma finalizar a separação/conferência IA deste pedido?\")) {", "      if (!window.confirm(\"Confirma finalizar a separacao/conferencia IA deste pedido?\")) {"],
  ["        throw new Error(\"Selecione a entrega para finalizar a conferência deste pedido.\");", "        throw new Error(\"Selecione a entrega para finalizar a conferencia deste pedido.\");"],
  ["        throw new Error(\"Entregas excedem o limite de consulta; conferência bloqueada.\");", "        throw new Error(\"Entregas excedem o limite de consulta; conferencia bloqueada.\");"],
  ["          ? `${Math.max(conclusion.qty.divergencias.length, separacao.divergencias.length)} divergência(s) detectada(s).`", "          ? `${Math.max(conclusion.qty.divergencias.length, separacao.divergencias.length)} divergencia(s) detectada(s).`"],
  ["      toast({ title: \"Separação concluída\", description: `${separacao.itens_separados.length} itens separados` });", "      toast({ title: \"Separacao concluida\", description: `${separacao.itens_separados.length} itens separados` });"],
  ["        toast({ title: \"Erro ao finalizar separação\", description: error?.message, variant: \"destructive\" });", "        toast({ title: \"Erro ao finalizar separacao\", description: error?.message, variant: \"destructive\" });"],
  ["      toast({ title: \"Operação bloqueada\", description: \"Selecione contexto válido e confirme permissão.\", variant: \"destructive\" });", "      toast({ title: \"Operacao bloqueada\", description: \"Selecione contexto valido e confirme permissao.\", variant: \"destructive\" });"],
  ["          title: \"Item não esta no pedido\",\n          description: \"Código não encontrado neste pedido\",", "          title: \"Item nao esta no pedido\",\n          description: \"Codigo nao encontrado neste pedido\","],
  ["      toast({ title: \"Código não encontrado\", description: \"Produto não cadastrado\", variant: \"destructive\" });", "      toast({ title: \"Codigo nao encontrado\", description: \"Produto nao cadastrado\", variant: \"destructive\" });"],
  ["            Selecione um contexto grupo/empresa e confirme permissão para usar separação e conferência com IA.", "            Selecione um contexto grupo/empresa e confirme permissao para usar separacao e conferencia com IA."],
  ["                <CardTitle className=\"text-2xl\">Separação e Conferência IA</CardTitle>", "                <CardTitle className=\"text-2xl\">Separacao e Conferencia IA</CardTitle>"],
  ["                  <SelectValue placeholder=\"Escolha um pedido elegível…\" />", "                  <SelectValue placeholder=\"Escolha um pedido elegível...\" />"],
  ["                <p className=\"text-xs text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhum pedido elegível no contexto atual.</p>", "                <p className=\"text-xs text-slate-500\">Nenhum pedido elegível no contexto atual.</p>"],
  ["              data-context-required=\"true\" aria-label=\"Entrega a conferir\">", "              data-context-required=\"true\">"],
  ["              Scanner de Código de Barras", "              Scanner de Codigo de Barras"],
  ["                placeholder=\"Escaneie ou digite o codigo…\"", "                placeholder=\"Escaneie ou digite o codigo...\""],
  ["                autoFocus aria-label=\"Escaneie ou digite o codigo…\" />", "                autoFocus\n              />"],
  ["              <div className=\"text-center py-8 text-slate-500\" role=\"status\" aria-live=\"polite\">", "              <div className=\"text-center py-8 text-slate-500\">"],
  ["            Finalizar Separação", "            Finalizar Separacao"],
];
function remainder(file, source) {
  if (file === bi) {
    source = once(source, 'confirme permissão para visualizar o dashboard operacional.', 'confirme permissao para visualizar o dashboard operacional.');
    source = once(source, ' aria-label="Seleção — Dashboard Operacional BI"', '');
    return once(source, 'crescimento: Number(crescimento)', 'crescimento: parseFloat(crescimento)');
  }
  if (file === logistics) {
    for (const [current, previous] of logisticsReportPresentationHunks) {
      source = once(source, current, previous);
    }
    return metricReportRemainder(file, source);
  }
  if (file === picking) {
    for (const [current, previous] of reviewedPickingHunks) {
      source = once(source, current, previous);
    }
  }
  const annotation = file === picking
    ? '  /** @type {[{itensPorHora: number | string, acuracia: number | string}, React.Dispatch<React.SetStateAction<{itensPorHora: number | string, acuracia: number | string}>>]} */\n'
    : '  /** @type {[{colaboradoresAtivos: number, presentesHoje: number, ausentesHoje: number, taxaPresenca: number | string, horasExtrasHoje: number, riscoTurnoverAlto: number, produtividadeMedia: number | string}, React.Dispatch<React.SetStateAction<{colaboradoresAtivos: number, presentesHoje: number, ausentesHoje: number, taxaPresenca: number | string, horasExtrasHoje: number, riscoTurnoverAlto: number, produtividadeMedia: number | string}>>]} */\n';
  // Match the declaration verbatim; no AST erasure of unrelated annotations.
  source = once(source, annotation, '');
  if (file === rh) {
    for (const [after, before] of [
      ['Number(metricas.taxaPresenca) >= 95', 'metricas.taxaPresenca >= 95'],
      ['Number(metricas.produtividadeMedia) >= 100', 'metricas.produtividadeMedia >= 100'],
      ['Number(metricas.taxaPresenca) < 95', 'metricas.taxaPresenca < 95'],
    ]) {
      const count = after.includes('taxaPresenca) >=') ? 2 : 1;
      assert.equal(source.split(after).length, count + 1);
      source = source.replaceAll(after, before);
    }
    assert.ok(source.endsWith('\n') && !source.endsWith('\n\n'));
    source = source.slice(0, -1);
  }
  return source;
}
for (const file of Object.keys(hashes)) test(`${file}: whole stage59 source retained outside counted hunks`, () => {
  const source = read(file);
  assert.equal(crypto.createHash('sha256').update(remainder(file, source)).digest('hex'), hashes[file]);
  if (file === rh) assert.throws(() => remainder(file, source + '// unexpected'));
  else assert.notEqual(crypto.createHash('sha256').update(remainder(file, source + '// unexpected')).digest('hex'), hashes[file]);
});
test('report remainder rejects missing or duplicated approved conversion without changing historical hashes', () => {
  const source=read(logistics);
  assert.throws(()=>metricReportRemainder(logistics,source.replace('Number(taxa) >= 90','true')));
  assert.throws(()=>metricReportRemainder(logistics,source+'\nNumber(taxa) >= 90'));
});
function nodes(source, predicate) {
  const root = ts.createSourceFile('metric.jsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const result = [];
  function visit(node) { if (predicate(node)) result.push(node.getText(root)); ts.forEachChild(node, visit); }
  visit(root); return result;
}
function effect(file, setter, args, before = false) {
  const source = before ? remainder(file, read(file)) : read(file);
  const callbacks = nodes(source, node => ts.isCallExpression(node) && node.expression.getText() === 'useEffect'
    && node.arguments[0]?.getText().includes(setter + '('));
  assert.equal(callbacks.length, 1);
  const callback = nodes(callbacks[0], node => ts.isArrowFunction(node));
  const body = callback[0]; assert.ok(body.startsWith('() =>'));
  return new Function(...Object.keys(args), `return (${body})();`)(...Object.values(args));
}
test('RH actual effect retains formatted text, numeric counts and decimal precision', () => {
  const today = new Date().toISOString().split('T')[0];
  const args = { colaboradores: [{status:'Ativo'}, {status:'Ativo'}, {status:'Inativo'}],
    pontos: [{data_hora:today, colaborador_id:'synthetic-a', tipo:'hora_extra', horas:1.25}],
    monitoramento:[{analise_comportamental_ia:{risco_turnover:'Alto'}, metricas_produtividade:{produtividade_vs_meta:100.04}}] };
  let current, previous;
  effect(rh, 'setMetricas', {...args, setMetricas: value => { current=value; }});
  effect(rh, 'setMetricas', {...args, setMetricas: value => { previous=value; }}, true);
  assert.deepEqual(current, previous);
  assert.deepEqual(current, { colaboradoresAtivos:2, presentesHoje:1, ausentesHoje:1,
    taxaPresenca:'50.0', horasExtrasHoje:1.25, riscoTurnoverAlto:1, produtividadeMedia:'100.0' });
});
test('RH absent rows do not fabricate replacement metrics', () => {
  effect(rh, 'setMetricas', {colaboradores:[], pontos:[], monitoramento:[], setMetricas:() => assert.fail('unexpected update')});
});
test('picking actual effect retains rate, capped accuracy and formatting', () => {
  for (const total of [1, 3, 10]) {
    const args = {separacao:{itens_separados:[{},{}]}, cronometro:{segundos:120}, pedido:{itens_revenda:Array(total).fill({})}};
    let current, previous;
    effect(picking, 'setDesempenho', {...args, setDesempenho:value => {current=value;}});
    effect(picking, 'setDesempenho', {...args, setDesempenho:value => {previous=value;}}, true);
    assert.deepEqual(current, previous);
    assert.equal(current.itensPorHora, '60.0');
    assert.equal(current.acuracia, Math.min(200 / total,100).toFixed(0));
  }
});
test('picking no elapsed time or no picked items keeps the original initial state', () => {
  for (const [items,seconds] of [[[],10], [[{}],0]]) effect(picking, 'setDesempenho', {
    separacao:{itens_separados:items}, cronometro:{segundos:seconds}, pedido:{},
    setDesempenho:() => assert.fail('unexpected update'),
  });
});
test('actual report conversion expressions preserve zero, negatives and rounded thresholds', () => {
  for (const file of [bi,logistics]) {
    const source=read(file), old=remainder(file,source);
    const identifier=file===bi?'crescimento':'taxa';
    const select=text => nodes(text,node => ts.isCallExpression(node) && node.arguments.length===1
      && node.arguments[0].getText()===identifier && ['Number','parseFloat'].includes(node.expression.getText()));
    const after=select(source), before=select(old);
    assert.equal(after.length,1); assert.equal(before.length,1);
    for(const value of [0,'0.0','-100.0','89.9','90.0','94.9','95.0','100.0','123.5']) {
      const evaluate=expression=>new Function(identifier,`return ${expression};`)(value);
      assert.equal(evaluate(after[0]),evaluate(before[0]));
    }
  }
});
test('RH numeric comparisons preserve thresholds for both initial numbers and formatted values', () => {
  const source=read(rh);
  const comparisons=nodes(source,node=>ts.isBinaryExpression(node)
    && [ts.SyntaxKind.GreaterThanEqualsToken,ts.SyntaxKind.LessThanToken].includes(node.operatorToken.kind)
    && node.left.getText().startsWith('Number(metricas.'));
  assert.equal(comparisons.length,4);
  for (const expression of comparisons) for (const value of [0,100,'0.0','94.9','95.0','99.9','100.0']) {
    const metricas={taxaPresenca:value,produtividadeMedia:value};
    const old=expression.replace(/Number\((metricas\.\w+)\)/g,'$1');
    const evaluate=text=>new Function('metricas',`return ${text};`)(metricas);
    assert.equal(evaluate(expression),evaluate(old));
  }
});
