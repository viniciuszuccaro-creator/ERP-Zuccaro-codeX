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

test('VisualizadorBody, tableFormatters e TabelaPreco tabs renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-viz-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useRef, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import VisualizadorBody from '@/components/cadastros/VisualizadorBody';
    import TabelaPrecoCalculoTab from '@/components/cadastros/TabelaPrecoCalculoTab';
    import TabelaPrecoItensTab from '@/components/cadastros/TabelaPrecoItensTab';
    import { fmtValueText } from '@/components/cadastros/utils/tableFormatters';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const cols = [
      { field: 'nome', label: 'Nome' },
      { field: 'status', label: 'Status' },
      { field: 'valor', label: 'Valor', type: 'currency' },
    ];
    const items = [{ id: '1', nome: 'Aço Brasil', status: 'Ativo', valor: 150.5 }];

    function App() {
      const [search, setSearch] = useState('');
      const [page, setPage] = useState(1);
      const [pageSize, setPageSize] = useState(20);
      const [regra, setRegra] = useState({ base: 'custo_medio', tipo: 'markup', valor: 30, markup_por_setor: {} });
      const everLoadedRef = useRef(true);
      const lastGoodData = useRef(items);

      return (
        <div className="p-4 space-y-6">
          <div id="fmt-check">{fmtValueText(true, { field: 'ativo' })}</div>
          <VisualizadorBody
            ENTITY="Cliente"
            TITULO="Clientes"
            COLUMNS={cols}
            totalCount={1}
            countsLoading={false}
            hasMore={false}
            search={search}
            setSearch={setSearch}
            pageSize={pageSize}
            setPageSize={setPageSize}
            setPage={setPage}
            sortField="updated_date"
            sortDir="desc"
            handleSortDropdown={() => {}}
            isFetching={false}
            items={items}
            onRefresh={() => {}}
            contextoValido={true}
            canCreateCadastro={true}
            canExportCadastro={true}
            effSelectedCount={0}
            canDeleteCadastro={true}
            isError={false}
            everLoadedRef={everLoadedRef}
            lastGoodData={lastGoodData}
            debouncedSearch=""
            handleSort={() => {}}
            isItemSelected={() => false}
            handleItemCheck={() => {}}
            allPageSelected={false}
            somePageSelected={false}
            handleToggleSelectPage={() => {}}
            canEditCadastro={true}
            onEdit={() => {}}
            onDelete={() => {}}
            page={page}
          />
          <TabelaPrecoCalculoTab
            regraCalculo={regra}
            setRegraCalculo={setRegra}
            calculando={false}
            itensTabela={[{ produto_descricao: 'Vergalhão 10mm', custo_base: 50, preco: 65, margem_percentual: 23 }]}
            handleRecalcularPrecos={() => {}}
            handleSugerirPrecosIA={() => {}}
          />
          <TabelaPrecoItensTab
            modoInclusao="lote"
            setModoInclusao={() => {}}
            searchProduto=""
            setSearchProduto={() => {}}
            produtosFiltrados={[]}
            filtroLote={{}}
            setFiltroLote={() => {}}
            setoresAtividade={[]}
            gruposProduto={[]}
            marcas={[]}
            produtosDisponiveis={[]}
            produtos={[]}
            itensTabela={[]}
          />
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
    assert.match(stdout, /Aço Brasil/);
    assert.match(stdout, /Motor de Cálculo Manual/);
    assert.match(stdout, /Filtros por Dupla Classificação/);
    assert.match(stdout, /<div id="fmt-check">Sim<\/div>/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
