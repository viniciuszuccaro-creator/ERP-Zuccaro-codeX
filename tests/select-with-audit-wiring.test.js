import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

test('SelectWithAudit delega ao Select canônico e associa o rótulo ao gatilho', () => {
  const file = 'src/components/ui/SelectWithAudit.jsx';
  const tree = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const component = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'SelectWithAudit');
  assert.ok(component);
  const source = ts.transpileModule(component.getText(tree).replace(/^export /, ''), {
    compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }),
  };
  const controls = ['Select', 'SelectTrigger', 'SelectContent', 'SelectValue', 'SelectItem'];
  const render = new Function('React', 'useId', ...controls, `${source}\nreturn SelectWithAudit;`)(
    React, () => 'select-id', ...controls
  );
  const onValueChange = () => {};
  const view = render({ label: 'Tipo', required: true, onValueChange, 'data-action': 'cadastros.tipo' });
  const [label, select] = view.children;
  assert.equal(select.props.onValueChange, onValueChange);
  assert.equal(select.props['data-action'], 'cadastros.tipo');
  const [trigger] = select.children;
  assert.equal(label.props.htmlFor, trigger.props.id);
  assert.equal(trigger.props['aria-required'], true);
});
