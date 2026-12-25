import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');
const CHROME_BIN = '/usr/bin/google-chrome';

test('estoque views, importador e helpers renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'estoque-views-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { ESTOQUE_LIST_LIMIT } from '@/components/estoque/config/estoqueQueryConfig';
    import { isProdutoEstoqueBaixo } from '@/components/estoque/utils/estoqueSafeData';
    import { autoMapFromHeaders, makeKey } from '@/components/estoque/importador/importadorHelpers';
    import RecebimentoTable from '@/components/estoque/recebimento-tab/RecebimentoTable';
    import useRecebimentoTab from '@/components/estoque/recebimento-tab/useRecebimentoTab';
    import ImportadorDuplicidadesPanel from '@/components/estoque/importador/ImportadorDuplicidadesPanel';
    import ImportadorErrosPanel from '@/components/estoque/importador/ImportadorErrosPanel';
    import ImportadorMapeamentoPanel from '@/components/estoque/importador/ImportadorMapeamentoPanel';
    import ImportadorPreviewTable from '@/components/estoque/importador/ImportadorPreviewTable';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const recebimentos = [
        {
          id: 'r1',
          numero_recebimento: 'REC-001',
          data_recebimento: '2026-12-25T10:00:00Z',
          fornecedor: 'Gerdau Aços',
          numero_nf: '99812',
          itens: [{ produto_descricao: 'Vergalhão 10mm' }],
          responsavel_recebimento: 'Carlos',
          status: 'Aprovado',
        },
      ];
      const recHook = useRecebimentoTab(recebimentos, [], []);
      const [estrategia, setEstrategia] = useState('pular');
      const [escolhas, setEscolhas] = useState({});
      const [colMap, setColMap] = useState(autoMapFromHeaders(['Código', 'Descrição', 'Unidade']));
      const baixo = isProdutoEstoqueBaixo({ status: 'Ativo', estoque_atual: 0, estoque_reservado: 0 });
      const key = makeKey('emp-1', 'VER-10');

      return (
        <div id="estoque-root" data-limit={String(ESTOQUE_LIST_LIMIT)} data-baixo={String(baixo)}>
          <RecebimentoTable
            searchTerm={recHook.searchTerm}
            setSearchTerm={recHook.setSearchTerm}
            filteredRecebimentos={recHook.filteredRecebimentos}
            statusColors={recHook.statusColors}
            setViewingRecebimento={recHook.setViewingRecebimento}
          />
          <ImportadorMapeamentoPanel
            availableHeaders={['Código', 'Descrição', 'Unidade']}
            columnMap={colMap}
            setColumnMap={setColMap}
          />
          <ImportadorPreviewTable
            preview={[{ empresa_id: 'emp-1', codigo: 'VER-10', descricao: 'Vergalhão 10mm', unidade_medida: 'UN', estoque_minimo: 10, ncm: '72142000', custo_aquisicao: 42.5 }]}
            totalLinhas={1}
            invalidNCMKeys={new Set([key])}
            ncmSuggestions={{ [key]: '72142000' }}
            suggesting={false}
            importarParaTodasEmpresas={false}
            grupoId="grp-1"
            sugerirNCMsIA={() => {}}
            applyAllSuggestions={() => {}}
            applySuggestion={() => {}}
          />
          <ImportadorDuplicidadesPanel
            duplicidades={[{ empresa_id: 'emp-1', codigo: 'VER-10', existente: { descricao: 'Vergalhão Antigo' }, novo: { descricao: 'Vergalhão 10mm' } }]}
            estrategiaDuplicidadeGlobal={estrategia}
            setEstrategiaDuplicidadeGlobal={setEstrategia}
            escolhasDuplicidades={escolhas}
            setEscolhasDuplicidades={setEscolhas}
          />
          <ImportadorErrosPanel
            checando={false}
            validationErrors={[{ empresa_id: 'emp-1', codigo: 'ERR-1', motivo: 'NCM inválido' }]}
            downloadErrosCSV={() => {}}
          />
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
    `,
    'utf8'
  );

  await build({
    entryPoints: [entryFile],
    bundle: true,
    outfile: bundleFile,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });

  const bundleCode = await fs.readFile(bundleFile, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundleCode);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      CHROME_BIN,
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 10 * 1024 * 1024, timeout: 25000 }
    );
    assert.doesNotMatch(dom, /data-error="true"/);
    assert.match(dom, /REC-001/);
    assert.match(dom, /Gerdau Aços/);
    assert.match(dom, /Mapeamento automático de colunas/);
    assert.match(dom, /Vergalhão 10mm/);
    assert.match(dom, /Produtos duplicados \(1\)/);
    assert.match(dom, /Erros de validação \(1\)/);
    assert.match(dom, /data-limit="50"/);
    assert.match(dom, /data-baixo="true"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
