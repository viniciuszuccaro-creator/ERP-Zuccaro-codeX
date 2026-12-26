import {caixaPdvPresentationHunks} from './helpers/caixaPdvPresentationHunks.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { QueryClient } from '@tanstack/react-query';
import { financialUiBoundaryHunks, financialUiBoundaryRemainder } from './helpers/financialUiBoundaryRemainder.js';
import {consolidation80Hunks} from './helpers/consolidation80Remainder.js';

const prefix = 'src/components/financeiro/';
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const before = {
  'caixa-central/OrdensLiquidacaoPendentes': 'da79dc37fe61154d166c54f111a175e0f47c5220d21f38acc1607efa3dd7662f',
  CartoesACompensar: 'a6de2a23718024e38773285bbd62ecc9ce28e8a99d8a096977642d398fdd4843',
  CaixaPDVCompleto: '660c53cb0d8355e9cc6d0ed621b0ab1cd452051c2043329cee6b5269be561b52',
  DuplicarMesAnterior: 'd7aed10eabf42920544123a07eb42ca3c4e975bb05c20c72bd7b78a21797e724',
  ConciliacaoBancaria: '06ec8ff0f80bfd23534ee45db94d5021d141da8ff102ccff3a008fe18efb14a6',
  ConciliacaoBancariaTab: 'd0bd969c78a9e128bd6765b15f21acb16197be64f6e80490f1a7379b34b09130',
  SimularPagamentoModal: '7da440559d2d82d0c4323432220dafa2c1b6286db3e41a5220131a2f198be647',
};
// Reviewed UI changes against 79e5a061. Persisted audit values remain part of the historical proof.
const reviewedPresentation = {
  "caixa-central/OrdensLiquidacaoPendentes": [
    [
      "      const ordem = ordensLiquidacao.find(o => o.id === ordemId);\n      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error(\"Sem contexto ou permissão para liquidar.\");\n      ",
      "      const ordem = ordensLiquidacao.find(o => o.id === ordemId);\n      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error(\"Sem contexto ou permissao para liquidar.\");\n      ",
    ],
    [
      "          if (ordem.tipo_operacao === 'Recebimento') {\n            if (!podeReceber) throw new Error(\"Sem permissão para receber titulo.\");\n            await updateInContext('ContaReceber', titulo.titulo_id, {",
      "          if (ordem.tipo_operacao === 'Recebimento') {\n            if (!podeReceber) throw new Error(\"Sem permissao para receber titulo.\");\n            await updateInContext('ContaReceber', titulo.titulo_id, {",
    ],
    [
      "          } else if (ordem.tipo_operacao === 'Pagamento') {\n            if (!podePagar) throw new Error(\"Sem permissão para pagar titulo.\");\n            await updateInContext('ContaPagar', titulo.titulo_id, {",
      "          } else if (ordem.tipo_operacao === 'Pagamento') {\n            if (!podePagar) throw new Error(\"Sem permissao para pagar titulo.\");\n            await updateInContext('ContaPagar', titulo.titulo_id, {",
    ],
    [
      "\n    if (!window.confirm('Confirmar liquidação desta ordem e baixa dos títulos vinculados?')) {\n      await auditarOrdem({",
      "\n    if (!window.confirm('Confirmar liquidacao desta ordem e baixa dos titulos vinculados?')) {\n      await auditarOrdem({",
    ],
    [
      "          <div className=\"max-h-[500px] overflow-auto\">\n            <Table aria-label=\"Tabela Ordens Liquidação Pendentes\">\n              <TableHeader>",
      "          <div className=\"max-h-[500px] overflow-auto\">\n            <Table>\n              <TableHeader>",
    ],
    [
      "                          onClick={() => {\n                            if (!window.confirm('Cancelar esta ordem de liquidação?')) {\n                              auditarOrdem({ acao: 'Cancelamento', ordem, descricao: 'Usuario cancelou a confirmacao de cancelamento da ordem.', sucesso: false });",
      "                          onClick={() => {\n                            if (!window.confirm('Cancelar esta ordem de liquidacao?')) {\n                              auditarOrdem({ acao: 'Cancelamento', ordem, descricao: 'Usuario cancelou a confirmacao de cancelamento da ordem.', sucesso: false });",
    ],
    [
      "              <Clock className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n              <p role=\"status\" aria-live=\"polite\">Nenhuma ordem pendente de liquidação</p>\n            </div>",
      "              <Clock className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n              <p>Nenhuma ordem pendente de liquidação</p>\n            </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"ordensliquidacao-forma-de-pagamento\">Forma de Pagamento *</Label>\n                  <Select value={formaPagamentoLiquidacao} onValueChange={setFormaPagamentoLiquidacao} disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending}>\n                    <SelectTrigger id=\"ordensliquidacao-forma-de-pagamento\"><SelectValue placeholder=\"Selecione…\" /></SelectTrigger>\n                    <SelectContent>",
      "                <div>\n                  <Label>Forma de Pagamento *</Label>\n                  <Select value={formaPagamentoLiquidacao} onValueChange={setFormaPagamentoLiquidacao} disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending}>\n                    <SelectTrigger><SelectValue placeholder=\"Selecione...\" /></SelectTrigger>\n                    <SelectContent>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"ordensliquidacaope-observacoes\">Observações</Label>\n                  <Textarea id=\"ordensliquidacaope-observacoes\"\n                    value={observacoesLiquidacao}\n                    onChange={(e) => setObservacoesLiquidacao(e.target.value)}\n                    placeholder=\"Observações sobre a liquidação…\"\n                    rows={3}",
      "                <div>\n                  <Label>Observações</Label>\n                  <Textarea\n                    value={observacoesLiquidacao}\n                    onChange={(e) => setObservacoesLiquidacao(e.target.value)}\n                    placeholder=\"Observações sobre a liquidação...\"\n                    rows={3}",
    ],
  ],
  "CartoesACompensar": [
    [
      "    } catch (error) {\n      console.warn(\"Falha ao auditar cartão a compensar:\", error);\n    }",
      "    } catch (error) {\n      console.warn(\"Falha ao auditar cartao a compensar:\", error);\n    }",
    ],
    [
      "      if (!contextoValido || !canConciliarCartoes) {\n        throw new Error(\"Sem contexto ou permissão para conciliar cartão.\");\n      }\n      if (!cartao?.id || Number(cartao.valor_liquido || 0) <= 0) {\n        throw new Error(\"Cartão sem valor líquido válido para compensação.\");\n      }",
      "      if (!contextoValido || !canConciliarCartoes) {\n        throw new Error(\"Sem contexto ou permissao para conciliar cartao.\");\n      }\n      if (!cartao?.id || Number(cartao.valor_liquido || 0) <= 0) {\n        throw new Error(\"Cartao sem valor liquido valido para compensacao.\");\n      }",
    ],
    [
      "      queryClient.invalidateQueries({ queryKey: [\"movimento-cartao\"] });\n      toast.success(\"Cartão compensado com sucesso!\");\n    },\n    onError: (error) => {\n      toast.error(error.message || \"Falha ao conciliar cartão.\");\n    }",
      "      queryClient.invalidateQueries({ queryKey: [\"movimento-cartao\"] });\n      toast.success(\"Cartao compensado com sucesso!\");\n    },\n    onError: (error) => {\n      toast.error(error.message || \"Falha ao conciliar cartao.\");\n    }",
    ],
    [
      "      });\n      toast.error(\"Selecione grupo/empresa e confirme permissão para conciliar.\");\n      return;",
      "      });\n      toast.error(\"Selecione grupo/empresa e confirme permissao para conciliar.\");\n      return;",
    ],
    [
      "      });\n      toast.error(\"Cartão sem valor líquido válido para compensação.\");\n      return;\n    }\n    if (!window.confirm(`Confirmar compensação do cartão ${cartao.nsu || cartao.id} no valor de R$ ${Number(cartao.valor_liquido || 0).toFixed(2)}?`)) {\n      await auditarCartao({",
      "      });\n      toast.error(\"Cartao sem valor liquido valido para compensacao.\");\n      return;\n    }\n    if (!window.confirm(`Confirmar compensacao do cartao ${cartao.nsu || cartao.id} no valor de R$ ${Number(cartao.valor_liquido || 0).toFixed(2)}?`)) {\n      await auditarCartao({",
    ],
    [
      "\n  if (isLoading) return <div className=\"p-6\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando cartoes...</div>;\n",
      "\n  if (isLoading) return <div className=\"p-6\">Carregando cartoes...</div>;\n",
    ],
    [
      "          <AlertCircle className=\"h-5 w-5 text-amber-600\" />\n          <AlertDescription>Selecione grupo ou empresa e confirme permissão para visualizar cartões a compensar.</AlertDescription>\n        </Alert>",
      "          <AlertCircle className=\"h-5 w-5 text-amber-600\" />\n          <AlertDescription>Selecione grupo ou empresa e confirme permissao para visualizar cartoes a compensar.</AlertDescription>\n        </Alert>",
    ],
    [
      "              data-permission=\"Financeiro.Cartoes.visualizar\"\n             aria-label=\"Filtrar status dos cartões a compensar\">\n              <option value=\"todos\">Todos</option>",
      "              data-permission=\"Financeiro.Cartoes.visualizar\"\n            >\n              <option value=\"todos\">Todos</option>",
    ],
    [
      "          <div className=\"overflow-x-auto\">\n            <table className=\"w-full\" aria-label=\"Tabela de cartões a compensar\">\n              <thead className=\"bg-slate-50\">",
      "          <div className=\"overflow-x-auto\">\n            <table className=\"w-full\">\n              <thead className=\"bg-slate-50\">",
    ],
    [
      "                  <tr>\n                    <td colSpan={11} className=\"text-center p-6 text-slate-500\" role=\"status\" aria-live=\"polite\">\n                      Nenhum cartão encontrado\n                    </td>",
      "                  <tr>\n                    <td colSpan={11} className=\"text-center p-6 text-slate-500\">\n                      Nenhum cartao encontrado\n                    </td>",
    ],
  ],
  CaixaPDVCompleto: caixaPdvPresentationHunks,
  "DuplicarMesAnterior": [
    [
      "          <div>\n            <Label htmlFor=\"duplicarmesanter-empresa-opcional\">Empresa (Opcional)</Label>\n            <Select value={empresaSelecionada} onValueChange={setEmpresaSelecionada}>\n              <SelectTrigger id=\"duplicarmesanter-empresa-opcional\">\n                <SelectValue placeholder=\"Todas as empresas\" />",
      "          <div>\n            <Label>Empresa (Opcional)</Label>\n            <Select value={empresaSelecionada} onValueChange={setEmpresaSelecionada}>\n              <SelectTrigger>\n                <SelectValue placeholder=\"Todas as empresas\" />",
    ],
    [
      "            <div>\n              <Label htmlFor=\"duplicarmesanterio-mes-de-referencia-origem\">Mês de Referência (Origem)</Label>\n              <Input id=\"duplicarmesanterio-mes-de-referencia-origem\"\n                type=\"month\"",
      "            <div>\n              <Label>Mês de Referência (Origem)</Label>\n              <Input\n                type=\"month\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"duplicarmesanterio-mes-destino\">Mês Destino</Label>\n              <Input id=\"duplicarmesanterio-mes-destino\"\n                type=\"month\"",
      "            <div>\n              <Label>Mês Destino</Label>\n              <Input\n                type=\"month\"",
    ],
    [
      "            <div className=\"border rounded-lg overflow-hidden\">\n              <Table aria-label=\"Tabela de duplicação do mês anterior\">\n                <TableHeader>",
      "            <div className=\"border rounded-lg overflow-hidden\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "                    <TableHead className=\"w-12\">\n                      <Checkbox aria-label=\"Selecionar todos\"\n                        checked={contasSelecionadas.length === contasMesAnterior.length}",
      "                    <TableHead className=\"w-12\">\n                      <Checkbox\n                        checked={contasSelecionadas.length === contasMesAnterior.length}",
    ],
  ],
  "SimularPagamentoModal": [
    [
      "            </CardTitle>\n            <Button variant=\"ghost\" size=\"icon\" onClick={onClose} aria-label=\"Fechar simulação de pagamento\">\n              <X className=\"w-4 h-4\" aria-hidden />\n            </Button>",
      "            </CardTitle>\n            <Button variant=\"ghost\" size=\"icon\" onClick={onClose}>\n              <X className=\"w-4 h-4\" />\n            </Button>",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"simularpagamento-forma-de-pagamento\">Forma de Pagamento *</Label>\n                    <Select ",
      "                  <div>\n                    <Label>Forma de Pagamento *</Label>\n                    <Select ",
    ],
    [
      "                    >\n                      <SelectTrigger id=\"simularpagamento-forma-de-pagamento\">\n                        <SelectValue />",
      "                    >\n                      <SelectTrigger>\n                        <SelectValue />",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"simularpagamento-valor-pago\">Valor Pago *</Label>\n                    <Input id=\"simularpagamento-valor-pago\"\n                      type=\"number\" inputMode=\"decimal\"\n                      step=\"0.01\"",
      "                  <div>\n                    <Label>Valor Pago *</Label>\n                    <Input\n                      type=\"number\"\n                      step=\"0.01\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"simularpagamento-data-do-pagamento\">Data do Pagamento *</Label>\n                  <Input id=\"simularpagamento-data-do-pagamento\"\n                    type=\"date\"",
      "                <div>\n                  <Label>Data do Pagamento *</Label>\n                  <Input\n                    type=\"date\"",
    ],
  ],
};

