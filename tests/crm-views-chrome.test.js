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
  const tmpDir = await fs.mkdtemp('/tmp/crm-views-chrome-');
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

test('crm views e helpers renderizam no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import CRMIAPanel from '@/components/crm/CRMIAPanel';
    import InteracoesListagem from '@/components/crm/InteracoesListagem';
    import OportunidadesListagem from '@/components/crm/OportunidadesListagem';
    import { safeArray, safeNumber, isOpenOpportunity } from '@/components/crm/utils/crmSafeData';
    import { CRM_LIST_LIMIT } from '@/components/crm/config/crmQueryConfig';

    const oportunidades = [
      {
        id: 'op-1',
        titulo: 'Fornecimento Obra Norte',
        cliente_nome: 'Construtora Norte',
        estagio: 'Proposta',
        valor: 32500,
        responsavel: 'Carlos Vendas',
      },
    ];
    const interacoes = [
      {
        id: 'int-1',
        tipo: 'WhatsApp',
        assunto: 'Follow-up Proposta',
        cliente_nome: 'Construtora Norte',
        responsavel: 'Carlos Vendas',
        data_interacao: '2026-12-25T14:00:00Z',
      },
    ];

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
            <WindowProvider>
              <div data-meta={\`\${safeArray(oportunidades).length}-\${safeNumber('10')}-\${isOpenOpportunity('Aberto')}-\${CRM_LIST_LIMIT}\`}>
                <CRMIAPanel oportunidades={oportunidades} clientes={[{ id: 'c1', status: 'Ativo' }]} interacoes={interacoes} />
                <InteracoesListagem interacoes={interacoes} />
                <OportunidadesListagem oportunidades={oportunidades} />
              </div>
            </WindowProvider>
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  `);

  assert.doesNotMatch(dom, /data-error="true"/);
  assert.match(dom, /data-meta="1-10-true-100"/);
  assert.match(dom, /IA CRM &amp; Pipeline/);
  assert.match(dom, /Follow-up Proposta/);
  assert.match(dom, /Fornecimento Obra Norte/);
  assert.match(dom, /32\.500,00/);
});
