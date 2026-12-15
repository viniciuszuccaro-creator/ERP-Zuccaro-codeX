import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractHttpMetaTotal,
  fromCadastroStatusValue,
  isKpiPermissionDeniedError,
  kpiCardInteractionProps,
  resolveFornecedorHttpSummary,
  resolveKpiCardState,
} from '../src/components/lib/kpiCardState.js';

const ROOT = process.cwd();

test('resolveKpiCardState distingue sem_contexto, carregando, negado, indisponivel, zero confirmado e pronto', () => {
  const semContexto = resolveKpiCardState({ hasContext: false, value: 10 });
  assert.equal(semContexto.status, 'sem_contexto');
  assert.equal(semContexto.displayValue, '—');
  assert.match(semContexto.subtitle, /Selecione Grupo ou Empresa/i);

  const carregando = resolveKpiCardState({ hasContext: true, isLoading: true, value: null });
  assert.equal(carregando.status, 'carregando');
  assert.equal(carregando.displayValue, '…');
  assert.match(carregando.subtitle, /Carregando/i);

  const negadoRbac = resolveKpiCardState({ hasContext: true, hasPermission: false, value: 5 });
  assert.equal(negadoRbac.status, 'negado');
  assert.equal(negadoRbac.displayValue, 'Bloq.');
  assert.match(negadoRbac.subtitle, /Acesso negado/i);

  const negado403 = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    error: Object.assign(new Error('Forbidden'), { status: 403, code: 'FORBIDDEN' }),
    value: null,
  });
  assert.equal(negado403.status, 'negado');
  assert.equal(negado403.isDenied, true);

  const indisponivel = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    error: Object.assign(new Error('Service unavailable'), { status: 503 }),
    value: null,
  });
  assert.equal(indisponivel.status, 'indisponivel');
  assert.equal(indisponivel.displayValue, '—');

  const zeroConfirmado = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    value: 0,
    zeroSubtitle: '0 clientes (confirmado)',
  });
  assert.equal(zeroConfirmado.status, 'zero');
  assert.equal(zeroConfirmado.displayValue, '0');
  assert.equal(zeroConfirmado.numericValue, 0);
  assert.equal(zeroConfirmado.subtitle, '0 clientes (confirmado)');

  const pronto = resolveKpiCardState({
    hasContext: true,
    hasPermission: true,
    value: 1245,
    readySubtitle: '1.200 ativos',
  });
  assert.equal(pronto.status, 'pronto');
  assert.equal(pronto.numericValue, 1245);
  assert.equal(pronto.subtitle, '1.200 ativos');

  const moeda = resolveKpiCardState({
    hasContext: true,
    value: 1500.5,
    format: 'currency',
  });
  assert.equal(moeda.status, 'pronto');
  assert.match(moeda.displayValue, /^R\$ 1\.500,50$/);
});

test('isKpiPermissionDeniedError identifica 401/403 e codigos de autorizacao', () => {
  assert.equal(isKpiPermissionDeniedError({ status: 403 }), true);
  assert.equal(isKpiPermissionDeniedError({ status: 401 }), true);
  assert.equal(isKpiPermissionDeniedError({ code: 'PERMISSION_DENIED' }), true);
  assert.equal(isKpiPermissionDeniedError({ status: 500, message: 'Internal error' }), false);
  assert.equal(isKpiPermissionDeniedError(null), false);
});

test('extractHttpMetaTotal extrai meta.total autoritativo e rejeita valores invalidos', () => {
  assert.equal(extractHttpMetaTotal({ data: [], meta: { total: 0 } }), 0);
  assert.equal(extractHttpMetaTotal({ data: [{}], meta: { total: 147 } }), 147);
  assert.equal(extractHttpMetaTotal({ total: 12 }), 12);
  assert.equal(extractHttpMetaTotal({ data: [], meta: {} }), null);
  assert.equal(extractHttpMetaTotal({ meta: { total: -1 } }), null);
  assert.equal(extractHttpMetaTotal(null), null);
});

test('resolveFornecedorHttpSummary diferencia total exato, zero confirmado e pagina truncada hasMore=true', () => {
  const zero = resolveFornecedorHttpSummary({ items: [], hasMore: false });
  assert.equal(zero.exact, true);
  assert.equal(zero.total, 0);
  assert.equal(zero.ativos, 0);

  const exact = resolveFornecedorHttpSummary({
    items: [
      { id: '1', ativo: true, status: 'Ativo' },
      { id: '2', ativo: false, status: 'Inativo' },
      { id: '3', ativo: true, status: 'Ativo' },
    ],
    hasMore: false,
  });
  assert.equal(exact.exact, true);
  assert.equal(exact.total, 3);
  assert.equal(exact.ativos, 2);

  const truncated = resolveFornecedorHttpSummary({
    items: Array.from({ length: 100 }, (_, i) => ({ id: String(i), ativo: true })),
    hasMore: true,
  });
  assert.equal(truncated.exact, false);
  assert.equal(truncated.total, null);
  assert.match(truncated.unavailableReason || '', /Mais de 100/);

  const withMetaTotal = resolveFornecedorHttpSummary({
    data: { items: [{ id: '1', ativo: true }], hasMore: true },
    meta: { total: 350 },
  });
  assert.equal(withMetaTotal.exact, true);
  assert.equal(withMetaTotal.total, 350);
  assert.equal(withMetaTotal.ativos, null);
});

