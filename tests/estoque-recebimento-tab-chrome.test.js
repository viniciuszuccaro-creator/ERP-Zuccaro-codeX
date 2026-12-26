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

test('estoque/recebimento-tab filtra escopo/busca, formata data civil e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import RecebimentoTable, { formatarDataRecebimento } from '@/components/estoque/recebimento-tab/RecebimentoTable';
    import useRecebimentoTab, { filtrarRecebimentosEscopoEBusca } from '@/components/estoque/recebimento-tab/useRecebimentoTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const RECEBIMENTOS = [
      { id: 'r1', group_id: 'g1', empresa_id: 'A', numero_recebimento: 'REC-10', data_recebimento: '2026-12-25', fornecedor: 'Fornecedor X', status: 'Conferido', itens: [{ id: 1 }] },
      { id: 'r2', group_id: 'g1', empresa_id: 'B', numero_recebimento: 'REC-99', data_recebimento: '2026-12-25', fornecedor: 'Cross', status: 'Pendente', itens: [] },
    ];
    const filtrados = filtrarRecebimentosEscopoEBusca(RECEBIMENTOS, { groupId: 'g1', empresaId: 'A', searchTerm: 'fornecedor x' });

    function Probe() {
      const hook = useRecebimentoTab(RECEBIMENTOS, [], []);
      return (
        <div>
          <span data-testid="probe">
            {JSON.stringify({
              dataCivil: formatarDataRecebimento('2026-12-25'),
              filtradosIds: filtrados.map((r) => r.id),
              podeRegistrarTipo: typeof hook.podeRegistrarRecebimento,
            })}
          </span>
          <RecebimentoTable filteredRecebimentos={filtrados} statusColors={hook.statusColors} />
        </div>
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
    assert.equal(data.dataCivil, '25/12/2026');
    assert.deepEqual(data.filtradosIds, ['r1']);
    assert.equal(data.podeRegistrarTipo, 'boolean');

    assert.match(dom, /recebimento-row-r1/);
    assert.doesNotMatch(dom, /recebimento-row-r2/);
    assert.match(dom, /25\/12\/2026/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
