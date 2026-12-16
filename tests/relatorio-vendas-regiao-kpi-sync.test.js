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

async function loadRegiaoHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeVendasPorRegiao, parseRegiaoOrderDateLocal, REGIAO_ENTITY_LIST_CAP } from './src/components/relatorios/RelatorioVendasPorRegiao.jsx';`,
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
        build.onResolve({ filter: /(?:\/components\/(?:ui|lib)\/|useContextoVisual$|usePermissions$|UserContext$|base44Client$)/ }, () => ({ path: 'ui', namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Badge = noop, Button = noop, Alert = noop, AlertDescription = noop, Label = noop;
            export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop;
            export const BarChart = noop, Bar = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, PieChart = noop, Pie = noop, Cell = noop;
            export const MapPin = noop, TrendingUp = noop, DollarSign = noop, Users = noop, Package = noop, Award = noop, FileDown = noop;
            export const useQuery = () => ({ data: [] });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: null });
            export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };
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

test('RelatorioVendasPorRegiao: usa data civil local, exclui Cancelado, preserva centavos e detecta amostraLimitada >= 500', async () => {
  const { computeVendasPorRegiao, parseRegiaoOrderDateLocal, REGIAO_ENTITY_LIST_CAP } = await loadRegiaoHelpers();
  assert.equal(REGIAO_ENTITY_LIST_CAP, 500);

  const d1 = parseRegiaoOrderDateLocal('2026-12-01');
  assert.equal(d1.getFullYear(), 2026);
  assert.equal(d1.getMonth(), 11);
  assert.equal(d1.getDate(), 1);

  const ref = new Date(2026, 11, 15, 10, 0, 0);
  const res = computeVendasPorRegiao({
    regioes: [{ id: 'reg-1', nome_regiao: 'Sul', tipo_regiao: 'Zona', comercial: { meta_vendas_mensal: 2000 } }],
    clientes: [{ id: 'cli-1', regiao_atendimento_id: 'reg-1' }],
    pedidos: [
      { id: 'p1', cliente_id: 'cli-1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 1200.55 },
      { id: 'p2', cliente_id: 'cli-1', status: 'Cancelado', data_pedido: '2026-12-10', valor_total: 9999 },
    ],
    periodoSelecionado: '30',
    referenceDate: ref,
  });

  assert.equal(res.amostraLimitada, false);
  assert.equal(res.totaisGerais.totalPedidos, 1);
  assert.ok(Math.abs(res.totaisGerais.totalVendas - 1200.55) < 0.001);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`, status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 10,
  }));
  assert.equal(
    computeVendasPorRegiao({ regioes: [], pedidos: capped, clientes: [], referenceDate: ref }).amostraLimitada,
    true,
  );
});

test('RelatorioVendasPorRegiao (revisão #841): Últimos 7 dias em 16/12/2026 limita aos 7 dias civis de 10 a 16/12 (7 pedidos, R$ 70) e exclui 09/12 e 17/12', async () => {
  const { computeVendasPorRegiao } = await loadRegiaoHelpers();
  const ref = new Date(2026, 11, 16, 15, 0, 0);
  const dias = ['09', '10', '11', '12', '13', '14', '15', '16', '17'];
  const pedidos = dias.map((dia) => ({
    id: `ped-${dia}`,
    cliente_id: 'cli-1',
    status: 'Aprovado',
    data_pedido: `2026-12-${dia}`,
    valor_total: 10,
  }));

  const res7d = computeVendasPorRegiao({
    regioes: [{ id: 'reg-1', nome_regiao: 'Sul', tipo_regiao: 'Zona', comercial: { meta_vendas_mensal: 500 } }],
    clientes: [{ id: 'cli-1', regiao_atendimento_id: 'reg-1' }],
    pedidos,
    periodoSelecionado: '7',
    referenceDate: ref,
  });

  assert.equal(res7d.totaisGerais.totalPedidos, 7);
  assert.equal(res7d.totaisGerais.totalVendas, 70);
  assert.equal(res7d.dadosPorRegiao[0].quantidadePedidos, 7);
  assert.equal(res7d.dadosPorRegiao[0].valorTotal, 70);
});

