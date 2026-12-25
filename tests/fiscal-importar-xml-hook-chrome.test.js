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

test('useImportarXMLNFe valida escopo/dados, calcula preco em centavos e inicializa em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import {
      useImportarXMLNFe,
      calcularPrecoVendaSugerido,
      validarDadosImportacaoNFe,
    } from '@/components/fiscal/importar-xml/useImportarXMLNFe';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const precoOk = calcularPrecoVendaSugerido(10.1);
    const precoInvalido = calcularPrecoVendaSugerido(-5);
    const valSemEscopo = validarDadosImportacaoNFe({ numeroNFe: '1', chaveAcesso: '3526', fornecedor: { razao_social: 'F' } }, {});
    const valSemChave = validarDadosImportacaoNFe({ numeroNFe: '1', fornecedor: { razao_social: 'F' } }, { empresaId: 'emp-1' });
    const valOk = validarDadosImportacaoNFe({ numeroNFe: '1', chaveAcesso: '3526', fornecedor: { razao_social: 'F' } }, { empresaId: 'emp-1' });

    function Probe() {
      const hook = useImportarXMLNFe({
        arquivo: null,
        dadosNFe: null,
        opcoes: {},
        empresaId: 'emp-1',
      });
      return (
        <span data-testid="probe">
          {JSON.stringify({
            precoOk,
            precoInvalido,
            valSemEscopoOk: valSemEscopo.valido,
            valSemChaveOk: valSemChave.valido,
            valOk: valOk.valido,
            temMutate: typeof hook.importarMutation?.mutate === 'function',
            podeImportarTipo: typeof hook.podeImportar,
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
    assert.equal(data.precoOk, 13.13);
    assert.equal(data.precoInvalido, 0);
    assert.equal(data.valSemEscopoOk, false);
    assert.equal(data.valSemChaveOk, false);
    assert.equal(data.valOk, true);
    assert.equal(data.temMutate, true);
    assert.equal(data.podeImportarTipo, 'boolean');
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
