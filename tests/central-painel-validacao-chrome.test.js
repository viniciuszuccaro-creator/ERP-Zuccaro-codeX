import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

function resolveChromeBinary() {
  const cache = join(homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((name) => /^chromium-\d+$/.test(name))
      .flatMap((name) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((file) => join(cache, name, file)))
    : [];
  return (
    process.env.CHROME_BIN
    || ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync)
  );
}

test('Chrome real: PainelValidacaoFechamento exibe bloqueios, expande por clique e mostra ações', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect } from 'react';
        import { createRoot } from 'react-dom/client';
        import PainelValidacaoFechamento from './src/components/comercial/PainelValidacaoFechamento.jsx';

        import { validarFechamentoNegociacao } from './src/components/comercial/centralFechamentoValidacao.js';
        const validacao = validarFechamentoNegociacao({
          negociacao: { cliente_id: 'cliente-1', cliente_nome: 'Cliente Sintético',
            condicao_pagamento: 'PIX', origem: 'orcamento', registro: { data_validade: '2027-02-30' },
            itens: [{ descricao: 'Item sintético', quantidade: 1, valor_unitario: 10 }] },
          cliente: { id: 'cliente-1', status: 'BLOQUEADO' },
          agora: new Date('2027-02-25T15:00:00Z'),
        });

        function App() {
          useEffect(() => {
            const btn = document.querySelector('[data-testid="painel-validacao-toggle"]');
            if (btn) btn.click();
            setTimeout(() => fetch('/resultado', { method: 'POST', body: document.querySelector('#root').innerHTML }), 100);
          }, []);
          return <PainelValidacaoFechamento validacao={validacao} />;
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
  });

  const html = `<!doctype html><html><body><div id="root"></div><script type="module">${bundle.outputFiles[0].text}</script></body></html>`;
  let dom;
  const server = createServer(async (req, res) => {
    if (req.url === '/resultado') {
      const parts = [];
      for await (const chunk of req) parts.push(chunk);
      dom = Buffer.concat(parts).toString('utf8');
      res.writeHead(204).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-painel-val-'));

  const child = spawn(binary, [
    '--headless=new', '--no-sandbox', '--disable-gpu',
    `--user-data-dir=${userDataDir}`, `http://127.0.0.1:${port}/`,
  ], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 160 && !dom; i++) await new Promise(resolve => setTimeout(resolve, 50));
    assert.ok(dom, 'Chrome deve devolver o painel renderizado');
    assert.match(dom, /Fechamento: 2 bloqueio\(s\)/);
    assert.match(dom, /aria-expanded="true"/);
    assert.match(dom, /data-testid="painel-validacao-lista"/);
    assert.match(dom, /data-status="erro"/);
    assert.match(dom, /Selecione um cliente ativo e habilitado/);
    assert.match(dom, /Proposta sem data de validade/);
  } finally {
    const exited = new Promise(resolve => child.once('exit', resolve));
    child.kill();
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 1500))]);
    server.closeAllConnections();
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