test('Chrome real: RelatorioVendasPorRegiao isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import RelatorioVendasPorRegiao from './src/components/relatorios/RelatorioVendasPorRegiao.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(RelatorioVendasPorRegiao, { key: 'root' });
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
      name: 'chrome-regiao-stubs',
      setup(build) {
        build.onResolve({ filter: /\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/usePermissions$/ }, () => ({ path: 'perm', namespace: 's' }));
        build.onResolve({ filter: /\/components\/lib\/UserContext$/ }, () => ({ path: 'usr', namespace: 's' }));
        build.onResolve({ filter: /\/api\/base44Client$/ }, () => ({ path: 'b44', namespace: 's' }));
        build.onResolve({ filter: /^recharts$/ }, () => ({ path: 'recharts', namespace: 's' }));
        build.onLoad({ filter: /^b44$/, namespace: 's' }, () => ({
          contents: `export const base44 = { entities: { AuditLog: { create: async () => ({}) } } };`,
          loader: 'js',
        }));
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
        build.onLoad({ filter: /^recharts$/, namespace: 's' }, () => ({
          contents: `
            const box = ({ children }) => children || null;
            export const BarChart = box, Bar = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box, PieChart = box, Pie = box, Cell = box;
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
      res.end(`<!doctype html><html><body><div id="root"></div><script>
        (() => {
          const RealDate = Date;
          const FIXED_MS = RealDate.UTC(2026, 11, 16, 15, 0, 0);
          class FixedDate extends RealDate {
            constructor(...args) {
              super(...(args.length === 0 ? [FIXED_MS] : args));
            }
            static now() { return FIXED_MS; }
          }
          window.Date = FixedDate;
        })();
      </script><script>${code}</script><script>
        (async () => {
          const tick = () => new Promise(r => setTimeout(r, 30));
          const readKpi = () => ({
            vendas: document.querySelector('[data-testid="kpi-regiao-vendas"]')?.textContent || '',
            pedidos: document.querySelector('[data-testid="kpi-regiao-pedidos"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="relatorio-regiao-amostra-limitada"]')),
            graficoIndisp: Boolean(document.querySelector('[data-testid="relatorio-regiao-grafico-indisponivel"]')),
            csvDisabled: Boolean(document.querySelector('[data-action="RelatorioVendasPorRegiao.exportarCSV"]')?.disabled),
          });
          try {
            window.__currentEmp = 'CPA';
            for (let i = 0; i < 80 && !readKpi().vendas.includes('3.200'); i++) await tick();
            const cpa = readKpi();

            window.__currentEmp = '3Z';
            window.__setEmp('3Z');
            for (let i = 0; i < 80 && !readKpi().vendas.includes('900'); i++) await tick();
            const em3z = readKpi();

            window.__currentEmp = 'CPA';
            window.__setEmp('CPA');
            for (let i = 0; i < 80 && !readKpi().vendas.includes('3.200'); i++) await tick();
            const cpaVolta = readKpi();

            window.__currentEmp = 'emp-capped';
            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !readKpi().banner; i++) await tick();
            const capped = readKpi();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && (readKpi().vendas !== 'Indisponível' || readKpi().banner); i++) await tick();
            const err500 = readKpi();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpi().vendas !== 'Sem acesso'; i++) await tick();
            const err403 = readKpi();

            await fetch('/result', { method: 'POST', body: JSON.stringify({ cpa, em3z, cpaVolta, capped, err500, err403 }) });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/mock/RegiaoAtendimento') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ id: 'reg-1', nome_regiao: 'Sul', tipo_regiao: 'Zona' }]));
      return;
    }
    if (u.pathname === '/mock/Cliente') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ id: 'cli-1', regiao_atendimento_id: 'reg-1' }]));
      return;
    }
    if (u.pathname === '/mock/Colaborador') {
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
          id: `p-${i + 1}`, cliente_id: 'cli-1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 10,
        }))));
        return;
      }
      if (emp === '3Z') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify([
          { id: 'p-3z', cliente_id: 'cli-1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 900 },
        ]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([
        { id: 'p-cpa', cliente_id: 'cli-1', status: 'Aprovado', data_pedido: '2026-12-10', valor_total: 3200 },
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'rel-reg-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.cpa.vendas, 'R$ 3.200,00');
    assert.equal(result.cpa.pedidos, '1');
    assert.equal(result.cpa.csvDisabled, false);
    assert.equal(result.em3z.vendas, 'R$ 900,00');
    assert.equal(result.cpaVolta.vendas, 'R$ 3.200,00');
    assert.deepEqual(result.capped, {
      vendas: 'Indisponível',
      pedidos: 'Indisponível',
      banner: true,
      graficoIndisp: true,
      csvDisabled: true,
    });
    assert.equal(result.err500.vendas, 'Indisponível');
    assert.equal(result.err500.banner, false);
    assert.equal(result.err500.csvDisabled, true);
    assert.equal(result.err403.vendas, 'Sem acesso');
    assert.equal(result.err403.csvDisabled, true);
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
