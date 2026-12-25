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

test('NotasFiscaisDetailsDialog e NotasFiscaisFormDialog validam URL/valores e aplicam RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import NotasFiscaisDetailsDialog, { urlDanfeSegura, formatarValorNFBRL } from '@/components/comercial/notas-fiscais-tab/NotasFiscaisDetailsDialog';
    import NotasFiscaisFormDialog, { parseValorMonetarioNF } from '@/components/comercial/notas-fiscais-tab/NotasFiscaisFormDialog';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const DETALHE_OK = {
      numero: '101',
      serie: '1',
      cliente_fornecedor: 'Cliente A',
      status: 'Autorizada',
      valor_produtos: 500,
      valor_total: 550.25,
      danfe_url: 'https://nfe.example.com/danfe/101.pdf',
    };

    const meta = JSON.stringify({
      urlOk: urlDanfeSegura('https://nfe.example.com/1.pdf'),
      urlJs: urlDanfeSegura('javascript:alert(1)'),
      brlNeg: formatarValorNFBRL(-10),
      valOk: parseValorMonetarioNF('123.45'),
      val3dec: parseValorMonetarioNF('123.456'),
    });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <span data-testid="meta">{meta}</span>
          <NotasFiscaisDetailsDialog viewingDetails={DETALHE_OK} setViewingDetails={() => {}} />
          <div id="sem-perm">
            <NotasFiscaisFormDialog isDialogOpen={true} formData={{}} podeCriar={false} />
          </div>
          <div id="com-perm">
            <NotasFiscaisFormDialog isDialogOpen={true} formData={{}} podeCriar={true} />
          </div>
        </UserProvider>
      </QueryClientProvider>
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
    assert.equal(meta.urlOk, 'https://nfe.example.com/1.pdf');
    assert.equal(meta.urlJs, null);
    assert.equal(meta.brlNeg, '—');
    assert.equal(meta.valOk, 123.45);
    assert.equal(meta.val3dec, null);

    assert.match(dom, /data-testid="nf-detail-valor-total"[^>]*>R\$(?:&nbsp;|\s)*550,25</);
    assert.match(dom, /data-testid="btn-baixar-danfe"/);

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<button[^>]*btn-abrir-nf-rapido[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-submit-nf-form[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-abrir-nf-rapido[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-submit-nf-form[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
