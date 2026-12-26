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

async function loadRelatorioVendasHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeVendasReportKpis, resolvePedidoCivilMonth, VENDAS_ENTITY_LIST_CAP } from './src/components/relatorios/RelatorioVendas.jsx';`,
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
        build.onResolve({ filter: /(?:\/components\/(?:ui|relatorios\/FiltrosPeriodoEmpresa|relatorios\/exportUtils|dashboard\/dashboardPedidoResumoClient)|useContextoVisual$|usePermissions$|UserContext$|base44Client$|erpHttpSession$)/ }, () => ({ path: 'ui', namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Badge = noop, Alert = noop, AlertDescription = noop;
            export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop;
            export const BarChart = noop, Bar = noop, LineChart = noop, Line = noop, PieChart = noop, Pie = noop, Cell = noop, AreaChart = noop, Area = noop;
            export const XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop;
            export const Download = noop, TrendingUp = noop, ShoppingCart = noop, Users = noop, DollarSign = noop, AlertCircle = noop;
            export const useQuery = () => ({ data: [] });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: null });
            export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };
            export const isHttpBackendMode = false;
            export const HTTP_CONTEXT_CHANGED = 'http-context-changed';
            export const readErpHttpSession = () => null;
            export const buildErpSessionFingerprint = () => 'none';
            export const fetchOfficialPedidoResumo = async () => null;
            export const isErpSessionAlignedWithDashboardContext = () => false;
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

test('RelatorioVendas: converte meia-noite UTC para mês civil em São Paulo, exclui Cancelado e detecta amostraLimitada >= 500', async () => {
  const { computeVendasReportKpis, resolvePedidoCivilMonth, VENDAS_ENTITY_LIST_CAP } = await loadRelatorioVendasHelpers();
  assert.equal(VENDAS_ENTITY_LIST_CAP, 500);

  // Meia-noite UTC 2026-12-01T00:00:00Z -> 2026-11-30 em America/Sao_Paulo (mês 2026-11)
  assert.equal(resolvePedidoCivilMonth({ created_at: '2026-12-01T00:00:00Z' }), '2026-11');
  // Data civil sem hora 2026-12-01 -> mês 2026-12
  assert.equal(resolvePedidoCivilMonth({ data_pedido: '2026-12-01' }), '2026-12');

  const pedidos = [
    { id: 'p1', cliente_id: 'c1', cliente_nome: 'Cli A', status: 'Aprovado', data_pedido: '2026-12-05', valor_total: 1000.40 },
    { id: 'p2', cliente_id: 'c1', cliente_nome: 'Cli A', status: 'Faturado', created_at: '2026-12-01T00:00:00Z', valor_total: 500.60 },
    { id: 'p3', cliente_id: 'c2', cliente_nome: 'Cli B', status: 'Cancelado', data_pedido: '2026-12-10', valor_total: 9999.00 },
  ];

  const kpis = computeVendasReportKpis({
    pedidos,
    filtros: { data_inicio: '2026-11-01', data_fim: '2026-12-31' },
  });
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.qtdPedidos, 2);
  assert.equal(kpis.clientesUnicos, 1);
  assert.ok(Math.abs(kpis.totalFaturado - 1501.00) < 0.001);
  assert.deepEqual(kpis.vendasMensais, [
    { mes: '2026-11', valor: 500.60 },
    { mes: '2026-12', valor: 1000.40 },
  ]);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`,
    cliente_id: 'c1',
    status: 'Aprovado',
    data_pedido: '2026-12-10',
    valor_total: 10,
  }));
  assert.equal(
    computeVendasReportKpis({ pedidos: capped, filtros: { data_inicio: '2026-12-01', data_fim: '2026-12-31' } }).amostraLimitada,
    true,
  );
});

test('RelatorioVendas (revisão #834): gráfico por status aplica filtros e homônimos com IDs distintos permanecem separados no Top 10', async () => {
  const { computeVendasReportKpis } = await loadRelatorioVendasHelpers();

  const pedidos = [
    { id: 'dec-1', cliente_id: 'cli-hom-1', cliente_nome: 'João Silva', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 300.00 },
    { id: 'nov-1', cliente_id: 'cli-hom-2', cliente_nome: 'João Silva', status: 'Faturado', data_pedido: '2026-11-15', valor_total: 450.00 },
  ];

  // Caso 1: filtrar apenas dezembro -> 1 no cartão e 1 no gráfico por status
  const soDezembro = computeVendasReportKpis({
    pedidos,
    filtros: { data_inicio: '2026-12-01', data_fim: '2026-12-31' },
  });
  assert.equal(soDezembro.qtdPedidos, 1);
  assert.deepEqual(soDezembro.vendasPorStatus, [{ name: 'Aprovado', value: 1 }]);

  // Caso 2: ambos os meses -> dois homônimos de IDs distintos permanecem separados no Top 10 (e CSV)
  const ambosMeses = computeVendasReportKpis({
    pedidos,
    filtros: { data_inicio: '2026-11-01', data_fim: '2026-12-31' },
  });
  assert.equal(ambosMeses.qtdPedidos, 2);
  assert.equal(ambosMeses.clientesUnicos, 2);
  assert.deepEqual(ambosMeses.top10Clientes, [
    { cliente_id: 'cli-hom-2', cliente: 'João Silva', valor: 450.00 },
    { cliente_id: 'cli-hom-1', cliente: 'João Silva', valor: 300.00 },
  ]);
});