test('fromCadastroStatusValue mapeia todos os estados de useCadastroHttpKpi', () => {
  assert.equal(fromCadastroStatusValue('—').status, 'sem_contexto');
  assert.equal(fromCadastroStatusValue('…').status, 'carregando');
  assert.equal(fromCadastroStatusValue('Acesso restrito').status, 'negado');
  assert.equal(fromCadastroStatusValue('Indisponível').status, 'indisponivel');
  const zero = fromCadastroStatusValue(0, { zeroSubtitle: '0 clientes (confirmado)' });
  assert.equal(zero.status, 'zero');
  assert.equal(zero.subtitle, '0 clientes (confirmado)');
  const pronto = fromCadastroStatusValue(42, { readySubtitle: '40 ativos' });
  assert.equal(pronto.status, 'pronto');
  assert.equal(pronto.displayValue, '42');
});

test('contrato de telas: KPIsComercial, KPIsCompras e KPIsEstoque usam estados explicitos e sem max-h-[90px]', () => {
  const comercial = fs.readFileSync(path.join(ROOT, 'src/components/comercial/comercial-launchpad/KPIsComercial.jsx'), 'utf8');
  assert.match(comercial, /fromCadastroStatusValue/);
  assert.match(comercial, /data-kpi-card="clientes"/);

  const compras = fs.readFileSync(path.join(ROOT, 'src/components/compras/compras-launchpad/KPIsCompras.jsx'), 'utf8');
  assert.match(compras, /fromCadastroStatusValue/);
  assert.match(compras, /data-kpi-state=/);
  assert.doesNotMatch(compras, /max-h-\[90px\]/);

  const estoque = fs.readFileSync(path.join(ROOT, 'src/components/estoque/estoque-launchpad/KPIsEstoque.jsx'), 'utf8');
  assert.match(estoque, /fromCadastroStatusValue/);
  assert.match(estoque, /Agregação pendente na API/);
  assert.doesNotMatch(estoque, /max-h-\[90px\]/);

  const financeiro = fs.readFileSync(path.join(ROOT, 'src/components/financeiro/KPIsFinanceiroLaunchpad.jsx'), 'utf8');
  assert.match(financeiro, /fromCadastroStatusValue/);
  assert.match(financeiro, /data-kpi-state=/);
  assert.doesNotMatch(financeiro, /max-h-\[90px\]/);
  assert.doesNotMatch(financeiro, /\/ 1000\)\.toFixed\(0\)/);

  const producao = fs.readFileSync(path.join(ROOT, 'src/components/producao/producao-launchpad/KPIsProducao.jsx'), 'utf8');
  assert.match(producao, /fromCadastroStatusValue/);
  assert.match(producao, /data-kpi-state=/);

  const expedicao = fs.readFileSync(path.join(ROOT, 'src/components/expedicao/expedicao-launchpad/KPIsExpedicao.jsx'), 'utf8');
  assert.match(expedicao, /resolveKpiCardState/);
  assert.match(expedicao, /data-kpi-state=/);
  assert.doesNotMatch(expedicao, /max-h-\[90px\]/);
});

test('kpiCardInteractionProps habilita drill-down por clique e teclado', () => {
  assert.deepEqual(kpiCardInteractionProps('clientes', null), {});
  const calls = [];
  const props = kpiCardInteractionProps('clientes', (k) => calls.push(k));
  assert.equal(props.role, 'button');
  assert.equal(props.tabIndex, 0);
  props.onClick();
  props.onKeyDown({ key: 'Enter', preventDefault: () => {} });
  props.onKeyDown({ key: ' ', preventDefault: () => {} });
  assert.deepEqual(calls, ['clientes', 'clientes', 'clientes']);
});

