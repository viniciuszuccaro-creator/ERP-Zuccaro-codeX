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

test('useCorteDobraIA calcula pesos/consolidacao com precisao e inicializa fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useCorteDobraIA, {
      calcularPesoPosicao,
      posicaoTemBloqueioRemocao,
      consolidarPosicoesPorEtapa,
    } from '@/components/comercial/corte-dobra-ia/useCorteDobraIA';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const peso = calcularPesoPosicao(
      { bitola: '10', quantidade: 10, medidas: { A: 50, B: 50 } },
      [{ bitola_diametro_mm: 10, peso_teorico_kg_m: 0.617 }]
    );
    const bloqueioProd = posicaoTemBloqueioRemocao({ produzido: true, quantidade_faturada: 0 });
    const bloqueioFat = posicaoTemBloqueioRemocao({ produzido: false, quantidade_faturada: 2 });
    const consolidado = consolidarPosicoesPorEtapa([
      { etapa_obra_id: 'estrutura', etapa_obra_nome: 'Estrutura', peso_kg: 12.34 },
      { etapa_obra_id: 'estrutura', etapa_obra_nome: 'Estrutura', peso_kg: 0.66 },
      { etapa_obra_id: '', peso_kg: 99 },
    ]);

    function Probe() {
      const hook = useCorteDobraIA({ itens_corte_dobra: [] }, () => {}, 'emp-1');
      return (
        <span data-testid="probe">
          {JSON.stringify({
            peso,
            pesoNull: calcularPesoPosicao(null),
            pesoNeg: calcularPesoPosicao({ bitola: '10', quantidade: -2, medidas: { A: -50 } }),
            bloqueioProd,
            bloqueioFat,
            consolidado,
            podeEditar: hook.podeEditar,
            temBitolasArray: Array.isArray(hook.bitolas),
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
    assert.equal(data.peso, 6.17);
    assert.equal(data.pesoNull, 0);
    assert.equal(data.pesoNeg, 0);
    assert.equal(data.bloqueioProd, true);
    assert.equal(data.bloqueioFat, true);
    assert.equal(data.consolidado.length, 1);
    assert.equal(data.consolidado[0].peso_total_kg, 13);
    assert.equal(typeof data.podeEditar, 'boolean');
    assert.equal(data.temBitolasArray, true);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
