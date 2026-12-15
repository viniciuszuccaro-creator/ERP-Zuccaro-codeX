import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function resolveChrome() {
  for (const bin of [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ]) {
    if (bin && existsSync(bin)) return bin;
  }
  return null;
}

test('CentralVendas360Shell passa dataSolicitada e refreshPropsOnReuse ao abrir Entregas do Dia', () => {
  const shellSrc = readFileSync(path.join(ROOT, 'src/components/comercial/CentralVendas360Shell.jsx'), 'utf8');
  assert.match(shellSrc, /openWindow\(PedidosEntregaTab,\s*\{[\s\S]*dataSolicitada:\s*entregasDataCivil[\s\S]*refreshPropsOnReuse:\s*true/);
});

test('Chrome real: PedidosEntregaTab aberto com dataSolicitada exibe apenas entregas solicitadas hoje na Empresa (ontem/hoje/amanhã)', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import PedidosEntregaTab from './src/components/comercial/PedidosEntregaTab.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        createRoot(document.getElementById('root')).render(
          React.createElement(
            QueryClientProvider,
            { client: qc },
            React.createElement(PedidosEntregaTab, {
              windowMode: true,
              groupId: 'grp-1',
              empresaId: 'emp-1',
              dataSolicitada: '2026-12-15',
            })
          )
        );
      `,
      resolveDir: ROOT,
      loader: 'jsx',
    },
    bundle: true,
    format: 'iife',
    write: false,
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
    alias: { '@': path.join(ROOT, 'src') },
    plugins: [{
      name: 'stubs',
      setup(build) {
        build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/useWindow$/ }, () => ({ path: 'win', namespace: 's' }));
        build.onResolve({ filter: /\/components\/logistica\/ControleAcessoLogistica$/ }, () => ({ path: 'logperm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/logistica\// }, () => ({ path: 'logstub', namespace: 's' }));
        build.onLoad({ filter: /^ctx$/, namespace: 's' }, () => ({
          contents: `
            export function useContextoVisual() {
              return {
                empresaAtual: { id: 'emp-1', group_id: 'grp-1', nome_fantasia: 'CPA Teste' },
                grupoAtual: { id: 'grp-1', nome: 'Grupo Teste' },
                filterInContext: async (entity) => {
                  const res = await fetch('/mock/' + entity);
                  return res.json();
                },
                updateInContext: async () => ({}),
                createInContext: async () => ({}),
              };
            }
            export default useContextoVisual;
          `,
          loader: 'js',
        }));
        build.onLoad({ filter: /^perm$/, namespace: 's' }, () => ({
          contents: `export default function usePermissions() { return { hasPermission: () => true }; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^usr$/, namespace: 's' }, () => ({
          contents: `export function useUser() { return { user: { id: 'u1', full_name: 'Teste' } }; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^win$/, namespace: 's' }, () => ({
          contents: `export function useWindow() { return { openWindow: () => {} }; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^logperm$/, namespace: 's' }, () => ({
          contents: `export function usePermissoesLogistica() { return { podeCriarRomaneio: true, podeConfirmarEntrega: true, podeRegistrarOcorrencia: true }; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^logstub$/, namespace: 's' }, () => ({
          contents: `export default function Stub() { return null; }`,
          loader: 'js',
        }));
      },
    }],
  });

  const code = bundle.outputFiles[0].text;
  let result = null;
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><body><div id="root"></div><script>${code}</script><script>
        (async () => {
          const tick = () => new Promise(r => setTimeout(r, 30));
          const rootText = () => document.getElementById('root')?.textContent || '';
          try {
            for (let i = 0; i < 80 && !rootText().includes('PED-HOJE'); i++) await tick();
            const initial = {
              dateInput: document.querySelector('[data-testid="pedidos-entrega-data-filtro"]')?.value || '',
              hasHoje: rootText().includes('PED-HOJE'),
              hasDivergente15Utc: rootText().includes('PED-DIVERGENTE'),
              hasAmanhaEnt: rootText().includes('PED-AMANHA-ENT'),
              hasOntem: rootText().includes('PED-ONTEM'),
              hasAmanha: rootText().includes('PED-AMANHA'),
              hasOutraEmp: rootText().includes('PED-OUTRA-EMP'),
            };

            document.querySelector('[data-action="pedidos-entrega-limpar-data"]')?.click();
            for (let i = 0; i < 60 && !rootText().includes('PED-ONTEM'); i++) await tick();
            const afterClear = {
              dateInput: document.querySelector('[data-testid="pedidos-entrega-data-filtro"]')?.value || '',
              hasHoje: rootText().includes('PED-HOJE'),
              hasDivergente15Utc: rootText().includes('PED-DIVERGENTE'),
              hasAmanhaEnt: rootText().includes('PED-AMANHA-ENT'),
              hasOntem: rootText().includes('PED-ONTEM'),
              hasAmanha: rootText().includes('PED-AMANHA'),
              hasOutraEmp: rootText().includes('PED-OUTRA-EMP'),
            };

            await fetch('/result', { method: 'POST', body: JSON.stringify({ initial, afterClear }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/Pedido') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'p-ontem', numero_pedido: 'PED-ONTEM', empresa_id: 'emp-1', cliente_nome: 'Cli Ontem', tipo_frete: 'CIF', status: 'Aprovado', data_entrega_solicitada: '2026-12-14', valor_total: 100, endereco_entrega_principal: { cidade: 'SP' } },
        { id: 'p-hoje', numero_pedido: 'PED-HOJE', empresa_id: 'emp-1', cliente_nome: 'Cli Hoje', tipo_frete: 'CIF', status: 'Aprovado', data_entrega_solicitada: '2026-12-15', valor_total: 200, endereco_entrega_principal: { cidade: 'SP' } },
        { id: 'p-divergente', numero_pedido: 'PED-DIVERGENTE', empresa_id: 'emp-1', cliente_nome: 'Cli Div', tipo_frete: 'CIF', status: 'Aprovado', data_prevista_entrega: '2026-12-16', valor_total: 250, endereco_entrega_principal: { cidade: 'SP' } },
        { id: 'p-amanha-ent', numero_pedido: 'PED-AMANHA-ENT', empresa_id: 'emp-1', cliente_nome: 'Cli Amanha Ent', tipo_frete: 'CIF', status: 'Aprovado', data_prevista_entrega: '2026-12-15', valor_total: 260, endereco_entrega_principal: { cidade: 'SP' } },
        { id: 'p-amanha', numero_pedido: 'PED-AMANHA', empresa_id: 'emp-1', cliente_nome: 'Cli Amanha', tipo_frete: 'FOB', status: 'Faturado', data_entrega_solicitada: '2026-12-16', valor_total: 300, endereco_entrega_principal: { cidade: 'SP' } },
        { id: 'p-outra', numero_pedido: 'PED-OUTRA-EMP', empresa_id: 'emp-2', cliente_nome: 'Cli Outra', tipo_frete: 'CIF', status: 'Aprovado', data_entrega_solicitada: '2026-12-15', valor_total: 400, endereco_entrega_principal: { cidade: 'RJ' } },
      ]));
      return;
    }
    if (u.pathname === '/mock/Entrega') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'ent-div', pedido_id: 'p-divergente', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15T15:00:00Z' },
        { id: 'ent-am', pedido_id: 'p-amanha-ent', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-16T15:00:00Z' },
      ]));
      return;
    }
    if (u.pathname === '/result') {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      res.writeHead(200); res.end('ok');
      return;
    }
    res.writeHead(404); res.end();
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const userDir = await mkdtemp(path.join(tmpdir(), 'entregas-dia-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.deepEqual(result.initial, {
      dateInput: '2026-12-15',
      hasHoje: true,
      hasDivergente15Utc: true,
      hasAmanhaEnt: false,
      hasOntem: false,
      hasAmanha: false,
      hasOutraEmp: false,
    });
    assert.deepEqual(result.afterClear, {
      dateInput: '',
      hasHoje: true,
      hasDivergente15Utc: true,
      hasAmanhaEnt: true,
      hasOntem: true,
      hasAmanha: true,
      hasOutraEmp: false,
    });
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
