import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/components/expedicao/ConfiguracaoExpedicao.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS },
});

test('configuração de expedição isola rascunhos por contexto e bloqueia janela de outra empresa', () => {
  let user = { id: 'perfil-a' };
  let empresa = { id: 'empresa-a', group_id: 'grupo-a' };
  let allowed = true;
  const dependencies = {
    react: { default: { createElement: (type, props, ...children) => ({ type, props, children }) } },
    '@/components/lib/useContextoVisual': { useContextoVisual: () => ({ empresaAtual: empresa }) },
    '@/components/lib/UserContext': { useUser: () => ({ user }) },
    '@/components/lib/usePermissions': {
      default: () => ({ hasPermission: (_module, _section, action) => action === 'editar' || allowed }),
    },
  };
  const exports = {};
  new Function('require', 'exports', outputText)(name => dependencies[name] || {}, exports);

  const first = exports.default({ empresaId: empresa.id });
  assert.equal(typeof first.type, 'function');
  assert.equal(first.props.effectiveEmpresaId, 'empresa-a');

  empresa = { ...empresa, id: 'empresa-b' };
  assert.equal(exports.default({ empresaId: 'empresa-a' }).props.role, 'status');
  const second = exports.default({ empresaId: empresa.id });
  assert.equal(second.props.effectiveEmpresaId, 'empresa-b');
  assert.notEqual(second.props.key, first.props.key);

  user = { id: 'perfil-b' };
  assert.notEqual(exports.default({}).props.key, second.props.key);
  allowed = false;
  assert.equal(exports.default({}).props.role, 'status');
});
