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

test('cadastros/config e cadastros/hooks funcionam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-hooks-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { ENTITY_CODE_FIELD } from '@/components/cadastros/config/entityCodeFields';
    import { DEFAULT_FORM_COMPONENTS, SHARED_ENTITIES } from '@/components/cadastros/config/visualizadorConfig';
    import { useCadastrosData } from '@/components/cadastros/hooks/useCadastrosData';
    import useVisualizadorState from '@/components/cadastros/hooks/useVisualizadorState';
    import useVisualizadorQuery from '@/components/cadastros/hooks/useVisualizadorQuery';
    import useVisualizadorCRUD from '@/components/cadastros/hooks/useVisualizadorCRUD';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const { data } = useCadastrosData({ only: ['Cliente', 'Produto'] });
      const state = useVisualizadorState({ pageSizeProp: 20 });
      const query = useVisualizadorQuery({
        ENTITY: 'Cliente',
        readFilter: {},
        sortField: state.sortField,
        sortDir: state.sortDir,
        page: state.page,
        pageSize: state.pageSize,
        debouncedSearch: '',
        empresaId: 'e1',
        groupId: 'g1',
        contextoValido: false,
        canViewCadastro: false,
        lastGoodData: state.lastGoodData,
        everLoadedRef: state.everLoadedRef,
      });
      const crud = useVisualizadorCRUD({
        ENTITY: 'Cliente',
        editItem: null,
        empresaId: 'e1',
        groupId: 'g1',
        isSimple: false,
        canCreateCadastro: true,
        canEditCadastro: true,
        canDeleteCadastro: false,
        createInContext: async () => ({}),
        updateInContext: async () => ({}),
        deleteInContext: async () => ({}),
        handleCloseForm: () => {},
        setIsSaving: state.setIsSaving,
        setNextCode: state.setNextCode,
      });
      return (
        <div id="hooks-ok" className="p-4">
          <span>code:{ENTITY_CODE_FIELD.Cliente}</span>
          <span>forms:{Object.keys(DEFAULT_FORM_COMPONENTS).length}</span>
          <span>shared:{SHARED_ENTITIES.size}</span>
          <span>items:{query.items.length}</span>
          <span>clientes:{data.Cliente.length}</span>
          <span>crud:{typeof crud.handlePersistSubmit}</span>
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
    assert.match(stdout, /code:codigo/);
    assert.match(stdout, /forms:8/);
    assert.match(stdout, /shared:3/);
    assert.match(stdout, /crud:function/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
