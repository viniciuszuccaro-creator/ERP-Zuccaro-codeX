import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { filtrarAtalhosPermitidos360 } from '../src/components/comercial/centralAtalhos360Config.js';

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

test('atalhosConfig: fail-closed enquanto carrega e filtra por módulo/seção', () => {
  const permComercial = (mod, sec) => mod === 'Comercial' && sec === 'Pedidos';
  assert.equal(filtrarAtalhosPermitidos360(permComercial, true).length, 0);
  assert.equal(filtrarAtalhosPermitidos360(null, false).length, 0);
  const lista = filtrarAtalhosPermitidos360(permComercial, false).map((a) => a.id);
  assert.deepEqual(lista, ['copiloto', 'cliente', 'vendedor']);
});

test('Chrome real: AtalhosLateral aplica RBAC, alterna seleção e destaca janela', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import AtalhosLateral from './src/components/comercial/AtalhosLateral.jsx';

        const hasPermission = (mod, sec) => mod === 'Comercial' && sec === 'Pedidos';

        function App() {
          const [ativo, setAtivo] = useState(null);
          const [destacado, setDestacado] = useState('nenhum');
          useEffect(() => {
            const t1 = setTimeout(() => {
              document.querySelector('[data-atalho-id="cliente"]')?.click();
              document.querySelector('[data-destacar-id="copiloto"]')?.click();
            }, 60);
            return () => clearTimeout(t1);
          }, []);
          return (
            <div>
              <AtalhosLateral
                ativo={ativo}
                onSelect={setAtivo}
                onDestacarJanela={(id) => setDestacado(id)}
                hasPermission={hasPermission}
                carregandoPermissoes={false}
              />
              <div data-testid="atalho-ativo">{ativo || 'nenhum'}</div>
              <div data-testid="atalho-destacado">{destacado}</div>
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
  const html = '<!doctype html><html><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>';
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-atalhos-'));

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

    assert.match(dom, /data-atalho-id="cliente"/);
    assert.doesNotMatch(dom, /data-atalho-id="fiscal"/);
    assert.equal(dom.match(/data-testid="atalho-ativo"[^>]*>([^<]*)</)?.[1], 'cliente');
    assert.equal(dom.match(/data-testid="atalho-destacado"[^>]*>([^<]*)</)?.[1], 'copiloto');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
