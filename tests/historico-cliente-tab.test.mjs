import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { build } from 'esbuild';

const ROOT = process.cwd();

test('HistoricoClienteTab: helpers de vencimento, entregas e paginação completa', async () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/comercial/HistoricoClienteTab.jsx'), 'utf8');
  assert.match(src, /export function isContaReceberVencida/);
  assert.match(src, /export function normalizeEntregaStatusLabel/);
  assert.match(src, /export async function loadAllPedidosHistoricoHttp/);
  assert.match(src, /export async function loadEntregasClienteHttp/);
});

test('Chrome real: HistoricoClienteTab agrega pedidos além da 1ª página e carrega entregas oficiais (realizada, em trânsito, frustrada)', { timeout: 30000 }, async () => {
  const chromeBin = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  assert.ok(chromeBin, 'Chrome necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: ROOT,
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import HistoricoClienteTab, { isContaReceberVencida, normalizeEntregaStatusLabel } from './src/components/comercial/HistoricoClienteTab.jsx';
        const qc = new QueryClient();
        window.__unitChecks = {
          vencidaAtrasado: isContaReceberVencida({ status: 'Atrasado', data_vencimento: '2026-12-20' }, '2026-12-15'),
          vencidaPendente: isContaReceberVencida({ status: 'Pendente', data_vencimento: '2026-12-01' }, '2026-12-15'),
          recebida: isContaReceberVencida({ status: 'Recebido', data_vencimento: '2026-12-01' }, '2026-12-15'),
          futura: isContaReceberVencida({ status: 'Pendente', data_vencimento: '2026-12-20' }, '2026-12-15'),
          stEnt: normalizeEntregaStatusLabel('ENTREGUE'),
          stTr: normalizeEntregaStatusLabel('EM_TRANSITO'),
          stFr: normalizeEntregaStatusLabel('ENTREGA_FRUSTRADA'),
        };
        createRoot(document.getElementById('root')).render(
          <QueryClientProvider client={qc}>
            <HistoricoClienteTab formData={{ cliente_id: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-1' }} />
          </QueryClientProvider>
        );
      `,
    },
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
    logLevel: 'silent',
    plugins: [{
      name: 'stubs',
      setup(b) {
        b.onResolve({ filter: /UserContext/ }, () => ({ path: 'usr', namespace: 'stub' }));
        b.onLoad({ filter: /^usr$/, namespace: 'stub' }, () => ({ contents: 'export const useUser=()=>({user:{id:"act-1",role:"admin"},isLoading:false});', loader: 'js' }));
        b.onResolve({ filter: /usePermissions/ }, () => ({ path: 'perm', namespace: 'stub' }));
        b.onLoad({ filter: /^perm$/, namespace: 'stub' }, () => ({ contents: 'export default function usePermissions(){return {hasPermission:()=>true,user:{id:"act-1",role:"admin"},isAdmin:()=>true};}', loader: 'js' }));
        b.onResolve({ filter: /useContextoVisual/ }, () => ({ path: 'ctx', namespace: 'stub' }));
        b.onLoad({ filter: /^ctx$/, namespace: 'stub' }, () => ({
          contents: 'export function useContextoVisual(){return {empresaAtual:{id:"emp-1",group_id:"grp-1"},grupoAtual:{id:"grp-1"},contexto:"empresa",filterInContext:()=>[]};}',
          loader: 'js',
        }));
        b.onResolve({ filter: /base44Client/ }, () => ({ path: 'b44', namespace: 'stub' }));
        b.onLoad({ filter: /^b44$/, namespace: 'stub' }, () => ({ contents: 'export const base44={entities:{}};', loader: 'js' }));
        b.onResolve({ filter: /runtimeBackend/ }, () => ({ path: 'rb', namespace: 'stub' }));
        b.onLoad({ filter: /^rb$/, namespace: 'stub' }, () => ({ contents: 'export const HTTP_PILOT_ENTITIES=new Set();export const resolveErpBackendMode=()=>"http";export const resolveErpApiBaseUrl=()=>window.location.origin;export const getErpHttpApiUrl=()=>window.location.origin;', loader: 'js' }));
        b.onResolve({ filter: /erpHttpSession/ }, () => ({ path: 'sess', namespace: 'stub' }));
        b.onLoad({ filter: /^sess$/, namespace: 'stub' }, () => ({
          contents: 'export const HTTP_CONTEXT_CHANGED="erp-http-context-changed";export const readErpHttpSession=()=>({token:"tok-1234567890",actorId:"act-1",groupId:"grp-1",empresaId:"emp-1"});',
          loader: 'js',
        }));
      },
    }],
  });

  const makePedido = (i, prodId, prodDesc) => ({
    id: `ped-${i}`,
    numero: `PED-${i}`,
    cliente_id: 'cli-1',
    status: 'FINALIZADO',
    total: 100,
    data_pedido: '2026-12-10',
    itens: [{ produto_id: prodId, descricao: prodDesc, quantidade: 1, total: 100 }],
  });
  const page1 = Array.from({ length: 50 }, (_, i) => makePedido(i + 1, 'prod-1', 'Vergalhão CA50 Página 1'));
  const page2 = Array.from({ length: 10 }, (_, i) => makePedido(51 + i, 'prod-2', 'Tela Soldada Página 2'));

  let result = null;
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf8' });
      res.end(`<!doctype html><html><body><div id="root"></div><script>
        window.onerror = (m) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(m) }) });
      </script><script>${bundle.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>')}</script><script>
        (async () => {
          try {
            const tick = () => new Promise((r) => setTimeout(r, 40));
            for (let i = 0; i < 80 && !document.querySelector('[data-testid="historico-entregas-resumo"]'); i++) await tick();
            for (let i = 0; i < 40 && !document.getElementById('root')?.textContent?.includes('Tela Soldada Página 2'); i++) await tick();
            await tick();
            const text = document.getElementById('root')?.textContent || '';
            const resumoEntregas = document.querySelector('[data-testid="historico-entregas-resumo"]')?.textContent || '';
            await fetch('/result', {
              method: 'POST',
              body: JSON.stringify({
                unit: window.__unitChecks,
                resumoEntregas,
                hasTotal60: text.includes('60'),
                hasProd1: text.includes('Vergalhão CA50 Página 1'),
                hasProd2: text.includes('Tela Soldada Página 2'),
                hasTaxa33: text.includes('33%'),
                hasEntregue: text.includes('Entregue'),
                hasEmTransito: text.includes('Em Trânsito'),
                hasFrustrada: text.includes('Entrega Frustrada'),
              }),
            });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (u.pathname === '/api/v1/pedidos') {
      const offset = Number(u.searchParams.get('offset') || 0);
      const data = offset === 0 ? page1 : page2;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ data, meta: { limit: 50, offset, total: 60, hasMore: offset === 0 } }));
      return;
    }
    if (u.pathname === '/api/v1/entregas') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({
        data: [
          { id: 'e1', status: 'ENTREGUE', cidade: 'São Paulo', data_previsao: '2026-12-12' },
          { id: 'e2', status: 'EM_TRANSITO', cidade: 'Campinas', data_previsao: '2026-12-15' },
          { id: 'e3', status: 'ENTREGA_FRUSTRADA', cidade: 'Santos', data_previsao: '2026-12-11' },
        ],
        meta: { limit: 50, offset: 0, total: 3, hasMore: false },
      }));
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'hist-cli-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.deepEqual(result.unit, {
      vencidaAtrasado: true,
      vencidaPendente: true,
      recebida: false,
      futura: false,
      stEnt: 'Entregue',
      stTr: 'Em Trânsito',
      stFr: 'Entrega Frustrada',
    });
    assert.equal(result.hasTotal60, true);
    assert.equal(result.hasProd1, true);
    assert.equal(result.hasProd2, true, 'Produto da página 2 deve ser agregado no Top Produtos');
    assert.match(result.resumoEntregas, /1 realizadas · 1 em trânsito · 1 frustradas/);
    assert.equal(result.hasTaxa33, true, 'Taxa entrega oficial (1/3 = 33%) deve aparecer em HTTP');
    assert.equal(result.hasEntregue, true);
    assert.equal(result.hasEmTransito, true);
    assert.equal(result.hasFrustrada, true);
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
