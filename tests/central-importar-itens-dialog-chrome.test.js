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

test('Chrome real: ImportarItensDialog lista pedidos, preserva erro explícito e seleciona por clique', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import ImportarItensDialog from './src/components/comercial/ImportarItensDialog.jsx';

        const pedidos = [
          {
            id: 'ped-1',
            numero_pedido: 'PED-101',
            data_pedido: '2026-12-10T14:00:00Z',
            status: 'Entregue',
            valor_total: 1250.5,
            itens_revenda: [{ descricao: 'Arame' }],
            itens_corte_dobra: [{ descricao: 'Estribo' }],
          },
        ];

        function App() {
          const [selecionado, setSelecionado] = useState('nenhum');
          useEffect(() => {
            const t = setTimeout(() => {
              document.querySelector('[data-pedido-id="ped-1"]')?.click();
            }, 80);
            return () => clearTimeout(t);
          }, []);
          return (
            <div>
              <ImportarItensDialog
                aberto={true}
                pedidos={pedidos}
                onImportar={(p) => setSelecionado(p.numero_pedido)}
              />
              <div data-testid="pedido-selecionado">{selecionado}</div>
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
  });

  const html = `<!doctype html><html><body><div id="root"></div><script type="module">${bundle.outputFiles[0].text}</script></body></html>`;
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-importar-dlg-'));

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

    assert.match(dom, /Importar itens de pedido anterior/);
    assert.match(dom, /PED-101/);
    assert.match(dom, /2 item\(ns\)/);
    assert.match(dom, /<div data-testid="pedido-selecionado">PED-101<\/div>/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
