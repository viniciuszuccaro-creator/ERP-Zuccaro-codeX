import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';

const ROOT = process.cwd();

async function loadAcoesCopiloto() {
  const result = await build({
    entryPoints: [path.join(ROOT, 'src/components/comercial/CentralVendas360AcoesCopiloto.jsx')],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'transform',
    logLevel: 'silent',
    plugins: [{
      name: 'stubs',
      setup(b) {
        b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'ext' }));
        b.onLoad({ filter: /.*/, namespace: 'ext' }, () => ({ contents: 'module.exports = globalThis.__REACT__;', loader: 'js' }));
        b.onResolve({ filter: /^lucide-react$/ }, () => ({ path: 'icons', namespace: 'stub' }));
        b.onLoad({ filter: /^icons$/, namespace: 'stub' }, () => ({
          contents: 'const I = () => null; export { I as AlertCircle, I as Bot, I as ChevronRight, I as ExternalLink, I as LayoutDashboard, I as MapPinned, I as MessageCircle, I as ShieldCheck, I as ShoppingCart };',
          loader: 'js',
        }));
        b.onResolve({ filter: /^@\/components\/ui\// }, () => ({ path: 'ui', namespace: 'stub' }));
        b.onLoad({ filter: /^ui$/, namespace: 'stub' }, () => ({
          contents: 'const React = globalThis.__REACT__; export const Badge = ({children, ...p}) => React.createElement("span", p, children); export const Button = ({children, ...p}) => React.createElement("button", p, children);',
          loader: 'js',
        }));
      },
    }],
  });
  const mod = { exports: {} };
  globalThis.__REACT__ = React;
  new Function('module', 'exports', result.outputFiles[0].text)(mod, mod.exports);
  return mod.exports.default;
}

test('CentralVendas360AcoesCopiloto: RBAC fail-closed e aprovação humana no Copiloto IA', async () => {
  const Component = await loadAcoesCopiloto();
  const orcamento = { id: 'orc-1', numero: 'ORC-9001', cliente_nome: 'Cliente Sintético', valor_total: 1500 };

  const htmlDenied = renderToStaticMarkup(React.createElement(Component, {
    selected: orcamento,
    situacao: { id: 'ORCAMENTOS_ABERTOS', label: 'Orçamentos em Aberto', kind: 'orcamento' },
    clienteId: 'cli-1',
    hasPermission: () => false,
  }));
  assert.match(htmlDenied, /data-block="central360-acoes-rapidas"/);
  assert.match(htmlDenied, /data-block="central360-copiloto-ia"/);
  assert.match(htmlDenied, /Sem permissão para converter orçamento/);
  assert.match(htmlDenied, /Requer aprovação/);
  assert.match(htmlDenied, /ORC-9001/);

  const htmlAllowed = renderToStaticMarkup(React.createElement(Component, {
    selected: orcamento,
    situacao: { id: 'ORCAMENTOS_ABERTOS', label: 'Orçamentos em Aberto', kind: 'orcamento' },
    clienteId: 'cli-1',
    hasPermission: () => true,
  }));
  assert.match(htmlAllowed, /data-action="central360-copiloto-aprovar"/);
  assert.match(htmlAllowed, /data-action="central360-copiloto-transferir-humano"/);
  assert.match(htmlAllowed, /data-action="central360-acao-mapa-entregas"/);
});

test('CentralVendas360Shell: possui botão 2º Monitor e pluga CentralVendas360AcoesCopiloto', () => {
  const shell = fs.readFileSync(path.join(ROOT, 'src/components/comercial/CentralVendas360Shell.jsx'), 'utf8');
  assert.match(shell, /data-action="central360-nova-janela"/);
  assert.match(shell, /CentralVendas360AcoesCopiloto/);
  assert.match(shell, /fetchEntregasDiaResumo/);
});

