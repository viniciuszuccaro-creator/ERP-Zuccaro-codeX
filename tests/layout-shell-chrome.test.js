import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/layout-shell-chrome-');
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
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { maxBuffer: 10 * 1024 * 1024 }
    );
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('layout shell (header, sidebar, main content, effects, rbac wrapper) renderiza no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React, { useRef } from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import { SidebarProvider } from '@/components/ui/sidebar';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import { LayoutDashboard } from 'lucide-react';
    import LanguageSwitcher from '@/components/layout/LanguageSwitcher';
    import LayoutHeaderBar from '@/components/layout/LayoutHeaderBar';
    import LayoutSidebar from '@/components/layout/LayoutSidebar';
    import LayoutMainContent from '@/components/layout/LayoutMainContent';
    import LayoutEffects from '@/components/layout/LayoutEffects';
    import LayoutRBACWrapper from '@/components/layout/LayoutRBACWrapper';

    function Harness() {
      const contextRef = useRef({ user: { id: 'u-1', role: 'admin' }, empresaAtual: null, grupoAtual: null, contexto: 'empresa' });
      return (
        <div className="flex w-full min-h-screen">
          <LayoutSidebar
            groupedItems={{
              principal: [{ title: 'Painel', url: '/Dashboard', icon: LayoutDashboard }],
            }}
          />
          <div className="flex-1 flex flex-col">
            <LayoutHeaderBar
              isOffline={true}
              contexto="empresa"
              empresaAtual={null}
              setPesquisaOpen={() => {}}
            />
            <LanguageSwitcher />
            <LayoutMainContent moduleName="Dashboard" currentPageName="Dashboard">
              <div>Conteúdo Principal do ERP</div>
            </LayoutMainContent>
          </div>
          <LayoutEffects
            user={null}
            empresaAtual={null}
            grupoAtual={null}
            moduleName="Dashboard"
            currentPageName="Dashboard"
            isOffline={false}
            setIsOffline={() => {}}
            setIntegracoesOk={() => {}}
          />
          <LayoutRBACWrapper
            user={null}
            empresaAtual={null}
            grupoAtual={null}
            contexto="empresa"
            contextRef={contextRef}
          />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <MemoryRouter>
          <QueryClientProvider client={qc}>
            <UserProvider>
              <WindowProvider>
                <TooltipProvider>
                  <SidebarProvider>
                    <Harness />
                  </SidebarProvider>
                </TooltipProvider>
              </WindowProvider>
            </UserProvider>
          </QueryClientProvider>
        </MemoryRouter>
      </ErrorBoundary>
    );
  `);

  assert.doesNotMatch(dom, /data-error="true"/);
  assert.match(dom, /ERP Zuccaro/);
  assert.match(dom, /Painel/);
  assert.match(dom, /Modo offline: exibindo dados em cache/);
  assert.match(dom, /Selecione uma empresa para carregar os dados/);
});
