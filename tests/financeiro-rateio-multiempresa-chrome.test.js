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

test('rateio-multiempresa calcula distribuicao em centavos e respeita RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import RateioDistribuicaoCard, { parsePercentualRateio } from '@/components/financeiro/rateio-multiempresa/RateioDistribuicaoCard';
    import RateioFormFields, { parseValorRateioCents, calcularDistribuicaoRateioCents } from '@/components/financeiro/rateio-multiempresa/RateioFormFields';

    const dist = calcularDistribuicaoRateioCents(45515.75, [
      { empresa_id: 'A', empresa_nome: 'Matriz SP', percentual: 18 },
      { empresa_id: 'B', empresa_nome: 'Filial RJ', percentual: 82 },
    ]);

    const meta = JSON.stringify({
      centsOk: parseValorRateioCents('150000.14'),
      cents3dec: parseValorRateioCents('10.123'),
      pctOk: parsePercentualRateio('33.5'),
      pctBad: parsePercentualRateio('120'),
      dist,
    });

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="sem-perm">
          <RateioFormFields formRateio={{ tipo_documento: 'ContaPagar', categoria: 'Aluguel', valor_total: 45515.75, distribuicao: dist }} />
          <RateioDistribuicaoCard dist={dist[0]} />
        </div>
        <div id="com-perm">
          <RateioFormFields formRateio={{ tipo_documento: 'ContaPagar', categoria: 'Aluguel', valor_total: 45515.75, distribuicao: dist }} podeEditar={true} />
          <RateioDistribuicaoCard dist={dist[0]} podeEditar={true} />
        </div>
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
    assert.equal(meta.centsOk, 15000014);
    assert.equal(meta.cents3dec, null);
    assert.equal(meta.pctOk, 33.5);
    assert.equal(meta.pctBad, null);
    assert.equal(meta.dist[0].valor, '8192.84');
    assert.equal(meta.dist[1].valor, '37322.92');

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<input[^>]*input-rateio-valor[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<input[^>]*input-rateio-pct-A[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*input-rateio-valor[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*input-rateio-pct-A[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
