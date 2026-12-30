import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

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

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: 'V22 • Sistema Completo',
    tmpDir,
  });
  assert.match(dom, /ERP Zuccaro/);
  assert.match(dom, /V22 • Sistema Completo/);
  assert.match(dom, /Dashboard/);
  assert.match(dom, /data-integracoes="(true|false)"/);
});
