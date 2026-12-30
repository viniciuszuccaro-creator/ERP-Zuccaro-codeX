import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/ui/switch.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS },
});

test('Switch compõe o clique com a mudança auditada e respeita cancelamento, desabilitação e RBAC', () => {
  const calls = [];
  let allowed = true;
  let isLoading = false;
  const dependencies = {
    react: {
      forwardRef: render => render,
      createElement: (type, props, ...children) => ({ type, props, children }),
    },
    '@/lib/utils': { cn: (...classes) => classes.filter(Boolean).join(' ') },
    '@/components/lib/uiAudit': {
      uiAuditWrap: (action, handler) => value => {
        calls.push(action);
        handler(value);
      },
    },
    '@/components/lib/usePermissions': {
      default: () => ({ hasPermissionKey: () => allowed, isLoading }),
    },
  };
  const exports = {};
  new Function('require', 'exports', outputText)(name => dependencies[name], exports);

  const render = props => {
    const root = exports.Switch({
      checked: true,
      'data-permission': 'Cadastros.Teste.editar',
      'data-action': 'alterar',
      onCheckedChange: value => calls.push(value),
      ...props,
    });
    return typeof root.type === 'function' ? root.type(root.props) : root;
  };

  const button = render({ onClick: () => calls.push('clique'), type: 'submit' });
  assert.equal(button.props.type, 'button');
  assert.equal(button.props['aria-checked'], true);
  button.props.onClick({ defaultPrevented: false });
  assert.deepEqual(calls, ['clique', 'alterar', false]);

  calls.length = 0;
  const event = { defaultPrevented: false };
  render({ onClick: e => { e.defaultPrevented = true; } }).props.onClick(event);
  render({ disabled: true }).props.onClick({ defaultPrevented: false });
  const props = { id: 'test-switch', 'aria-label': 'Configuração', onClick: () => calls.push('clique') };
  isLoading = true;
  const pending = render(props);
  assert.equal(pending.props.disabled, true);
  assert.equal(pending.props['aria-busy'], true);
  pending.props.onClick({ defaultPrevented: false });
  const unrestricted = render({ 'data-permission': undefined });
  assert.equal(unrestricted.props.disabled, undefined);
  isLoading = false;
  allowed = false;
  const denied = render(props);
  assert.equal(denied.type, 'button');
  assert.equal(denied.props.role, 'switch');
  assert.equal(denied.props.disabled, true);
  assert.equal(denied.props.id, 'test-switch');
  assert.equal(denied.props['aria-label'], 'Configuração');
  assert.equal(denied.props['aria-checked'], true);
  assert.equal(denied.props['aria-busy'], undefined);
  denied.props.onClick({ defaultPrevented: false });
  assert.deepEqual(calls, []);
});
