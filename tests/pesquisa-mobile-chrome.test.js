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

test('PesquisaUniversal/searchFilters e views de mobile renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pesq-mobile-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import { filterFunctions, resultMappers } from '@/components/PesquisaUniversal/searchFilters';
    import EntregaListaView from '@/components/mobile/EntregaListaView';
    import EntregaAtivaView from '@/components/mobile/EntregaAtivaView';
    import OpListView from '@/components/mobile/producao-mobile/OpListView';
    import ItensOpView from '@/components/mobile/producao-mobile/ItensOpView';
    import ApontamentoFormView from '@/components/mobile/producao-mobile/ApontamentoFormView';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const entrega = {
      id: 'ent-1',
      cliente_nome: 'Construtora Alpha',
      numero_pedido: 'PED-100',
      status: 'Em Trânsito',
      volumes: 4,
      peso_total_kg: 120.5,
      endereco_entrega_completo: { logradouro: 'Rua A', numero: '10', bairro: 'Centro', cidade: 'São Paulo', estado: 'SP', cep: '01000-000' },
    };

    const op = {
      id: 'op-1',
      numero_op: 'OP-2026-01',
      numero_pedido: 'PED-100',
      cliente_nome: 'Construtora Alpha',
      prioridade: 'Alta',
      status: 'Em Corte',
      percentual_conclusao: 50,
      peso_teorico_total_kg: 500,
      peso_real_total_kg: 250,
      itens_producao: [
        { elemento: 'V1', tipo_peca: 'Viga', quantidade_pecas: 10, bitola_principal: '10mm', peso_teorico_total: 250, apontado: false },
      ],
    };

    const hits = filterFunctions.Cliente([{ id: 'c1', nome: 'Construtora Alpha', cnpj: '123' }], 'alpha').map(resultMappers.Cliente);

    function App() {
      const [apontamento, setApontamento] = useState({ setor: 'Em Corte', quantidade_produzida: 5, peso_produzido_kg: 100, tempo_minutos: 30, observacoes: '' });
      return (
        <div className="p-4 space-y-6">
          <div data-search-hits={hits.length}>{hits[0]?.titulo}</div>
          <EntregaListaView minhasEntregas={[entrega]} isOffline={false} smsNumero="" setSmsNumero={() => {}} iniciarEntrega={() => {}} user={{ full_name: 'Motorista Teste' }} />
          <EntregaAtivaView entregaAtual={entrega} isOffline={false} smsNumero="" setSmsNumero={() => {}} tirarFoto={() => {}} registrarOcorrencia={() => {}} registrarReversa={() => {}} concluirComprovante={() => {}} enfileirarComprovante={() => {}} reversaMotivo="Recusa Total" setReversaMotivo={() => {}} reversaQtd={0} setReversaQtd={() => {}} reversaValor={0} setReversaValor={() => {}} onVoltar={() => {}} />
          <OpListView user={{ full_name: 'Operador Teste' }} ops={[op]} isLoading={false} onSelectOp={() => {}} onEscanearQR={() => {}} />
          <ItensOpView opSelecionada={op} onSelectItem={() => {}} onVoltar={() => {}} onFinalizar={() => {}} podeExpedir isEnviando={false} />
          <ApontamentoFormView opSelecionada={op} itemSelecionado={op.itens_producao[0]} apontamento={apontamento} setApontamento={setApontamento} onSubmit={(e) => e.preventDefault()} onVoltar={() => {}} onCancel={() => {}} isSaving={false} podeApontar />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err }; }
      render() {
        if (this.state.err) return <pre id="err">{String(this.state.err?.stack || this.state.err)}</pre>;
        return this.props.children;
      }
    }

    window.addEventListener('error', (e) => {
      const el = document.getElementById('root');
      if (el && !el.textContent) el.textContent = 'WINERR: ' + (e.error?.stack || e.message);
    });

    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <App />
            </TooltipProvider>
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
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
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /data-search-hits="1"/);
    assert.match(stdout, /Minhas Entregas/);
    assert.match(stdout, /Entrega em Andamento/);
    assert.match(stdout, /OP-2026-01/);
    assert.match(stdout, /Registrar Produção/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
