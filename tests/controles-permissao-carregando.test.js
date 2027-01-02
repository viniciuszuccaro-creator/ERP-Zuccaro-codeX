import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function carregarControle(file, name, defaults, helperName) {
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const declaration = tree.statements.flatMap(node => ts.isVariableStatement(node) ? [...node.declarationList.declarations] : [])
    .find(node => node.name.getText(tree) === name);
  assert.ok(declaration?.initializer, name);

  const helper = helperName && tree.statements.find(node =>
    ts.isFunctionDeclaration(node) && node.name?.text === helperName);
  if (helperName) assert.ok(helper, helperName);
  const source = ts.transpileModule(`${helper ? helper.getText(tree) : ''}\nconst Control = ${declaration.initializer.getText(tree)};`, {
    compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const React = {
    forwardRef: render => render,
    useRef: current => ({ current }),
    createElement: (type, props, ...children) => ({ type, props, children }),
  };
  const factory = new Function('React', 'usePermissions', ...Object.keys(defaults), `${source}\nreturn Control;`);
  return permissions => factory(React, () => permissions, ...Object.values(defaults));
}

for (const [name, module, control, props, callback, helperName] of [
  ['Checkbox', 'checkbox', 'WrappedCheckbox', { _orig: 'checkbox', uiAuditWrap: (_action, handler) => handler }, 'onCheckedChange'],
  ['Select', 'select', 'AuditedSelect', { _Root: 'select', withAuditRoot: value => value }, 'onValueChange', 'useSelectPermission'],
]) {
  test(`${name} protegido distingue checagem, negativa e acesso permitido`, () => {
    const load = carregarControle(`src/components/ui/${module}.jsx`, control, props, helperName);
    const handler = () => {};
    const input = { 'data-permission': 'Sistema.Configuracoes.editar', [callback]: handler };

    const pending = load({ isLoading: true, hasPermissionKey: () => assert.fail('Permissão ainda em checagem') })(input);
    assert.equal(pending.type, 'span');
    assert.equal(pending.props['aria-busy'], true);
    assert.equal(pending.props[callback], undefined);

    const denied = load({ isLoading: false, hasPermissionKey: () => false })(input);
    assert.equal(denied.props['aria-disabled'], 'true');
    assert.equal(denied.children[0], 'Acesso negado');
    assert.equal(denied.props[callback], undefined);

    const allowed = load({ isLoading: false, hasPermissionKey: key => key === input['data-permission'] })(input);
    assert.equal(allowed.type, module);
    assert.equal(allowed.props[callback], handler);
    assert.equal(allowed.props['data-permission'], undefined);
  });
}

test('Botão protegido informa o mesmo estado no controle e no tooltip', () => {
  const load = carregarControle('src/components/ui/button.jsx', 'Button', {
    TooltipProvider: 'TooltipProvider',
    Tooltip: 'Tooltip',
    TooltipTrigger: 'TooltipTrigger',
    TooltipContent: 'TooltipContent',
    cn: () => '',
    buttonVariants: () => '',
  });
  for (const [isLoading, message] of [[true, 'Verificando permissão'], [false, 'Acesso negado']]) {
    const result = load({ isLoading, hasPermissionKey: () => false })({
      'data-permission': 'Sistema.Configuracoes.editar',
      onClick: () => assert.fail('A ação bloqueada não deve ser chamada'),
    });
    const [trigger, content] = result.children[0].children;
    const [button] = trigger.children;
    assert.equal(button.props['aria-disabled'], 'true');
    assert.equal(button.props['aria-busy'], isLoading || undefined);
    assert.equal(button.props.onClick, undefined);
    assert.equal(button.children[0], message);
    assert.equal(content.children[0], message);
  }
});
