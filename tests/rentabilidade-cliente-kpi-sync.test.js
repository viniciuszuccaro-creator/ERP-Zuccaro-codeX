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

async function loadRentCliHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeRentabilidadeCliente, parseRentCliDateLocal, RENT_CLI_ENTITY_LIST_CAP } from './src/components/relatorios/RentabilidadeCliente.jsx';`,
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
        build.onResolve({ filter: /(?:\/components\/(?:ui|lib)\/|useContextoVisual$|usePermissions$|UserContext$)/ }, (args) => {
          if (args.path.includes('dashboardKpiPolicy')) return null;
          return { path: 'ui', namespace: 'stub' };
        });
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Badge = noop, Alert = noop, AlertDescription = noop, ExportMenu = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop;
            export const Users = noop, Star = noop, Award = noop, AlertCircle = noop;
            export const useQuery = () => ({ data: [] });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: null });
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

test('RentabilidadeCliente: usa data civil local, alinha inadimplência com Dashboard, preserva centavos e detecta amostraLimitada >= 500', async () => {
  const { computeRentabilidadeCliente, parseRentCliDateLocal, RENT_CLI_ENTITY_LIST_CAP } = await loadRentCliHelpers();
  assert.equal(RENT_CLI_ENTITY_LIST_CAP, 500);

  const d1 = parseRentCliDateLocal('2026-12-01');
  assert.equal(d1.getFullYear(), 2026);
  assert.equal(d1.getMonth(), 11);
  assert.equal(d1.getDate(), 1);

  const ref = new Date(2026, 11, 15, 10, 0, 0);
  const res = computeRentabilidadeCliente({
    clientes: [{ id: 'cli-1', nome: 'Cli A', classificacao_abc: 'A' }],
    pedidos: [
      { id: 'p1', empresa_id: 'emp-1', cliente_id: 'cli-1', cliente_nome: 'Cli A', status: 'Aprovado', data_pedido: '2026-12-05', valor_total: 1000.50, custo_total: 400.20 },
      { id: 'p2', empresa_id: 'emp-1', cliente_id: 'cli-1', cliente_nome: 'Cli A', status: 'Cancelado', data_pedido: '2026-12-06', valor_total: 9999, custo_total: 100 },
      { id: 'p3', empresa_id: 'emp-2', cliente_id: 'cli-2', cliente_nome: 'Cli B', status: 'Aprovado', data_pedido: '2026-12-06', valor_total: 3000, custo_total: 100 },
    ],
    contasReceber: [
      { id: 'r1', empresa_id: 'emp-1', cliente_id: 'cli-1', status: 'Pendente', data_vencimento: '2026-12-10' },
      { id: 'r2', empresa_id: 'emp-1', cliente_id: 'cli-1', status: 'Recebido', data_vencimento: '2026-10-01' },
    ],
    empresaId: 'emp-1',
    periodo: 12,
    referenceDate: ref,
  });

  assert.equal(res.amostraLimitada, false);
  assert.equal(res.dados.length, 1);
  assert.ok(Math.abs(res.totalFaturamento - 1000.50) < 0.001);
  assert.ok(Math.abs(res.totalMargem - 600.30) < 0.001);
  assert.equal(res.dados[0].status_pagamento, 'Alerta');

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`, empresa_id: 'emp-1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 10,
  }));
  assert.equal(
    computeRentabilidadeCliente({ clientes: [], pedidos: capped, contasReceber: [], empresaId: 'emp-1', referenceDate: ref }).amostraLimitada,
    true,
  );
});

