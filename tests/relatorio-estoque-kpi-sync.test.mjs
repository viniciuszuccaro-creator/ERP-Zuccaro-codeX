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
import { computeDashboardDerivedKpis } from '../src/components/lib/dashboardKpiPolicy.js';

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

async function loadComputeEstoqueReportKpis() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeEstoqueReportKpis } from './src/components/relatorios/RelatorioEstoque.jsx';`,
      resolveDir: ROOT,
      loader: 'js',
    },
    bundle: true,
    format: 'esm',
    write: false,
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
    alias: { '@': path.join(ROOT, 'src') },
    plugins: [{
      name: 'unit-stubs',
      setup(build) {
        build.onResolve({ filter: /^(react(\/.*)?|@tanstack\/react-query|recharts|lucide-react)$/ }, (args) => ({
          path: args.path,
          namespace: 'stub',
        }));
        build.onResolve({ filter: /\/components\/(ui|lib\/useContextoVisual|lib\/usePermissions|lib\/UserContext|relatorios\/FiltrosPeriodoEmpresa|relatorios\/exportUtils)|\/api\/base44Client/ }, (args) => {
          if (args.path.includes('dashboardKpiPolicy')) return null;
          return { path: args.path, namespace: 'stub' };
        });
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const jsx = noop, jsxs = noop, Fragment = noop;
            export const useState = (v) => [v, noop];
            export const useMemo = (fn) => fn();
            export const useQuery = () => ({});
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Alert = noop, AlertDescription = noop;
            export const BarChart = noop, Bar = noop, PieChart = noop, Pie = noop, Cell = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, ScatterChart = noop, Scatter = noop;
            export const Download = noop, Package = noop, AlertTriangle = noop, TrendingDown = noop, Archive = noop;
            export const base44 = {};
            export const useUser = () => ({ user: null });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => false });
            export const exportarCSV = noop;
            export default noop;
          `,
          loader: 'js',
          resolveDir: ROOT,
        }));
      },
    }],
  });
  const modUrl = `data:text/javascript;base64,${Buffer.from(res.outputFiles[0].text, 'utf8').toString('base64')}`;
  const mod = await import(modUrl);
  return mod.computeEstoqueReportKpis;
}

test('RelatorioEstoque converge com Dashboard em produtosBaixoEstoque (<= minimo) e não trunca em 200', async () => {
  const src = readFileSync(path.join(ROOT, 'src/components/relatorios/RelatorioEstoque.jsx'), 'utf8');
  assert.doesNotMatch(src, /filterInContext\('Produto',\s*\{\},\s*'-estoque_atual',\s*200\)/);

  const computeEstoqueReportKpis = await loadComputeEstoqueReportKpis();
  const produtos = [
    { id: 'p1', status: 'Ativo', estoque_atual: 10, estoque_minimo: 10, custo_medio: 5 },
    { id: 'p2', status: 'Ativo', estoque_atual: 0, estoque_minimo: 5, custo_medio: 10 },
    { id: 'p3', status: 'Ativo', estoque_atual: 50, estoque_minimo: 10, custo_medio: 2 },
    { id: 'p4', status: 'Inativo', estoque_atual: 0, estoque_minimo: 10, custo_medio: 100 },
  ];

  const derived = computeDashboardDerivedKpis({ produtos, periodo: 'mes' });
  const report = computeEstoqueReportKpis(produtos);

  assert.equal(report.produtosAtivos.length, 3);
  assert.equal(report.abaixoMinimo.length, derived.produtosBaixoEstoque);
  assert.equal(report.abaixoMinimo.length, 2);
  assert.equal(report.semEstoque.length, 1);
  assert.equal(report.valorTotal, 150);
  assert.equal(report.amostraLimitada, false);

  const capped = computeEstoqueReportKpis(
    Array.from({ length: 9999 }, (_, i) => ({ id: `cap-${i}`, status: 'Ativo', estoque_atual: 10, estoque_minimo: 5, custo_medio: 1 })),
  );
  assert.equal(capped.amostraLimitada, true);
});

