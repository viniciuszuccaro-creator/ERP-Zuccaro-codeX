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

test('estoqueSafeData e estoqueQueryConfig operam com guards estritos em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import {
      safeArray,
      safeNumber,
      getProdutoEstoqueDisponivel,
      isProdutoEstoqueBaixo,
    } from '@/components/estoque/utils/estoqueSafeData';
    import {
      ESTOQUE_LIST_LIMIT,
      ESTOQUE_PRODUCTS_LIMIT,
      ESTOQUE_BATCH_SIZE,
      estoqueQueryDefaults,
    } from '@/components/estoque/config/estoqueQueryConfig';

    const payload = {
      arrOk: safeArray([1]).length,
      numBool: safeNumber(true, -1),
      dispCalc: getProdutoEstoqueDisponivel({ estoque_atual: 10, estoque_reservado: 3 }),
      dispExplicito: getProdutoEstoqueDisponivel({ estoque_disponivel: 5, estoque_atual: 10 }),
      baixoAtivo: isProdutoEstoqueBaixo({ status: 'Ativo', estoque_atual: 2, estoque_reservado: 2 }),
      baixoInativo: isProdutoEstoqueBaixo({ status: 'Inativo', estoque_atual: 0 }),
      ESTOQUE_LIST_LIMIT,
      ESTOQUE_PRODUCTS_LIMIT,
      ESTOQUE_BATCH_SIZE,
      staleTime: estoqueQueryDefaults.staleTime,
    };

    createRoot(document.getElementById('root')).render(
      <span data-testid="probe">{JSON.stringify(payload)}</span>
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
    assert.equal(data.arrOk, 1);
    assert.equal(data.numBool, -1);
    assert.equal(data.dispCalc, 7);
    assert.equal(data.dispExplicito, 5);
    assert.equal(data.baixoAtivo, true);
    assert.equal(data.baixoInativo, false);
    assert.equal(data.ESTOQUE_LIST_LIMIT, 50);
    assert.equal(data.ESTOQUE_PRODUCTS_LIMIT, 5000);
    assert.equal(data.ESTOQUE_BATCH_SIZE, 500);
    assert.equal(data.staleTime, 15000);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