test('RentabilidadeCliente (revisão #840): atrasos de 40 e 2 dias nas duas ordens preservam Crítico e descontam média 21 no score', async () => {
  const { computeRentabilidadeCliente } = await loadRentCliHelpers();
  const ref = new Date(2026, 11, 15, 10, 0, 0);
  const clientes = [{ id: 'cli-1', nome: 'Cliente Atraso', empresa_id: 'emp-1', classificacao_abc: 'A' }];
  const pedidos = [
    { id: 'ped-1', empresa_id: 'emp-1', cliente_id: 'cli-1', cliente_nome: 'Cliente Atraso', status: 'Aprovado', data_pedido: '2026-12-01', valor_total: 1000, custo_total: 400 },
  ];
  const atraso40 = { id: 'cr-40', empresa_id: 'emp-1', cliente_id: 'cli-1', status: 'Pendente', data_vencimento: '2026-11-05', valor: 500 }; // 40 dias antes de 15/12
  const atraso2 = { id: 'cr-2', empresa_id: 'emp-1', cliente_id: 'cli-1', status: 'Pendente', data_vencimento: '2026-12-13', valor: 200 };  // 2 dias antes de 15/12

  const ordem1 = computeRentabilidadeCliente({
    clientes,
    pedidos,
    contasReceber: [atraso40, atraso2],
    empresaId: 'emp-1',
    referenceDate: ref,
  });
  const ordem2 = computeRentabilidadeCliente({
    clientes,
    pedidos,
    contasReceber: [atraso2, atraso40],
    empresaId: 'emp-1',
    referenceDate: ref,
  });

  // Base score sem atraso: (1 * 5) + (60 * 0.5) + (0 / 20) = 35; descontando média 21 -> 14
  for (const res of [ordem1, ordem2]) {
    assert.equal(res.dados.length, 1);
    assert.equal(res.dados[0].status_pagamento, 'Crítico');
    assert.equal(res.dados[0].dias_atraso_medio, 21);
    assert.equal(res.dados[0].score_relacionamento, 14);
  }
});

test('RentabilidadeCliente (missão): ticket médio geral = faturamento / pedidos (R$ 200) e atraso idêntico com ms e µs', async () => {
  const { computeRentabilidadeCliente } = await loadRentCliHelpers();
  const ref = new Date(2026, 11, 15, 10, 0, 0);
  const clientes = [
    { id: 'cli-a', nome: 'Cliente A', empresa_id: 'emp-1', classificacao_abc: 'A' },
    { id: 'cli-b', nome: 'Cliente B', empresa_id: 'emp-1', classificacao_abc: 'B' },
  ];
  const pedidos = [
    { id: 'p1', empresa_id: 'emp-1', cliente_id: 'cli-a', cliente_nome: 'Cliente A', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 100, custo_total: 50 },
    { id: 'p2', empresa_id: 'emp-1', cliente_id: 'cli-a', cliente_nome: 'Cliente A', status: 'Aprovado', data_pedido: '2026-12-11', valor_total: 100, custo_total: 50 },
    { id: 'p3', empresa_id: 'emp-1', cliente_id: 'cli-b', cliente_nome: 'Cliente B', status: 'Aprovado', data_pedido: '2026-12-12', valor_total: 400, custo_total: 200 },
  ];

  const comMs = computeRentabilidadeCliente({
    clientes,
    pedidos,
    contasReceber: [
      { id: 'cr-a-ms', empresa_id: 'emp-1', cliente_id: 'cli-a', status: 'Pendente', data_vencimento: '2026-11-05T00:00:00.000Z', valor: 100 },
      { id: 'cr-b-ms', empresa_id: 'emp-1', cliente_id: 'cli-b', status: 'Pendente', data_vencimento: '2026-12-13T15:00:00.123Z', valor: 100 },
    ],
    empresaId: 'emp-1',
    referenceDate: ref,
  });

  const comUs = computeRentabilidadeCliente({
    clientes,
    pedidos,
    contasReceber: [
      { id: 'cr-a-us', empresa_id: 'emp-1', cliente_id: 'cli-a', status: 'Pendente', data_vencimento: '2026-11-05T00:00:00.000000Z', valor: 100 },
      { id: 'cr-b-us', empresa_id: 'emp-1', cliente_id: 'cli-b', status: 'Pendente', data_vencimento: '2026-12-13T15:00:00.123000Z', valor: 100 },
    ],
    empresaId: 'emp-1',
    referenceDate: ref,
  });

  assert.equal(comMs.totalFaturamento, 600);
  assert.equal(comMs.ticketMedioGeral, 200);
  assert.equal(comUs.ticketMedioGeral, 200);
  assert.equal(comMs.dados.find(c => c.cliente_id === 'cli-a')?.status_pagamento, 'Crítico');
  assert.equal(comUs.dados.find(c => c.cliente_id === 'cli-a')?.status_pagamento, 'Crítico');
  assert.equal(comMs.dados.find(c => c.cliente_id === 'cli-b')?.status_pagamento, 'Alerta');
  assert.equal(comUs.dados.find(c => c.cliente_id === 'cli-b')?.status_pagamento, 'Alerta');
  assert.equal(
    comMs.dados.find(c => c.cliente_id === 'cli-a')?.dias_atraso_medio,
    comUs.dados.find(c => c.cliente_id === 'cli-a')?.dias_atraso_medio,
  );
  assert.equal(
    comMs.dados.find(c => c.cliente_id === 'cli-b')?.dias_atraso_medio,
    comUs.dados.find(c => c.cliente_id === 'cli-b')?.dias_atraso_medio,
  );
});

