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

test('IAContextualModulo, status-integracoes, SelectWithAudit e ui/erp/dataTable renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ia-integ-ui-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import { FileText } from 'lucide-react';
    import IAContextualModulo from '@/components/ia/IAContextualModulo';
    import IntegracaoCard from '@/components/integracoes/status-integracoes/IntegracaoCard';
    import IntegracaoInstrucoes from '@/components/integracoes/status-integracoes/IntegracaoInstrucoes';
    import { SelectWithAudit } from '@/components/ui/SelectWithAudit';
    import DataTableBulkBar from '@/components/ui/erp/dataTable/DataTableBulkBar';
    import DataTableFooterTotals from '@/components/ui/erp/dataTable/DataTableFooterTotals';
    import DataTablePagination from '@/components/ui/erp/dataTable/DataTablePagination';
    import DataTableToolbar from '@/components/ui/erp/dataTable/DataTableToolbar';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [val, setVal] = useState('opt1');
      return (
        <div className="p-4 space-y-6">
          <IAContextualModulo modulo="Comercial" />
          <IntegracaoCard
            integracao={{
              id: 'nfe',
              icon: FileText,
              titulo: 'NF-e Eletrônica',
              descricao: 'Emissão automática',
              provedores: ['eNotas', 'NFe.io'],
              status: { configurado: true },
            }}
            empresaId="e1"
            groupId="g1"
          />
          <IntegracaoInstrucoes />
          <SelectWithAudit
            label="Auditoria Select"
            value={val}
            onValueChange={setVal}
            items={[{ value: 'opt1', label: 'Opção 1' }]}
          />
          <DataTableToolbar columns={[{ key: 'nome', label: 'Nome' }]} enableGlobalSearch />
          <DataTableBulkBar selectedSet={new Set(['1', '2'])} onBulkExportSelected={() => {}} />
          <DataTableFooterTotals totals={{ valor: 1500 }} columns={[{ key: 'valor', label: 'Valor' }]} />
          <DataTablePagination page={1} totalPages={3} totalItems={50} pageSize={20} onPageChange={() => {}} />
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
            <WindowProvider>
              <TooltipProvider>
                <App />
              </TooltipProvider>
            </WindowProvider>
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
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Sugestões IA — Comercial/);
    assert.match(stdout, /NF-e Eletrônica/);
    assert.match(stdout, /Como Configurar as Integrações/);
    assert.match(stdout, /Auditoria Select/);
    assert.match(stdout, /2 selecionado\(s\)/);
    assert.match(stdout, /Página 1 de 3/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
