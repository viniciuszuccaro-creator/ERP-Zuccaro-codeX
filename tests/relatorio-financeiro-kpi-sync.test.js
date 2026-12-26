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

async function loadComputeFinanceiroReportKpis() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeFinanceiroReportKpis, FINANCEIRO_ENTITY_LIST_CAP } from './src/components/relatorios/RelatorioFinanceiro.jsx';`,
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
        build.onResolve({ filter: /^(recharts|lucide-react|@tanstack\/react-query)$/ }, (args) => ({ path: args.path, namespace: 'stub' }));
        build.onResolve({ filter: /(?:\/components\/(?:ui|relatorios\/FiltrosPeriodoEmpresa|relatorios\/exportUtils)|useContextoVisual$|usePermissions$|UserContext$|base44Client$)/ }, () => ({ path: 'ui', namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Alert = noop, AlertDescription = noop;
            export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, ComposedChart = noop;
            export const XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, ReferenceLine = noop;
            export const Download = noop, TrendingUp = noop, TrendingDown = noop, DollarSign = noop, AlertCircle = noop;
            export const useQuery = () => ({ data: [] });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: null });
            export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };
            export const exportarCSV = noop;
            export default noop;
          `,
          loader: 'js',
          resolveDir: ROOT,
        }));
      },
    }],
  });
  return import(`data:text/javascript;base64,${Buffer.from(res.outputFiles[0].text, 'utf8').toString('base64')}`);
}

