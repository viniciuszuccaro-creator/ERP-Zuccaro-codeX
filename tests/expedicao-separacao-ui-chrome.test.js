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

test('separacao-ia UI renderiza KPIs, itens separados e divergencias em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import SeparacaoKPIs from '@/components/expedicao/separacao-ia/SeparacaoKPIs';
    import SeparacaoItensList, { formatarPesoConferido } from '@/components/expedicao/separacao-ia/SeparacaoItensList';

    const meta = JSON.stringify({
      pesoOk: formatarPesoConferido(123.4),
      pesoNeg: formatarPesoConferido(-1),
    });

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <SeparacaoKPIs desempenho={{ itensPorHora: 18, acuracia: 100 }} divergenciasCount={1} />
        <SeparacaoItensList
          itensSeparados={[{ id: 'i1', descricao: 'Vergalhão 10mm', quantidade_separada: 10, quantidade_pedida: 10, peso_conferido: 61.7 }]}
          divergencias={[{ id: 'd1', item: 'Barra 12mm', validacao: { risco: 'Alto', acoes_sugeridas: ['Recontar lote'] } }]}
        />
      </div>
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

    const meta = JSON.parse(dom.match(/data-testid="meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.pesoOk, '123,40 kg');
    assert.equal(meta.pesoNeg, '—');

    assert.match(dom, /data-testid="kpi-separacao-velocidade"[^>]*>18</);
    assert.match(dom, /data-testid="kpi-separacao-acuracia"[^>]*>100%</);
    assert.match(dom, /data-testid="kpi-separacao-divergencias"[^>]*>1</);
    assert.match(dom, /61,70 kg/);
    assert.match(dom, /Recontar lote/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