test('Chrome real: RentabilidadeCliente isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RentabilidadeCliente from './src/components/relatorios/RentabilidadeCliente.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(RentabilidadeCliente, { empresaId: emp });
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
      name: 'chrome-rent-cli-stubs',
      setup(build) {
        build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 's' }));
        build.onResolve({ filter: /\/components\/ui\/ExportMenu$/ }, () => ({ path: 'exp', namespace: 's' }));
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
        build.onLoad({ filter: /^exp$/, namespace: 's' }, () => ({
          contents: `import React from 'react'; export default function ExportMenu({ disabled }) { return React.createElement('button', { 'data-testid': 'export-menu-btn', disabled: Boolean(disabled) }, 'Exportar'); }`,
          loader: 'js',
          resolveDir: ROOT,
        }));
        build.onLoad({ filter: /^recharts$/, namespace: 's' }, () => ({
          contents: `
            const box = ({ children }) => children || null;
            export const BarChart = box, Bar = box, PieChart = box, Pie = box, Cell = box;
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
            total: document.querySelector('[data-testid="kpi-rent-cli-total"]')?.textContent || '',
            faturamento: document.querySelector('[data-testid="kpi-rent-cli-faturamento"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="rentabilidade-cliente-amostra-limitada"]')),
            graficoIndisp: Boolean(document.querySelector('[data-testid="rentabilidade-cliente-grafico-indisponivel"]')),
            exportDisabled: Boolean(document.querySelector('[data-testid="export-menu-btn"]')?.disabled),
          });
          try {
            window.__currentEmp = 'CPA';
            for (let i = 0; i < 80 && !readKpi().faturamento.includes('2.500'); i++) await tick();
            const cpa = readKpi();

            window.__currentEmp = '3Z';
            window.__setEmp('3Z');
            for (let i = 0; i < 80 && !readKpi().faturamento.includes('800'); i++) await tick();
            const em3z = readKpi();

            window.__currentEmp = 'CPA';
            window.__setEmp('CPA');
            for (let i = 0; i < 80 && !readKpi().faturamento.includes('2.500'); i++) await tick();
            const cpaVolta = readKpi();

            window.__currentEmp = 'emp-capped';
            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !readKpi().banner; i++) await tick();
            const capped = readKpi();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && (readKpi().faturamento !== 'Indisponível' || readKpi().banner); i++) await tick();
            const err500 = readKpi();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpi().faturamento !== 'Sem acesso'; i++) await tick();
            const err403 = readKpi();

            await fetch('/result', { method: 'POST', body: JSON.stringify({ cpa, em3z, cpaVolta, capped, err500, err403 }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/Cliente') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ id: 'cli-1', nome: 'Cliente A', classificacao_abc: 'A' }]));
      return;
    }
    if (u.pathname === '/mock/ContaReceber') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([]));
      return;
    }
    if (u.pathname === '/mock/Pedido') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      if (emp === 'emp-capped') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify(Array.from({ length: 500 }, (_, i) => ({
          id: `p-${i + 1}`, empresa_id: 'emp-capped', cliente_id: 'cli-1', cliente_nome: 'Cliente A', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 10,
        }))));
        return;
      }
      if (emp === '3Z') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify([
          { id: 'p-3z', empresa_id: '3Z', cliente_id: 'cli-1', cliente_nome: 'Cliente A', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 800, custo_total: 300 },
        ]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'p-cpa', empresa_id: 'CPA', cliente_id: 'cli-1', cliente_nome: 'Cliente A', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 2500, custo_total: 900 },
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rent-cli-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.cpa.faturamento, 'R$ 2.500,00');
    assert.equal(result.cpa.total, '1');
    assert.equal(result.cpa.exportDisabled, false);
    assert.equal(result.em3z.faturamento, 'R$ 800,00');
    assert.equal(result.cpaVolta.faturamento, 'R$ 2.500,00');
    assert.deepEqual(result.capped, {
      total: 'Indisponível',
      faturamento: 'Indisponível',
      banner: true,
      graficoIndisp: true,
      exportDisabled: true,
    });
    assert.equal(result.err500.faturamento, 'Indisponível');
    assert.equal(result.err500.banner, false);
    assert.equal(result.err500.exportDisabled, true);
    assert.equal(result.err403.faturamento, 'Sem acesso');
    assert.equal(result.err403.exportDisabled, true);
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
