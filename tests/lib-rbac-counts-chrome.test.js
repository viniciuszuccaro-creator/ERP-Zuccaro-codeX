import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('RBACRoute, useCountEntitiesOptimized e useCountEntitiesWithCircuitBreaker renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-rbac-counts-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { AuthProvider } from '@/lib/AuthContext';
    import { UserProvider } from '@/components/lib/UserContext';
    import RBACRoute from '@/components/lib/RBACRoute';
    import useCountEntitiesOptimized from '@/components/lib/useCountEntitiesOptimized';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const { circuitState, isProtected } = useCountEntitiesOptimized(['Cliente', 'Pedido']);
      return (
        <RBACRoute module="Sistema" action="ver">
          <div data-circuit={circuitState} data-protected={String(isProtected)}>
            Conteúdo Protegido RBAC
          </div>
        </RBACRoute>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err }; }
      render() {
        if (this.state.err) return <pre id="err">{String(this.state.err?.stack || this.state.err)}</pre>;
        return this.props.children;
      }
    }

    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <MemoryRouter initialEntries={['/']}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <UserProvider>
                <App />
              </UserProvider>
            </AuthProvider>
          </QueryClientProvider>
        </MemoryRouter>
      </ErrorBoundary>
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

  const html = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: '[data-circuit][data-protected], #err',
    tmpDir,
  });
  assert.match(html, /Conteúdo Protegido RBAC/);
  assert.match(html, /data-circuit="CLOSED"/);
  assert.match(html, /data-protected="false"/);
});