test('RelatorioFinanceiro: preserva centavos, conta títulos atrasados com relógio fixo e detecta amostraLimitada >= 500', async (t) => {
  const { computeFinanceiroReportKpis, FINANCEIRO_ENTITY_LIST_CAP } = await loadComputeFinanceiroReportKpis();
  assert.equal(FINANCEIRO_ENTITY_LIST_CAP, 500);
  const ref = new Date(2026, 11, 15, 10, 0, 0);
  t.mock.timers.enable({ apis: ['Date'], now: ref });

  const receber = [
    { id: 'r1', status: 'Atrasado', data_vencimento: '2026-12-10', valor: 1500.45 },
    { id: 'r2', status: 'Pendente', data_vencimento: '2026-12-14', valor: 499.55 },
    { id: 'r3', status: 'Pendente', data_vencimento: '2026-12-15', valor: 800.10 },
    { id: 'r4', status: 'Cancelado', data_vencimento: '2026-12-10', valor: 9999.00 },
  ];
  const pagar = [
    { id: 'p1', status: 'Pendente', data_vencimento: '2026-12-15', valor: 300.05 },
  ];

  const kpis = computeFinanceiroReportKpis({
    receber,
    pagar,
    filtros: { data_inicio: '2026-12-01', data_fim: '2026-12-31' },
    referenceDate: ref,
  });

  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.inadimplentes, 2);
  assert.ok(Math.abs(kpis.totalReceber - 12799.10) < 0.001);
  assert.ok(Math.abs(kpis.totalPagar - 300.05) < 0.001);
  assert.ok(Math.abs(kpis.saldo - 12499.05) < 0.001);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`,
    status: 'Pendente',
    data_vencimento: '2026-12-15',
    valor: 10,
  }));
  const kpisCapped = computeFinanceiroReportKpis({
    receber: capped,
    pagar: [],
    filtros: { data_inicio: '2026-12-01', data_fim: '2026-12-31' },
    referenceDate: ref,
  });
  assert.equal(kpisCapped.amostraLimitada, true);
});

test('Chrome real: RelatorioFinanceiro isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioFinanceiro from './src/components/relatorios/RelatorioFinanceiro.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(RelatorioFinanceiro, { key: 'root' });
        }
        createRoot(document.getElementById('root')).render(
          React.createElement(QueryClientProvider, { client: qc }, React.createElement(Harness))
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
      name: 'chrome-fin-stubs',
      setup(build) {
        build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 's' }));
        build.onResolve({ filter: /\/components\/relatorios\/FiltrosPeriodoEmpresa$/ }, () => ({ path: 'filtros', namespace: 's' }));
        build.onResolve({ filter: /\/components\/relatorios\/exportUtils$/ }, () => ({ path: 'exp', namespace: 's' }));
        build.onResolve({ filter: /^recharts$/ }, () => ({ path: 'recharts', namespace: 's' }));
        build.onLoad({ filter: /^ctx$/, namespace: 's' }, () => ({
          contents: `
            export function useContextoVisual() {
              const emp = window.__currentEmp || 'CPA';
              return {
                empresaAtual: { id: emp, group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                filterInContext: async (entity) => {
                  const res = await fetch('/mock/' + entity + '?emp=' + emp);
                  if (!res.ok) {
                    const err = new Error('HTTP ' + res.status);
                    err.status = res.status;
                    throw err;
                  }
                  return res.json();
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
          contents: `export function useUser() { return { user: { id: 'u1', full_name: 'Tester' } }; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^filtros$/, namespace: 's' }, () => ({
          contents: `export default function FiltrosPeriodoEmpresa() { return null; }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^exp$/, namespace: 's' }, () => ({
          contents: `export const exportarCSV = () => {};`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^recharts$/, namespace: 's' }, () => ({
          contents: `
            const box = ({ children }) => children || null;
            export const BarChart = box, Bar = box, LineChart = box, Line = box, ComposedChart = box;
            export const XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box, ReferenceLine = box;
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
            receber: document.querySelector('[data-testid="kpi-fin-receber"]')?.textContent || '',
            pagar: document.querySelector('[data-testid="kpi-fin-pagar"]')?.textContent || '',
            atrasados: document.querySelector('[data-testid="kpi-fin-atrasados"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="relatorio-financeiro-amostra-limitada"]')),
            graficoIndisp: Boolean(document.querySelector('[data-testid="relatorio-financeiro-grafico-indisponivel"]')),
            csvFluxoDisabled: Boolean(document.querySelector('[data-action="RelatorioFinanceiro.exportarFluxo"]')?.disabled),
            csvStatusDisabled: Boolean(document.querySelector('[data-action="RelatorioFinanceiro.exportarStatusReceber"]')?.disabled),
          });
          try {
            window.__currentEmp = 'CPA';
            for (let i = 0; i < 80 && !readKpi().receber.includes('1.500'); i++) await tick();
            const cpa = readKpi();

            window.__currentEmp = '3Z';
            window.__setEmp('3Z');
            for (let i = 0; i < 80 && !readKpi().receber.includes('300'); i++) await tick();
            const em3z = readKpi();

            window.__currentEmp = 'CPA';
            window.__setEmp('CPA');
            for (let i = 0; i < 80 && !readKpi().receber.includes('1.500'); i++) await tick();
            const cpaVolta = readKpi();

            window.__currentEmp = 'emp-capped';
            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !readKpi().banner; i++) await tick();
            const capped = readKpi();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && (readKpi().receber !== 'Indisponível' || readKpi().banner); i++) await tick();
            const err500 = readKpi();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpi().receber !== 'Sem acesso'; i++) await tick();
            const err403 = readKpi();

            await fetch('/result', { method: 'POST', body: JSON.stringify({ cpa, em3z, cpaVolta, capped, err500, err403 }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/ContaReceber') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      if (emp === 'emp-capped') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({
          id: `c-${i + 1}`, status: 'Pendente', data_vencimento: '2026-12-15', valor: 10,
        }))));
        return;
      }
      if (emp === '3Z') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify([
          { id: 'r-3z', status: 'Recebido', data_vencimento: '2026-12-15', valor: 300 },
        ]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'r-cpa', status: 'Atrasado', data_vencimento: '2026-12-10', valor: 1500 },
      ]));
      return;
    }
    if (u.pathname === '/mock/ContaPagar') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'p-1', status: 'Pendente', data_vencimento: '2026-12-15', valor: 200 },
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rel-fin-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.cpa.receber, 'R$ 1.500,00');
    assert.equal(result.cpa.atrasados, '1');
    assert.equal(result.cpa.csvFluxoDisabled, false);
    assert.equal(result.em3z.receber, 'R$ 300,00');
    assert.equal(result.em3z.atrasados, '0');
    assert.equal(result.cpaVolta.receber, 'R$ 1.500,00');
    assert.deepEqual(result.capped, {
      receber: 'Indisponível',
      pagar: 'Indisponível',
      atrasados: 'Indisponível',
      banner: true,
      graficoIndisp: true,
      csvFluxoDisabled: true,
      csvStatusDisabled: true,
    });
    assert.equal(result.err500.receber, 'Indisponível');
    assert.equal(result.err500.banner, false);
    assert.equal(result.err500.csvFluxoDisabled, true);
    assert.equal(result.err403.receber, 'Sem acesso');
    assert.equal(result.err403.csvFluxoDisabled, true);
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
