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
    || (process.platform === 'win32'
      ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe']
      : ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed]
    ).find(existsSync)
  );
}

test('Chrome real: ItensNegociacaoGrid separa corte/dobra e revenda, edita quantidade e bloqueia desconto sem RBAC', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import ItensNegociacaoGrid from './src/components/comercial/ItensNegociacaoGrid.jsx';

        const iniciais = [
          { id: 'f1', descricao: 'Estribo 10x20', quantidade: 10, unidade: 'PC', valor_unitario: 15, desconto_percentual: 0, valor_total: 150, tipo: 'fabricacao' },
          { id: 'r1', descricao: 'Arame Recozido', quantidade: 2, unidade: 'KG', valor_unitario: 25, desconto_percentual: 0, valor_total: 50, tipo: 'revenda' },
        ];

        function App() {
          const [itens, setItens] = useState(iniciais);
          useEffect(() => {
            const t = setTimeout(() => {
              const qtdInput = document.querySelector('[data-item-linha="r1"] [data-campo="quantidade"]');
              if (qtdInput) {
                const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
                setter.call(qtdInput, '4');
                qtdInput.dispatchEvent(new Event('input', { bubbles: true }));
              }
            }, 60);
            return () => clearTimeout(t);
          }, []);
          return (
            <ItensNegociacaoGrid
              itens={itens}
              setItens={setItens}
              editavel={true}
              permiteDesconto={false}
            />
          );
        }
        createRoot(document.getElementById('root')).render(<App />);
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    jsx: 'automatic',
    define: { 'import.meta.env': '{}' },
  });

  const js = bundle.outputFiles[0].text;
  const html = '<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
  const server = createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-itens-grid-'));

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

    assert.match(dom, /data-grade-tipo="fabricacao"/);
    assert.match(dom, /data-grade-tipo="revenda"/);
    assert.match(dom, /data-testid="grade-total-fabricacao"[^>]*>[^<]*150,00/);
    assert.match(dom, /data-testid="grade-total-revenda"[^>]*>[^<]*100,00/);
    assert.match(dom, /data-campo="desconto_percentual"[^>]*disabled/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
