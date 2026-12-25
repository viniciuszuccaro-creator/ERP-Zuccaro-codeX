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

test('useNotasFiscaisTab valida motivo de cancelamento, form SP e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useNotasFiscaisTab, {
      criarFormInicialNF,
      validarMotivoCancelamentoNFe,
    } from '@/components/comercial/notas-fiscais-tab/useNotasFiscaisTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const inicial = criarFormInicialNF();
    const motivoEspacos = validarMotivoCancelamentoNFe('               ');
    const motivoCurto = validarMotivoCancelamentoNFe('erro');
    const motivoOk = validarMotivoCancelamentoNFe('  Erro de digitacao no destinatario  ');

    function Probe() {
      const hook = useNotasFiscaisTab();
      return (
        <span data-testid="probe">
          {JSON.stringify({
            dataFormatoOk: /^\\d{4}-\\d{2}-\\d{2}$/.test(inicial.data_emissao),
            motivoEspacosOk: motivoEspacos.valido,
            motivoCurtoOk: motivoCurto.valido,
            motivoOk: motivoOk.valido,
            motivoTrim: motivoOk.motivo,
            temCancelar: typeof hook.handleCancelarNFe === 'function',
            podeCancelarTipo: typeof hook.podeCancelar,
          })}
        </span>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <Probe />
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

    const data = JSON.parse(dom.match(/data-testid="probe">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(data.dataFormatoOk, true);
    assert.equal(data.motivoEspacosOk, false);
    assert.equal(data.motivoCurtoOk, false);
    assert.equal(data.motivoOk, true);
    assert.equal(data.motivoTrim, 'Erro de digitacao no destinatario');
    assert.equal(data.temCancelar, true);
    assert.equal(data.podeCancelarTipo, 'boolean');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
