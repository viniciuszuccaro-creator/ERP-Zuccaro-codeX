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

test('ParametrosGeraisPanel e ToggleConfigGlobal renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-config-gerais-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ParametrosGeraisPanel from '@/components/administracao-sistema/configuracoes-gerais/ParametrosGeraisPanel';
    import ToggleConfigGlobal from '@/components/sistema/ToggleConfigGlobal';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <div className="p-4 space-y-6">
            <ParametrosGeraisPanel />
            <ToggleConfigGlobal configKey="teste_chrome" label="Toggle Isolado Chrome" description="Descrição teste" defaultValue={true} />
          </div>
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
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Configurações Globais do Sistema/);
    assert.match(stdout, /Segurança &amp; RBAC/);
    assert.match(stdout, /Toggle Isolado Chrome/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
