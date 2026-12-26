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

test('Chrome real: DestinoPedidoDialog bloqueia Entrega/Retira em fabricação e confirma Produção', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DestinoPedidoDialog from './src/components/comercial/DestinoPedidoDialog.jsx';

        function App() {
          const [confirmado, setConfirmado] = useState('nenhum');
          useEffect(() => {
            const t = setTimeout(() => {
              const btnEntrega = document.querySelector('[data-destino-id="entrega"]');
              if (btnEntrega) btnEntrega.click(); // disabled, não deve alterar estado
              const btnProd = document.querySelector('[data-destino-id="producao"]');
              if (btnProd) btnProd.click();
            }, 80);
            return () => clearTimeout(t);
          }, []);
          return (
            <div>
              <DestinoPedidoDialog
                aberto={true}
                numero="PED-360"
                temFabricacao={true}
                onConfirmar={(d) => setConfirmado(d)}
              />
              <div data-testid="destino-confirmado">{confirmado}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-destino-dlg-'));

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

    assert.match(dom, /Direcionar o pedido PED-360/);
    assert.match(dom, /data-destino-id="entrega"[^>]*disabled/);
    assert.match(dom, /data-destino-id="retira"[^>]*disabled/);
    assert.match(dom, /<div data-testid="destino-confirmado">producao<\/div>/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
