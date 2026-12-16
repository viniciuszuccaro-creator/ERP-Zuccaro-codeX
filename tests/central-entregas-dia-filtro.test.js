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

test('PedidosEntregaTab: converte meia-noite UTC para São Paulo, preserva data sem hora e vincula duas entregas do mesmo pedido nas duas ordens', async () => {
  const res = await esbuild.build({
    stdin: {
      contents: `export { extractPedidoEntregaDataCivil, resolveEntregaDoDia, resolveEntregasCandidatas, filterPedidosEntregaPorDia } from './src/components/comercial/PedidosEntregaTab.jsx';`,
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
        build.onResolve({ filter: /^(recharts|lucide-react|sonner)$/ }, (args) => ({ path: args.path, namespace: 'stub' }));
        build.onResolve({ filter: /(?:\/components\/(?:ui|logistica)\/|^\.\.\/logistica\/|useWindow$|useContextoVisual$|usePermissions$|UserContext$)/ }, () => ({ path: 'ui', namespace: 'stub' }));
        build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          contents: `
            const noop = () => null;
            export const Card = noop, CardContent = noop, CardHeader = noop, CardTitle = noop;
            export const Button = noop, Badge = noop, Input = noop;
            export const Tabs = noop, TabsContent = noop, TabsList = noop, TabsTrigger = noop;
            export const Table = noop, TableBody = noop, TableCell = noop, TableHead = noop, TableHeader = noop, TableRow = noop;
            export const Select = noop, SelectContent = noop, SelectItem = noop, SelectTrigger = noop, SelectValue = noop;
            export const Dialog = noop, DialogContent = noop, DialogHeader = noop, DialogTitle = noop;
            export const Truck = noop, MapPin = noop, CheckCircle2 = noop, Clock = noop, Package = noop, Search = noop, Eye = noop, Image = noop, Download = noop, AlertCircle = noop, AlertTriangle = noop, Navigation = noop, Bell = noop, BarChart3 = noop, Route = noop, Zap = noop, MessageCircle = noop, Camera = noop, FileText = noop;
            export const toast = { success: noop, error: noop };
            export const useWindow = () => ({ openWindow: noop });
            export const usePermissoesLogistica = () => ({});
            export const useContextoVisual = () => ({});
            export const useUser = () => ({ user: null });
            export default noop;
          `,
          loader: 'js',
          resolveDir: ROOT,
        }));
      },
    }],
  });
  const mod = await import(`data:text/javascript;base64,${Buffer.from(res.outputFiles[0].text, 'utf8').toString('base64')}`);
  const { extractPedidoEntregaDataCivil, resolveEntregaDoDia, resolveEntregasCandidatas, filterPedidosEntregaPorDia } = mod;

  // Meia-noite UTC 2026-12-16T00:00:00Z -> 2026-12-15 em America/Sao_Paulo (-03:00)
  assert.equal(
    extractPedidoEntregaDataCivil({ id: 'p1' }, { data_entrega_solicitada: '2026-12-16T00:00:00Z' }),
    '2026-12-15',
  );
  // Data sem hora 2026-12-16 -> preservada como 2026-12-16
  assert.equal(
    extractPedidoEntregaDataCivil({ id: 'p1', data_entrega_solicitada: '2026-12-16' }, null),
    '2026-12-16',
  );

  // Duas entregas do mesmo pedido: uma em 15/12 e outra em 16/12, testadas nas duas ordens
  const pedido = { id: 'p-multi', empresa_id: 'emp-1', tipo_frete: 'CIF', status: 'Aprovado', data_prevista_entrega: '2026-12-20' };
  const entHoje = { id: 'e-15', pedido_id: 'p-multi', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' };
  const entAmanha = { id: 'e-16', pedido_id: 'p-multi', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-16' };

  for (const ordem of [[entHoje, entAmanha], [entAmanha, entHoje]]) {
    const filtrados15 = filterPedidosEntregaPorDia({
      pedidos: [pedido],
      entregas: ordem,
      empresaId: 'emp-1',
      dataSolicitada: '2026-12-15',
    });
    assert.equal(filtrados15.length, 1);
    assert.equal(resolveEntregaDoDia(pedido, ordem, '2026-12-15', 'emp-1')?.id, 'e-15');
    assert.equal(resolveEntregaDoDia(pedido, ordem, '2026-12-16', 'emp-1')?.id, 'e-16');
    // Filtro limpo ('') com 2 entregas -> ambíguo, exige escolha explícita (null)
    assert.equal(resolveEntregaDoDia(pedido, ordem, '', 'emp-1'), null);
    assert.equal(resolveEntregasCandidatas(pedido, ordem, '', 'emp-1').length, 2);
  }

  // Duas entregas do mesmo pedido na MESMA data (15/12) nas duas ordens -> null
  const ent15a = { id: 'e-15-a', pedido_id: 'p-same', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' };
  const ent15b = { id: 'e-15-b', pedido_id: 'p-same', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' };
  const pedidoSame = { id: 'p-same', empresa_id: 'emp-1', tipo_frete: 'CIF', status: 'Aprovado' };
  assert.deepEqual(resolveEntregasCandidatas(pedidoSame, [
    { ...ent15a, empresa_id: 'emp-2' },
    { ...ent15a, empresa_id: undefined },
    { ...ent15a, data_entrega_solicitada: null, data_prevista: '2026-12-15' },
  ], '2026-12-15', 'emp-1'), []);
  for (const ordem of [[ent15a, ent15b], [ent15b, ent15a]]) {
    assert.equal(resolveEntregaDoDia(pedidoSame, ordem, '2026-12-15', 'emp-1'), null);
    assert.equal(resolveEntregasCandidatas(pedidoSame, ordem, '2026-12-15', 'emp-1').length, 2);
  }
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
                updateInContext: async (entity, id, data) => {
                  window.__updates = window.__updates || [];
                  window.__updates.push({ entity, id, data });
                  return { id, ...data };
                },
                createInContext: async (entity, data) => {
                  window.__audits = window.__audits || [];
                  window.__audits.push({ entity, data });
                  return { id: 'aud-1', ...data };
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
          window.confirm = () => true;
          try {
            for (let i = 0; i < 80 && !rootText().includes('PED-HOJE'); i++) await tick();
            const initial = {
              dateInput: document.querySelector('[data-testid="pedidos-entrega-data-filtro"]')?.value || '',
              hasHoje: rootText().includes('PED-HOJE'),
              hasDivergente15Utc: rootText().includes('PED-DIVERGENTE'),
              hasMulti: rootText().includes('PED-MULTI'),
              hasAmanhaEnt: rootText().includes('PED-AMANHA-ENT'),
              hasOntem: rootText().includes('PED-ONTEM'),
              hasAmanha: rootText().includes('PED-AMANHA'),
              hasOutraEmp: rootText().includes('PED-OUTRA-EMP'),
            };

            // Abre detalhes de PED-MULTI (que possui [e-16, e-15]) e dispara Iniciar Separação/Expedição
            const multiRow = Array.from(document.querySelectorAll('tr')).find((tr) => tr.textContent?.includes('PED-MULTI'));
            const verBtn = Array.from(multiRow?.querySelectorAll('button') || []).find((b) => b.textContent?.includes('Ver'));
            verBtn?.click();
            for (let i = 0; i < 60 && !Array.from(document.querySelectorAll('button')).some((b) => b.textContent?.includes('Iniciar Separação')); i++) await tick();
            const sepBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Iniciar Separação'));
            sepBtn?.click();
            for (let i = 0; i < 60 && !(window.__audits || []).some((a) => a.data?.acao === 'PedidoEntrega.alterar_status'); i++) await tick();

            const multiAction = {
              updatedEntregaId: (window.__updates || []).find((u) => u.entity === 'Entrega')?.id || null,
              auditEntregaId: (window.__audits || []).find((a) => a.data?.acao === 'PedidoEntrega.alterar_status')?.data?.detalhes?.entrega_id || null,
            };

            document.querySelector('[data-action="pedidos-entrega-limpar-data"]')?.click();
            for (let i = 0; i < 60 && !rootText().includes('PED-ONTEM'); i++) await tick();
            const afterClear = {
              dateInput: document.querySelector('[data-testid="pedidos-entrega-data-filtro"]')?.value || '',
              hasHoje: rootText().includes('PED-HOJE'),
              hasDivergente15Utc: rootText().includes('PED-DIVERGENTE'),
              hasMulti: rootText().includes('PED-MULTI'),
              hasAmanhaEnt: rootText().includes('PED-AMANHA-ENT'),
              hasOntem: rootText().includes('PED-ONTEM'),
              hasAmanha: rootText().includes('PED-AMANHA'),
              hasOutraEmp: rootText().includes('PED-OUTRA-EMP'),
            };

            await fetch('/result', { method: 'POST', body: JSON.stringify({ initial, multiAction, afterClear }) });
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
        { id: 'p-multi', numero_pedido: 'PED-MULTI', empresa_id: 'emp-1', cliente_nome: 'Cli Multi', tipo_frete: 'CIF', status: 'Aprovado', data_prevista_entrega: '2026-12-20', valor_total: 275, endereco_entrega_principal: { cidade: 'SP' } },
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
        { id: 'e-16', pedido_id: 'p-multi', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-16' },
        { id: 'e-15', pedido_id: 'p-multi', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' },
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
      hasMulti: true,
      hasAmanhaEnt: false,
      hasOntem: false,
      hasAmanha: false,
      hasOutraEmp: false,
    });
    assert.deepEqual(result.multiAction, {
      updatedEntregaId: 'e-15',
      auditEntregaId: 'e-15',
    });
    assert.deepEqual(result.afterClear, {
      dateInput: '',
      hasHoje: true,
      hasDivergente15Utc: true,
      hasMulti: true,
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

test('Chrome real: duas entregas do mesmo pedido na mesma data exigem escolha explícita nas duas ordens (sem gravação sem escolha)', async () => {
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
        const root = createRoot(document.getElementById('root'));
        window.__setEmpresa = (empresaId, empresaDaSessao = empresaId) => {
          window.__empresaDaSessao = empresaDaSessao;
          root.render(
          React.createElement(
            QueryClientProvider,
            { client: qc },
            React.createElement(PedidosEntregaTab, {
              windowMode: true,
              groupId: 'grp-1',
              empresaId,
              dataSolicitada: '2026-12-15',
            }),
          ),
        );
        };
        window.__setEmpresa('emp-1');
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
      name: 'chrome-same-date-stubs',
      setup(build) {
        build.onResolve({ filter: /^@\/api\/base44Client$/ }, () => ({ path: 'http-mode', namespace: 's' }));
        build.onResolve({ filter: /^@\/api\/httpApiClient$/ }, () => ({ path: 'http-api', namespace: 's' }));
        build.onLoad({ filter: /^http-mode$/, namespace: 's' }, () => ({ contents: 'export const isHttpExpedicaoMode = true; export const base44 = {}; export const invokeErpIa = async () => null;' }));
        build.onLoad({ filter: /^http-api$/, namespace: 's' }, () => ({
          contents: `export const httpApiClient = { expedicao: { registrar: async (id, body) => {
            (window.__registros ??= []).push({ id, body });
            return { entrega: { id } };
          } } };`,
        }));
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
                empresaAtual: { id: window.__empresaDaSessao, group_id: 'grp-1', nome_fantasia: 'CPA Teste' },
                grupoAtual: { id: 'grp-1', nome: 'Grupo Teste' },
                filterInContext: async (entity) => {
                  const res = await fetch('/mock/' + entity);
                  return res.json();
                },
                updateInContext: async (entity, id, data) => {
                  window.__updates = window.__updates || [];
                  window.__updates.push({ entity, id, data });
                  return { id, ...data };
                },
                createInContext: async (entity, data) => {
                  window.__audits = window.__audits || [];
                  window.__audits.push({ entity, data });
                  return { id: 'aud-1', ...data };
                },
                withContextData: (d) => d,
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
          contents: `export function usePermissoesLogistica() {
            return { canView: true, canCreate: true, canEdit: true, canExpedir: true, canEntregar: true, canRegisterProof: true, canStockMove: true };
          }`,
          loader: 'js',
        }));
        build.onLoad({ filter: /^logstub$/, namespace: 's' }, () => ({
          contents: `import React from 'react'; const C = () => null; export default C; export const TimelineEntregaVisual = C;`,
          loader: 'js',
        }));
      },
    }],
  });

  const code = bundle.outputFiles[0].text;
  const entA = { id: 'e-15-a', pedido_id: 'p-same', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' };
  const entB = { id: 'e-15-b', pedido_id: 'p-same', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' };

  for (const [ordem, capped] of [[[entA, entB], false], [[entB, entA], false], [[entA, entB], true], [[entB, entA], true]]) {
    let result = null;
    const server = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname === '/') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html><body><div id="root"></div><script>${code}</script><script>
          (async () => {
            const tick = () => new Promise(r => setTimeout(r, 30));
            const rootText = () => document.getElementById('root')?.textContent || '';
            window.confirm = () => true;
            try {
              for (let i = 0; i < 80 && !rootText().includes('PED-SAME'); i++) await tick();
              const row = Array.from(document.querySelectorAll('tr')).find((tr) => tr.textContent?.includes('PED-SAME'));
              const verBtn = Array.from(row?.querySelectorAll('button') || []).find((b) => b.textContent?.includes('Ver'));
              verBtn?.click();
              if (${capped}) {
                for (let i = 0; i < 60 && !Array.from(document.querySelectorAll('button')).some(b => b.textContent?.includes('Iniciar Separação')); i++) await tick();
                const action = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Iniciar Separação'));
                if (!action) throw Error('Ação de separação ausente');
                action.click();
                for (let i = 0; i < 10; i++) await tick();
                await fetch('/result', { method: 'POST', body: JSON.stringify({ writes: (window.__updates || []).length }) });
                return;
              }
              for (let i = 0; i < 60 && !document.querySelector('[data-testid="entrega-candidata-selector"]'); i++) await tick();

              const hasSelector = Boolean(document.querySelector('[data-testid="entrega-candidata-selector"]'));
              const sepBtn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes('Iniciar Separação'));
              sepBtn?.click();
              for (let i = 0; i < 60 && !(window.__audits || []).some((a) => a.data?.acao === 'PedidoEntrega.alvo_ambiguo'); i++) await tick();

              const updatesBeforeChoice = (window.__updates || []).length;
              const blockedAudit = (window.__audits || []).some((a) => a.data?.acao === 'PedidoEntrega.alvo_ambiguo' && a.data?.sucesso === false);

              // Agora seleciona explicitamente e-15-b e confirma
              document.querySelector('[data-testid="selecionar-entrega-e-15-b"]')?.click();
              await tick();
              sepBtn?.click();
              for (let i = 0; i < 60 && !(window.__audits || []).some((a) => a.data?.acao === 'PedidoEntrega.alterar_status'); i++) await tick();

              const updatesAfterChoice = (window.__updates || []).map((u) => ({ entity: u.entity, id: u.id }));
              verBtn?.click();
              for (let i = 0; i < 60 && !document.querySelector('[data-testid="selecionar-entrega-e-15-b"]'); i++) await tick();
              const selectedBeforeSwitch = document.querySelector('[data-testid="selecionar-entrega-e-15-b"]');
              selectedBeforeSwitch?.click();
              window.__setEmpresa('emp-1', 'emp-2');
              for (let i = 0; i < 60 && document.querySelector('[data-testid="entrega-candidata-selector"]'); i++) await tick();
              const selectionCleared = !document.querySelector('[data-testid="entrega-candidata-selector"]');
              const orderHidden = !rootText().includes('PED-SAME');
              const updatesAfterSwitch = (window.__updates || []).length;
              window.__setEmpresa('emp-1');
              for (let i = 0; i < 60 && !rootText().includes('PED-TRANSITO'); i++) await tick();
              Array.from(document.querySelectorAll("[role=tab]")).find(tab => tab.textContent?.includes("Visão Geral"))?.click();
              await tick();
              const transitRow = Array.from(document.querySelectorAll('tr')).find(tr => tr.textContent?.includes('PED-TRANSITO'));
              Array.from(transitRow?.querySelectorAll('button') || []).find(b => /Ver|Detalhes/.test(b.textContent || ''))?.click();
              const getRegisterButton = () => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Registrar entrega na Expedição'));
              for (let i = 0; i < 60 && !getRegisterButton(); i++) await tick();
              if (!getRegisterButton()) throw Error("Botão ausente: " + rootText().slice(0,900) + " | " + document.querySelector("[role=dialog]")?.textContent?.slice(0,500));
              window.confirm = () => false;
              getRegisterButton()?.click();
              await tick();
              const registrationsOnCancel = (window.__registros || []).length;
              window.confirm = () => true;
              getRegisterButton()?.click();
              for (let i = 0; i < 60 && !window.__registros?.length; i++) await tick();
              const stockWrites = (window.__audits || []).filter(row => row.entity === 'MovimentacaoEstoque').length;
              const registrations = window.__registros || [];
              const extraUpdates = (window.__updates || []).length - updatesAfterSwitch;
              window.__setEmpresa('emp-1', null);
              for (let i = 0; i < 60 && rootText().includes('PED-TRANSITO'); i++) await tick();
              const staleCompanyHiddenInGroup = !rootText().includes('PED-TRANSITO') && !rootText().includes('PED-SAME');
              await fetch('/result', { method: 'POST', body: JSON.stringify({ hasSelector, updatesBeforeChoice, blockedAudit, updatesAfterChoice, selectedBeforeSwitch: Boolean(selectedBeforeSwitch), selectionCleared, orderHidden, updatesAfterSwitch, registrationsOnCancel, stockWrites, registrations, extraUpdates, staleCompanyHiddenInGroup }) });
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
          { id: 'p-same', numero_pedido: 'PED-SAME', empresa_id: 'emp-1', cliente_nome: 'Cli Same', tipo_frete: 'CIF', status: 'Aprovado', data_entrega_solicitada: '2026-12-15', valor_total: 500, endereco_entrega_principal: { cidade: 'SP' } },
          { id: 'p-transito', numero_pedido: 'PED-TRANSITO', empresa_id: 'emp-1', tipo_frete: 'CIF', status: 'Em Trânsito', valor_total: 200, endereco_entrega_principal: { cidade: 'SP' }, itens_revenda: [{ produto_id: 'estoque-1', quantidade: 1 }] },
        ]));
        return;
      }
      if (u.pathname === '/mock/Entrega') {
        res.writeHead(200, { 'content-type': 'application/json' });
        if (capped) {
          const other = Array.from({ length: 199 }, (_, i) => ({ id: 'e-other-' + i, pedido_id: 'outro', empresa_id: 'emp-1' }));
          // The HTTP reader returns the first 200 rows of a list with 201 deliveries.
          res.end(JSON.stringify([ordem[0], ...other, ordem[1]].slice(0, 200)));
          return;
        }
        res.end(JSON.stringify([...ordem, { id: 'e-transito', pedido_id: 'p-transito', empresa_id: 'emp-1', data_entrega_solicitada: '2026-12-15' }]));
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
    const userDir = await mkdtemp(path.join(tmpdir(), 'entregas-same-'));
    const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
    try {
      for (let i = 0; i < 160 && !result; i++) await new Promise((r) => setTimeout(r, 50));
      assert.ok(result, 'Resultado do Chrome deve chegar');
      assert.equal(result.error, undefined, result.error);
      if (capped) {
        assert.equal(result.writes, 0);
        continue;
      }
      assert.equal(result.hasSelector, true);
      assert.equal(result.updatesBeforeChoice, 0);
      assert.equal(result.blockedAudit, true);
      assert.equal(result.selectedBeforeSwitch, true);
      assert.equal(result.selectionCleared, true);
      assert.equal(result.orderHidden, true);
      assert.equal(result.updatesAfterSwitch, 2);
      assert.equal(result.registrationsOnCancel, 0);
      assert.equal(result.stockWrites, 0);
      assert.equal(result.extraUpdates, 0);
      assert.equal(result.staleCompanyHiddenInGroup, true);
      assert.deepEqual(result.registrations, [{ id: 'e-transito', body: { confirmed: true, modo: 'total' } }]);
      assert.deepEqual(result.updatesAfterChoice, [
        { entity: 'Entrega', id: 'e-15-b' },
        { entity: 'Pedido', id: 'p-same' },
      ]);
    } finally {
      const exited = new Promise((r) => proc.once('exit', r));
      proc.kill();
      await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
      server.closeAllConnections?.();
      server.close();
      await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    }
  }
});
