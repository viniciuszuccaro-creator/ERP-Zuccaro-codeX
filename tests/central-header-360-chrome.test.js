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

test('Chrome real: HeaderCentral360 inicia em ORCAMENTOS_ABERTOS, troca para ENTREGA e respeita RBAC', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import HeaderCentral360 from './src/components/comercial/HeaderCentral360.jsx';
        import { CENTRAL_VENDAS360_DEFAULT_SITUACAO } from './src/components/comercial/centralVendas360Layout.js';

        function App() {
          const [situacao, setSituacao] = useState(CENTRAL_VENDAS360_DEFAULT_SITUACAO);
          useEffect(() => {
            const t = setTimeout(() => {
              document.querySelector('[data-situacao-id="ENTREGA"]')?.click();
            }, 60);
            return () => clearTimeout(t);
          }, []);
          return (
            <div>
              <HeaderCentral360
                empresa={{ id: 'e1', nome: 'Aço Matriz' }}
                situacaoAtiva={situacao}
                setSituacaoAtiva={setSituacao}
                contadores={{ ORCAMENTOS_ABERTOS: 7, ENTREGA: null }}
                podeCriar={false}
              />
              <div data-testid="situacao-atual">{situacao}</div>
            </div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-header-360-'));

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

    assert.match(dom, /data-testid="header-360-contexto"/);
    assert.match(dom, /Matriz/);
    assert.doesNotMatch(dom, /data-testid="header-360-novo"/);
    assert.match(dom, /aria-selected="true"[^>]*data-situacao-id="ENTREGA"/);
    assert.equal(dom.match(/data-testid="situacao-atual"[^>]*>([^<]*)</)?.[1], 'ENTREGA');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