for (const [name, expected] of Object.entries(before)) test(`${name}: complete stage50 source frozen outside exactly counted integration hunks`, () => {
  const file = prefix + name + '.jsx';
  let source = read(file);
  for (const [current, previous] of reviewedPresentation[name] || []) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  const restored = financialUiBoundaryRemainder(file, source);
  assert.equal(createHash('sha256').update(restored).digest('hex'), expected);
  const [historicCurrent, historicPrevious] = financialUiBoundaryHunks[file][0];
  const [current,previous] = source.includes(historicCurrent) ? [historicCurrent,historicPrevious] : consolidation80Hunks[file].hunks[0];
  assert.throws(() => financialUiBoundaryRemainder(file, source.replace(current, previous)));
  assert.throws(() => financialUiBoundaryRemainder(file, source.replace(current, current + '\n' + current)));
  assert.notEqual(createHash('sha256').update(financialUiBoundaryRemainder(file, '// unrelated edit\n' + source)).digest('hex'), expected);
});
const parse = file => ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function nodes(tree, predicate) {
  const out = []; const visit = node => { if (predicate(node)) out.push(node); ts.forEachChild(node, visit); };
  visit(tree); return out;
}
function variable(file, name) {
  const ast = parse(file);
  const found = nodes(ast, node => ts.isVariableDeclaration(node) && node.name.getText(ast) === name);
  assert.equal(found.length, 1, name); return { ast, node: found[0] };
}
function callback(file, name, key, env) {
  const { ast, node } = variable(file, name);
  const fn = node.initializer.arguments[0].properties.find(property => property.name?.getText(ast) === key).initializer;
  return new Function(...Object.keys(env), `return (${fn.getText(ast)});`)(...Object.values(env));
}
const bindExpression = (text, env) => new Function(...Object.keys(env), `return (${text});`)(...Object.values(env));

