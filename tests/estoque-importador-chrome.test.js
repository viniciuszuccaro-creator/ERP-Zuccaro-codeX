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

test('estoque/importador normaliza numeros, valida NCM, formata BRL e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { num, autoMapFromHeaders, isNCMValido } from '@/components/estoque/importador/importadorHelpers';
    import ImportadorDuplicidadesPanel from '@/components/estoque/importador/ImportadorDuplicidadesPanel';
    import ImportadorErrosPanel from '@/components/estoque/importador/ImportadorErrosPanel';
    import ImportadorMapeamentoPanel from '@/components/estoque/importador/ImportadorMapeamentoPanel';
    import ImportadorPreviewTable from '@/components/estoque/importador/ImportadorPreviewTable';

    const meta = JSON.stringify({
      numPt: num('1.234,56'),
      numEn: num('12.34'),
      numBool: num(true),
      ncmOk: isNCMValido('72142000'),
      ncmBad: isNCMValido('123'),
      mapa: autoMapFromHeaders(['Código', 'Descrição', 'UN']),
    });

    const PREVIEW = [{ empresa_id: 'A', codigo: 'P1', descricao: 'Vergalhao', unidade_medida: 'KG', ncm: '123', custo_aquisicao: 45.9 }];
    const DUPS = [{ empresa_id: 'A', codigo: 'P1', existente: { descricao: 'Old' }, novo: { descricao: 'New' } }];
    const ERRS = [{ empresa_id: 'A', codigo: 'P2', motivo: 'NCM invalido' }];

    createRoot(document.getElementById('root')).render(
      <div>
        <span data-testid="meta">{meta}</span>
        <div id="sem-perm">
          <ImportadorMapeamentoPanel availableHeaders={['Código']} columnMap={{}} />
          <ImportadorDuplicidadesPanel duplicidades={DUPS} />
          <ImportadorErrosPanel validationErrors={ERRS} />
          <ImportadorPreviewTable preview={PREVIEW} totalLinhas={1} invalidNCMKeys={new Set(['A__P1'])} />
        </div>
        <div id="com-perm">
          <ImportadorMapeamentoPanel availableHeaders={['Código']} columnMap={{}} podeEditar={true} />
          <ImportadorDuplicidadesPanel duplicidades={DUPS} podeEditar={true} />
          <ImportadorErrosPanel validationErrors={ERRS} podeExportar={true} />
          <ImportadorPreviewTable preview={PREVIEW} totalLinhas={1} invalidNCMKeys={new Set(['A__P1'])} podeEditar={true} />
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

    const data = JSON.parse(dom.match(/data-testid="meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(data.numPt, 1234.56);
    assert.equal(data.numEn, 12.34);
    assert.equal(data.numBool, undefined);
    assert.equal(data.ncmOk, true);
    assert.equal(data.ncmBad, false);
    assert.equal(data.mapa.codigo, 'Código');

    assert.match(dom, /R\$(?:&nbsp;|\s)*45,90/);
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<select[^>]*select-estrategia-global[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-baixar-erros-csv[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-sugerir-ncms[^>]*>/)[0], dis);

    assert.doesNotMatch(comPerm.match(/<select[^>]*select-estrategia-global[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-baixar-erros-csv[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-sugerir-ncms[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
