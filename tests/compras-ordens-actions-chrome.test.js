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

test('useOrdensCompraActions calcula lead time/percentual sem erro de escala e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useOrdensCompraActions, {
      calcularLeadTimeDias,
      calcularMetricasFornecedorPosRecebimento,
    } from '@/components/compras/ordens-compra/useOrdensCompraActions';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const lead = calcularLeadTimeDias('2026-12-20', '2026-12-25');
    const leadInvalido = calcularLeadTimeDias('', '2026-12-25');
    const metricas = calcularMetricasFornecedorPosRecebimento(
      { quantidade_compras: 1, valor_total_compras: 1000.1, lead_time_medio: 4, percentual_entregas_prazo: 100, prazo_entrega_padrao: 5 },
      { valor_total: 200.2, prazo_entrega_acordado: 5 },
      5
    );

    function Probe() {
      const hook = useOrdensCompraActions({ fornecedores: [], authUser: { id: 'u1', email: 'a@b.com' } });
      return (
        <span data-testid="probe">
          {JSON.stringify({
            lead,
            leadInvalido,
            metricas,
            podeAprovarTipo: typeof hook.podeAprovar,
            temAprovar: typeof hook.aprovarMutation?.mutate === 'function',
          })}
        </span>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <Probe />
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
    assert.equal(data.lead, 5);
    assert.equal(data.leadInvalido, 0);
    assert.equal(data.metricas.quantidade_compras, 2);
    assert.equal(data.metricas.valor_total_compras, 1200.3);
    assert.equal(data.metricas.lead_time_medio, 5);
    assert.equal(data.metricas.percentual_entregas_prazo, 100);
    assert.equal(data.podeAprovarTipo, 'boolean');
    assert.equal(data.temAprovar, true);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
