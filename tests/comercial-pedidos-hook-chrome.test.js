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

test('usePedidosTab filtra pedidos por escopo/busca, gera CSV e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import usePedidosTab, {
      filtrarPedidosEscopo,
      filtrarPedidosBusca,
      gerarCsvPedidos,
    } from '@/components/comercial/pedidos-tab/usePedidosTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const PEDIDOS = [
      { id: 'p1', group_id: 'g1', empresa_id: 'A', numero_pedido: 'PED-10', cliente_nome: 'Alpha', status: 'Aprovado', status_aprovacao: 'aprovado', valor_total: 1500 },
      { id: 'p2', group_id: 'g1', empresa_id: 'A', numero_pedido: 'PED-20', cliente_nome: 'Beta', status: 'Rascunho', status_aprovacao: 'pendente', valor_total: 800 },
      { id: 'p3', group_id: 'g1', empresa_id: 'B', numero_pedido: 'PED-30', cliente_nome: 'Alpha Cross', status: 'Aprovado', status_aprovacao: 'pendente', valor_total: 900 },
    ];

    const escopo = filtrarPedidosEscopo(PEDIDOS, { groupId: 'g1', empresaId: 'A' });
    const busca = filtrarPedidosBusca(PEDIDOS, { groupId: 'g1', empresaId: 'A', statusFilter: 'Rascunho', searchTerm: 'beta' });
    const csv = gerarCsvPedidos(escopo);

    function Probe() {
      const hook = usePedidosTab({ pedidos: PEDIDOS, groupId: 'g1', empresaId: 'A' });
      return (
        <span data-testid="probe">
          {JSON.stringify({
            escopoCount: escopo.length,
            buscaIds: busca.map((p) => p.id),
            csvLinhas: csv.split('\\n').length,
            pendentesCount: hook.pedidosPendentesAprovacao.length,
            aprovadosCount: hook.pedidosAprovados.length,
            filteredCount: hook.filteredPedidos.length,
            podeExcluirTipo: typeof hook.podeExcluir,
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
    assert.equal(data.escopoCount, 2);
    assert.deepEqual(data.buscaIds, ['p2']);
    assert.equal(data.csvLinhas, 3);
    assert.equal(data.pendentesCount, 1);
    assert.equal(data.aprovadosCount, 1);
    assert.equal(data.filteredCount, 2);
    assert.equal(data.podeExcluirTipo, 'boolean');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
