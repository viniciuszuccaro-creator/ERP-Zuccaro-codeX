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
  const tmpDir = await fs.mkdtemp('/tmp/compras-views-chrome-');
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

test('compras views, cotacoes e hooks renderizam no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ComprasIAInsights from '@/components/compras/ComprasIAInsights';
    import CotacaoFormDialog from '@/components/compras/cotacoes/CotacaoFormDialog';
    import CotacaoComparativoDialog from '@/components/compras/cotacoes/CotacaoComparativoDialog';
    import useCotacoesTab from '@/components/compras/cotacoes/useCotacoesTab';
    import useOrdensCompraActions from '@/components/compras/ordens-compra/useOrdensCompraActions';

    const comparativo = {
      numero_cotacao: 'COT-001',
      itens: [{ produto_descricao: 'Vergalhão 10mm', quantidade: 100 }],
      propostas_recebidas: 1,
      fornecedores_convidados: 2,
      data_limite: '2026-12-30T12:00:00Z',
      propostas: [
        {
          fornecedor_id: 'forn-1',
          fornecedor_nome: 'AçoSul Ltda',
          data_proposta: '2026-12-25T12:00:00Z',
          prazo_entrega: 5,
          forma_pagamento: '30 dias',
          valor_total: 8950,
          itens: [{ produto_descricao: 'Vergalhão 10mm', preco_unitario: 89.5, valor_total: 8950 }],
        },
      ],
    };

    function Harness() {
      const cotHook = useCotacoesTab({ cotacoes: [], setCotacoes: () => {} });
      useOrdensCompraActions({ fornecedores: [], authUser: null });
      return (
        <div>
          <ComprasIAInsights
            fornecedores={[{ id: 'f1', status: 'Ativo' }]}
            ordensCompra={[{ id: 'oc1', status: 'Aprovada', valor_total: 5000 }]}
            solicitacoes={[]}
          />
          <CotacaoFormDialog
            dialogOpen={true}
            setDialogOpen={() => {}}
            formCotacao={cotHook.formCotacao}
            setFormCotacao={cotHook.setFormCotacao}
            handleSubmit={cotHook.handleSubmit}
            adicionarItem={cotHook.adicionarItem}
            removerItem={cotHook.removerItem}
            toggleFornecedor={cotHook.toggleFornecedor}
            produtos={[{ id: 'p1', codigo: 'P001', descricao: 'Vergalhão 10mm' }]}
            fornecedores={[{ id: 'forn-1', nome: 'AçoSul Ltda', status: 'Ativo', categoria: 'Aço', nota_media: 4.8 }]}
            criarCotacaoMutation={cotHook.criarCotacaoMutation}
          />
          <CotacaoComparativoDialog
            comparativoModal={comparativo}
            setComparativoModal={() => {}}
            gerarOrdemCompraMutation={cotHook.gerarOrdemCompraMutation}
            hasPermission={() => true}
            toast={() => {}}
          />
        </div>
      );
    }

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
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  `);

  assert.doesNotMatch(dom, /data-error="true"/);
  assert.match(dom, /IA Compras/);
  assert.match(dom, /Nova Cotação de Compras/);
  assert.match(dom, /Comparativo de Propostas - COT-001/);
  assert.match(dom, /AçoSul Ltda/);
  assert.match(dom, /8\.950,00/);
});
