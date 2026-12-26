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

test('comercial comissoes-tab, config e corte-dobra-ia renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-comissoes-chrome-'));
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
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import ComissoesKPIs from '@/components/comercial/comissoes-tab/ComissoesKPIs';
    import ComissoesTable from '@/components/comercial/comissoes-tab/ComissoesTable';
    import useComissoesTab from '@/components/comercial/comissoes-tab/useComissoesTab';
    import { COMERCIAL_LIST_LIMIT } from '@/components/comercial/config/comercialQueryConfig';
    import PosicaoForm from '@/components/comercial/corte-dobra-ia/PosicaoForm';
    import PosicoesTable from '@/components/comercial/corte-dobra-ia/PosicoesTable';
    import UploadIACard from '@/components/comercial/corte-dobra-ia/UploadIACard';
    import useCorteDobraIA from '@/components/comercial/corte-dobra-ia/useCorteDobraIA';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const comissoesMock = [
      {
        id: 'com-1',
        vendedor: 'João Vendedor',
        numero_pedido: 'PED-901',
        data_venda: '2026-12-20T10:00:00Z',
        valor_venda: 10000,
        percentual_comissao: 3,
        valor_comissao: 300,
        status: 'Pendente',
        empresa_id: 'e1',
      }
    ];

    function App() {
      const [formData, setFormData] = useState({
        empresa_id: 'e1',
        group_id: 'g1',
        itens_corte_dobra: [
          { codigo: 'N1', bitola: '10', formato: 'L', medidas: { A: 50, B: 20 }, quantidade: 10, peso_kg: 4.3, etapa_obra_nome: 'Fundação' }
        ],
      });

      const comissoesHook = useComissoesTab({ comissoes: comissoesMock });
      const corteHook = useCorteDobraIA(formData, setFormData, 'e1');

      return (
        <div id="comercial-comissoes-root" className="p-4 space-y-4">
          <div data-limit={COMERCIAL_LIST_LIMIT} />
          <ComissoesKPIs
            pendentes={comissoesHook.comissoesPendentes}
            aprovadas={comissoesHook.comissoesAprovadas}
            totalPendente={comissoesHook.totalPendente}
            totalPago={comissoesHook.totalPago}
          />
          <ComissoesTable
            comissoes={comissoesHook.comissoesFiltradas}
            onAprovar={comissoesHook.handleAprovar}
            onRecusar={comissoesHook.handleRecusar}
            onPagar={comissoesHook.handlePagar}
            empresas={[{ id: 'e1', nome_fantasia: 'Zuccaro Matriz' }]}
            pedidos={[]}
          />
          <UploadIACard
            onUpload={corteHook.handleUploadIA}
            processandoIA={corteHook.processandoIA}
            previewPosicoes={corteHook.previewPosicoes}
            onConfirmar={corteHook.confirmarImportacaoIA}
            onCancelar={corteHook.cancelarImportacaoIA}
          />
          <PosicaoForm
            editando={corteHook.editando}
            setEditando={corteHook.setEditando}
            bitolas={[{ id: 'b1', bitola_diametro_mm: 10, tipo_aco: 'CA-50' }]}
            onSave={corteHook.salvarPosicao}
            onAdd={corteHook.adicionarManual}
          />
          <PosicoesTable
            itens={formData.itens_corte_dobra}
            onRemover={corteHook.removerPosicao}
            onConsolidar={corteHook.consolidarPorEtapa}
            onSelecionar={corteHook.setPosicaoSelecionada}
            posicaoSelecionada={corteHook.posicaoSelecionada}
            onNext={() => {}}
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
    assert.ok(stdout.includes('aguardando aprovação'), `Deveria renderizar ComissoesKPIs. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('João Vendedor'), 'Deveria renderizar ComissoesTable');
    assert.ok(stdout.includes('Upload com IA (DWG/PDF)'), 'Deveria renderizar UploadIACard');
    assert.ok(stdout.includes('Adicionar Posição Manual'), 'Deveria renderizar PosicaoForm');
    assert.ok(stdout.includes('Planilha de Posições (1)'), 'Deveria renderizar PosicoesTable');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
