import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/mobile-views-chrome-');
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outPath = path.join(tmpDir, 'bundle.js');
  await fs.writeFile(entryPath, entrySource, 'utf8');

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outPath,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': '{}',
    },
  });

  const bundle = await fs.readFile(outPath, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { maxBuffer: 10 * 1024 * 1024 }
    );
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('mobile views e producao-mobile renderizam no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import EntregaListaView from '@/components/mobile/EntregaListaView';
    import EntregaAtivaView from '@/components/mobile/EntregaAtivaView';
    import OpListView from '@/components/mobile/producao-mobile/OpListView';
    import ItensOpView from '@/components/mobile/producao-mobile/ItensOpView';
    import ApontamentoFormView from '@/components/mobile/producao-mobile/ApontamentoFormView';

    const entrega = {
      id: 'ent-1',
      cliente_nome: 'Construtora Horizonte',
      numero_pedido: 'PED-901',
      volumes: 4,
      peso_total_kg: 125.5,
      endereco_entrega_completo: {
        logradouro: 'Av. Paulista',
        numero: '1000',
        bairro: 'Bela Vista',
        cidade: 'São Paulo',
        estado: 'SP',
        cep: '01310-100',
      },
    };

    const op = {
      id: 'op-1',
      numero_op: 'OP-2026-01',
      numero_pedido: 'PED-901',
      cliente_nome: 'Construtora Horizonte',
      prioridade: 'Alta',
      status: 'Em Corte',
      percentual_conclusao: 50,
      peso_teorico_total_kg: 500,
      peso_real_total_kg: 250,
      itens_producao: [
        {
          id: 'it-1',
          elemento: 'Viga V1',
          tipo_peca: 'Corte e Dobra',
          quantidade_pecas: 12,
          bitola_principal: '10mm',
          peso_teorico_total: 120,
          apontado: false,
        },
      ],
    };

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <TooltipProvider>
            <div>
              <EntregaListaView
                minhasEntregas={[entrega]}
                localizacao={{ latitude: -23.56, longitude: -46.65, precisao: 12 }}
                isOffline={true}
                operacoesPendentes={2}
                smsNumero="28900"
                setSmsNumero={() => {}}
                iniciarEntrega={() => {}}
                user={{ full_name: 'João Motorista' }}
              />
              <EntregaAtivaView
                entregaAtual={entrega}
                localizacao={{ latitude: -23.56, longitude: -46.65 }}
                isOffline={false}
                smsNumero=""
                setSmsNumero={() => {}}
                fotoComprovante={null}
                tirarFoto={() => {}}
                registrarOcorrencia={() => {}}
                registrarReversa={() => {}}
                concluirComprovante={() => {}}
                enfileirarComprovante={() => {}}
                reversaMotivo="Recusa Total"
                setReversaMotivo={() => {}}
                reversaQtd={0}
                setReversaQtd={() => {}}
                reversaValor={0}
                setReversaValor={() => {}}
                onVoltar={() => {}}
              />
              <OpListView
                user={{ full_name: 'Carlos Operador' }}
                ops={[op]}
                isLoading={false}
                onSelectOp={() => {}}
                onEscanearQR={() => {}}
              />
              <ItensOpView
                opSelecionada={op}
                onSelectItem={() => {}}
                onVoltar={() => {}}
                onFinalizar={() => {}}
                podeExpedir={true}
                isEnviando={false}
              />
              <ApontamentoFormView
                opSelecionada={op}
                itemSelecionado={op.itens_producao[0]}
                apontamento={{
                  setor: 'Em Corte',
                  quantidade_produzida: 12,
                  peso_produzido_kg: 120,
                  tempo_minutos: 30,
                  observacoes: '',
                }}
                setApontamento={() => {}}
                onSubmit={(e) => e.preventDefault()}
                onVoltar={() => {}}
                onCancel={() => {}}
                isSaving={false}
                podeApontar={false}
              />
            </div>
            </TooltipProvider>
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  `);

  assert.match(dom, /Minhas Entregas/);
  assert.match(dom, /Entrega em Andamento/);
  assert.match(dom, /Construtora Horizonte/);
  assert.match(dom, /OP-2026-01/);
  assert.match(dom, /Viga V1/);
  assert.match(dom, /Você não tem permissão para registrar apontamentos/);
});
