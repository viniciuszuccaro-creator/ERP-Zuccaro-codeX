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

test('cadastros/utils e cadastros/config formatam BRL, SP e mapeiam entidades em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { fmtValue, fmtValueText, getDisplayValue } from '@/components/cadastros/utils/tableFormatters';
    import { ENTITY_CODE_FIELD } from '@/components/cadastros/config/entityCodeFields';
    import { DEFAULT_FORM_COMPONENTS, SHARED_ENTITIES } from '@/components/cadastros/config/visualizadorConfig';

    function App() {
      const displayFallback = getDisplayValue({ nome_fantasia: 'Zuccaro Aço' }, { field: 'nome' }, true);
      const textCurrency = fmtValueText(1234.56, { field: 'preco_venda', type: 'currency' });
      const textDate = fmtValueText('2026-12-25T15:30:00Z', { field: 'data_vencimento', type: 'date' });

      return (
        <div>
          <span data-testid="meta">
            {JSON.stringify({
              displayFallback,
              textCurrency,
              textDate,
              clienteCode: ENTITY_CODE_FIELD.Cliente,
              bancoCode: ENTITY_CODE_FIELD.Banco,
              formsCount: Object.keys(DEFAULT_FORM_COMPONENTS).length,
              sharedCliente: SHARED_ENTITIES.has('Cliente'),
            })}
          </span>
          <div data-testid="cell-status">{fmtValue('Ativo', { field: 'status' })}</div>
          <div data-testid="cell-money">{fmtValue(987.65, { field: 'valor_total' })}</div>
          <div data-testid="cell-bool">{fmtValue(true, { field: 'ativo' })}</div>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(<App />);
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    const meta = JSON.parse(dom.match(/data-testid="meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.displayFallback, 'Zuccaro Aço');
    assert.match(meta.textCurrency, /R\$(?:&nbsp;|\s)*1\.234,56/);
    assert.equal(meta.textDate, '25/12/2026');
    assert.equal(meta.clienteCode, 'codigo');
    assert.equal(meta.bancoCode, 'codigo_banco');
    assert.equal(meta.formsCount, 8);
    assert.equal(meta.sharedCliente, true);

    assert.match(dom, /Ativo/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*987,65/);
    assert.match(dom, /Sim/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
