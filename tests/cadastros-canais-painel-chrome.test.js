import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

test('cadastros/canais-origem e painel-dinamico-cliente renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-canais-painel-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import CanaisKPIs from '@/components/cadastros/canais-origem/CanaisKPIs';
    import CanaisPerformanceTable from '@/components/cadastros/canais-origem/CanaisPerformanceTable';
    import CanaisCharts from '@/components/cadastros/canais-origem/CanaisCharts';
    import useDashboardCanais from '@/components/cadastros/canais-origem/useDashboardCanais';
    import PainelClienteColunaInfo from '@/components/cadastros/painel-dinamico-cliente/PainelClienteColunaInfo';
    import PainelClienteColunaHistorico from '@/components/cadastros/painel-dinamico-cliente/PainelClienteColunaHistorico';
    import PainelClienteColunaTabs from '@/components/cadastros/painel-dinamico-cliente/PainelClienteColunaTabs';
    import usePainelDinamicoCliente from '@/components/cadastros/painel-dinamico-cliente/usePainelDinamicoCliente';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const clienteMock = {
      id: 'c1',
      nome_fantasia: 'Construtora Beta',
      vendedor_responsavel: 'João',
      condicao_comercial: { limite_credito: 20000, condicao_pagamento: '30 dias' },
      locais_entrega: [{ apelido: 'Obra Sul', logradouro: 'Rua A', numero: '10', bairro: 'Centro', cidade: 'Curitiba', estado: 'PR', principal: true }],
    };

    function App() {
      const dash = useDashboardCanais();
      const painel = usePainelDinamicoCliente(clienteMock, false);
      const metricasMock = {
        ERP: { nome: 'ERP', canal: 'ERP', tipo: 'Manual', cor: 'blue', ativo: true, totalPedidos: 4, valorTotal: 12000, pedidosAprovados: 3, taxaConversao: 75, ticketMedio: 3000 },
      };

      return (
        <div className="p-4 space-y-6">
          <CanaisKPIs canaisAtivos={[metricasMock.ERP]} totalGeralPedidos={4} totalGeralValor={12000} />
          <CanaisPerformanceTable metricas={metricasMock} totalGeralPedidos={4} CORES={dash.CORES} />
          <CanaisCharts dadosBarras={[metricasMock.ERP]} dadosPizza={[{ name: 'ERP', value: 4 }]} metricas={metricasMock} CORES={dash.CORES} insights={[{ tipo: 'info', texto: 'Canal ERP ativo' }]} />
          <PainelClienteColunaInfo cliente={clienteMock} totalEmAberto={painel.totalEmAberto} />
          <PainelClienteColunaHistorico clienteId="c1" />
          <PainelClienteColunaTabs cliente={clienteMock} pedidos={painel.pedidos} />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <App />
          </UserProvider>
        </QueryClientProvider>
      </MemoryRouter>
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
    loader: { '.png': 'dataurl' },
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
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Performance por Canal/);
    assert.match(stdout, /Canal ERP ativo/);
    assert.match(stdout, /Histórico de Atividades/);
    assert.match(stdout, /Obra Sul/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