test('centralEntregasResumo: respeita contrato /api/v1/entregas/resumo e estados explícitos', async () => {
  const { fetchEntregasDiaResumo, saoPauloCivilToday } = await import('../src/components/comercial/centralEntregasResumo.js');
  assert.match(saoPauloCivilToday(new Date('2026-12-15T12:00:00Z')), /^\d{4}-\d{2}-\d{2}$/);

  const missing = await fetchEntregasDiaResumo({ token: 'tok', groupId: 'g1', empresaId: null });
  assert.equal(missing.status, 'sem_contexto');
  assert.equal(missing.badge, null);

  const denied = await fetchEntregasDiaResumo({
    token: 'tok', groupId: 'g1', empresaId: 'e1',
    fetchImpl: async () => new Response('{}', { status: 403 }),
  });
  assert.equal(denied.status, 'negado');
  assert.equal(denied.badge, 'Bloq.');

  const zero = await fetchEntregasDiaResumo({
    token: 'tok', groupId: 'g1', empresaId: 'e1',
    fetchImpl: async () => new Response(JSON.stringify({ data: { solicitadas: 0 } }), { status: 200 }),
  });
  assert.equal(zero.status, 'zero');
  assert.equal(zero.badge, '0');

  const ready = await fetchEntregasDiaResumo({
    token: 'tok', groupId: 'g1', empresaId: 'e1',
    fetchImpl: async () => new Response(JSON.stringify({ data: { solicitadas: 7 } }), { status: 200 }),
  });
  assert.equal(ready.status, 'pronto');
  assert.equal(ready.badge, '7');
});

