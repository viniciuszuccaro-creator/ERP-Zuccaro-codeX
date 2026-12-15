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

async function loadComputeProducaoReportKpis() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeProducaoReportKpis } from './src/components/relatorios/RelatorioProducao.jsx';`,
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
            export const Button = noop;
            export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, PieChart = noop, Pie = noop, Cell = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop;
            export const Download = noop, Factory = noop, CheckCircle = noop, Clock = noop, AlertCircle = noop;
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
  return mod.computeProducaoReportKpis;
}

test('computeProducaoReportKpis isola empresa, exclui Cancelada/Concluída de atrasadas, unifica Finalizada no cartão/gráfico/CSV e trata datas SP + teto 9999', async () => {
  const computeProducaoReportKpis = await loadComputeProducaoReportKpis();
  const ordens = [
    { id: 'op1', empresa_id: 'emp-cpa', status: 'Concluída', data_inicio: '2026-12-05', atraso_dias: 3 },
    { id: 'op2', empresa_id: 'emp-cpa', status: 'Finalizada', data_inicio: '2026-12-06', atraso_dias: 0 },
    { id: 'op3', empresa_id: 'emp-cpa', status: 'Em Produção', data_inicio: '2026-12-07', atraso_dias: 2 },
    { id: 'op4', empresa_id: 'emp-cpa', status: 'Cancelada', data_inicio: '2026-12-08', atraso_dias: 5 },
    { id: 'op5', empresa_id: 'emp-3z', status: 'Em Andamento', data_inicio: '2026-12-09', atraso_dias: 0 },
  ];

  const cpa = computeProducaoReportKpis(ordens, {
    empresaId: 'emp-cpa',
    data_inicio: '2026-12-01',
    data_fim: '2026-12-31',
  });
  assert.equal(cpa.total, 4);
  assert.equal(cpa.concluidas, 2);
  assert.equal(cpa.emAndamento, 1);
  assert.equal(cpa.atrasadas, 1);
  assert.equal(cpa.amostraLimitada, false);
  assert.deepEqual(cpa.producaoMensal, [{ mes: '2026-12', total: 4, concluidas: 2 }]);

  // Caso 1 da revisão: apenas created_at=2026-12-05T15:00Z com status Finalizada
  const casoCreatedAt = computeProducaoReportKpis(
    [{ id: 'op-ca', empresa_id: 'emp-cpa', status: 'Finalizada', created_at: '2026-12-05T15:00:00Z' }],
    { empresaId: 'emp-cpa', data_inicio: '2026-12-01', data_fim: '2026-12-31' },
  );
  assert.equal(casoCreatedAt.concluidas, 1);
  assert.deepEqual(casoCreatedAt.producaoMensal, [{ mes: '2026-12', total: 1, concluidas: 1 }]);

  // Caso 2 da revisão: apenas created_date=2027-01-01T01:00Z (2026-12-31 22:00 em São Paulo)
  const casoViradaUtc = computeProducaoReportKpis(
    [{ id: 'op-utc', empresa_id: 'emp-cpa', status: 'Finalizada', created_date: '2027-01-01T01:00:00Z' }],
    { empresaId: 'emp-cpa', data_inicio: '2026-12-01', data_fim: '2026-12-31' },
  );
  assert.equal(casoViradaUtc.concluidas, 1);
  assert.deepEqual(casoViradaUtc.producaoMensal, [{ mes: '2026-12', total: 1, concluidas: 1 }]);

  // Caso teto 9999: amostra limitada
  const loteCheio = Array.from({ length: 9999 }, (_, i) => ({
    id: `op-cap-${i}`,
    empresa_id: 'emp-cpa',
    status: 'Finalizada',
    data_inicio: '2026-12-10',
  }));
  const capped = computeProducaoReportKpis(loteCheio, {
    empresaId: 'emp-cpa',
    data_inicio: '2026-12-01',
    data_fim: '2026-12-31',
  });
  assert.equal(capped.amostraLimitada, true);
});

test('Chrome real: RelatorioProducao isola cache na troca CPA -> 3Z -> CPA dentro do mesmo grupo e trata 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioProducao from './src/components/relatorios/RelatorioProducao.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function App() {
          const [emp, setEmp] = React.useState('emp-cpa');
          window.__setEmp = (next) => {
            window.__currentEmp = next;
            setEmp(next);
          };
          return React.createElement(
            QueryClientProvider,
            { client: qc },
            React.createElement(RelatorioProducao)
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
              const emp = window.__currentEmp || 'emp-cpa';
              return {
                empresaAtual: { id: emp, group_id: 'grp-1', nome_fantasia: emp },
                grupoAtual: { id: 'grp-1', nome: 'Grupo Teste' },
                filterInContext: async (entity) => {
                  const res = await fetch('/mock/' + entity + '?emp=' + encodeURIComponent(emp));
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
            export const BarChart = box, Bar = box, LineChart = box, Line = box, PieChart = box, Pie = box, Cell = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box;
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
          const readTotal = () => document.querySelector('[data-testid="relatorio-producao-total"]')?.textContent || '';
          const todayIso = new Date().toISOString().slice(0, 10);
          window.__todayIso = todayIso;
          try {
            window.__currentEmp = 'emp-cpa';
            for (let i = 0; i < 80 && readTotal() !== '3'; i++) await tick();
            const cpa1 = readTotal();

            window.__setEmp('emp-3z');
            for (let i = 0; i < 80 && readTotal() !== '1'; i++) await tick();
            const emp3z = readTotal();

            window.__setEmp('emp-cpa');
            for (let i = 0; i < 80 && readTotal() !== '3'; i++) await tick();
            const cpa2 = readTotal();

            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && readTotal() !== 'Indisponível'; i++) await tick();
            const err500 = readTotal();

            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readTotal() !== 'Sem acesso'; i++) await tick();
            const err403 = readTotal();

            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !document.querySelector('[data-testid="relatorio-producao-amostra-limitada"]'); i++) await tick();
            const cappedUi = {
              total: readTotal(),
              banner: Boolean(document.querySelector('[data-testid="relatorio-producao-amostra-limitada"]')),
              graficoIndisponivel: Boolean(document.querySelector('[data-testid="relatorio-producao-grafico-indisponivel"]')),
              csvMensalDisabled: Boolean(document.querySelector('[data-action="RelatorioProducao.exportarMensal"]')?.disabled),
              csvProdDisabled: Boolean(document.querySelector('[data-action="RelatorioProducao.exportarProdutos"]')?.disabled),
            };

            await fetch('/result', { method: 'POST', body: JSON.stringify({ cpa1, emp3z, cpa2, err500, err403, cappedUi }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/OrdemProducao') {
      const emp = u.searchParams.get('emp');
      const todayIso = new Date().toISOString().slice(0, 10);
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
        res.end(JSON.stringify(
          Array.from({ length: 500 }, (_, i) => ({
            id: `op-cap-${i}`,
            empresa_id: 'emp-capped',
            status: 'Finalizada',
            data_inicio: todayIso,
          })),
        ));
        return;
      }
      if (emp === 'emp-3z') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify([
          { id: 'op3z-1', empresa_id: 'emp-3z', status: 'Em Produção', data_inicio: todayIso },
        ]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'opcpa-1', empresa_id: 'emp-cpa', status: 'Concluída', data_inicio: todayIso },
        { id: 'opcpa-2', empresa_id: 'emp-cpa', status: 'Em Produção', data_inicio: todayIso },
        { id: 'opcpa-3', empresa_id: 'emp-cpa', status: 'Atrasada', data_inicio: todayIso },
      ]));
      return;
    }
    if (u.pathname === '/mock/ApontamentoProducao') {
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rel-prod-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.deepEqual(result, {
      cpa1: '3',
      emp3z: '1',
      cpa2: '3',
      err500: 'Indisponível',
      err403: 'Sem acesso',
      cappedUi: {
        total: 'Indisponível',
        banner: true,
        graficoIndisponivel: true,
        csvMensalDisabled: true,
        csvProdDisabled: true,
      },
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
