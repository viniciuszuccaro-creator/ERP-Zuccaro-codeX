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

test('cadastros/transportadora e gateway-pagamento aplicam RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import TransportadoraFormContato from '@/components/cadastros/transportadora/TransportadoraFormContato';
    import TransportadoraFormDados from '@/components/cadastros/transportadora/TransportadoraFormDados';
    import GatewayConfigTab from '@/components/cadastros/gateway-pagamento/GatewayConfigTab';
    import GatewayTaxasTab from '@/components/cadastros/gateway-pagamento/GatewayTaxasTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function App() {
      const transp = { razao_social: 'TransZuccaro', cnpj: '12.345.678/0001-99', cep: '01001-000' };
      const gateway = { limites_transacao: { valor_minimo: 10 }, taxas_gateway: { taxa_pix_percentual: 0.99 } };

      return (
        <div>
          <div id="sem-perm">
            <TransportadoraFormDados formData={transp} podeEditar={false} />
            <TransportadoraFormContato formData={transp} podeEditar={false} />
            <GatewayConfigTab formData={gateway} podeEditar={false} />
            <GatewayTaxasTab formData={gateway} podeEditar={false} />
          </div>
          <div id="com-perm">
            <GatewayConfigTab formData={gateway} podeEditar={true} />
            <GatewayTaxasTab formData={gateway} podeEditar={true} />
          </div>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /TransZuccaro/);
    assert.match(dom, /Valor Mínimo Transação \(R\$\)/);
    assert.match(dom, /Taxa PIX \(%\)/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<input[^>]*input-gateway-valor_minimo[^>]*>/)[0], dis);
    assert.match(semPerm.match(/<input[^>]*input-gateway-taxa_pix_percentual[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*input-gateway-valor_minimo[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<input[^>]*input-gateway-taxa_pix_percentual[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
