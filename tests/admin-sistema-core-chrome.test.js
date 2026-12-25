import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('administracao-sistema core (AdminSaudeBar, DashboardPropagacaoMonitor, Propagacao) em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AdminSaudeBar from '@/components/administracao-sistema/AdminSaudeBar';
    import DashboardPropagacaoMonitor from '@/components/administracao-sistema/DashboardPropagacaoMonitor';
    import PropagacaoIndex from '@/components/administracao-sistema/propagacao/PropagacaoIndex';
    import PropagacaoStatusCard from '@/components/administracao-sistema/propagacao/PropagacaoStatusCard';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function App() {
      return (
        <div>
          <AdminSaudeBar />
          <DashboardPropagacaoMonitor />
          <PropagacaoIndex />
          <PropagacaoStatusCard
            entity={{ name: 'Cliente', label: 'Clientes', grupo: 'Comercial' }}
            st={{ status: 'error', message: 'Timeout simulado' }}
          />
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
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"><script>window.__errs=[];window.addEventListener("error",e=>window.__errs.push(e.message));window.addEventListener("unhandledrejection",e=>window.__errs.push(String(e.reason)));</script></head><body><div id="root"></div><script type="module" src="/app.js"></script><script>setTimeout(()=>{if(window.__errs.length)document.body.setAttribute("data-errs",JSON.stringify(window.__errs))},500)</script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /Sincronizações Totais/);
    assert.match(dom, /Propagação Automática por Eventos/i);
    assert.match(dom, /Propagação Automática — Monitoramento/);
    assert.match(dom, /Timeout simulado/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
