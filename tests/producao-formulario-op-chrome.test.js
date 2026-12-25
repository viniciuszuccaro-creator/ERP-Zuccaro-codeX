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

test('producao/formulario-op valida estoque MP e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useFormularioOP, { validarEstoqueMateriaPrima } from '@/components/producao/formulario-op/useFormularioOP';
    import OPTabGeral from '@/components/producao/formulario-op/OPTabGeral';
    import OPTabMateriaPrima from '@/components/producao/formulario-op/OPTabMateriaPrima';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const checkCritico = validarEstoqueMateriaPrima(
      [{ produto_id: 'mp1', quantidade: 15 }],
      [{ id: 'mp1', descricao: 'Fio A', estoque_disponivel: 10 }]
    );
    const checkOk = validarEstoqueMateriaPrima(
      [{ produto_id: 'mp1', quantidade: 5 }],
      [{ id: 'mp1', descricao: 'Fio A', estoque_disponivel: 10 }]
    );

    function Probe() {
      const hook = useFormularioOP(null, () => {});
      return (
        <div>
          <span data-testid="probe">
            {JSON.stringify({
              checkCriticoOk: checkCritico.valido,
              faltante: checkCritico.insuficientes[0]?.faltante,
              checkOk: checkOk.valido,
              podeEditarTipo: typeof hook.podeEditar,
            })}
          </span>
          <div id="sem-perm">
            <OPTabGeral formData={{ numero_op: 'OP-1', pedido_id: 'p1' }} />
            <OPTabMateriaPrima formData={{ itens: [] }} produtosInsuficientes={checkCritico.insuficientes} />
          </div>
          <div id="com-perm">
            <OPTabGeral formData={{ numero_op: 'OP-1', pedido_id: 'p1' }} podeEditar={true} />
            <OPTabMateriaPrima formData={{ itens: [] }} podeEditar={true} />
          </div>
        </div>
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
    assert.equal(data.checkCriticoOk, false);
    assert.equal(data.faltante, 5);
    assert.equal(data.checkOk, true);
    assert.equal(data.podeEditarTipo, 'boolean');

    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    const dis = /\sdisabled(?:=""|>)/;
    assert.match(semPerm.match(/<button[^>]*btn-op-ia[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<button[^>]*btn-abrir-seletor-mp[^>]*>/)[0], dis);
    assert.match(semPerm, /data-testid="op-status-estoque"[^>]*>Crítico</);

    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-op-ia[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-abrir-seletor-mp[^>]*>/)[0], dis);
    assert.match(comPerm, /data-testid="op-status-estoque"[^>]*>OK</);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
