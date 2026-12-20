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

        const validacao = {
          checagens: [
            { chave: 'cliente', titulo: 'Cliente identificado', status: 'ok', detalhe: 'Cliente A' },
            { chave: 'pagamento', titulo: 'Condição de pagamento', status: 'erro', detalhe: 'Sem condição de pagamento.', acao: 'Informar condição de pagamento' },
            { chave: 'estoque', titulo: 'Disponibilidade em estoque', status: 'atencao', detalhe: 'Saldo oficial indisponível.' },
          ],
          erros: [{ chave: 'pagamento' }],
          avisos: [{ chave: 'estoque' }],
          carregando: false,
        };

        function App() {
          useEffect(() => {
            const btn = document.querySelector('[data-testid="painel-validacao-toggle"]');
            if (btn) btn.click();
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
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-painel-val-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ]);
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', reject);
      child.on('close', (code) => (code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`))));
    });

    assert.match(dom, /Fechamento: 1 bloqueio\(s\)/);
    assert.match(dom, /aria-expanded="true"/);
    assert.match(dom, /data-testid="painel-validacao-lista"/);
    assert.match(dom, /data-status="erro"/);
    assert.match(dom, /Ação necessária: Informar condição de pagamento/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
