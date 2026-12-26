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

test('ComercialKPIsStrip e buildComercialModules renderizam KPIs e modulos sem imports quebrados em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import ComercialKPIsStrip from '@/components/comercial/page/ComercialKPIsStrip';
    import { buildComercialModules } from '@/components/comercial/page/comercialModulesConfig';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const modulos = buildComercialModules({
      pedidosEntrega: 4,
      pedidosRetirada: -1,
      pedidosPendentesAprovacao: 2,
    });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <TooltipProvider>
            <span data-testid="modulos-meta">
              {JSON.stringify(modulos.map((m) => ({ title: m.title, badge: m.badge ?? null })))}
            </span>
            <ComercialKPIsStrip
              derived={{
                clientesAtivos: 12,
                totalVendas: 45000,
                pedidosExternosPendentes: 3,
              }}
              totalPedidosServer={18}
              totalClientesServer={25}
            />
          </TooltipProvider>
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

    const modulos = JSON.parse(dom.match(/data-testid="modulos-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(modulos.length, 9);
    assert.equal(modulos.find((m) => m.title === 'Logística Entrega').badge, '4');
    assert.equal(modulos.find((m) => m.title === 'Pedidos Retirada').badge, null);
    assert.equal(modulos.find((m) => m.title === 'Aprovações').badge, '2 pendentes');

    assert.match(dom, /data-testid="badge-pedidos-externos-pendentes"[^>]*>.*3 pedido\(s\) externo\(s\) a validar/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
