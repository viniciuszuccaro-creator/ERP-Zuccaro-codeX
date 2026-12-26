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

test('comercial historico-cliente, itens-revenda, logistica-entrega e notas-fiscais-tab renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-hre-chrome-'));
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
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { Package } from 'lucide-react';
    import { UserProvider } from '@/components/lib/UserContext';
    import HistoricoListaCard from '@/components/comercial/historico-cliente/HistoricoListaCard';
    import { useHistoricoCliente } from '@/components/comercial/historico-cliente/useHistoricoCliente';
    import ItensRevendaBuscaCard from '@/components/comercial/itens-revenda/ItensRevendaBuscaCard';
    import ItensRevendaTabela from '@/components/comercial/itens-revenda/ItensRevendaTabela';
    import { useItensRevenda } from '@/components/comercial/itens-revenda/useItensRevenda';
    import EtapasEntregaCard from '@/components/comercial/logistica-entrega/EtapasEntregaCard';
    import FreteCard from '@/components/comercial/logistica-entrega/FreteCard';
    import NotasFiscaisDetailsDialog from '@/components/comercial/notas-fiscais-tab/NotasFiscaisDetailsDialog';
    import NotasFiscaisFormDialog from '@/components/comercial/notas-fiscais-tab/NotasFiscaisFormDialog';
    import NotasFiscaisKPIs from '@/components/comercial/notas-fiscais-tab/NotasFiscaisKPIs';
    import NotasFiscaisToolbar from '@/components/comercial/notas-fiscais-tab/NotasFiscaisToolbar';
    import useNotasFiscaisTab from '@/components/comercial/notas-fiscais-tab/useNotasFiscaisTab';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    function App() {
      const [formData, setFormData] = useState({
        cliente_id: 'cli-1',
        empresa_id: 'e1',
        group_id: 'g1',
        tipo_frete: 'CIF',
        valor_frete: 150,
        itens_revenda: [
          { codigo_sku: 'SKU-01', descricao: 'Barra CA-50 10mm', quantidade: 5, unidade_medida: 'UN', quantidade_kg: 30.85, preco_unitario: 45, desconto_item_percentual: 0, valor_item: 225, margem_percentual: 22.5 }
        ],
      });

      const histHook = useHistoricoCliente(formData);
      const revendaHook = useItensRevenda({ formData, setFormData });
      const nfHook = useNotasFiscaisTab();

      return (
        <div id="comercial-hre-root" className="p-4 space-y-4">
          <div data-total-pedidos={histHook.totalPedidos} />
          <HistoricoListaCard
            icon={Package}
            title="Pedidos Anteriores"
            items={[{ id: 'p1', numero_pedido: 'PED-100', status: 'Entregue', valor_total: 1200 }]}
            bgColor="bg-blue-50"
            badgeColors={{ Entregue: 'bg-green-600' }}
            getPrimaryText={(i) => i.numero_pedido}
            getSecondaryText={(i) => 'R$ ' + i.valor_total}
            getBadgeValue={(i) => i.status}
            emptyMessage="Sem pedidos"
          />
          <ItensRevendaBuscaCard
            search={revendaHook.search}
            setSearch={revendaHook.setSearch}
            produtosFiltrados={revendaHook.produtosFiltrados}
            selecionarProduto={revendaHook.selecionarProduto}
            copiarUltimoPedido={revendaHook.copiarUltimoPedido}
            formData={formData}
            produtoSelecionado={revendaHook.produtoSelecionado}
            quantidade={revendaHook.quantidade}
            setQuantidade={revendaHook.setQuantidade}
            unidadeVenda={revendaHook.unidadeVenda}
            setUnidadeVenda={revendaHook.setUnidadeVenda}
            descontoItem={revendaHook.descontoItem}
            setDescontoItem={revendaHook.setDescontoItem}
            opcoesUnidade={revendaHook.opcoesUnidade}
            adicionarItem={revendaHook.adicionarItem}
            sugerirQuantidadeIA={revendaHook.sugerirQuantidadeIA}
          />
          <ItensRevendaTabela
            itensRevenda={formData.itens_revenda}
            removerItem={revendaHook.removerItem}
            onNext={() => {}}
          />
          <EtapasEntregaCard
            etapas={[{ id: 'et1', sequencia: 1, nome_etapa: 'Etapa Fundação', status_etapa: 'Planejada', quantidade_total_itens: 5, peso_total_etapa_kg: 30.85, valor_total_etapa: 225 }]}
            totalItens={5}
            totalItensAlocados={5}
            onCriarEtapa={() => {}}
            onRemoverEtapa={() => {}}
          />
          <FreteCard
            formData={formData}
            setFormData={setFormData}
            freteGratis={false}
            onCalcularFrete={() => {}}
          />
          <NotasFiscaisKPIs notasList={[{ status: 'Autorizada', valor_total: 1500 }, { status: 'Cancelada', valor_total: 200 }]} />
          <NotasFiscaisToolbar
            searchTerm=""
            setSearchTerm={() => {}}
            statusFilter="todas"
            setStatusFilter={() => {}}
            tipoFilter="todas"
            setTipoFilter={() => {}}
          />
          <NotasFiscaisFormDialog
            isDialogOpen={nfHook.isDialogOpen}
            setIsDialogOpen={nfHook.setIsDialogOpen}
            selectedNF={nfHook.selectedNF}
            formData={nfHook.formData}
            setFormData={nfHook.setFormData}
            handleSubmit={nfHook.handleSubmit}
            resetForm={nfHook.resetForm}
            createMutation={nfHook.createMutation}
            updateMutation={nfHook.updateMutation}
          />
          <NotasFiscaisDetailsDialog viewingDetails={nfHook.viewingDetails} setViewingDetails={nfHook.setViewingDetails} />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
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
    assert.ok(stdout.includes('Pedidos Anteriores (1)'), `Deveria renderizar HistoricoListaCard. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('Adicionar Produto de Revenda'), 'Deveria renderizar ItensRevendaBuscaCard');
    assert.ok(stdout.includes('Barra CA-50 10mm'), 'Deveria renderizar ItensRevendaTabela');
    assert.ok(stdout.includes('Etapa Fundação'), 'Deveria renderizar EtapasEntregaCard');
    assert.ok(stdout.includes('Informações de Frete'), 'Deveria renderizar FreteCard');
    assert.ok(stdout.includes('Total Emitidas'), 'Deveria renderizar NotasFiscaisKPIs');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