test('installed v5 counterproof: legacy array filter invalidates an unrelated financial cache', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  try {
    client.setQueryData(['synthetic-target'], 1); client.setQueryData(['synthetic-other'], 2);
    await client.invalidateQueries(['synthetic-target']);
    assert.equal(client.getQueryState(['synthetic-other']).isInvalidated, true);
  } finally { client.clear(); }
});
let invalidationCount = 0;
for (const name of ['ConciliacaoBancaria', 'ConciliacaoBancariaTab', 'SimularPagamentoModal']) {
  const file = prefix + name + '.jsx', ast = parse(file);
  const calls = nodes(ast, node => ts.isCallExpression(node) && node.expression.getText(ast) === 'queryClient.invalidateQueries');
  for (const call of calls) {
    invalidationCount++;
    const filter = bindExpression(call.arguments[0].getText(ast), {}), target = filter.queryKey[0];
    test(`${name}/${target}: actual v5 filter invalidates matching tenant variants, never unrelated prefixes`, async () => {
      const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
      try {
        const keys = [[target], [target, 'company-a'], [target, 'company-b'], [target + '-different'], ['unrelated']];
        for (const key of keys) client.setQueryData(key, { synthetic: true });
        await client.invalidateQueries(filter);
        assert.deepEqual(keys.map(key => client.getQueryState(key).isInvalidated), [true, true, true, false, false]);
      } finally { client.clear(); }
    });
  }
}
// Three legacy writer invalidations were replaced by canonical scoped refetches, exercised by bank-manual-reconciliation-ui.
test('four remaining writer invalidations accounted for after canonical reconciliation migration', () => assert.equal(invalidationCount, 4));

