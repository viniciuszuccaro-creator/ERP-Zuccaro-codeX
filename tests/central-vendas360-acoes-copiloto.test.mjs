import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

const ROOT = process.cwd();

async function loadAcoesCopiloto() {
  const result = await build({
    entryPoints: [path.join(ROOT, 'src/components/comercial/CentralVendas360AcoesCopiloto.jsx')],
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
          contents: 'const I = () => null; export { I as AlertCircle, I as Bot, I as ChevronRight, I as ExternalLink, I as LayoutDashboard, I as MapPinned, I as MessageCircle, I as ShieldCheck, I as ShoppingCart };',
          loader: 'js',
        }));
        b.onResolve({ filter: /^@\/components\/ui\// }, () => ({ path: 'ui', namespace: 'stub' }));
        b.onLoad({ filter: /^ui$/, namespace: 'stub' }, () => ({
          contents: 'const React = globalThis.__REACT__; export const Badge = ({children, ...p}) => React.createElement("span", p, children); export const Button = ({children, ...p}) => React.createElement("button", p, children);',
          loader: 'js',
        }));
      },
    }],
  });
  const mod = { exports: {} };
  globalThis.__REACT__ = React;
  new Function('module', 'exports', result.outputFiles[0].text)(mod, mod.exports);
  return mod.exports.default;
}

test('CentralVendas360AcoesCopiloto: RBAC fail-closed e aprovação humana no Copiloto IA', async () => {
  const Component = await loadAcoesCopiloto();
  const orcamento = { id: 'orc-1', numero: 'ORC-9001', cliente_nome: 'Cliente Sintético', valor_total: 1500 };

  const htmlDenied = renderToStaticMarkup(React.createElement(Component, {
    selected: orcamento,
    situacao: { id: 'ORCAMENTOS_ABERTOS', label: 'Orçamentos em Aberto', kind: 'orcamento' },
    clienteId: 'cli-1',
    hasPermission: () => false,
  }));
  assert.match(htmlDenied, /data-block="central360-acoes-rapidas"/);
  assert.match(htmlDenied, /data-block="central360-copiloto-ia"/);
  assert.match(htmlDenied, /Sem permissão para converter orçamento/);
  assert.match(htmlDenied, /Requer aprovação/);
  assert.match(htmlDenied, /ORC-9001/);

  const htmlAllowed = renderToStaticMarkup(React.createElement(Component, {
    selected: orcamento,
    situacao: { id: 'ORCAMENTOS_ABERTOS', label: 'Orçamentos em Aberto', kind: 'orcamento' },
    clienteId: 'cli-1',
    hasPermission: () => true,
  }));
  assert.match(htmlAllowed, /data-action="central360-copiloto-aprovar"/);
  assert.match(htmlAllowed, /data-action="central360-copiloto-transferir-humano"/);
  assert.match(htmlAllowed, /data-action="central360-acao-mapa-entregas"/);
});

test('CentralVendas360Shell: possui botão 2º Monitor e pluga CentralVendas360AcoesCopiloto', () => {
  const shell = fs.readFileSync(path.join(ROOT, 'src/components/comercial/CentralVendas360Shell.jsx'), 'utf8');
  assert.match(shell, /data-action="central360-nova-janela"/);
  assert.match(shell, /CentralVendas360AcoesCopiloto/);
  assert.match(shell, /fetchEntregasDiaResumo/);
});

test('centralEntregasResumo: respeita contrato /api/v1/entregas/resumo e estados explícitos', async () => {
  const { fetchEntregasDiaResumo, saoPauloCivilToday } = await import('../src/components/comercial/centralEntregasResumo.js');
  assert.match(saoPauloCivilToday(new Date('2026-12-15T12:00:00Z')), /^\d{4}-\d{2}-\d{2}$/);

  const missing = await fetchEntregasDiaResumo({ token: 'tok', groupId: 'g1', empresaId: null });
  assert.equal(missing.status, 'sem_contexto');
  assert.equal(missing.badge, null);

  const denied = await fetchEntregasDiaResumo({
    token: 'tok', groupId: 'g1', empresaId: 'e1',
    fetchImpl: async () => new Response('{}', { status: 403 }),
  });
  assert.equal(denied.status, 'negado');
  assert.equal(denied.badge, 'Bloq.');

  const zero = await fetchEntregasDiaResumo({
    token: 'tok', groupId: 'g1', empresaId: 'e1',
    fetchImpl: async () => new Response(JSON.stringify({ data: { solicitadas: 0 } }), { status: 200 }),
  });
  assert.equal(zero.status, 'zero');
  assert.equal(zero.badge, '0');

  const ready = await fetchEntregasDiaResumo({
    token: 'tok', groupId: 'g1', empresaId: 'e1',
    fetchImpl: async () => new Response(JSON.stringify({ data: { solicitadas: 7 } }), { status: 200 }),
  });
  assert.equal(ready.status, 'pronto');
  assert.equal(ready.badge, '7');
});
