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

test('useRoteirizacaoMapa ordena rota NN, filtra entregas por escopo e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useRoteirizacaoMapa, {
      otimizarRotaNN,
      filtrarEntregasPendentesEscopo,
    } from '@/components/expedicao/roteirizacao-mapa/useRoteirizacaoMapa';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const ORIGEM = { latitude: -23.55052, longitude: -46.633308 };
    const PONTOS = [
      { id: 'longe', latitude: -22.9068, longitude: -43.1729 },
      { id: 'perto', latitude: -23.56, longitude: -46.64 },
    ];
    const rota = otimizarRotaNN(PONTOS, ORIGEM);

    const ENTREGAS = [
      { id: 'e1', group_id: 'g1', empresa_id: 'A', status: 'Aguardando Separação' },
      { id: 'e2', group_id: 'g1', empresa_id: 'A', status: 'Entregue' },
      { id: 'e3', group_id: 'g1', empresa_id: 'B', status: 'Pronto para Expedir' },
    ];
    const filtradas = filtrarEntregasPendentesEscopo(ENTREGAS, { groupId: 'g1', empresaId: 'A' });

    function Probe() {
      const hook = useRoteirizacaoMapa(ENTREGAS, [], []);
      return (
        <span data-testid="probe">
          {JSON.stringify({
            primeiroId: rota[0]?.id,
            segundoId: rota[1]?.id,
            filtradasIds: filtradas.map((e) => e.id),
            podeGerarTipo: typeof hook.podeGerarRomaneio,
            temGerar: typeof hook.handleGerarRomaneio === 'function',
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
    assert.equal(data.primeiroId, 'perto');
    assert.equal(data.segundoId, 'longe');
    assert.deepEqual(data.filtradasIds, ['e1']);
    assert.equal(data.podeGerarTipo, 'boolean');
    assert.equal(data.temGerar, true);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
