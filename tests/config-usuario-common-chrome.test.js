import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(import.meta.dirname, '..');

test('configuracoes-usuario e SemEmpresaBanner renderizam no Chrome real', async () => {
  const outDir = '/tmp/test-config-usuario-common';
  fs.mkdirSync(outDir, { recursive: true });
  const entry = path.join(outDir, 'entry.jsx');

  fs.writeFileSync(
    entry,
    `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import SemEmpresaBanner from '@/components/common/SemEmpresaBanner';
    import ConfigTabAparencia from '@/components/configuracoes-usuario/ConfigTabAparencia';
    import ConfigTabNotificacoes from '@/components/configuracoes-usuario/ConfigTabNotificacoes';
    import ConfigTabSeguranca from '@/components/configuracoes-usuario/ConfigTabSeguranca';
    import useConfiguracoesUsuario from '@/components/configuracoes-usuario/useConfiguracoesUsuario';

    function Harness() {
      const hook = useConfiguracoesUsuario();
      const mockUser = {
        id: 'u-1',
        email: 'admin@zuccaro.com.br',
        role: 'admin',
        created_date: '2026-01-15T12:00:00Z',
      };
      return (
        <div>
          <SemEmpresaBanner modulo="Preferências" />
          <ConfigTabAparencia
            preferencesForm={hook.preferencesForm}
            updateSystemPref={hook.updateSystemPref}
          />
          <ConfigTabNotificacoes
            preferencesForm={hook.preferencesForm}
            updateNotificationPref={hook.updateNotificationPref}
            pushHabilitado={false}
            handleSolicitarPush={() => {}}
            testarPushNotification={() => {}}
          />
          <ConfigTabSeguranca user={mockUser} />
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
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
    `
  );

  const built = await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': '{}',
    },
  });
  const bundleJs = built.outputFiles[0].text;

  const html = `<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>`;
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(bundleJs);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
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
    assert.doesNotMatch(stdout, /data-error="true"/);
    assert.match(stdout, /Preferências de Exibição/);
    assert.match(stdout, /Preferências de Notificações/);
    assert.match(stdout, /Segurança da Conta/);
    assert.match(stdout, /admin@zuccaro\.com\.br/);
    assert.match(stdout, /15\/01\/2026/);
  } finally {
    server.close();
  }
});
