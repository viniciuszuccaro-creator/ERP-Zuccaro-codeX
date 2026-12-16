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

async function loadFluxoHelpers() {
  const res = await esbuild.build({
    stdin: {
      contents: `export { computeFluxoCaixaProjetado, parseFluxoDueDateLocal, FLUXO_ENTITY_LIST_CAP } from './src/components/relatorios/FluxoCaixaProjetado.jsx';`,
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
        build.onResolve({ filter: /(?:\/components\/(?:ui|lib)\/|base44Client$|useContextoVisual$|usePermissions$|UserContext$)/ }, () => ({ path: 'ui', namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Badge = noop, Alert = noop, AlertDescription = noop, ExportMenu = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const AreaChart = noop, Area = noop, XAxis = noop, YAxis = noop, CartesianGrid = noop, Tooltip = noop, Legend = noop, ResponsiveContainer = noop, ReferenceLine = noop;
            export const AlertTriangle = noop, TrendingDown = noop, TrendingUp = noop, Download = noop, Calendar = noop;
            export const useQuery = () => ({ data: [] });
            export const useContextoVisual = () => ({});
            export const usePermissions = () => ({ hasPermission: () => true });
            export const useUser = () => ({ user: null });
            export const base44 = { entities: {} };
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

test('FluxoCaixaProjetado: trata 1º dia do mês sem deslocamento UTC, calcula centavos e detecta amostraLimitada >= 500', async () => {
  const { computeFluxoCaixaProjetado, parseFluxoDueDateLocal, FLUXO_ENTITY_LIST_CAP } = await loadFluxoHelpers();
  assert.equal(FLUXO_ENTITY_LIST_CAP, 500);

  const d1 = parseFluxoDueDateLocal('2026-12-01');
  assert.equal(d1.getFullYear(), 2026);
  assert.equal(d1.getMonth(), 11);
  assert.equal(d1.getDate(), 1);

  const ref = new Date(2026, 11, 15, 10, 0, 0);
  const res = computeFluxoCaixaProjetado({
    contasReceber: [
      { id: 'r1', status: 'Recebido', valor_recebido: 5000.50 },
      { id: 'r2', status: 'Pendente', data_vencimento: '2026-12-01', valor: 1200.25 },
    ],
    contasPagar: [
      { id: 'p1', status: 'Pago', valor_pago: 1000.10 },
      { id: 'p2', status: 'Pendente', data_vencimento: '2026-12-01T00:00:00Z', valor: 200.05 },
    ],
    mesesProjecao: 2,
    referenceDate: ref,
  });

  assert.equal(res.amostraLimitada, false);
  assert.ok(Math.abs(res.saldoAtual - 4000.40) < 0.001);
  assert.equal(res.projecao[0].mesCompleto, '2026-12');
  assert.ok(Math.abs(res.projecao[0].receitaPrevista - 1200.25) < 0.001);
  assert.ok(Math.abs(res.projecao[0].despesaPrevista - 200.05) < 0.001);
  assert.ok(Math.abs(res.projecao[0].saldoAcumulado - 5000.60) < 0.001);

  const capped = Array.from({ length: 500 }, (_, i) => ({
    id: `cap-${i + 1}`, status: 'Pendente', data_vencimento: '2026-12-15', valor: 10,
  }));
  assert.equal(
    computeFluxoCaixaProjetado({ contasReceber: capped, contasPagar: [], referenceDate: ref }).amostraLimitada,
    true,
  );
});

test('FluxoCaixaProjetado (revisão #837): centavos exatos (0,30 - 0,10 - 0,20 = 0 sem déficit) e piorCenario pelo menor saldo acumulado', async () => {
  const { computeFluxoCaixaProjetado } = await loadFluxoHelpers();
  const ref = new Date(2026, 11, 15, 10, 0, 0);

  // Caso 1: R$ 0,30 recebido - (R$ 0,10 + R$ 0,20) pagos -> saldo 0 exato, zero meses críticos
  const zeroExact = computeFluxoCaixaProjetado({
    contasReceber: [{ id: 'r-030', status: 'Recebido', valor_recebido: 0.30 }],
    contasPagar: [
      { id: 'p-010', status: 'Pago', valor_pago: 0.10 },
      { id: 'p-020', status: 'Pago', valor_pago: 0.20 },
    ],
    mesesProjecao: 6,
    referenceDate: ref,
  });
  assert.equal(zeroExact.saldoAtual, 0);
  assert.equal(zeroExact.mesesDeficit.length, 0);
  assert.equal(zeroExact.piorCenario, null);

  // Caso 2: -R$ 100 em dezembro e -R$ 1.000 em janeiro -> piorCenario aponta janeiro (menor saldo acumulado)
  const deficitOrder = computeFluxoCaixaProjetado({
    contasReceber: [],
    contasPagar: [
      { id: 'd-dec', status: 'Pendente', data_vencimento: '2026-12-20', valor: 100 },
      { id: 'd-jan', status: 'Pendente', data_vencimento: '2027-01-20', valor: 900 },
    ],
    mesesProjecao: 2,
    referenceDate: ref,
  });
  assert.equal(deficitOrder.mesesDeficit.length, 2);
  assert.equal(deficitOrder.mesesDeficit[0].saldoAcumulado, -100);
  assert.equal(deficitOrder.mesesDeficit[1].saldoAcumulado, -1000);
  assert.equal(deficitOrder.piorCenario?.mesCompleto, '2027-01');
  assert.equal(deficitOrder.piorCenario?.saldoAcumulado, -1000);
});

test('Chrome real: FluxoCaixaProjetado isola troca CPA -> 3Z -> CPA, trava amostra 500 e exibe estados 500/403', async () => {
  const chromeBin = resolveChrome();
  assert.ok(chromeBin, 'Chrome/Chromium deve estar disponível');

  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import FluxoCaixaProjetado from './src/components/relatorios/FluxoCaixaProjetado.jsx';

        const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        function Harness() {
          const [emp, setEmp] = useState('CPA');
          window.__setEmp = setEmp;
          window.__currentEmp = emp;
          return React.createElement(FluxoCaixaProjetado, { windowMode: true });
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
      name: 'chrome-fluxo-stubs',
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
                estaNoGrupo: false,
                createInContext: async () => ({}),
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
            export const AreaChart = box, Area = box, XAxis = box, YAxis = box, CartesianGrid = box, Tooltip = box, Legend = box, ResponsiveContainer = box, ReferenceLine = box;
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
            saldoAtual: document.querySelector('[data-testid="kpi-fluxo-saldo-atual"]')?.textContent || '',
            saldoProj: document.querySelector('[data-testid="kpi-fluxo-saldo-projetado"]')?.textContent || '',
            banner: Boolean(document.querySelector('[data-testid="fluxo-caixa-amostra-limitada"]')),
            graficoIndisp: Boolean(document.querySelector('[data-testid="fluxo-caixa-grafico-indisponivel"]')),
            exportDisabled: Boolean(document.querySelector('[data-testid="export-menu-btn"]')?.disabled),
          });
          try {
            window.__currentEmp = 'CPA';
            for (let i = 0; i < 80 && !readKpi().saldoAtual.includes('4.000'); i++) await tick();
            const cpa = readKpi();

            window.__currentEmp = '3Z';
            window.__setEmp('3Z');
            for (let i = 0; i < 80 && !readKpi().saldoAtual.includes('800'); i++) await tick();
            const em3z = readKpi();

            window.__currentEmp = 'CPA';
            window.__setEmp('CPA');
            for (let i = 0; i < 80 && !readKpi().saldoAtual.includes('4.000'); i++) await tick();
            const cpaVolta = readKpi();

            window.__currentEmp = 'emp-capped';
            window.__setEmp('emp-capped');
            for (let i = 0; i < 80 && !readKpi().banner; i++) await tick();
            const capped = readKpi();

            window.__currentEmp = 'emp-500';
            window.__setEmp('emp-500');
            for (let i = 0; i < 80 && (readKpi().saldoAtual !== 'Indisponível' || readKpi().banner); i++) await tick();
            const err500 = readKpi();

            window.__currentEmp = 'emp-403';
            window.__setEmp('emp-403');
            for (let i = 0; i < 80 && readKpi().saldoAtual !== 'Sem acesso'; i++) await tick();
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
        res.end(JSON.stringify([{ id: 'r-3z', status: 'Recebido', valor_recebido: 1000 }]));
        return;
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ id: 'r-cpa', status: 'Recebido', valor_recebido: 4200 }]));
      return;
    }
    if (u.pathname === '/mock/ContaPagar') {
      const emp = u.searchParams.get('emp');
      if (emp === 'emp-500') { res.writeHead(500); res.end(JSON.stringify({ message: 'Erro' })); return; }
      if (emp === 'emp-403') { res.writeHead(403); res.end(JSON.stringify({ message: 'Negado' })); return; }
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([{ id: 'p-1', status: 'Pago', valor_pago: 200 }]));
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'fluxo-cx-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.cpa.saldoAtual, 'R$ 4.000,00');
    assert.equal(result.cpa.exportDisabled, false);
    assert.equal(result.em3z.saldoAtual, 'R$ 800,00');
    assert.equal(result.cpaVolta.saldoAtual, 'R$ 4.000,00');
    assert.deepEqual(result.capped, {
      saldoAtual: 'Indisponível',
      saldoProj: 'Indisponível',
      banner: true,
      graficoIndisp: true,
      exportDisabled: true,
    });
    assert.equal(result.err500.saldoAtual, 'Indisponível');
    assert.equal(result.err500.banner, false);
    assert.equal(result.err500.exportDisabled, true);
    assert.equal(result.err403.saldoAtual, 'Sem acesso');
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