for (const [name, setter] of [['CaixaPDVCompleto', 'setEmitirRecibo'], ['CaixaPDVCompleto', 'setEmitirNFe'], ['CaixaPDVCompleto', 'setEmitirBoleto'], ['DuplicarMesAnterior', 'setIncluirRecorrentes']]) {
  test(`${name}/${setter}: actual checkbox admits only literal true and has no financial side effect`, () => {
    const ast = parse(prefix + name + '.jsx');
    const attr = nodes(ast, node => ts.isJsxAttribute(node) && node.name.getText(ast) === 'onCheckedChange'
      && node.initializer.expression.getText(ast).includes(setter));
    assert.equal(attr.length, 1);
    let current;
    const fn = bindExpression(attr[0].initializer.expression.getText(ast), { [setter]: value => { current = value; } });
    for (const value of [true, false, 'indeterminate', 'true', 1, {}, null, undefined]) {
      fn(value); assert.equal(current, value === true);
    }
  });
}

const cards = prefix + 'CartoesACompensar.jsx', orders = prefix + 'caixa-central/OrdensLiquidacaoPendentes.jsx';
const card = () => ({ id: 'card-a', valor_liquido: 10, empresa_id: 'company-a', group_id: 'group-a' });
function cardEnvironment(patch = {}) {
  const writes = [], audits = [], events = [];
  return { writes, audits, events, env: {
    contextoValido: true, canConciliarCartoes: true, groupId: 'group-a', empresaId: 'company-a',
    user: { id: 'user-a', full_name: 'Synthetic user' },
    updateInContext: async (...args) => { writes.push(args); return { id: 'card-a', status_compensacao: 'Compensado' }; },
    auditarCartao: async data => { audits.push(data); },
    queryClient: { invalidateQueries: data => events.push(['invalidate', data]) },
    toast: { success: text => events.push(['success', text]), error: text => events.push(['error', text]) },
    ...patch,
  } };
}
test('actual manual card mutation retains scoped update, effective date and success audit/caches', async () => {
  const h = cardEnvironment(), input = { cartao: card() };
  const updated = await callback(cards, 'conciliarMutation', 'mutationFn', h.env)(input);
  assert.equal(h.writes.length, 1);
  const [entity, id, payload] = h.writes[0];
  assert.equal(entity, 'MovimentoCartao'); assert.equal(id, 'card-a');
  assert.equal(payload.group_id, 'group-a'); assert.equal(payload.empresa_id, 'company-a');
  assert.equal(payload.status_compensacao, 'Compensado'); assert.equal(payload.conciliado_por_id, 'user-a');
  assert.match(payload.data_recebimento_efetivo, /^\d{4}-\d{2}-\d{2}$/);
  await callback(cards, 'conciliarMutation', 'onSuccess', h.env)(updated, input);
  assert.equal(h.audits[0].cartao, input.cartao); assert.equal(h.audits[0].dadosNovos, updated);
  assert.deepEqual(h.events[0], ['invalidate', { queryKey: ['movimento-cartao'] }]);
});
test('actual manual card mutation blocks missing context, permission, ID and nonpositive value; propagates backend rejection', async () => {
  for (const [patch, input] of [
    [{ contextoValido: false }, card()], [{ canConciliarCartoes: false }, card()],
    [{}, { ...card(), id: undefined }], [{}, { ...card(), valor_liquido: 0 }], [{}, { ...card(), valor_liquido: -1 }],
  ]) {
    const h = cardEnvironment(patch);
    await assert.rejects(callback(cards, 'conciliarMutation', 'mutationFn', h.env)({ cartao: input }));
    assert.deepEqual(h.writes, []);
  }
  const error = Error('Synthetic backend rejection');
  const h = cardEnvironment({ updateInContext: async () => { throw error; } });
  await assert.rejects(callback(cards, 'conciliarMutation', 'mutationFn', h.env)({ cartao: card() }), value => value === error);
  callback(cards, 'conciliarMutation', 'onError', h.env)(error);
  assert.equal(h.events[0][0], 'error'); assert.deepEqual(h.audits, []);
});