test('Chrome real: RelatorioVendas isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioVendas from './src/components/relatorios/RelatorioVendas.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(RelatorioVendas, { key: 'root' });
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
      name: 'chrome-vendas-stubs',
      setup(build) {
        build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 's' }));
        build.onResolve({ filter: /\/components\/relatorios\/FiltrosPeriodoEmpresa$/ }, () => ({ path: 'filtros', namespace: 's' }));
        build.onResolve({ filter: /\/components\/relatorios\/exportUtils$/ }, () => ({ path: 'exp', namespace: 's' }));
        build.onResolve({ filter: /\/api\/base44Client$/ }, () => ({ path: 'b44', namespace: 's' }));
        build.onResolve({ filter: /^recharts$/ }, () => ({ path: 'recharts', namespace: 's' }));
        build.onLoad({ filter: /^b44$/, namespace: 's' }, () => ({
          contents: `export const isHttpBackendMode = false; export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^ctx$/, namespace: 's' }, () => ({
          contents: `
            export function useContextoVisual() {
              const emp = window.__currentEmp || 'CPA';
              return {
                empresaAtual: { id: emp, group_id: 'grp-1' },
                grupoAtual: { id: 'grp-1' },
                filterInContext: async () => {
                  const res = await fetch('/mock/Pedido?emp=' + emp);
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
            export const BarChart = box, Bar = box, LineChart = box, Line = box, PieChart = box, Pie = box, Cell = box, AreaChart = box, Area = box;
            export const XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box;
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
            valor: document.querySelector('[data-testid="kpi-vendas-valor"]')?.textContent || '',
            qtd: document.querySelector('[data-testid="kpi-vendas-qtd"]')?.textContent || '',
            clientes: document.querySelector('[data-testid="kpi-vendas-clientes"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="relatorio-vendas-amostra-limitada"]')),
            graficoIndisp: Boolean(document.querySelector('[data-testid="relatorio-vendas-grafico-indisponivel"]')),
            csvMensalDisabled: Boolean(document.querySelector('[data-action="RelatorioVendas.exportarMensal"]')?.disabled),
            csvCliDisabled: Boolean(document.querySelector('[data-action="RelatorioVendas.exportarClientes"]')?.disabled),
          });
          try {
            window.__currentEmp = 'CPA';
            for (let i = 0; i < 80 && !readKpi().valor.includes('1.200'); i++) await tick();
            const cpa = readKpi();

            window.__currentEmp = '3Z';
            window.__setEmp('3Z');
            for (let i = 0; i < 80 && !readKpi().valor.includes('450'); i++) await tick();
            const em3z = readKpi();

            window.__currentEmp = 'CPA';
            window.__setEmp('CPA');
            for (let i = 0; i < 80 && !readKpi().valor.includes('1.200'); i++) await tick();
            const cpaVolta = readKpi();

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
          id: `p-${i + 1}`, cliente_id: 'c1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 10,
        }))));
        return;
      }
      if (emp === '3Z') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify([
          { id: 'p-3z', cliente_id: 'c2', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 450 },
        ]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'p-cpa', cliente_id: 'c1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 1200 },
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rel-ven-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.cpa.valor, 'R$ 1.200,00');
    assert.equal(result.cpa.qtd, '1');
    assert.equal(result.cpa.clientes, '1');
    assert.equal(result.cpa.csvMensalDisabled, false);
    assert.equal(result.em3z.valor, 'R$ 450,00');
    assert.equal(result.cpaVolta.valor, 'R$ 1.200,00');
    assert.deepEqual(result.capped, {
      valor: 'Indisponível',
      qtd: 'Indisponível',
      clientes: 'Indisponível',
      banner: true,
      graficoIndisp: true,
      csvMensalDisabled: true,
      csvCliDisabled: true,
    });
    assert.equal(result.err500.valor, 'Indisponível');
    assert.equal(result.err500.banner, false);
    assert.equal(result.err500.csvMensalDisabled, true);
    assert.equal(result.err403.valor, 'Sem acesso');
    assert.equal(result.err403.csvMensalDisabled, true);
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
