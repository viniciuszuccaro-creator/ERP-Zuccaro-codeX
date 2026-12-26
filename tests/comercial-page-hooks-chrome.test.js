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

test('useComercialPageData e useComercialPedidoWindows inicializam em Chrome real com guards de status', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import useComercialPageData from '@/components/comercial/page/useComercialPageData';
    import useComercialPedidoWindows, { pedidoPermiteEdicaoComercial } from '@/components/comercial/page/useComercialPedidoWindows';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function Probe() {
      const pageData = useComercialPageData({ canSeeComercial: false });
      const windows = useComercialPedidoWindows({ clientes: [], refetchPedidos: async () => {} });
      return (
        <span data-testid="probe">
          {JSON.stringify({
            pedidosArray: Array.isArray(pageData.pedidos),
            clientesArray: Array.isArray(pageData.clientes),
            edicaoRascunho: pedidoPermiteEdicaoComercial({ status: 'Rascunho' }),
            edicaoFaturado: pedidoPermiteEdicaoComercial({ status: 'Faturado' }),
            temCreate: typeof windows.handleCreateNewPedido === 'function',
            temEdit: typeof windows.handleEditPedido === 'function',
            podeCriarTipo: typeof windows.podeCriar,
          })}
        </span>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <WindowProvider>
            <Probe />
          </WindowProvider>
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, format: 'esm', jsx: 'automatic', write: false,
    alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); res.end(js); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    const data = JSON.parse(dom.match(/data-testid="probe">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(data.pedidosArray, true);
    assert.equal(data.clientesArray, true);
    assert.equal(data.edicaoRascunho, true);
    assert.equal(data.edicaoFaturado, false);
    assert.equal(data.temCreate, true);
    assert.equal(data.temEdit, true);
    assert.equal(data.podeCriarTipo, 'boolean');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
