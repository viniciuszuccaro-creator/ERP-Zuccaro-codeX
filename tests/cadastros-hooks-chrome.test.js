import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/cadastros-hooks-chrome-');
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
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('cadastros/hooks (4 hooks recuperados) inicializam corretamente no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useCadastrosData, { CORE_ENTITIES, REF_ENTITIES, AUX_ENTITIES } from '@/components/cadastros/hooks/useCadastrosData';
    import useVisualizadorState from '@/components/cadastros/hooks/useVisualizadorState';
    import useVisualizadorQuery from '@/components/cadastros/hooks/useVisualizadorQuery';
    import useVisualizadorCRUD from '@/components/cadastros/hooks/useVisualizadorCRUD';

    function Harness() {
      const cadastros = useCadastrosData({ core: false, only: ['Cliente'] });
      const state = useVisualizadorState({ pageSizeProp: 25 });
      const query = useVisualizadorQuery({
        ENTITY: 'Cliente',
        readFilter: {},
        sortField: state.sortField,
        sortDir: state.sortDir,
        page: state.page,
        pageSize: state.pageSize,
        debouncedSearch: state.debouncedSearch,
        contextoValido: false,
        canViewCadastro: false,
        lastGoodData: state.lastGoodData,
        everLoadedRef: state.everLoadedRef,
      });
      const crud = useVisualizadorCRUD({
        ENTITY: 'Cliente',
        canCreateCadastro: false,
        canEditCadastro: false,
        canDeleteCadastro: false,
      });

      return (
        <div data-testid="hooks-summary">
          {JSON.stringify({
            coreCount: CORE_ENTITIES.length,
            refCount: REF_ENTITIES.length,
            auxCount: AUX_ENTITIES.length,
            hasClienteKey: Array.isArray(cadastros.data.Cliente),
            pageSize: state.pageSize,
            queryStatus: query.status,
            hasPersist: typeof crud.handlePersistSubmit === 'function',
          })}
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <Harness />
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /"coreCount":15/);
  assert.match(dom, /"refCount":19/);
  assert.match(dom, /"auxCount":22/);
  assert.match(dom, /"hasClienteKey":true/);
  assert.match(dom, /"pageSize":25/);
  assert.match(dom, /"hasPersist":true/);
});
