import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const file = 'src/components/cadastros/GestorGatewaysPagamento.jsx';
const source = readFileSync(file, 'utf8');
const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function bind(name, dependencies, property) {
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(tree) === name) initializer = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(tree);
  assert.ok(initializer, name);
  const expression = property ? initializer.arguments[0].properties.find(prop => prop.name?.getText(tree) === property).initializer : initializer;
  return new Function(...Object.keys(dependencies), `return (${expression.getText(tree)});`)(...Object.values(dependencies));
}

test('gateway commands recheck permission, actor and company after the window was opened', () => {
  const version = { current: 0 };
  const live = { current: { identity: 'scope', podeConsultar: true, podeEditar: true } };
  let session = { actorId: 'operator', groupId: 'group', empresaId: 'EMP01' };
  const bindAccess = bind('captureAccess', {
    version, live, identity: 'scope', user: { id: 'operator' }, groupId: 'group',
    empresaId: 'EMP01', isHttpBackendMode: true, readErpHttpSession: () => session,
  });
  const authorized = bindAccess('podeEditar');
  assert.equal(authorized(), true);
  session = { ...session, empresaId: 'EMP03' };
  assert.equal(authorized(), false);
  assert.equal(bindAccess('podeEditar')(), false);
  session = { ...session, empresaId: 'EMP01' };
  live.current.podeEditar = false;
  assert.equal(authorized(), false);
  live.current.podeEditar = true;
  version.current += 1;
  assert.equal(authorized(), false);
});

test('late or malformed gateway reads do not populate the current list', async () => {
  let current = true;
  let finish;
  const query = bind('gatewaysQuery', {
    captureAccess: () => () => current,
    filterInContext: () => new Promise(resolve => { finish = resolve; }),
    recordIsInScope: gateway => gateway.empresa_id === 'EMP01',
  }, 'queryFn');
  const rows = [{ id: 'ok', empresa_id: 'EMP01' }, { id: 'other', empresa_id: 'EMP03' }];
  const stale = query();
  current = false;
  finish(rows);
  assert.deepEqual(await stale, []);
  current = true;
  const active = query();
  finish(rows);
  assert.deepEqual(await active, [rows[0]]);
  const malformed = query();
  finish({ rows });
  await assert.rejects(malformed, /inválida/);
  assert.match(source, /gatewaysQuery\.isError[\s\S]+Tentar novamente/);
  assert.match(source, /\['gateways-pagamento', user\?\.id, groupId, empresaId\]/);
});
