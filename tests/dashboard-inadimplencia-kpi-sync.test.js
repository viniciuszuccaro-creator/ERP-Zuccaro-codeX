import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import {
  computeDashboardDerivedKpis,
  filterFinancialReportItems,
} from '../src/components/lib/dashboardKpiPolicy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

async function loadComputeInadimplenciaSummary() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeInadimplenciaSummary } from './src/components/relatorios/DashboardInadimplencia.jsx';`,
      resolveDir: ROOT,
      loader: 'js',
    },
    bundle: true,
    format: 'esm',
    write: false,
    jsx: 'automatic',
    alias: { '@': path.join(ROOT, 'src') },
    plugins: [{
      name: 'unit-stubs',
      setup(build) {
        build.onResolve({ filter: /^(react(\/.*)?|@tanstack\/react-query|recharts|lucide-react|date-fns)$/ }, (args) => {
          if (args.path === 'date-fns') return null;
          return { path: args.path, namespace: 'stub' };
        });
        build.onResolve({ filter: /\/components\/(ui|lib\/useContextoVisual|lib\/usePermissions|lib\/UserContext)|\/api\/base44Client/ }, (args) => {
          if (args.path.includes('dashboardKpiPolicy')) return null;
          return { path: args.path, namespace: 'stub' };
        });
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const jsx = noop, jsxs = noop, Fragment = noop;
            export const useState = (v) => [v, noop];
            export const useQuery = () => ({});
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop, LineChart = noop, Line = noop;
            export const AlertTriangle = noop, TrendingDown = noop, Download = noop, Clock = noop, DollarSign = noop, Shield = noop;
            export const base44 = {};
            export const useUser = () => ({ user: null });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => false });
            export default { memo: (c) => c, lazy: (f) => f, createElement: noop };
          `,
          loader: 'js',
          resolveDir: ROOT,
        }));
      },
    }],
  });
  const modUrl = `data:text/javascript;base64,${Buffer.from(res.outputFiles[0].text, 'utf8').toString('base64')}`;
  const mod = await import(modUrl);
  return mod.computeInadimplenciaSummary;
}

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

