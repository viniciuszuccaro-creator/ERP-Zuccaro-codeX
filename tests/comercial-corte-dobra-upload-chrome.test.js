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

test('UploadIACard valida extensao/tamanho, respeita RBAC fail-closed e exibe previa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import UploadIACard, { validarArquivoProjetoIA, formatarConfiancaIA, MAX_ARQUIVO_IA_BYTES } from '@/components/comercial/corte-dobra-ia/UploadIACard';

    const PREVIEW = {
      arquivo_nome: 'planta_estrutural.pdf',
      confianca: 91.7,
      posicoes: [
        { codigo: 'N1', bitola: '10', formato: 'L', quantidade: 12, etapa_obra_nome: 'Estrutura' },
      ],
    };

    const meta = JSON.stringify({
      pdfOk: validarArquivoProjetoIA({ name: 'projeto.PDF', size: 1024 }).valido,
      exeBad: validarArquivoProjetoIA({ name: 'malware.exe', size: 1024 }).valido,
      bigBad: validarArquivoProjetoIA({ name: 'grande.dwg', size: MAX_ARQUIVO_IA_BYTES + 1 }).valido,
      confOk: formatarConfiancaIA(91.7),
      confBad: formatarConfiancaIA(150),
    });

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="sem-perm"><UploadIACard previewPosicoes={PREVIEW} /></div>
        <div id="com-perm"><UploadIACard previewPosicoes={PREVIEW} podeImportar={true} /></div>
        <div id="processando"><UploadIACard processandoIA={true} podeImportar={true} /></div>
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
    assert.equal(meta.pdfOk, true);
    assert.equal(meta.exeBad, false);
    assert.equal(meta.bigBad, false);
    assert.equal(meta.confOk, '92%');
    assert.equal(meta.confBad, '—');

    const [, semPerm, comPerm, proc] = dom.split(/<div id="(?:sem-perm|com-perm|processando)">/);
    const dis = /\sdisabled(?:=""|>)/;
    const inputTag = (html) => html.match(/<input[^>]*data-testid="input-upload-ia"[^>]*>/)[0];
    const confirmTag = (html) => html.match(/<button[^>]*data-testid="btn-confirmar-ia"[^>]*>/)[0];

    // Sem permissão: input e confirmar desabilitados (fail-closed)
    assert.match(inputTag(semPerm), dis);
    assert.match(confirmTag(semPerm), dis);

    // Com permissão: habilitados e prévia renderizada
    assert.doesNotMatch(inputTag(comPerm), dis);
    assert.doesNotMatch(confirmTag(comPerm), dis);
    assert.match(comPerm, /planta_estrutural\.pdf/);
    assert.match(comPerm, /data-testid="preview-ia-confianca"[^>]*>92%</);

    // Processando: input desabilitado mesmo com permissão
    assert.match(inputTag(proc), dis);
    assert.match(proc, /Processando IA\.\.\./);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
