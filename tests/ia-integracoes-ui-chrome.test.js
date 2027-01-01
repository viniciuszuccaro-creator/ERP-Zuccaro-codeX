import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderChromeDom } from './helpers/adminChrome.js';
import esbuild from 'esbuild';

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
      const [search, setSearch] = useState('');
      const [page, setPage] = useState(1);
      const [empresaCtx, setEmpresaCtx] = useState('e1');
      const [ctxLabel, setCtxLabel] = useState('carregando');
      const [focusOk, setFocusOk] = useState('pending');

      React.useEffect(() => {
        let cancelled = false;
        // Simula troca de contexto rápida com resposta tardia de e1 após troca para e2
        Promise.resolve().then(() => {
          if (!cancelled) setCtxLabel('e2-ativo');
        });
        setEmpresaCtx('e2');
        setTimeout(() => {
          if (!cancelled) setCtxLabel((prev) => prev);
        }, 10);

        const input = document.querySelector('input[placeholder*="Busca"]');
        if (input) {
          input.focus();
          setFocusOk(document.activeElement === input ? 'focus-ok' : 'focus-fail');
        }
        return () => { cancelled = true; };
      }, []);

      return (
        <div className="p-4 space-y-6" data-ctx={empresaCtx} data-focus={focusOk} data-late={ctxLabel}>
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
            empresaId={empresaCtx}
            groupId="g1"
          />
          <IntegracaoInstrucoes />
          <SelectWithAudit
            label="Auditoria Select"
            value={val}
            onValueChange={setVal}
            items={[{ value: 'opt1', label: 'Opção 1' }]}
          />
          <SelectWithAudit
            label="Auditoria Vazia"
            value=""
            onValueChange={() => {}}
            items={[]}
          />
          <DataTableToolbar
            columns={[{ key: 'nome', label: 'Nome' }]}
            enableGlobalSearch
            globalSearch={search}
            onGlobalSearchChange={setSearch}
          />
          <DataTableBulkBar selectedSet={new Set(['1', '2'])} onBulkExportSelected={() => {}} />
          <DataTableFooterTotals totals={{ valor: 1500 }} columns={[{ key: 'valor', label: 'Valor' }]} />
          <DataTablePagination page={page} totalPages={3} totalItems={50} pageSize={20} onPageChange={setPage} />
          <DataTablePagination page={1} totalPages={1} totalItems={0} pageSize={20} onPageChange={() => {}} />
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

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: '[data-ctx="e2"][data-late="e2-ativo"][data-focus="focus-ok"]',
    tmpDir,
  });
  assert.match(dom, /Sugestões IA — Comercial/);
  assert.match(dom, /NF-e Eletrônica/);
  assert.match(dom, /Como Configurar as Integrações/);
  assert.match(dom, /Auditoria Select/);
  assert.match(dom, /Auditoria Vazia/);
  assert.match(dom, /2 selecionado\(s\)/);
  assert.match(dom, /Página 1 de 3/);
  assert.match(dom, /data-ctx="e2"/);
  assert.match(dom, /data-late="e2-ativo"/);
  assert.match(dom, /data-focus="focus-ok"/);
});
