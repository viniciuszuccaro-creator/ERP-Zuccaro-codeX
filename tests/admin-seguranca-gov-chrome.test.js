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

test('seguranca-governanca cards e SecurityMetricsPanel renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-seg-gov-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import Fase1StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase1StatusCard';
    import Fase2StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase2StatusCard';
    import Fase3StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase3StatusCard';
    import Fase4StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase4StatusCard';
    import Fase5StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase5StatusCard';
    import SecurityMetricsPanel from '@/components/administracao-sistema/seguranca-governanca/SecurityMetricsPanel';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <div className="p-4 space-y-6">
            <Fase1StatusCard />
            <Fase2StatusCard />
            <Fase3StatusCard />
            <Fase4StatusCard />
            <Fase5StatusCard />
            <SecurityMetricsPanel />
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
    assert.match(stdout, /Fase 1 — Segurança &amp; RBAC/);
    assert.match(stdout, /Fase 2 — Multi-empresa/);
    assert.match(stdout, /Fase 3 — Orquestração de Módulos/);
    assert.match(stdout, /Fase 4 — Omnicanal Integrado/);
    assert.match(stdout, /Fase 5 — Marketplace &amp; Integrações/);
    assert.match(stdout, /Segurança em Tempo Real/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