test('Chrome real: RelatorioEstoque contabiliza além de 200 produtos e distingue 500/403 de zero', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioEstoque from './src/components/relatorios/RelatorioEstoque.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function App() {
          const [emp, setEmp] = React.useState('emp-ok');
          window.__setEmp = setEmp;
          return React.createElement(
            QueryClientProvider,
            { client: qc },
            React.createElement(RelatorioEstoque, { key: emp })
          );
        }
        createRoot(document.getElementById('root')).render(React.createElement(App));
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
        build.onResolve({ filter: /\/api\/base44Client$/ }, () => ({ path: 'b44', namespace: 's' }));
        build.onResolve({ filter: /\/components\/relatorios\/FiltrosPeriodoEmpresa$/ }, () => ({ path: 'flt', namespace: 's' }));
        build.onResolve({ filter: /\/components\/relatorios\/exportUtils$/ }, () => ({ path: 'exp', namespace: 's' }));
        build.onResolve({ filter: /^recharts$/ }, () => ({ path: 'rec', namespace: 's' }));
        build.onLoad({ filter: /^ctx$/, namespace: 's' }, () => ({
          contents: `
            export function useContextoVisual() {
              const emp = window.__currentEmp || 'emp-ok';
              return {
                empresaAtual: { id: emp, group_id: 'grp-1', nome_fantasia: 'Empresa Teste' },
                grupoAtual: { id: 'grp-1', nome: 'Grupo Teste' },
                filterInContext: async (entity, _f, _s, limit) => {
                  const res = await fetch('/mock/' + entity + '?emp=' + encodeURIComponent(emp) + '&limit=' + limit);
                  const data = await res.json();
                  if (!res.ok) {
                    const err = new Error(data.message || 'HTTP ' + res.status);
                    err.status = res.status;
                    throw err;
                  }
                  return data;
                },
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
          contents: `export function useUser() { return { user: { id: 'u1', email: 'u1@teste.local' } }; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^b44$/, namespace: 's' }, () => ({
          contents: `export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^flt$/, namespace: 's' }, () => ({
          contents: `export default function FiltrosPeriodoEmpresa() { return null; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^exp$/, namespace: 's' }, () => ({
          contents: `export function exportarCSV() {}`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^rec$/, namespace: 's' }, () => ({
          contents: `
            const box = ({ children }) => children || null;
            export const BarChart = box, Bar = box, PieChart = box, Pie = box, Cell = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box, ScatterChart = box, Scatter = box;
          `,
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
          const readKpis = () => ({
            ativos: document.querySelector('[data-testid="relatorio-estoque-produtos-ativos"]')?.textContent || '',
            abaixo: document.querySelector('[data-testid="relatorio-estoque-abaixo-minimo"]')?.textContent || '',
            sem: document.querySelector('[data-testid="relatorio-estoque-sem-estoque"]')?.textContent || '',
          });
          try {
            window.__currentEmp = 'emp-ok';
            for (let i = 0; i < 80 && readKpis().ativos !== '220'; i++) await tick();
            const ok = readKpis();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && readKpis().ativos !== 'Indisponível'; i++) await tick();
            const err500 = readKpis();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpis().ativos !== 'Sem acesso'; i++) await tick();
            const err403 = readKpis();

            await fetch('/result', { method: 'POST', body: JSON.stringify({ ok, err500, err403 }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/Produto') {
      const emp = u.searchParams.get('emp');
      const limit = Number(u.searchParams.get('limit') || 200);
      if (emp === 'emp-500') {
        res.writeHead(500, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ message: 'Erro interno' }));
        return;
      }
      if (emp === 'emp-403') {
        res.writeHead(403, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ message: 'Acesso negado' }));
        return;
      }
      const all = Array.from({ length: 220 }, (_, i) => ({
        id: `prod-${i + 1}`,
        status: 'Ativo',
        estoque_atual: i < 200 ? 50 : (i < 215 ? 5 : 0),
        estoque_minimo: 10,
        custo_medio: 2,
      }));
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(all.slice(0, limit)));
      return;
    }
    if (u.pathname === '/mock/MovimentacaoEstoque') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([]));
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rel-est-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.deepEqual(result.ok, { ativos: '220', abaixo: '20', sem: '5' });
    assert.deepEqual(result.err500, { ativos: 'Indisponível', abaixo: 'Indisponível', sem: 'Indisponível' });
    assert.deepEqual(result.err403, { ativos: 'Sem acesso', abaixo: 'Sem acesso', sem: 'Sem acesso' });
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
