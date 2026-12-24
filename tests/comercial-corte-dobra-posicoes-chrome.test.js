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

test('PosicoesTable bloqueia remocao de posicao produzida/faturada e e fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import PosicoesTable, { formatarPesoKg, posicaoBloqueada } from '@/components/comercial/corte-dobra-ia/PosicoesTable';

    const ITENS = [
      { codigo: 'P1', bitola: 10, formato: 'L', quantidade: 5, peso_kg: 1234.5, medidas: { A: 30 } },
      { codigo: 'P2', bitola: 8, formato: 'U', quantidade: 2, peso_kg: 'x', produzido: true },
      { codigo: 'P3', bitola: 12, formato: 'T', quantidade: 1, peso_kg: 3, quantidade_faturada: 1 },
    ];
    const meta = JSON.stringify({
      a: formatarPesoKg(1234.5), b: formatarPesoKg(-1), c: formatarPesoKg('abc'),
      d: posicaoBloqueada({ quantidade_faturada: 0 }), e: posicaoBloqueada({ quantidade_faturada: 2 }),
    });
    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="com"><PosicoesTable itens={ITENS} podeEditar={true} /></div>
        <div id="sem"><PosicoesTable itens={ITENS} /></div>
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
    assert.match(meta.a, /^1\.234,50 kg$/);
    assert.equal(meta.b, '—');
    assert.equal(meta.c, '—');
    assert.equal(meta.d, false);
    assert.equal(meta.e, true);

    const [, com, sem] = dom.split(/<div id="(?:com|sem)">/);
    const tag = (html, id) => html.match(new RegExp(`<button[^>]*${id}[^>]*>`))[0];
    const dis = /\sdisabled(?:=""|>)/;
    // com permissao: so P1 removivel
    assert.doesNotMatch(tag(com, 'btn-remover-0'), dis);
    assert.match(tag(com, 'btn-remover-1'), dis);
    assert.match(tag(com, 'btn-remover-2'), dis);
    assert.match(com, /posicao-bloqueada-1/);
    assert.match(com, /Faturado/);
    assert.doesNotMatch(tag(com, 'btn-consolidar'), dis);
    // sem permissao: tudo desabilitado
    assert.match(tag(sem, 'btn-remover-0'), dis);
    assert.match(tag(sem, 'btn-consolidar'), dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
