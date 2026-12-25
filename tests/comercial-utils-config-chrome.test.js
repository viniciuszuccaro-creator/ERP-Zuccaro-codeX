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

test('comercialSafeData e comercialQueryConfig operam com guards estritos em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import {
      safeArray,
      safeNumber,
      isClienteAtivo,
      isPedidoValidoParaVenda,
    } from '@/components/comercial/utils/comercialSafeData';
    import {
      COMERCIAL_LIST_LIMIT,
      COMERCIAL_SHORT_LIMIT,
      COMERCIAL_EXTERNAL_LIMIT,
      COMERCIAL_COMPANY_LIMIT,
      comercialQueryDefaults,
    } from '@/components/comercial/config/comercialQueryConfig';

    const payload = {
      arrOk: safeArray([1, 2]).length,
      arrNull: safeArray(null).length,
      numOk: safeNumber('42.5'),
      numBool: safeNumber(true, -1),
      numEmpty: safeNumber('', -1),
      cliAtivo: isClienteAtivo({ status: 'Ativo' }),
      cliInativo: isClienteAtivo({ status: 'Inativo' }),
      cliNull: isClienteAtivo(null),
      pedOk: isPedidoValidoParaVenda({ status: 'Aprovado' }),
      pedCanc: isPedidoValidoParaVenda({ status: 'Cancelado' }),
      limits: {
        COMERCIAL_LIST_LIMIT,
        COMERCIAL_SHORT_LIMIT,
        COMERCIAL_EXTERNAL_LIMIT,
        COMERCIAL_COMPANY_LIMIT,
        staleTime: comercialQueryDefaults.staleTime,
      },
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
    assert.equal(data.arrOk, 2);
    assert.equal(data.arrNull, 0);
    assert.equal(data.numOk, 42.5);
    assert.equal(data.numBool, -1);
    assert.equal(data.numEmpty, -1);
    assert.equal(data.cliAtivo, true);
    assert.equal(data.cliInativo, false);
    assert.equal(data.cliNull, false);
    assert.equal(data.pedOk, true);
    assert.equal(data.pedCanc, false);
    assert.equal(data.limits.COMERCIAL_LIST_LIMIT, 100);
    assert.equal(data.limits.staleTime, 15000);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
