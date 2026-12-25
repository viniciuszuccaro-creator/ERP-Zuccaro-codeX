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

test('PosicaoForm valida entradas, respeita RBAC fail-closed e renderiza medidas por formato em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import PosicaoForm, { parseInteiroPositivo, parseMedidaCm, validarPosicaoForm } from '@/components/comercial/corte-dobra-ia/PosicaoForm';

    const BITOLAS = [{ id: 'b1', bitola_diametro_mm: 10, tipo_aco: 'CA-50' }];
    const EDIT_VALIDO = { codigo: 'N1', bitola: '10', formato: 'U', quantidade: 4, revisao: 1, medidas: { A: 30, B: 50, C: 30 } };
    const EDIT_SEM_BITOLA = { codigo: 'N2', bitola: '', formato: 'reto', quantidade: 1, revisao: 1, medidas: { A: 20 } };

    const meta = JSON.stringify({
      p1: parseInteiroPositivo('5'),
      p2: parseInteiroPositivo('-3', 1),
      m1: parseMedidaCm('12.5'),
      m2: parseMedidaCm('12.345'),
      v1: validarPosicaoForm(EDIT_VALIDO),
      v2: validarPosicaoForm(EDIT_SEM_BITOLA),
    });

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="fechado-sem"><PosicaoForm editando={null} /></div>
        <div id="fechado-com"><PosicaoForm editando={null} podeEditar={true} /></div>
        <div id="aberto-com"><PosicaoForm editando={EDIT_VALIDO} bitolas={BITOLAS} podeEditar={true} /></div>
        <div id="aberto-sem"><PosicaoForm editando={EDIT_VALIDO} bitolas={BITOLAS} /></div>
        <div id="aberto-invalido"><PosicaoForm editando={EDIT_SEM_BITOLA} bitolas={BITOLAS} podeEditar={true} /></div>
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
    assert.equal(meta.p1, 5);
    assert.equal(meta.p2, 1);
    assert.equal(meta.m1, 12.5);
    assert.equal(meta.m2, null);
    assert.equal(meta.v1.valido, true);
    assert.equal(meta.v2.valido, false);

    const [, fechadoSem, fechadoCom, abertoCom, abertoSem, abertoInv] = dom.split(/<div id="(?:fechado-sem|fechado-com|aberto-com|aberto-sem|aberto-invalido)">/);
    const dis = /\sdisabled(?:=""|>)/;
    const tag = (html, testId) => html.match(new RegExp(`<button[^>]*data-testid="${testId}"[^>]*>`))[0];

    // Fail-closed no botão Nova Posição
    assert.match(tag(fechadoSem, 'btn-nova-posicao'), dis);
    assert.doesNotMatch(tag(fechadoCom, 'btn-nova-posicao'), dis);

    // Aberto com permissão e formato U (A, B, C)
    assert.doesNotMatch(tag(abertoCom, 'btn-salvar-posicao'), dis);
    assert.match(abertoCom, /input-medida-A/);
    assert.match(abertoCom, /input-medida-B/);
    assert.match(abertoCom, /input-medida-C/);
    assert.doesNotMatch(abertoCom, /input-medida-D/);

    // Aberto sem permissão: salvar desabilitado
    assert.match(tag(abertoSem, 'btn-salvar-posicao'), dis);

    // Aberto inválido (sem bitola): salvar desabilitado e erro visível
    assert.match(tag(abertoInv, 'btn-salvar-posicao'), dis);
    assert.match(abertoInv, /Selecione a bitola/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
