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

test('rh FeriasTab e RHIAPanel renderizam KPIs, fuso SP e RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import FeriasTab from '@/components/rh/FeriasTab';
    import RHIAPanel from '@/components/rh/RHIAPanel';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function App() {
      const agoraISO = new Date().toISOString();
      return (
        <div>
          <div id="ferias-sem-perm">
            <FeriasTab podeCriar={false} podeEditar={false} podeAprovar={false} />
          </div>
          <div id="ferias-com-perm">
            <FeriasTab podeCriar={true} podeEditar={true} podeAprovar={true} />
          </div>
          <div id="rh-ia-sem-perm">
            <RHIAPanel
              colaboradores={[{ id: '1', status: 'Ativo' }, { id: '2', status: 'Afastado' }]}
              pontos={[{ id: 'p1', data_hora: agoraISO }]}
              ferias={[{ id: 'f1', status: 'Solicitada' }]}
              podeGerarInsights={false}
            />
          </div>
          <div id="rh-ia-com-perm">
            <RHIAPanel
              colaboradores={[{ id: '1', status: 'Ativo' }]}
              pontos={[]}
              ferias={[]}
              podeGerarInsights={true}
            />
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

    assert.match(dom, /Solicitações de Férias/);
    assert.match(dom, /IA Recursos Humanos/);
    assert.match(dom, /1 solicitação\(ões\) de férias aguardando aprovação/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, feriasSem, feriasCom, iaSem, iaCom] = dom.split(
      /<div id="(?:ferias-sem-perm|ferias-com-perm|rh-ia-sem-perm|rh-ia-com-perm)">/
    );
    assert.match(feriasSem.match(/<button[^>]*btn-nova-solicitacao-ferias[^>]*>/)[0], dis);
    assert.doesNotMatch(feriasCom.match(/<button[^>]*btn-nova-solicitacao-ferias[^>]*>/)[0], dis);
    assert.match(iaSem.match(/<button[^>]*btn-gerar-insights-rh[^>]*>/)[0], dis);
    assert.doesNotMatch(iaCom.match(/<button[^>]*btn-gerar-insights-rh[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
