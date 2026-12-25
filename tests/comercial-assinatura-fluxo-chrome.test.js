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

test('comercial assinatura eletronica e automacao fluxo renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-assinatura-chrome-'));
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
    import AssinaturaCanvas from '@/components/comercial/assinatura-eletronica/AssinaturaCanvas';
    import AssinaturaFormFields from '@/components/comercial/assinatura-eletronica/AssinaturaFormFields';
    import AssinaturaMetaCard from '@/components/comercial/assinatura-eletronica/AssinaturaMetaCard';
    import AssinaturaSuccessView from '@/components/comercial/assinatura-eletronica/AssinaturaSuccessView';
    import useAssinaturaCanvas from '@/components/comercial/assinatura-eletronica/useAssinaturaCanvas';
    import useAssinaturaData from '@/components/comercial/assinatura-eletronica/useAssinaturaData';
    import FluxoActions from '@/components/comercial/automacao-fluxo/FluxoActions';
    import FluxoEtapas from '@/components/comercial/automacao-fluxo/FluxoEtapas';
    import FluxoLogs from '@/components/comercial/automacao-fluxo/FluxoLogs';
    import useAutomacaoFluxo from '@/components/comercial/automacao-fluxo/useAutomacaoFluxo';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    function App() {
      const canvas = useAssinaturaCanvas();
      const assinatura = useAssinaturaData(false);
      const fluxo = useAutomacaoFluxo({ id: 'ped-1', empresa_id: 'e1' }, 'e1', () => {}, false);

      return (
        <div id="comercial-assinatura-fluxo-root" className="p-4 space-y-4">
          <AssinaturaFormFields
            dadosAssinatura={assinatura.dadosAssinatura}
            setDadosAssinatura={assinatura.setDadosAssinatura}
          />
          <AssinaturaCanvas
            canvasRef={canvas.canvasRef}
            assinaturaVazia={canvas.assinaturaVazia}
            onIniciarDesenho={canvas.iniciarDesenho}
            onDesenhar={canvas.desenhar}
            onPararDesenho={canvas.pararDesenho}
            onLimpar={canvas.limparAssinatura}
          />
          <AssinaturaMetaCard
            dadosAssinatura={{ ...assinatura.dadosAssinatura, dispositivo: 'Desktop', navegador: 'Chrome', ip_address: '127.0.0.1' }}
            documentoId="hash-sha256-abcdef123456"
          />
          <AssinaturaSuccessView
            dadosAssinatura={{ nome_completo: 'Vinicius Zuccaro', cpf: '123.456.789-00', dispositivo: 'Desktop', navegador: 'Chrome', ip_address: '127.0.0.1' }}
            onBaixar={() => {}}
            onConcluir={() => {}}
          />
          <FluxoEtapas etapaConcluida={{ estoque: true, financeiro: false, logistica: false, status: false }} executando={false} />
          <FluxoActions executando={fluxo.executando} progresso={fluxo.progresso} permitido={fluxo.permitido} onExecutar={fluxo.executarFluxoCompleto} />
          <FluxoLogs logs={[{ mensagem: 'Estoque reservado', tipo: 'success', timestamp: new Date('2026-12-25T10:00:00Z') }]} />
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
    assert.ok(stdout.includes('Desenhe sua assinatura *'), `Deveria renderizar AssinaturaCanvas. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('Nome Completo *'), 'Deveria renderizar AssinaturaFormFields');
    assert.ok(stdout.includes('Hash SHA-256'), 'Deveria renderizar AssinaturaMetaCard');
    assert.ok(stdout.includes('Documento Assinado!'), 'Deveria renderizar AssinaturaSuccessView');
    assert.ok(stdout.includes('Baixa de Estoque'), 'Deveria renderizar FluxoEtapas');
    assert.ok(stdout.includes('Pronto para executar?'), 'Deveria renderizar FluxoActions');
    assert.ok(stdout.includes('Estoque reservado'), 'Deveria renderizar FluxoLogs');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
