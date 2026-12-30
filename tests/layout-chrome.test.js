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

test('LayoutSidebar, LayoutEffects e LayoutRBACWrapper renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'layout-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useRef, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { Home } from 'lucide-react';
    import { UserProvider } from '@/components/lib/UserContext';
    import { SidebarProvider } from '@/components/ui/sidebar';
    import LayoutSidebar from '@/components/layout/LayoutSidebar';
    import LayoutEffects from '@/components/layout/LayoutEffects';
    import LayoutRBACWrapper from '@/components/layout/LayoutRBACWrapper';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [isOffline, setIsOffline] = useState(false);
      const [integracoesOk, setIntegracoesOk] = useState(true);
      const contextRef = useRef({ user: { id: 'u1', role: 'admin' }, empresaAtual: { id: 'e1' }, grupoAtual: { id: 'g1' }, contexto: 'empresa' });
      const groupedItems = {
        principal: [{ title: 'Dashboard', url: '/dashboard', icon: Home }],
      };

      return (
        <div className="flex min-h-screen" data-integracoes={String(integracoesOk)}>
          <LayoutEffects
            user={null}
            empresaAtual={{ id: 'e1' }}
            grupoAtual={{ id: 'g1' }}
            moduleName="Dashboard"
            currentPageName="Dashboard"
            isOffline={isOffline}
            setIsOffline={setIsOffline}
            setIntegracoesOk={setIntegracoesOk}
          />
          <LayoutRBACWrapper
            user={{ id: 'u1', role: 'admin' }}
            empresaAtual={{ id: 'e1' }}
            grupoAtual={{ id: 'g1' }}
            contexto="empresa"
            contextRef={contextRef}
          />
          <LayoutSidebar groupedItems={groupedItems} />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <SidebarProvider>
              <App />
            </SidebarProvider>
          </UserProvider>
        </QueryClientProvider>
      </MemoryRouter>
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
    assert.match(stdout, /ERP Zuccaro/);
    assert.match(stdout, /V22 • Sistema Completo/);
    assert.match(stdout, /Dashboard/);
    assert.match(stdout, /data-integracoes="(true|false)"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