function orderEnvironment(type = 'Recebimento', patch = {}) {
  const writes = [], audits = [], events = [];
  const ordem = { id: 'order-a', tipo_operacao: type, group_id: 'group-a', empresa_id: 'company-a', titulos_vinculados: [{ titulo_id: 'title-a', valor_titulo: 10 }] };
  const env = {
    contextoValido: true, podeReceber: true, podePagar: true, ordensLiquidacao: [ordem],
    podeLiquidarOrdem: () => true, groupId: 'group-a', empresaId: 'company-a', user: { id: 'user-a', full_name: 'Synthetic user' },
    updateInContext: async (...args) => { writes.push(args); }, auditarOrdem: async data => audits.push(data),
    queryClient: { invalidateQueries: data => events.push(['invalidate', data]) }, toast: data => events.push(['toast', data]),
    formaPagamentoLiquidacao: 'Synthetic form', observacoesLiquidacao: 'Synthetic note',
    setLiquidacaoDialogOpen: data => events.push(['dialog', data]), setOrdemSelecionada: data => events.push(['selected', data]),
    setFormaPagamentoLiquidacao: data => events.push(['form', data]), setObservacoesLiquidacao: data => events.push(['note', data]),
    ...patch,
  };
  return { writes, audits, events, ordem, env };
}
const orderCommand = () => ({ ordemId: 'order-a', dados: { forma_pagamento: 'Synthetic form', observacoes: 'Synthetic note', usuario_id: 'user-a' } });
for (const type of ['Recebimento', 'Pagamento']) test(`${type}: actual manual order handler preserves title/owner update and order completion`, async () => {
  const h = orderEnvironment(type);
  const output = await callback(orders, 'liquidarOrdemMutation', 'mutationFn', h.env)(orderCommand());
  assert.equal(output, h.ordem); assert.equal(h.writes.length, 2);
  assert.equal(h.writes[0][0], type === 'Pagamento' ? 'ContaPagar' : 'ContaReceber');
  assert.equal(h.writes[0][1], 'title-a'); assert.equal(h.writes[0][2].empresa_id, 'company-a');
  assert.equal(h.writes[0][2].status, type === 'Pagamento' ? 'Pago' : 'Recebido');
  assert.equal(h.writes[1][0], 'CaixaOrdemLiquidacao'); assert.equal(h.writes[1][2].status, 'Liquidado');
  await callback(orders, 'liquidarOrdemMutation', 'onSuccess', h.env)(output);
  assert.equal(h.audits[0].ordem, h.ordem); assert.equal(h.events.filter(event => event[0] === 'invalidate').length, 4);
  assert.deepEqual(h.events.at(-1), ['note', '']);
});
test('actual order mutation blocks context/action/title permissions and propagates update errors', async () => {
  for (const [type, patch] of [['Recebimento', { contextoValido: false }], ['Pagamento', { podeLiquidarOrdem: () => false }], ['Recebimento', { podeReceber: false }], ['Pagamento', { podePagar: false }]]) {
    const h = orderEnvironment(type, patch);
    await assert.rejects(callback(orders, 'liquidarOrdemMutation', 'mutationFn', h.env)(orderCommand()));
    assert.deepEqual(h.writes, []);
  }
  const error = Error('Synthetic update failure');
  const h = orderEnvironment('Recebimento', { updateInContext: async () => { throw error; } });
  await assert.rejects(callback(orders, 'liquidarOrdemMutation', 'mutationFn', h.env)(orderCommand()), value => value === error);
  assert.deepEqual(h.events, []); assert.deepEqual(h.audits, []);
});
