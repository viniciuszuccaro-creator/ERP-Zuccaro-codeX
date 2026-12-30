import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const file = 'src/components/integracoes/StatusIntegracoes.jsx';
const source = readFileSync(file, 'utf8');
const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function bind(name, dependencies) {
  let expression;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === name) expression = node.initializer.getText(tree);
    ts.forEachChild(node, visit);
  }
  visit(tree);
  assert.ok(expression, name);
  return new Function(...Object.keys(dependencies), `return (${expression});`)(...Object.values(dependencies));
}

test('the status panel drops late results and separates read failure from a negative result', async () => {
  const requests = { current: new Map() };
  const audits = [], states = [], busy = [];
  const summarizeIntegrationStatus = bind('summarizeIntegrationStatus', {});
  const run = bind('verificar', {
    requests, mounted: { current: true }, podeExecutarIntegracoes: true, isHttpBackendMode: false,
    summarizeIntegrationStatus, auditStatus: entry => audits.push(entry),
  });
  const setStatus = state => states.push(state);
  const setBusy = value => busy.push(value);
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const stale = run('nfe', () => pending, setStatus, setBusy);
  await run('nfe', () => assert.fail('duplicate check'), setStatus, setBusy);
  requests.current.clear();
  finish({ configurado: true });
  await stale;
  assert.deepEqual(states, [null]);
  assert.deepEqual(busy, [true]);
  assert.deepEqual(audits, []);

  await run('nfe', async () => ({ configurado: false }), setStatus, setBusy);
  assert.equal(states.at(-1).configurado, false);
  assert.equal(states.at(-1).erro, null);
  assert.equal(audits.at(-1).sucesso, true);

  await run('nfe', async () => ({ configurado: false, erro: 'fixture' }), setStatus, setBusy);
  assert.ok(states.at(-1).erro);
  assert.equal(audits.at(-1).sucesso, false);
  await run('nfe', async () => ({}), setStatus, setBusy);
  assert.ok(states.at(-1).erro);
});

test('HTTP status requests require the current actor and tenant before reading', async () => {
  const deps = {
    requests: { current: new Map() },
    mounted: { current: true },
    podeExecutarIntegracoes: true,
    isHttpBackendMode: true,
    readErpHttpSession: () => ({ actorId: 'operator', groupId: 'group', empresaId: 'EMP03' }),
    groupId: 'group',
    empresaId: 'EMP01',
    user: { id: 'operator' },
  };
  const run = bind('verificar', deps);
  await run('boleto', () => assert.fail('read outside active company'), () => {}, () => {});
  assert.equal(deps.requests.current.size, 0);
  assert.match(source, /key=\{JSON.stringify\(\[user.id, groupId, empresa, podeExecutarIntegracoes\]\)\}/);
  assert.match(source, /Consulta indisponível/);
});