test('DashboardInadimplencia converge com Dashboard e RelatorioFinanceiro em Atrasado + Pendente vencido', async (t) => {
  const computeInadimplenciaSummary = await loadComputeInadimplenciaSummary();
  const ref = new Date(2026, 11, 15, 10, 0, 0);
  t.mock.timers.enable({ apis: ['Date'], now: ref });
  const contas = [
    { id: 'c1', empresa_id: 'emp-1', cliente_id: 'cli-1', cliente: 'Cliente A', status: 'Atrasado', data_vencimento: '2026-12-10', valor: 1500 },
    { id: 'c2', empresa_id: 'emp-1', cliente_id: 'cli-1', cliente: 'Cliente A', status: 'Pendente', data_vencimento: '2026-12-14', valor: 500 },
    { id: 'c3', empresa_id: 'emp-1', cliente_id: 'cli-2', cliente: 'Cliente B', status: 'Pendente', data_vencimento: '2026-12-15', valor: 800 },
    { id: 'c4', empresa_id: 'emp-1', cliente_id: 'cli-2', cliente: 'Cliente B', status: 'Recebido', data_vencimento: '2026-11-01', valor: 999 },
    { id: 'c5', empresa_id: 'emp-2', cliente_id: 'cli-3', cliente: 'Outra Emp', status: 'Atrasado', data_vencimento: '2026-12-01', valor: 4000 },
  ];
  const clientes = [
    { id: 'cli-1', nome: 'Cliente A', classificacao_abc: 'A' },
    { id: 'cli-2', nome: 'Cliente B', classificacao_abc: 'B' },
  ];

  const contasEmp1 = contas.filter((c) => c.empresa_id === 'emp-1');
  const derived = computeDashboardDerivedKpis({
    pedidos: [],
    contasReceber: contasEmp1,
    entregas: [],
    ordensProducao: [],
    clientes,
    produtos: [],
    periodo: 'mes',
  });
  const relatorioInadimplentes = filterFinancialReportItems(contasEmp1, {
    kpi: 'inadimplencia',
    kind: 'receber',
    referenceDate: ref,
  });
  const summary = computeInadimplenciaSummary({
    contasReceber: contas,
    clientes,
    empresaId: 'emp-1',
    filtroRisco: 'todos',
    referenceDate: ref,
  });

  assert.equal(relatorioInadimplentes.length, 2);
  assert.equal(summary.totalTitulosVencidos, relatorioInadimplentes.length);
  assert.equal(summary.totalVencido, derived.valorVencido);
  assert.equal(summary.totalVencido, 2000);
  assert.equal(summary.totalAVencer, 800);
  assert.equal(summary.totalClientesCount, 2);
  assert.equal(summary.clientesComAtrasoCount, 1);

  const summaryOk = computeInadimplenciaSummary({
    contasReceber: contas,
    clientes,
    empresaId: 'emp-1',
    filtroRisco: 'OK',
    referenceDate: ref,
  });
  assert.equal(summaryOk.dadosFiltrados.length, 1);
  assert.equal(summaryOk.dadosFiltrados[0].cliente_nome, 'Cliente B');
  assert.equal(summaryOk.totalVencido, 2000);

  const summaryAlto = computeInadimplenciaSummary({
    contasReceber: contas,
    clientes,
    empresaId: 'emp-1',
    filtroRisco: 'Alto',
    referenceDate: ref,
  });
  assert.equal(summaryAlto.dadosFiltrados.length, 0);
  assert.equal(summaryAlto.totalClientesCount, 2);
  assert.equal(summaryAlto.clientesComAtrasoCount, 1);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`,
    empresa_id: 'emp-1',
    cliente_id: 'cli-1',
    cliente: 'Cliente A',
    status: 'Pendente',
    data_vencimento: '2099-01-01',
    valor: 10,
  }));
  const summaryCapped = computeInadimplenciaSummary({
    contasReceber: capped,
    clientes,
    empresaId: 'emp-1',
    referenceDate: ref,
  });
  assert.equal(summaryCapped.amostraLimitada, true);
});

test('Chrome real: DashboardInadimplencia exibe valor vencido convergente e estados 500/403 sem falso zero', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import DashboardInadimplencia from './src/components/relatorios/DashboardInadimplencia.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        window.__qc = qc;
        function App() {
          const [emp, setEmp] = React.useState('emp-ok');
          window.__setEmp = setEmp;
          return React.createElement(
            QueryClientProvider,
            { client: qc },
            React.createElement(DashboardInadimplencia, { empresaId: emp })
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
    alias: { '@': path.join(ROOT, 'src') },
    plugins: [{
      name: 'stubs',
      setup(build) {
        build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 's' }));
        build.onResolve({ filter: /\/api\/base44Client$/ }, () => ({ path: 'b44', namespace: 's' }));
        build.onResolve({ filter: /\/components\/ui\/ExportMenu$/ }, () => ({ path: 'exp', namespace: 's' }));
        build.onResolve({ filter: /^recharts$/ }, () => ({ path: 'rec', namespace: 's' }));
        build.onLoad({ filter: /^ctx$/, namespace: 's' }, () => ({
          contents: `
            export function useContextoVisual() {
              return {
                empresaAtual: { id: 'emp-ok', group_id: 'grp-1', nome_fantasia: 'Empresa Teste' },
                grupoAtual: { id: 'grp-1', nome: 'Grupo Teste' },
                filterInContext: async (entity) => {
                  const res = await fetch('/mock/' + entity + '?emp=' + encodeURIComponent(window.__currentEmp || 'emp-ok'));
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
          contents: `export const base44 = {}; export const isHttpBackendMode = true;`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^exp$/, namespace: 's' }, () => ({
          contents: `export default function ExportMenu() { return null; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^rec$/, namespace: 's' }, () => ({
          contents: `
            const box = ({ children }) => children || null;
            export const BarChart = box, Bar = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box, PieChart = box, Pie = box, Cell = box, LineChart = box, Line = box;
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
          const readKpi = () => ({
            valor: document.querySelector('[data-testid="kpi-valor-vencido"]')?.textContent || '',
            titulos: document.querySelector('[data-testid="kpi-titulos-vencidos"]')?.textContent || '',
            pct: document.querySelector('[data-testid="kpi-clientes-atraso-percentual"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="dashboard-inadimplencia-amostra-limitada"]')),
          });
          try {
            window.__currentEmp = 'emp-ok';
            for (let i = 0; i < 80 && !readKpi().valor.includes('2.000'); i++) await tick();
            const ok = readKpi();

            const sel = document.querySelector('select');
            if (sel) {
              const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
              setter.call(sel, 'Alto');
              sel.dispatchEvent(new Event('change', { bubbles: true }));
              await tick();
              await tick();
            }
            const okAlto = readKpi();

            window.__currentEmp = 'emp-capped';
            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !readKpi().banner; i++) await tick();
            const capped = readKpi();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && (readKpi().valor !== 'Indisponível' || readKpi().banner); i++) await tick();
            const err500 = readKpi();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpi().valor !== 'Sem acesso'; i++) await tick();
            const err403 = readKpi();

            await fetch('/result', { method: 'POST', body: JSON.stringify({ ok, okAlto, capped, err500, err403 }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/ContaReceber') {
      const emp = u.searchParams.get('emp');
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
      if (emp === 'emp-capped') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({
          id: `cap-${i + 1}`,
          empresa_id: 'emp-capped',
          cliente_id: 'cli-1',
          cliente: 'Cliente A',
          status: 'Pendente',
          data_vencimento: '2099-01-01',
          valor: 10,
        }))));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'c1', empresa_id: 'emp-ok', cliente_id: 'cli-1', cliente: 'Cliente A', status: 'Atrasado', data_vencimento: '2026-12-10', valor: 1500 },
        { id: 'c2', empresa_id: 'emp-ok', cliente_id: 'cli-1', cliente: 'Cliente A', status: 'Pendente', data_vencimento: '2026-12-14', valor: 500 },
        { id: 'c3', empresa_id: 'emp-ok', cliente_id: 'cli-2', cliente: 'Cliente B', status: 'Pendente', data_vencimento: '2099-01-01', valor: 800 },
      ]));
      return;
    }
    if (u.pathname === '/mock/Cliente') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ id: 'cli-1', nome: 'Cliente A' }, { id: 'cli-2', nome: 'Cliente B' }]));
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'kpi-inad-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.ok.valor, 'R$ 2.000,00');
    assert.equal(result.ok.titulos, '2 títulos');
    assert.equal(result.ok.pct, '50.0% do total');
    assert.equal(result.okAlto.pct, '50.0% do total');
    assert.deepEqual(result.capped, { valor: 'Indisponível', titulos: 'Indisponível', pct: '—', banner: true });
    assert.deepEqual(result.err500, { valor: 'Indisponível', titulos: 'Indisponível', pct: '—', banner: false });
    assert.deepEqual(result.err403, { valor: 'Sem acesso', titulos: 'Sem acesso', pct: '—', banner: false });
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
