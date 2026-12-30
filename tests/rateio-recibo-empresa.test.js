import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

test('recibo do rateio preserva a empresa do título quando há parcelas zeradas', async () => {
  const source = readFileSync(new URL('../src/components/financeiro/RateioMultiempresa.jsx', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('RateioMultiempresa.jsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  let mutation;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'criarRateioMutation') {
      mutation = node.initializer.arguments[0].properties.find(prop => prop.name?.getText(ast) === 'mutationFn');
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(mutation);
  let receipt;
  const createTitle = async data => ({ ...data, id: `titulo-${data.empresa_id}` });
  const base44 = { entities: {
    RateioFinanceiro: {
      create: async () => ({ id: 'rateio-teste' }),
      update: async (_id, data) => { receipt = data.distribuicao_realizada; },
    },
    ContaPagar: { create: createTitle },
    ContaReceber: { create: createTitle },
  } };
  const create = new Function('base44', 'grupoId', `return (${mutation.initializer.getText(ast)});`)(base44, 'grupo-teste');
  const distribuicao = [0, 40, 0, 60].map((valor, index) => ({
    empresa_id: String(index),
    empresa_nome: `Empresa ${index}`,
    percentual: valor,
    valor,
    observacao: '',
  }));

  for (const tipo_documento of ['ContaPagar', 'ContaReceber']) {
    const result = await create({ tipo_documento, distribuicao, valor_total: 100 });
    assert.deepEqual(result.titulos.map(titulo => titulo.empresa_id), ['1', '3']);
    assert.deepEqual(receipt.map(linha => [linha.empresa_id, linha.empresa_nome, linha.titulo_id]), [
      ['1', 'Empresa 1', 'titulo-1'],
      ['3', 'Empresa 3', 'titulo-3'],
    ]);
  }
});
