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

test('lib/contexto e lib/contexto-grupo funcionam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-contexto-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { sanitizeOnWrite, withFlowContext } from '@/components/lib/contexto/contextoCrud';
    import { createDistribuicaoHelpers } from '@/components/lib/contexto/contextoDistribuicao';
    import { normalizeSortField } from '@/components/lib/contexto/contextoSorts';
    import { buildContextFilter } from '@/components/lib/contexto/filterInContextFactory';
    import { writeContextoCache, readContextoCache } from '@/components/lib/contexto-grupo/contextoCache';
    import { useEmpresasDoGrupo } from '@/components/lib/contexto-grupo/useEmpresasDoGrupo';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const sanitized = sanitizeOnWrite({ nome: 'Teste<script>alert(1)</script>' });
    const stamped = withFlowContext({ valor: 100 }, { group_id: 'g1', empresa_id: 'e1' });
    const dist = createDistribuicaoHelpers([{ id: 'e1', nome_fantasia: 'Matriz' }]);
    const label = dist.obterLabelOrigem({ empresa_id: 'e1' });
    const sortField = normalizeSortField('Produto', 'código');
    const filter = buildContextFilter('Pedido', 'e1', 'g1', ['e1']);
    writeContextoCache({ user: { id: 'u1' }, contexto: 'empresa', grupoAtual: { id: 'g1' }, empresaAtual: { id: 'e1' } });
    const cached = readContextoCache();

    function App() {
      const empresas = useEmpresasDoGrupo(null, 'empresa');
      return (
        <div
          data-sanitized={sanitized.nome}
          data-group={stamped.group_id}
          data-label={label}
          data-sort={sortField}
          data-filter={String(Boolean(filter.$and))}
          data-cached={String(Boolean(cached?.user?.id))}
          data-empresas={empresas.length}
        >
          Contexto Helpers OK
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <App />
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
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ], { timeout: 15_000 });
    assert.match(stdout, /Contexto Helpers OK/);
    assert.match(stdout, /data-sanitized="Teste"/);
    assert.match(stdout, /data-group="g1"/);
    assert.match(stdout, /data-label="Matriz"/);
    assert.match(stdout, /data-sort="codigo"/);
    assert.match(stdout, /data-filter="true"/);
    assert.match(stdout, /data-cached="true"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