test('Chrome real: troca de empresa A(7) -> B limpa badge de Entregas do Dia durante a espera e depois mostra 0', { timeout: 30000 }, async () => {
  const { createServer } = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const chromeBin = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  assert.ok(chromeBin, 'Chrome necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: ROOT,
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import CentralVendas360Shell from './src/components/comercial/CentralVendas360Shell.jsx';
        const qc = new QueryClient();
        function App() {
          const [empresaId, setEmpresaId] = useState('emp-A');
          window.__setEmpresa = setEmpresaId;
          return (
            <QueryClientProvider client={qc}>
              <CentralVendas360Shell
                groupId="grp-1"
                empresaId={empresaId}
                actorId="act-1"
                sessionToken="tok-1"
                entregasResumoEnabled
                hasPermission={() => true}
              />
            </QueryClientProvider>
          );
        }
        const root = createRoot(document.getElementById('root'));
        root.render(<App />);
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
        b.onResolve({ filter: /^@\/pages\// }, () => ({ path: 'page', namespace: 'stub' }));
        b.onLoad({ filter: /^page$/, namespace: 'stub' }, () => ({ contents: 'export default () => null;', loader: 'js' }));
        b.onResolve({ filter: /UserContext/ }, () => ({ path: 'usr', namespace: 'stub' }));
        b.onLoad({ filter: /^usr$/, namespace: 'stub' }, () => ({ contents: 'export const useUser=()=>({user:{id:"act-1",role:"admin"},isLoading:false});', loader: 'js' }));
        b.onResolve({ filter: /^@\/components\/lib\/useWindow$/ }, () => ({ path: 'win', namespace: 'stub' }));
        b.onLoad({ filter: /^win$/, namespace: 'stub' }, () => ({ contents: 'export const useWindow=()=>({openWindow:()=>{}});', loader: 'js' }));
        b.onResolve({ filter: /^@\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 'stub' }));
        b.onLoad({ filter: /^ctx$/, namespace: 'stub' }, () => ({ contents: 'export const useContextoVisual=()=>({grupoAtual:{id:"grp-1"},contexto:"empresa",empresasDoGrupo:[]});', loader: 'js' }));
        b.onResolve({ filter: /^@\/api\/erpHttpSession$/ }, () => ({ path: 'sess', namespace: 'stub' }));
        b.onLoad({ filter: /^sess$/, namespace: 'stub' }, () => ({ contents: 'export const HTTP_CONTEXT_CHANGED="erp-http-context-changed"; export const readErpHttpSession=()=>({token:"tok-1"});', loader: 'js' }));
        b.onResolve({ filter: /^\.\/(OrcamentosTab|PedidoCanonicoPanel|CentralCliente360Panel|CentralAprovacoesManager|PedidosEntregaTab|CentralVendas360AcoesCopiloto)$/ }, () => ({ path: 'leaf', namespace: 'stub' }));
        b.onLoad({ filter: /^leaf$/, namespace: 'stub' }, () => ({ contents: 'export default () => null;', loader: 'js' }));
      },
    }],
  });

  let releaseB;
  const bReleased = new Promise((r) => { releaseB = r; });
  let result = null;
  const server = createServer(async (req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf8' });
      res.end(`<!doctype html><html><body><div id="root"></div><script>${bundle.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>')}</script><script>
        (async () => {
          const badgeText = () => {
            const btn = document.querySelector('[data-action="central360-entregas"]');
            return btn ? btn.textContent.replace('Entregas do Dia', '').trim() : null;
          };
          const wait = async (fn) => { for (let i = 0; i < 80; i++) { const v = fn(); if (v !== false && v !== null) return v; await new Promise(r => setTimeout(r, 30)); } throw new Error('timeout'); };
          const a = await wait(() => badgeText() === '7' ? '7' : null);
          window.__setEmpresa('emp-B');
          await new Promise(r => setTimeout(r, 40));
          const duringWait = badgeText();
          await fetch('/release-b', { method: 'POST' });
          const b = await wait(() => badgeText() === '0' ? '0' : null);
          await fetch('/result', { method: 'POST', body: JSON.stringify({ a, duringWait, b }) });
        })();
      </script></body></html>`);
      return;
    }
    if (req.url?.startsWith('/api/v1/entregas/resumo')) {
      const emp = req.headers['x-empresa-id'];
      if (emp === 'emp-A') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ data: { solicitadas: 7 } }));
        return;
      }
      await bReleased;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ data: { solicitadas: 0 } }));
      return;
    }
    if (req.url === '/release-b') {
      releaseB();
      res.writeHead(200); res.end('ok');
      return;
    }
    if (req.url === '/result') {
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'c360-ent-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.a, '7');
    assert.equal(result.duringWait, '', 'Durante a espera de B o badge deve ficar sem número');
    assert.equal(result.b, '0');
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test('Chrome real: virada de meia-noite São Paulo (15/12 -> 16/12) descarta resposta tardia 7 de ontem e mostra 0 de hoje', { timeout: 30000 }, async () => {
  const { createServer } = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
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
        import CentralVendas360Shell from './src/components/comercial/CentralVendas360Shell.jsx';
        const qc = new QueryClient();
        createRoot(document.getElementById('root')).render(
          <QueryClientProvider client={qc}>
            <CentralVendas360Shell
              groupId="grp-1"
              empresaId="emp-A"
              actorId="act-1"
              sessionToken="tok-1"
              entregasResumoEnabled
              hasPermission={() => true}
            />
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
        b.onResolve({ filter: /^@\/pages\// }, () => ({ path: 'page', namespace: 'stub' }));
        b.onLoad({ filter: /^page$/, namespace: 'stub' }, () => ({ contents: 'export default () => null;', loader: 'js' }));
        b.onResolve({ filter: /UserContext/ }, () => ({ path: 'usr', namespace: 'stub' }));
        b.onLoad({ filter: /^usr$/, namespace: 'stub' }, () => ({ contents: 'export const useUser=()=>({user:{id:"act-1",role:"admin"},isLoading:false});', loader: 'js' }));
        b.onResolve({ filter: /^@\/components\/lib\/useWindow$/ }, () => ({ path: 'win', namespace: 'stub' }));
        b.onLoad({ filter: /^win$/, namespace: 'stub' }, () => ({ contents: 'export const useWindow=()=>({openWindow:()=>{}});', loader: 'js' }));
        b.onResolve({ filter: /^@\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'ctx', namespace: 'stub' }));
        b.onLoad({ filter: /^ctx$/, namespace: 'stub' }, () => ({ contents: 'export const useContextoVisual=()=>({grupoAtual:{id:"grp-1"},contexto:"empresa",empresasDoGrupo:[]});', loader: 'js' }));
        b.onResolve({ filter: /^@\/api\/erpHttpSession$/ }, () => ({ path: 'sess', namespace: 'stub' }));
        b.onLoad({ filter: /^sess$/, namespace: 'stub' }, () => ({ contents: 'export const HTTP_CONTEXT_CHANGED="erp-http-context-changed"; export const readErpHttpSession=()=>({token:"tok-1"});', loader: 'js' }));
        b.onResolve({ filter: /^\.\/(OrcamentosTab|PedidoCanonicoPanel|CentralCliente360Panel|CentralAprovacoesManager|PedidosEntregaTab|CentralVendas360AcoesCopiloto)$/ }, () => ({ path: 'leaf', namespace: 'stub' }));
        b.onLoad({ filter: /^leaf$/, namespace: 'stub' }, () => ({ contents: 'export default () => null;', loader: 'js' }));
      },
    }],
  });

  let release15, release16;
  const p15 = new Promise((r) => { release15 = r; });
  const p16 = new Promise((r) => { release16 = r; });
  let seen15 = false;
  let seen16 = false;
  let result = null;

  const server = createServer(async (req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf8' });
      res.end(`<!doctype html><html><body><div id="root"></div><script>
        (function(){
          let fakeNow = Date.parse('2026-12-15T23:59:59-03:00');
          const OrigDate = Date;
          function FakeDate(...args) { return args.length ? new OrigDate(...args) : new OrigDate(fakeNow); }
          FakeDate.now = () => fakeNow;
          FakeDate.parse = OrigDate.parse;
          FakeDate.UTC = OrigDate.UTC;
          FakeDate.prototype = OrigDate.prototype;
          window.Date = FakeDate;
          window.__advanceMidnight = () => {
            fakeNow = OrigDate.parse('2026-12-16T00:00:01-03:00');
            window.dispatchEvent(new Event('focus'));
          };
        })();
      </script><script>${bundle.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>')}</script><script>
        (async () => {
          const badgeText = () => {
            const btn = document.querySelector('[data-action="central360-entregas"]');
            return btn ? btn.textContent.replace('Entregas do Dia', '').trim() : null;
          };
          const wait = async (fn) => { for (let i = 0; i < 80; i++) { const v = fn(); if (v) return v; await new Promise(r => setTimeout(r, 25)); } throw new Error('timeout'); };
          while (!(await fetch('/seen15').then(r => r.json()))) await new Promise(r => setTimeout(r, 20));
          window.__advanceMidnight();
          await fetch('/release-15', { method: 'POST' });
          await new Promise(r => setTimeout(r, 60));
          const duringWait = badgeText();
          await fetch('/release-16', { method: 'POST' });
          const after16 = await wait(() => badgeText() === '0' ? '0' : null);
          await fetch('/result', { method: 'POST', body: JSON.stringify({ duringWait, after16 }) });
        })();
      </script></body></html>`);
      return;
    }
    if (req.url === '/seen15') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(seen15)); return; }
    if (req.url?.startsWith('/api/v1/entregas/resumo')) {
      const u = new URL(req.url, 'http://127.0.0.1');
      const d = u.searchParams.get('data_solicitada');
      if (d === '2026-12-15') {
        seen15 = true;
        await p15;
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ data: { solicitadas: 7 } }));
        return;
      }
      if (d === '2026-12-16') {
        seen16 = true;
        await p16;
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ data: { solicitadas: 0 } }));
        return;
      }
    }
    if (req.url === '/release-15') { release15(); res.writeHead(200); res.end('ok'); return; }
    if (req.url === '/release-16') { release16(); res.writeHead(200); res.end('ok'); return; }
    if (req.url === '/result') {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      res.writeHead(200); res.end('ok'); return;
    }
    res.writeHead(404); res.end();
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const userDir = await mkdtemp(path.join(tmpdir(), 'c360-mid-'));
  // Pequeno ajuste: o script da página libera após seen15 no servidor, então polling no /status não é necessário se /release-15 aguardar seen15.
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(seen15 && seen16, 'Ambas as datas (15/12 e 16/12) devem ser consultadas');
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.duringWait, '', 'Resposta tardia 7 de 15/12 deve ser descartada e badge ficar vazio');
    assert.equal(result.after16, '0', 'Após resposta de 16/12 o badge deve exibir 0');
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test('Chrome real: ações rápidas conectadas, reset de rascunho/aprovação na troca A -> B e handoff completo para o Hub', { timeout: 30000 }, async () => {
  const shellSrc = fs.readFileSync(path.join(ROOT, 'src/components/comercial/CentralVendas360Shell.jsx'), 'utf8');
  const bridgeSrc = fs.readFileSync(path.join(ROOT, 'src/components/comercial/CentralHubAtendimentoBridge.jsx'), 'utf8');
  assert.match(shellSrc, /onFocusMainPanel=\{handleFocusMainPanel\}/);
  assert.match(shellSrc, /CentralHubAtendimentoBridge/);
  assert.match(bridgeSrc, /initialHandoff/);

  const { createServer } = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const chromeBin = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  assert.ok(chromeBin, 'Chrome necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: ROOT,
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import CentralVendas360AcoesCopiloto from './src/components/comercial/CentralVendas360AcoesCopiloto.jsx';
        const qc = new QueryClient();

        const docA = { id: 'doc-1', numero: 'ORC-001', cliente_nome: 'Alfa Aço', valor_total: 1200 };
        const docB = { id: 'doc-2', numero: 'ORC-002', cliente_nome: 'Beta Ferragens', valor_total: 3400 };
        const sitOrc = { id: 'orcamentos_abertos', label: 'Orçamentos em aberto', kind: 'orcamento' };

        function Harness() {
          const [doc, setDoc] = useState(docA);
          const [cid, setCid] = useState('cli-1');
          const [withFocus, setWithFocus] = useState(false);
          window.__switchB = () => { setDoc(docB); setCid('cli-2'); };
          window.__enableFocus = () => setWithFocus(true);
          window.__events = window.__events || { focusCalls: [], hubPayloads: [] };
          return (
            <CentralVendas360AcoesCopiloto
              selected={doc}
              situacao={sitOrc}
              clienteId={cid}
              hasPermission={() => true}
              proposalMode={false}
              openHub={(p) => window.__events.hubPayloads.push(p)}
              onFocusMainPanel={withFocus ? (k) => window.__events.focusCalls.push(k) : null}
            />
          );
        }
        createRoot(document.getElementById('root')).render(<QueryClientProvider client={qc}><Harness /></QueryClientProvider>);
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
      },
    }],
  });

  let result = null;
  const server = createServer(async (req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf8' });
      res.end(`<!doctype html><html><body><div id="root"></div><script>
        window.onerror = (m) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(m) }) });
      </script><script>${bundle.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>')}</script><script>
        (async () => {
          try {
            const tick = () => new Promise((r) => setTimeout(r, 40));
            for (let i = 0; i < 40 && !document.querySelector('[data-action="central360-acao-fechar-orcamento"]'); i++) await tick();
            const disabledWithoutHandler = document.querySelector('[data-action="central360-acao-fechar-orcamento"]').disabled;
            window.__enableFocus();
            for (let i = 0; i < 40 && document.querySelector('[data-action="central360-acao-fechar-orcamento"]').disabled; i++) await tick();
            document.querySelector('[data-action="central360-acao-fechar-orcamento"]').click(); await tick();

            const ta = document.querySelector('[data-block="central360-copiloto-ia"] textarea');
            const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
            setter.call(ta, 'Rascunho privado de Alfa Aço');
            ta.dispatchEvent(new Event('input', { bubbles: true }));
            ta.dispatchEvent(new Event('change', { bubbles: true }));
            await tick();
            document.querySelector('[data-action="central360-copiloto-aprovar"]').click(); await tick();
            const confirmBeforeSwitch = Boolean(document.querySelector('[data-testid="copiloto-confirmacao-envio"]'));

            window.__switchB(); await tick();
            const confirmAfterSwitch = Boolean(document.querySelector('[data-testid="copiloto-confirmacao-envio"]'));
            const draftAfterSwitch = document.querySelector('[data-block="central360-copiloto-ia"] textarea').value;

            document.querySelector('[data-action="central360-copiloto-aprovar"]').click(); await tick();
            const confirmAfterApproveB = Boolean(document.querySelector('[data-testid="copiloto-confirmacao-envio"]'));

            const setter2 = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
            setter2.call(document.querySelector('[data-block="central360-copiloto-ia"] textarea'), 'Texto atualizado Beta ORC-002');
            document.querySelector('[data-block="central360-copiloto-ia"] textarea').dispatchEvent(new Event('input', { bubbles: true }));
            document.querySelector('[data-block="central360-copiloto-ia"] textarea').dispatchEvent(new Event('change', { bubbles: true }));
            await tick();
            const confirmAfterEditApproved = Boolean(document.querySelector('[data-testid="copiloto-confirmacao-envio"]'));

            document.querySelector('[data-action="central360-copiloto-aprovar"]').click(); await tick();
            const openHubBtn = Array.from(document.querySelectorAll('[data-testid="copiloto-confirmacao-envio"] button')).find((b) => b.textContent.includes('Abrir Hub'));
            openHubBtn.click(); await tick();

            await fetch('/result', {
              method: 'POST',
              body: JSON.stringify({
                disabledWithoutHandler,
                focusCalls: window.__events.focusCalls,
                confirmBeforeSwitch,
                confirmAfterSwitch,
                draftAfterSwitch,
                confirmAfterApproveB,
                confirmAfterEditApproved,
                hubPayloads: window.__events.hubPayloads,
              }),
            });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (req.url === '/result') {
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'c360-rev-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.disabledWithoutHandler, true);
    assert.deepEqual(result.focusCalls, ['converter']);
    assert.equal(result.confirmBeforeSwitch, true);
    assert.equal(result.confirmAfterSwitch, false);
    assert.match(result.draftAfterSwitch, /Beta Ferragens|ORC-002/);
    assert.doesNotMatch(result.draftAfterSwitch, /Alfa Aço/);
    assert.equal(result.confirmAfterApproveB, true);
    assert.equal(result.confirmAfterEditApproved, false, 'Editar rascunho aprovado deve exigir nova confirmação');
    assert.equal(result.hubPayloads.length, 1);
    assert.equal(result.hubPayloads[0].clienteId, 'cli-2');
    assert.equal(result.hubPayloads[0].documentoNumero, 'ORC-002');
    assert.equal(result.hubPayloads[0].origem, 'copiloto-aprovado');
    assert.equal(result.hubPayloads[0].textoRascunho, 'Texto atualizado Beta ORC-002');
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test('Chrome real: CentralHubAtendimentoBridge desvincula conversa A na troca A -> B (inclusive homônimos) e bloqueia envio até confirmar B', { timeout: 30000 }, async () => {
  const { createServer } = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const chromeBin = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  assert.ok(chromeBin, 'Chrome necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: ROOT,
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import CentralHubAtendimentoBridge from './src/components/comercial/CentralHubAtendimentoBridge.jsx';
        const qc = new QueryClient();

        const handoffA = {
          clienteId: 'cli-A',
          clienteNome: 'João Silva',
          documentoId: 'doc-A',
          documentoNumero: 'ORC-A',
          textoRascunho: 'Texto A',
          origem: 'copiloto-aprovado',
        };
        const handoffB = {
          clienteId: 'cli-B',
          clienteNome: 'João Silva',
          documentoId: 'doc-B',
          documentoNumero: 'ORC-B',
          textoRascunho: 'Texto B',
          origem: 'copiloto-aprovado',
        };
        window.__sentMessages = [];

        function Harness() {
          const [handoff, setHandoff] = useState(handoffA);
          window.__switchToB = () => setHandoff(handoffB);
          return <CentralHubAtendimentoBridge initialHandoff={handoff} groupId="grp-1" empresaId="emp-1" />;
        }
        createRoot(document.getElementById('root')).render(<QueryClientProvider client={qc}><Harness /></QueryClientProvider>);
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
          contents: `
            const conversas = [
              { id: 'conv-A', sessao_id: 'sess-A-000000000000', cliente_id: 'cli-A', cliente_nome: 'João Silva', intent_principal: 'Assunto A', canal: 'WhatsApp', status: 'Em Progresso', data_ultima_mensagem: '2026-12-15T10:00:00Z', mensagens_nao_lidas: 1 },
              { id: 'conv-B', sessao_id: 'sess-B-000000000000', cliente_id: 'cli-B', cliente_nome: 'João Silva', intent_principal: 'Assunto B', canal: 'WhatsApp', status: 'Aguardando', data_ultima_mensagem: '2026-12-15T10:05:00Z', mensagens_nao_lidas: 0 },
            ];
            export function useContextoVisual() {
              return {
                empresaAtual: { id: 'emp-1', nome_fantasia: 'Empresa 1' },
                grupoAtual: { id: 'grp-1', nome: 'Grupo 1' },
                filterInContext: async (entity) => entity === 'ConversaOmnicanal' ? conversas : [],
                createInContext: async (entity, payload) => { window.__sentMessages.push({ entity, payload }); return { id: 'msg-1', ...payload }; },
                updateInContext: async () => ({}),
              };
            }
          `,
          loader: 'js',
        }));
        b.onResolve({ filter: /react-router-dom/ }, () => ({ path: 'rrd', namespace: 'stub' }));
        b.onLoad({ filter: /^rrd$/, namespace: 'stub' }, () => ({ contents: 'export const Link=({children})=>children;', loader: 'js' }));
      },
    }],
  });

  let result = null;
  const server = createServer(async (req, res) => {
    if (req.url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf8' });
      res.end(`<!doctype html><html><body><div id="root"></div><script>
        window.onerror = (m) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(m) }) });
      </script><script>${bundle.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>')}</script><script>
        (async () => {
          try {
            const tick = () => new Promise((r) => setTimeout(r, 40));
            for (let i = 0; i < 120 && !document.getElementById('root')?.textContent?.includes('Assunto A'); i++) await tick();
            const composerSel = 'input[placeholder*="Digite sua mensagem"]';
            const convAEl = Array.from(document.querySelectorAll('button')).find((el) => el.textContent.includes('Assunto A'));
            convAEl?.click();
            for (let i = 0; i < 40 && !document.querySelector(composerSel); i++) await tick();
            const textareaBeforeSwitch = Boolean(document.querySelector(composerSel));

            window.__switchToB();
            for (let i = 0; i < 40 && !document.querySelector('[data-handoff-cliente-id="cli-B"]'); i++) await tick();
            await tick();

            const bannerClienteId = document.querySelector('[data-block="central360-hub-handoff-banner"]')?.getAttribute('data-handoff-cliente-id');
            const bannerDoc = document.querySelector('[data-block="central360-hub-handoff-banner"]')?.getAttribute('data-handoff-documento');
            const composerPresentAfterSwitch = Boolean(document.querySelector(composerSel));
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
            await tick();

            await fetch('/result', {
              method: 'POST',
              body: JSON.stringify({
                convAFound: Boolean(convAEl),
                bodySnippet: document.body.innerText.slice(600, 1400),
                textareaBeforeSwitch,
                bannerClienteId,
                bannerDoc,
                composerPresentAfterSwitch,
                sentMessages: window.__sentMessages,
              }),
            });
          } catch (err) {
            await fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(err) }) });
          }
        })();
      </script></body></html>`);
      return;
    }
    if (req.url === '/result') {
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'c360-hub-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.equal(result.textareaBeforeSwitch, true, `Antes da troca A->B conversa A estava aberta (convAFound=${result.convAFound}, body=${JSON.stringify(result.bodySnippet)})`);
    assert.equal(result.bannerClienteId, 'cli-B');
    assert.equal(result.bannerDoc, 'ORC-B');
    assert.equal(result.composerPresentAfterSwitch, false, 'Troca A->B deve desvincular conversa A e ocultar/bloquear envio até confirmar B');
    assert.deepEqual(result.sentMessages, [], 'Nenhuma mensagem pode ser enviada para A após troca A->B');
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
