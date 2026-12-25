import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');

test('comercial pedidos-entrega, pedidos-retirada, pedidos-tab e utils renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-pedidos-tabs-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    window.addEventListener('error', (e) => {
      const el = document.getElementById('root');
      if (el && !el.innerHTML) el.textContent = 'WINDOW_ERROR: ' + (e.error?.stack || e.message);
    });
    window.localStorage.setItem('erp_grupo_id', 'g1');
    window.localStorage.setItem('erp_empresa_id', 'e1');
    if (typeof window.ResizeObserver === 'undefined') {
      window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    }
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import PedidosEntregaDetalhesDialog from '@/components/comercial/pedidos-entrega/PedidosEntregaDetalhesDialog';
    import PedidosEntregaFiltros from '@/components/comercial/pedidos-entrega/PedidosEntregaFiltros';
    import PedidosEntregaKPIs from '@/components/comercial/pedidos-entrega/PedidosEntregaKPIs';
    import RetiradaConfirmDialog from '@/components/comercial/pedidos-retirada/RetiradaConfirmDialog';
    import usePedidosRetirada from '@/components/comercial/pedidos-retirada/usePedidosRetirada';
    import PedidosAprovacaoStats from '@/components/comercial/pedidos-tab/PedidosAprovacaoStats';
    import usePedidosColumns from '@/components/comercial/pedidos-tab/pedidosColumns';
    import usePedidosTab from '@/components/comercial/pedidos-tab/usePedidosTab';
    import { safeArray, safeNumber, isClienteAtivo, isPedidoValidoParaVenda } from '@/components/comercial/utils/comercialSafeData';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const pedidoMock = {
      id: 'ped-1',
      numero_pedido: 'PED-777',
      cliente_nome: 'Obra Beta Ltda',
      data_pedido: '2026-12-25',
      valor_total: 4200,
      status: 'Em Expedição',
      status_aprovacao: 'pendente',
      empresa_id: 'e1',
    };

    function App() {
      const retiradaHook = usePedidosRetirada();
      const tabHook = usePedidosTab({ pedidos: [pedidoMock], empresaId: 'e1' });
      const columns = usePedidosColumns({
        empresas: [{ id: 'e1', nome_fantasia: 'Zuccaro Matriz' }],
        canApprove: tabHook.canApprove,
        queryClient: tabHook.queryClient,
        toast: tabHook.toast,
        onEditPedido: () => {},
        openWindow: () => {},
        updatePedido: tabHook.updatePedido,
        confirm: tabHook.confirm,
        deleteMutation: tabHook.deleteMutation,
      });

      const okUtils = safeArray([1]).length === 1 && safeNumber('10') === 10 && isClienteAtivo({}) && isPedidoValidoParaVenda(pedidoMock);

      return (
        <div id="comercial-pedidos-tabs-root" className="p-4 space-y-4">
          <div data-utils={String(okUtils)} data-cols={columns.length} data-retirada={retiradaHook.prontoParaRetirada} />
          <PedidosEntregaKPIs pedidosParaEntrega={[pedidoMock]} pedidosPorRegiao={{ 'Sudeste': [pedidoMock] }} />
          <PedidosEntregaFiltros
            busca=""
            setBusca={() => {}}
            regiaoFiltro="todas"
            setRegiaoFiltro={() => {}}
            statusFiltro="todos"
            setStatusFiltro={() => {}}
            pedidosPorRegiao={{ 'Sudeste': [pedidoMock] }}
          />
          <PedidosAprovacaoStats
            pendentes={[pedidoMock]}
            aprovados={[]}
            negados={[]}
            onGerenciarAprovacoes={() => {}}
            onNotifyWhatsApp={() => {}}
            onNotifyEmail={() => {}}
          />
          <PedidosEntregaDetalhesDialog
            open={false}
            onOpenChange={() => {}}
            entregaSelecionada={null}
            permissoes={{ podeConfirmarEntrega: true }}
            entregas={[]}
          />
          <RetiradaConfirmDialog
            detalhesOpen={false}
            setDetalhesOpen={() => {}}
            pedidoSelecionado={null}
            nomeRecebedor=""
            setNomeRecebedor={() => {}}
            docRecebedor=""
            setDocRecebedor={() => {}}
            observacoes=""
            setObservacoes={() => {}}
            handleConfirmarRetirada={() => {}}
            confirmarRetiradaMutation={{ isPending: false }}
          />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <WindowProvider>
            <App />
          </WindowProvider>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outJs,
    format: 'esm',
    jsx: 'automatic',
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true }),
    },
  });

  const jsCode = fs.readFileSync(outJs, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(jsCode);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 20 * 1024 * 1024 }
    );
    assert.ok(stdout.includes('Total para Entrega'), `Deveria renderizar PedidosEntregaKPIs. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('data-utils="true"'), 'Deveria validar comercialSafeData');
    assert.ok(stdout.includes('aguardando aprovação'), 'Deveria renderizar PedidosAprovacaoStats');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
