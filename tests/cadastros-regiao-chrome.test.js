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

test('cadastros/regiao renderiza abas Geral, Comercial, Logistica, Metricas com BRL e RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { DEFAULT_FORM, ESTADOS_BRASIL } from '@/components/cadastros/regiao/regiaoConstants';
    import RegiaoTabGeral from '@/components/cadastros/regiao/RegiaoTabGeral';
    import RegiaoTabComercial from '@/components/cadastros/regiao/RegiaoTabComercial';
    import RegiaoTabLogistica from '@/components/cadastros/regiao/RegiaoTabLogistica';
    import RegiaoTabMetricas from '@/components/cadastros/regiao/RegiaoTabMetricas';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function App() {
      const formData = {
        ...DEFAULT_FORM,
        nome_regiao: 'Grande SP',
        estados_abrangidos: ['SP'],
        metricas: { total_clientes: 42, total_pedidos_mes: 18, valor_vendido_mes: 85000.5, ticket_medio: 4722.25 },
      };

      return (
        <div>
          <span data-testid="regiao-meta">{JSON.stringify({ estadosCount: ESTADOS_BRASIL.length })}</span>
          <div id="sem-perm">
            <RegiaoTabGeral formData={formData} podeEditar={false} />
            <RegiaoTabComercial formData={formData} podeEditar={false} />
            <RegiaoTabLogistica formData={formData} podeEditar={false} />
          </div>
          <div id="com-perm">
            <RegiaoTabGeral formData={formData} podeEditar={true} />
          </div>
          <RegiaoTabMetricas formData={formData} />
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

    const meta = JSON.parse(dom.match(/data-testid="regiao-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.estadosCount, 27);

    assert.match(dom, /R\$(?:&nbsp;|\s)*85\.000,50/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*4\.722,25/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-adicionar-cidade-regiao[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm.match(/<button[^>]*btn-adicionar-cidade-regiao[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