test('Chrome real: WindowManager reutiliza janela de Expedição com refreshPropsOnReuse (A -> A+B -> B) sem duplicar', { timeout: 30000 }, async () => {
  const { createServer } = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { build } = await import('esbuild');

  const chromeBin = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  assert.ok(chromeBin, 'Chrome necessário');

  const expedicaoSource = fs.readFileSync(path.join(ROOT, 'src/pages/Expedicao.jsx'), 'utf8');
  assert.match(expedicaoSource, /refreshPropsOnReuse:\s*true/);

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: ROOT,
      contents: `
        import React, { useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { WindowProvider, useWindowManager } from './src/components/lib/WindowManager.jsx';
        import { useWindow } from './src/components/lib/useWindow.jsx';
        import KPIsExpedicao from './src/components/expedicao/expedicao-launchpad/KPIsExpedicao.jsx';
        const qc = new QueryClient();

        function EntregasView({ entregas }) {
          return <div data-testid="win-entregas">{entregas.join(',')}</div>;
        }
        function Harness() {
          const { openWindow } = useWindow();
          const { windows } = useWindowManager();
          const [entregas, setEntregas] = useState(['A']);
          window.__setEntregas = setEntregas;
          const abrir = () => openWindow(
            EntregasView,
            { entregas, windowMode: true },
            { title: 'Entregas', width: 900, height: 600, uniqueKey: 'expedicao-entregas', refreshPropsOnReuse: true }
          );
          return (
            <div>
              <KPIsExpedicao statusCounts={{ entregue: entregas.length }} onCardClick={() => abrir()} />
              <div data-testid="win-count">{windows.length}</div>
              {windows.map((w) => {
                const Comp = w.component;
                return <Comp key={w.id} {...w.props} />;
              })}
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<QueryClientProvider client={qc}><WindowProvider><Harness /></WindowProvider></QueryClientProvider>);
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
            const clickEntregue = () => document.querySelector('[data-kpi-card="entregue"]').click();
            const read = () => ({
              count: document.querySelector('[data-testid="win-count"]')?.textContent,
              list: document.querySelector('[data-testid="win-entregas"]')?.textContent || '',
            });
            const tick = () => new Promise((r) => setTimeout(r, 40));
            for (let i = 0; i < 40 && !document.querySelector('[data-kpi-card="entregue"]'); i++) await tick();
            clickEntregue(); await tick();
            const s1 = read();
            window.__setEntregas(['A', 'B']); await tick();
            clickEntregue(); await tick();
            const s2 = read();
            window.__setEntregas(['B']); await tick();
            clickEntregue(); await tick();
            const s3 = read();
            await fetch('/result', { method: 'POST', body: JSON.stringify({ s1, s2, s3 }) });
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'exp-win-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.deepEqual(result.s1, { count: '1', list: 'A' });
    assert.deepEqual(result.s2, { count: '1', list: 'A,B' });
    assert.deepEqual(result.s3, { count: '1', list: 'B' });
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

test('Chrome real: EntregasListagem real reutilizada no WindowManager zera seleção ao sair A (A -> A+B -> B) e primeiro clique em todos seleciona B', { timeout: 30000 }, async () => {
  const { createServer } = await import('node:http');
  const { spawn } = await import('node:child_process');
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { build } = await import('esbuild');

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
        import { WindowProvider, useWindowManager } from './src/components/lib/WindowManager.jsx';
        import { useWindow } from './src/components/lib/useWindow.jsx';
        import { TooltipProvider } from './src/components/ui/tooltip';
        import EntregasListagem from './src/components/expedicao/EntregasListagem.jsx';
        const qc = new QueryClient();

        const entA = { id: 'ent-A', numero_pedido: 'PED-A', cliente_id: 'cli-1', cliente_nome: 'Cliente A', empresa_id: 'emp-1', group_id: 'grp-1', status: 'Aguardando Separacao', data_previsao: '2026-12-15' };
        const entB = { id: 'ent-B', numero_pedido: 'PED-B', cliente_id: 'cli-2', cliente_nome: 'Cliente B', empresa_id: 'emp-1', group_id: 'grp-1', status: 'Aguardando Separacao', data_previsao: '2026-12-15' };
        const clientes = [{ id: 'cli-1', nome: 'Cliente A' }, { id: 'cli-2', nome: 'Cliente B' }];

        function Harness() {
          const { openWindow } = useWindow();
          const { windows } = useWindowManager();
          const abrir = (entregas) => openWindow(
            EntregasListagem,
            { entregas, clientes, pedidos: [], empresasDoGrupo: [{ id: 'emp-1', nome_fantasia: 'Emp 1' }], estaNoGrupo: false, windowMode: true },
            { title: 'Entregas', width: 900, height: 600, uniqueKey: 'expedicao-entregas', refreshPropsOnReuse: true }
          );
          window.__abrir = abrir;
          return (
            <div>
              <div data-testid="win-count">{windows.length}</div>
              {windows.map((w) => {
                const Comp = w.component;
                return <Comp key={w.id} {...w.props} />;
              })}
            </div>
          );
        }
        createRoot(document.getElementById('root')).render(<QueryClientProvider client={qc}><TooltipProvider><WindowProvider><Harness /></WindowProvider></TooltipProvider></QueryClientProvider>);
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
        b.onLoad({ filter: /^perm$/, namespace: 'stub' }, () => ({ contents: 'export default function usePermissions(){return {hasPermission:()=>true,hasPermissionKey:()=>true,user:{id:"act-1",role:"admin"},isAdmin:()=>true};}', loader: 'js' }));
        b.onResolve({ filter: /useContextoVisual/ }, () => ({ path: 'ctx', namespace: 'stub' }));
        b.onLoad({ filter: /^ctx$/, namespace: 'stub' }, () => ({
          contents: 'export function useContextoVisual(){return {empresaAtual:{id:"emp-1",nome_fantasia:"Emp 1"},grupoAtual:{id:"grp-1"},estaNoGrupo:false,filterInContext:()=>[],carimboContexto:()=>({empresa_id:"emp-1",group_id:"grp-1"})};}',
          loader: 'js',
        }));
        b.onResolve({ filter: /base44Client/ }, () => ({ path: 'b44', namespace: 'stub' }));
        b.onLoad({ filter: /^b44$/, namespace: 'stub' }, () => ({ contents: 'export const base44={entities:{AuditLog:{create:async()=>({})}}};', loader: 'js' }));
        b.onResolve({ filter: /(FormularioEntrega|DetalhesEntregaView|SeparacaoConferencia|LogisticaReversa|IconeAcessoCliente|IconeAcessoTransportadora)/ }, () => ({ path: 'noop', namespace: 'stub' }));
        b.onLoad({ filter: /^noop$/, namespace: 'stub' }, () => ({ contents: 'export default function Stub(){return null;}', loader: 'js' }));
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
            const entA = { id: 'ent-A', numero_pedido: 'PED-A', cliente_id: 'cli-1', cliente_nome: 'Cliente A', empresa_id: 'emp-1', group_id: 'grp-1', status: 'Aguardando Separacao', data_previsao: '2026-12-15' };
            const entB = { id: 'ent-B', numero_pedido: 'PED-B', cliente_id: 'cli-2', cliente_nome: 'Cliente B', empresa_id: 'emp-1', group_id: 'grp-1', status: 'Aguardando Separacao', data_previsao: '2026-12-15' };
            for (let i = 0; i < 40 && typeof window.__abrir !== 'function'; i++) await tick();
            window.__abrir([entA]);
            for (let i = 0; i < 40 && !document.querySelector('tbody [role="checkbox"]'); i++) await tick();
            document.querySelector('tbody [role="checkbox"]').click();
            await tick();
            const csvAfterSelectA = document.querySelector('[data-action="Entrega.exportar_csv"]')?.textContent?.trim() || '';

            window.__abrir([entA, entB]); await tick();
            window.__abrir([entB]);
            for (let i = 0; i < 40 && document.getElementById('root')?.textContent?.includes('PED-A'); i++) await tick();
            await tick();

            const winCountAfterB = document.querySelector('[data-testid="win-count"]')?.textContent;
            const csvAfterExitA = document.querySelector('[data-action="Entrega.exportar_csv"]')?.textContent?.trim() || null;
            const selectAllBtn = document.querySelector('thead [role="checkbox"]');
            const selectAllCheckedAfterExitA = selectAllBtn?.getAttribute('aria-checked');

            selectAllBtn?.click(); await tick();
            const csvAfterClickAll = document.querySelector('[data-action="Entrega.exportar_csv"]')?.textContent?.trim() || null;
            const selectAllCheckedAfterClick = document.querySelector('thead [role="checkbox"]')?.getAttribute('aria-checked');

            await fetch('/result', {
              method: 'POST',
              body: JSON.stringify({
                csvAfterSelectA,
                winCountAfterB,
                csvAfterExitA,
                selectAllCheckedAfterExitA,
                csvAfterClickAll,
                selectAllCheckedAfterClick,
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
  const userDir = await mkdtemp(path.join(tmpdir(), 'ent-list-'));
  const proc = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${userDir}`, `http://127.0.0.1:${port}/`]);
  try {
    for (let i = 0; i < 150 && !result; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(result, 'Resultado do Chrome deve chegar');
    assert.equal(result.error, undefined, result.error);
    assert.match(result.csvAfterSelectA, /CSV \(1\)/);
    assert.equal(result.winCountAfterB, '1');
    assert.equal(result.csvAfterExitA, null, 'CSV deve sumir quando A sai da lista');
    assert.equal(result.selectAllCheckedAfterExitA, 'false', 'Checkbox todos deve ficar desmarcado após A sair');
    assert.match(result.csvAfterClickAll || '', /CSV \(1\)/, 'Primeiro clique em todos deve selecionar B');
    assert.equal(result.selectAllCheckedAfterClick, 'true');
  } finally {
    const exited = new Promise((r) => proc.once('exit', r));
    proc.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.closeAllConnections?.();
    server.close();
    await rm(userDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});
