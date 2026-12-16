import test from 'node:test';
import assert from 'node:assert/strict';
import { extractApiBlockReason } from '../src/components/lib/apiErrorReason.js';

test('extractApiBlockReason traduz 401, 403, 409 e redige tokens Bearer', () => {
  const b403 = extractApiBlockReason({
    status: 403,
    payload: { code: 'PERMISSION_DENIED', reason: 'Perfil sem permissão Comercial.pedidos.faturar' },
  });
  assert.equal(b403.blocked, true);
  assert.equal(b403.status, 403);
  assert.equal(b403.code, 'PERMISSION_DENIED');
  assert.match(b403.reason, /Comercial\.pedidos\.faturar/);

  const b409 = extractApiBlockReason({
    status: 409,
    payload: { code: 'CONFLICT', message: 'Revisão desatualizada na empresa' },
  });
  assert.equal(b409.blocked, true);
  assert.match(b409.title, /Conflito/);
  assert.match(b409.reason, /Revisão desatualizada/);

  const b401 = extractApiBlockReason({
    status: 401,
    message: 'Token inválido Bearer eyJhbGciOiJIUzI1NiJ9.abc.def',
  });
  assert.equal(b401.blocked, true);
  assert.doesNotMatch(b401.reason, /eyJhbGci/);
  assert.match(b401.reason, /Bearer \[redacted\]/);
});

test('AdminHeader: exibe perfil confirmado independente do escopo ou Perfil indisponível', async () => {
  const React = (await import('react')).default;
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { build } = await import('esbuild');
  const path = await import('node:path');

  const out = await build({
    entryPoints: [path.join(process.cwd(), 'src/components/administracao-sistema/AdminHeader.jsx')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'transform',
    logLevel: 'silent',
    plugins: [{
      name: 'stubs',
      setup(b) {
        b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'ext' }));
        b.onLoad({ filter: /.*/, namespace: 'ext' }, () => ({ contents: 'module.exports = globalThis.__REACT__;', loader: 'js' }));
        b.onResolve({ filter: /^lucide-react$/ }, () => ({ path: 'icons', namespace: 'stub' }));
        b.onLoad({ filter: /^icons$/, namespace: 'stub' }, () => ({
          contents: 'const I = () => null; export { I as Settings, I as Building2, I as Users, I as Shield };',
          loader: 'js',
        }));
        b.onResolve({ filter: /^@\/components\/ui\/badge$/ }, () => ({ path: 'badge', namespace: 'stub' }));
        b.onLoad({ filter: /^badge$/, namespace: 'stub' }, () => ({
          contents: 'const React = globalThis.__REACT__; export const Badge = ({children, ...p}) => React.createElement("span", p, children);',
          loader: 'js',
        }));
        b.onResolve({ filter: /^@\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 'stub' }));
        b.onLoad({ filter: /^ctx$/, namespace: 'stub' }, () => ({
          contents: 'export const useContextoVisual = () => globalThis.__CTX__;',
          loader: 'js',
        }));
        b.onResolve({ filter: /^@\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 'stub' }));
        b.onLoad({ filter: /^usr$/, namespace: 'stub' }, () => ({
          contents: 'export const useUser = () => ({ user: globalThis.__USER__ });',
          loader: 'js',
        }));
        b.onResolve({ filter: /^@\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 'stub' }));
        b.onLoad({ filter: /^perm$/, namespace: 'stub' }, () => ({
          contents: 'export default () => globalThis.__PERM__;',
          loader: 'js',
        }));
      },
    }],
  });

  const mod = { exports: {} };
  globalThis.__REACT__ = React;
  new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
  const AdminHeader = mod.exports.default;

  // Caso 1: perfil confirmado "Analista Financeiro" permanece igual ao trocar escopo empresa -> grupo
  globalThis.__USER__ = { id: 'u1', role: 'user' };
  globalThis.__PERM__ = { perfilAcesso: { nome_perfil: 'Analista Financeiro' }, isLoading: false };
  globalThis.__CTX__ = { empresaAtual: { id: 'e1', nome_fantasia: 'CPA' }, grupoAtual: { id: 'g1', nome_do_grupo: 'Grupo CPA' }, estaNoGrupo: false };
  const htmlEmpresa = renderToStaticMarkup(React.createElement(AdminHeader));
  assert.match(htmlEmpresa, /Analista Financeiro/);
  assert.doesNotMatch(htmlEmpresa, /Perfil RBAC/);

  globalThis.__CTX__ = { empresaAtual: null, grupoAtual: { id: 'g1', nome_do_grupo: 'Grupo CPA' }, estaNoGrupo: true };
  const htmlGrupo = renderToStaticMarkup(React.createElement(AdminHeader));
  assert.match(htmlGrupo, /Analista Financeiro/);

  // Caso 2: perfil ausente/nao confirmado exibe "Perfil indisponível"
  globalThis.__USER__ = { id: 'u2', role: 'user' };
  globalThis.__PERM__ = { perfilAcesso: null, isLoading: false };
  const htmlIndisponivel = renderToStaticMarkup(React.createElement(AdminHeader));
  assert.match(htmlIndisponivel, /Perfil indisponível/);
});
