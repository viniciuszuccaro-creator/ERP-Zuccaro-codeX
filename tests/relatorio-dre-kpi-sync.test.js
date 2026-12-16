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

async function loadRelatorioDreHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeDreReportKpis, resolveDreCivilMonth, DRE_ENTITY_LIST_CAP } from './src/components/relatorios/RelatorioDRE.jsx';`,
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
            export const Button = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, ComposedChart = noop;
            export const XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, ReferenceLine = noop;
            export const Download = noop, TrendingUp = noop, TrendingDown = noop, DollarSign = noop, Percent = noop, AlertCircle = noop;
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

test('RelatorioDRE: converte mês civil SP, exclui Cancelado, preserva centavos e detecta amostraLimitada >= 500', async () => {
  const { computeDreReportKpis, resolveDreCivilMonth, DRE_ENTITY_LIST_CAP } = await loadRelatorioDreHelpers();
  assert.equal(DRE_ENTITY_LIST_CAP, 500);

  assert.equal(resolveDreCivilMonth({ created_at: '2026-12-01T00:00:00Z' }, 'data_pedido'), '2026-11');
  assert.equal(resolveDreCivilMonth({ data_pedido: '2026-12-01' }, 'data_pedido'), '2026-12');

  const pedidos = [
    {
      id: 'p1',
      status: 'Aprovado',
      data_pedido: '2026-12-05',
      valor_total: 1000.50,
      itens_revenda: [{ custo_unitario: 200.10, quantidade: 2 }],
    },
    {
      id: 'p2',
      status: 'Faturado',
      created_at: '2026-12-01T00:00:00Z',
      valor_total: 500.25,
      itens_corte_dobra: [{ custo_medio: 100.00, quantidade: 1 }],
    },
    { id: 'p3', status: 'Cancelado', data_pedido: '2026-12-06', valor_total: 9999 },
  ];
  const pagar = [
    { id: 'd1', status: 'Pendente', data_vencimento: '2026-12-08', valor: 300.05, categoria: 'Frete' },
    { id: 'd2', status: 'Cancelado', data_vencimento: '2026-12-08', valor: 8888 },
  ];

  const kpis = computeDreReportKpis({
    pedidos,
    pagar,
    filtros: { data_inicio: '2026-11-01', data_fim: '2026-12-31' },
  });
  assert.equal(kpis.amostraLimitada, false);
  assert.ok(Math.abs(kpis.receitaBruta - 1500.75) < 0.001);
  assert.ok(Math.abs(kpis.cmv - 500.20) < 0.001);
  assert.ok(Math.abs(kpis.lucroBruto - 1000.55) < 0.001);
  assert.ok(Math.abs(kpis.despesasOperacionais - 300.05) < 0.001);
  assert.ok(Math.abs(kpis.ebitda - 700.50) < 0.001);
  assert.equal(kpis.dreMensal.map((r) => r.mes).join(','), '2026-11,2026-12');

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`,
    status: 'Aprovado',
    data_pedido: '2026-12-05',
    valor_total: 10,
  }));
  assert.equal(
    computeDreReportKpis({ pedidos: capped, pagar: [], filtros: { data_inicio: '2026-12-01', data_fim: '2026-12-31' } }).amostraLimitada,
    true,
  );
});

test('Chrome real: RelatorioDRE isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioDRE from './src/components/relatorios/RelatorioDRE.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(RelatorioDRE, { key: 'root' });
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
      name: 'chrome-dre-stubs',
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
            receita: document.querySelector('[data-testid="kpi-dre-receita"]')?.textContent || '',
            ebitda: document.querySelector('[data-testid="kpi-dre-ebitda"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="relatorio-dre-amostra-limitada"]')),
            graficoIndisp: Boolean(document.querySelector('[data-testid="relatorio-dre-grafico-indisponivel"]')),
            csvResumoDisabled: Boolean(document.querySelector('[data-action="RelatorioDRE.exportarResumo"]')?.disabled),
            csvMensalDisabled: Boolean(document.querySelector('[data-action="RelatorioDRE.exportarMensal"]')?.disabled),
            csvDespDisabled: Boolean(document.querySelector('[data-action="RelatorioDRE.exportarDespesas"]')?.disabled),
          });
          try {
            window.__currentEmp = 'CPA';
            for (let i = 0; i < 80 && !readKpi().receita.includes('2.000'); i++) await tick();
            const cpa = readKpi();

            window.__currentEmp = '3Z';
            window.__setEmp('3Z');
            for (let i = 0; i < 80 && !readKpi().receita.includes('600'); i++) await tick();
            const em3z = readKpi();

            window.__currentEmp = 'CPA';
            window.__setEmp('CPA');
            for (let i = 0; i < 80 && !readKpi().receita.includes('2.000'); i++) await tick();
            const cpaVolta = readKpi();

            window.__currentEmp = 'emp-capped';
            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !readKpi().banner; i++) await tick();
            const capped = readKpi();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && (readKpi().receita !== 'Indisponível' || readKpi().banner); i++) await tick();
            const err500 = readKpi();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpi().receita !== 'Sem acesso'; i++) await tick();
            const err403 = readKpi();

            await fetch('/result', { method: 'POST', body: JSON.stringify({ cpa, em3z, cpaVolta, capped, err500, err403 }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/Pedido') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      if (emp === 'emp-capped') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({
          id: `p-${i + 1}`, status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 10,
        }))));
        return;
      }
      if (emp === '3Z') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify([
          { id: 'p-3z', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 600 },
        ]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'p-cpa', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 2000 },
      ]));
      return;
    }
    if (u.pathname === '/mock/ContaPagar') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'd-1', status: 'Pendente', data_vencimento: '2026-12-10', valor: 200 },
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rel-dre-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.cpa.receita, 'R$ 2.000,00');
    assert.equal(result.cpa.ebitda, 'R$ 1.800,00');
    assert.equal(result.cpa.csvResumoDisabled, false);
    assert.equal(result.em3z.receita, 'R$ 600,00');
    assert.equal(result.cpaVolta.receita, 'R$ 2.000,00');
    assert.deepEqual(result.capped, {
      receita: 'Indisponível',
      ebitda: 'Indisponível',
      banner: true,
      graficoIndisp: true,
      csvResumoDisabled: true,
      csvMensalDisabled: true,
      csvDespDisabled: true,
    });
    assert.equal(result.err500.receita, 'Indisponível');
    assert.equal(result.err500.banner, false);
    assert.equal(result.err500.csvResumoDisabled, true);
    assert.equal(result.err403.receita, 'Sem acesso');
    assert.equal(result.err403.csvResumoDisabled, true);
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
