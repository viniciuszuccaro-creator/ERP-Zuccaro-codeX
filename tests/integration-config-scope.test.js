import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { normalizeIdentifier } from '../src/components/lib/contextoMultiempresaPolicy.js';

const hook = readFileSync('src/components/cadastros/hooks/useIntegrationConfigScope.js', 'utf8')
  .replace(/^import .*;$/gm, '')
  .replace('export default function', 'function');

test('integration settings require an active scope that matches the record and the opened window', () => {
  let context = { contextoCanonico: { groupId: 'g1', empresaId: 'e1' }, contextoValido: true };
  let isCurrent = true;
  let actor = 'operator-one';
  const build = new Function('useContextoVisual', 'useCadastroFormScopeGuard', 'normalizeIdentifier', 'useUser', 'useRef',
    hook + '\nreturn useIntegrationConfigScope;');
  let refIndex = 0;
  let refs = [];
  const runHook = build(() => context, () => ({ isCurrent: () => isCurrent }), normalizeIdentifier,
    () => ({ user: actor ? { id: actor } : null }), initial => (refs[refIndex++] ??= { current: initial }));
  const useScope = (...args) => { refIndex = 0; return runHook(...args); };
  const allowed = useScope({ group_id: 'g1', empresa_id: 'e1' }, 'g1', 'e1');
  assert.equal(allowed.canUseScope(), true);
  assert.equal(useScope({ group_id: 'g1', grupo_id: 'g2' }).canUseScope(), false);
  assert.equal(useScope({ empresa_id: 'e2' }).canUseScope(), false);
  assert.equal(useScope(null, 'g1', 'e2').canUseScope(), false);
  isCurrent = false;
  assert.equal(allowed.canUseScope(), false);
  isCurrent = true;
  context = { contextoCanonico: { groupId: null, empresaId: null }, contextoValido: false };
  assert.equal(useScope({ group_id: 'g1' }).canUseScope(), false);
  context = { contextoCanonico: { groupId: 'g1', empresaId: null }, contextoValido: true };
  assert.equal(useScope({ group_id: 'g1' }, 'g1', null).canUseScope(), true);
  assert.equal(useScope({ group_id: 'g1', empresa_id: 'e1' }, 'g1', null).canUseScope(), false);
  actor = 'operator-two';
  assert.equal(useScope(null).canUseScope(), false);
  assert.equal(allowed.canUseScope(), false);
  refs = [];
  assert.equal(useScope(null).canUseScope(), true);
  actor = null;
  assert.equal(useScope(null).canUseScope(), false);
});

for (const kind of ['Boletos', 'WhatsApp']) {
  test(`${kind} submits only under the confirmed scope and stamps canonical ownership`, async () => {
    const file = `src/components/cadastros/Configuracao${kind}Form.jsx`;
    const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
    let expression;
    function visit(node) {
      if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'handleSubmit') expression = node.initializer.getText(ast);
      ts.forEachChild(node, visit);
    }
    visit(ast);
    assert.ok(expression);
    const sent = [];
    let inScope = false;
    const deps = {
      podeSalvar: true,
      dadosIniciais: {},
      canUseScope: () => inScope,
      alert() {},
      formData: { provedor: 'synthetic', api_key: 'synthetic', numero_whatsapp: '123', group_id: 'old', empresa_id: 'old' },
      sanitizeText: value => String(value ?? ''),
      sanitizeSecret: String,
      sanitizePhone: String,
      toNumber: Number,
      toInteger: Number,
      groupId: 'g1',
      empresaId: null,
      onSubmit: payload => sent.push(payload),
    };
    const submit = new Function(...Object.keys(deps), `return (${expression});`)(...Object.values(deps));
    await submit({ preventDefault() {} });
    assert.equal(sent.length, 0);
    inScope = true;
    await submit({ preventDefault() {} });
    assert.equal(sent[0].group_id, 'g1');
    assert.equal(sent[0].empresa_id, null);
  });
}
