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

test('NotasFiscaisKPIs e NotasFiscaisToolbar calculam BRL por escopo e aplicam RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import NotasFiscaisKPIs, { calcularMetricasNotasFiscais } from '@/components/comercial/notas-fiscais-tab/NotasFiscaisKPIs';
    import NotasFiscaisToolbar from '@/components/comercial/notas-fiscais-tab/NotasFiscaisToolbar';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const NOTAS = [
      { id: '1', group_id: 'g1', empresa_id: 'A', status: 'Autorizada', valor_total: 1000.15 },
      { id: '2', group_id: 'g1', empresa_id: 'A', status: 'Autorizada', valor_total: 200.85 },
      { id: '3', group_id: 'g1', empresa_id: 'A', status: 'Cancelada', valor_total: 500.5 },
      { id: '4', group_id: 'g1', empresa_id: 'B', status: 'Autorizada', valor_total: 99999 },
    ];

    const metricas = calcularMetricasNotasFiscais(NOTAS, { groupId: 'g1', empresaId: 'A' });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <span data-testid="metricas">{JSON.stringify(metricas)}</span>
          <NotasFiscaisKPIs notasList={NOTAS} groupId="g1" empresaId="A" />
          <div id="sem-perm">
            <NotasFiscaisToolbar onCreateNFe={() => {}} podeCriar={false} />
          </div>
          <div id="com-perm">
            <NotasFiscaisToolbar onCreateNFe={() => {}} podeCriar={true} />
          </div>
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

    const metricas = JSON.parse(dom.match(/data-testid="metricas">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(metricas.totalEmitidas, 3);
    assert.equal(metricas.totalAutorizada, 1201);
    assert.equal(metricas.totalCancelada, 500.5);

    assert.match(dom, /data-testid="kpi-nf-total"[^>]*>3</);
    assert.match(dom, /R\$(?:&nbsp;|\s)*1\.201,00/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*500,50/);

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<button[^>]*btn-nova-nfe[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-nova-nfe[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
