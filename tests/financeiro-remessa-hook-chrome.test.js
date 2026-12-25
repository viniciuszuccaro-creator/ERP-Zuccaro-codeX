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

test('useRemessaRetorno soma titulos em centavos, valida retorno CNAB e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useRemessaRetorno, {
      calcularValorTotalTitulos,
      parseLinhaRetornoCNAB,
      validarArquivoRetornoCNAB,
    } from '@/components/financeiro/remessa-retorno/useRemessaRetorno';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const soma = calcularValorTotalTitulos([{ valor: 100.1 }, { valor: 200.2 }, { valor: -50 }]);
    const linha = parseLinhaRetornoCNAB('REG:123456|OCR:06|VALOR:150,75|DATA:2026-12-25');
    const retOk = validarArquivoRetornoCNAB({ name: 'RET001.RET', size: 1024 });
    const exeBad = validarArquivoRetornoCNAB({ name: 'script.exe', size: 1024 });

    function Probe() {
      const hook = useRemessaRetorno();
      return (
        <span data-testid="probe">
          {JSON.stringify({
            soma,
            linha,
            retOk: retOk.valido,
            exeBad: exeBad.valido,
            podeGerarTipo: typeof hook.podeGerarRemessa,
            podeRetornoTipo: typeof hook.podeProcessarRetorno,
            temMutate: typeof hook.gerarRemessaMutation?.mutate === 'function',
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
    assert.equal(data.soma, 300.3);
    assert.equal(data.linha.nossoNumero, '123456');
    assert.equal(data.linha.codigoOcorrencia, '06');
    assert.equal(data.linha.valorPago, 150.75);
    assert.equal(data.retOk, true);
    assert.equal(data.exeBad, false);
    assert.equal(data.podeGerarTipo, 'boolean');
    assert.equal(data.podeRetornoTipo, 'boolean');
    assert.equal(data.temMutate, true);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
