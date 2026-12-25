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

test('financeiroSafeData e financeiroQueryConfig operam com datas civis SP e guards estritos em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import {
      safeArray,
      safeNumber,
      isPendingStatus,
      isDatePast,
      formatMoneyShort,
    } from '@/components/financeiro/utils/financeiroSafeData';
    import {
      FINANCEIRO_LIST_LIMIT,
      FINANCEIRO_SMALL_LIST_LIMIT,
      financeiroQueryDefaults,
      financeiroCountQueryDefaults,
    } from '@/components/financeiro/config/financeiroQueryConfig';

    const payload = {
      arrOk: safeArray([1, 2]).length,
      numBool: safeNumber(true, -1),
      pendOk: isPendingStatus(' Pendente '),
      hojeNaoVencido: isDatePast('2026-12-25', '2026-12-25'),
      ontemVencido: isDatePast('2026-12-24', '2026-12-25'),
      shortPos: formatMoneyShort(15400),
      shortNeg: formatMoneyShort(-2000),
      FINANCEIRO_LIST_LIMIT,
      FINANCEIRO_SMALL_LIST_LIMIT,
      staleTime: financeiroQueryDefaults.staleTime,
      countRetry: financeiroCountQueryDefaults.retry,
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
    assert.equal(data.numBool, -1);
    assert.equal(data.pendOk, true);
    assert.equal(data.hojeNaoVencido, false);
    assert.equal(data.ontemVencido, true);
    assert.equal(data.shortPos, 'R$ 15k');
    assert.equal(data.shortNeg, '-R$ 2k');
    assert.equal(data.FINANCEIRO_LIST_LIMIT, 100);
    assert.equal(data.FINANCEIRO_SMALL_LIST_LIMIT, 50);
    assert.equal(data.staleTime, 15000);
    assert.equal(data.countRetry, 1);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
