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
  const tmpDir = await fs.mkdtemp('/tmp/contratos-views-chrome-');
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

test('contratos views e useContratoActions renderizam no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ContratosKPIs from '@/components/contratos/ContratosKPIs';
    import ContratosIAPanel from '@/components/contratos/ContratosIAPanel';
    import ContratoViewDialog from '@/components/contratos/ContratoViewDialog';
    import ContratoHistoryDialog from '@/components/contratos/ContratoHistoryDialog';
    import { useContratoActions } from '@/components/contratos/useContratoActions';

    const contratos = [
      {
        id: 'ctr-1',
        numero_contrato: 'CTR-2026-001',
        status: 'Vigente',
        tipo: 'Fornecimento',
        parte_contratante: 'Construtora Beta',
        objeto: 'Fornecimento contínuo de aço',
        valor_mensal: 12500,
        valor_total: 150000,
        data_inicio: '2026-01-10T12:00:00Z',
        data_fim: '2027-01-10T12:00:00Z',
        vigencia_meses: 12,
        forma_pagamento: 'Boleto',
        dia_vencimento: 15,
        indice_reajuste: 'IGPM',
        percentual_reajuste: 4.5,
        renovacao_automatica: true,
        prazo_aviso_renovacao: 30,
        historico_renovacoes: [
          {
            data_renovacao: '2026-01-10T12:00:00Z',
            usuario: 'Admin',
            valor_anterior: 11000,
            valor_novo: 12500,
            percentual_reajuste: 4.5,
            indice_utilizado: 'IGPM',
            observacao: 'Reajuste anual',
          },
        ],
      },
    ];

    function Harness() {
      useContratoActions({ contratos: [], empresaAtual: { id: 'emp-1' }, groupId: 'grp-1', user: null });
      return (
        <div>
          <ContratosKPIs contratos={contratos} />
          <ContratosIAPanel contratos={contratos} />
          <ContratoViewDialog contrato={contratos[0]} onClose={() => {}} />
          <ContratoHistoryDialog contrato={contratos[0]} open={true} onOpenChange={() => {}} />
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
  assert.match(dom, /CTR-2026-001/);
  assert.match(dom, /Construtora Beta/);
  assert.match(dom, /IA Contratos/);
  assert.match(dom, /Detalhes do Contrato/);
  assert.match(dom, /Histórico do Contrato/);
});
