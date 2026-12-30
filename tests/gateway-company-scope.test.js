import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { recordMatchesGroupScope } from '../src/components/lib/contextoMultiempresaPolicy.js';

const file = 'src/components/cadastros/GatewayPagamentoForm.jsx';
const source = readFileSync(file, 'utf8');
const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function bind(name, dependencies, property) {
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === name) initializer = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(tree);
  const expression = property
    ? initializer.arguments[0].properties.find(prop => prop.name?.getText(tree) === property).initializer.getText(tree)
    : initializer.getText(tree);
  return new Function(...Object.keys(dependencies), `return (${expression});`)(...Object.values(dependencies));
}

test('the gateway discards a late company lookup and filters foreign companies from a current response', async () => {
  let current = true;
  let finish;
  const query = bind('consultaEmpresas', {
    podeListarEmpresas: true,
    isActorCurrent: () => current,
    isCurrent: () => current,
    filterInContext: async () => new Promise(resolve => { finish = resolve; }),
    groupId: 'group',
    recordMatchesGroupScope,
  }, 'queryFn');
  const rows = [{ id: 'EMP01', group_id: 'group' }, { id: 'EMP03', group_id: 'other-group' }];
  const old = query();
  current = false;
  finish(rows);
  assert.deepEqual(await old, []);
  current = true;
  const active = query();
  finish(rows);
  assert.deepEqual(await active, [rows[0]]);
});

test('the gateway saves only the authorized company and the payment methods of the current draft', () => {
  for (const [actorCurrent, companyAllowed, committed] of [[false, true, false], [true, false, false], [true, true, true]]) {
    const results = [];
    const submit = bind('handleSubmit', {
      contextoValido: true, isActorCurrent: () => actorCurrent, isCurrent: () => true,
      podeSalvar: true, empresaAutorizada: companyAllowed, alert() {},
      onSubmit: payload => results.push(payload), groupId: 'group', empresaSelecionada: 'EMP01',
      formData: { empresa_id: 'EMP03', tipos_pagamento_suportados: ['Boleto'] }, tiposSelecionados: ['Boleto'],
    });
    submit({ preventDefault() {} });
    assert.deepEqual(results, committed ? [{ empresa_id: 'EMP01', group_id: 'group', tipos_pagamento_suportados: ['Boleto'] }] : []);
  }
  assert.match(source, /const tiposSelecionados = formData\.tipos_pagamento_suportados/);
  assert.match(source, /\['empresas-gateway-pagamento', user\?\.id, groupId, empresaId\]/);
});
