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

test('Chrome real: SaldoItemNegociacao respeita RBAC fail-closed, vínculo nulo e alerta de divergência', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import SaldoItemNegociacao from './src/components/comercial/SaldoItemNegociacao.jsx';

        const saldo = {
          unidade: 'KG',
          separada: 10,
          conferida: null,
          produzida: 5,
          entregue: 2,
          retirada: 0,
          saldo_atender: 8,
          faturada: 10,
          saldo_faturar: 0,
          valor_faturado: 500,
          cobrado: 250,
          saldo_cobrar: 250,
          divergencia: true,
        };

        function App() {
          return (
            <div>
              <section id="c-sem-rbac">
                <SaldoItemNegociacao saldo={saldo} />
              </section>
              <section id="c-com-rbac">
                <SaldoItemNegociacao
                  saldo={saldo}
                  fabricacao={true}
                  permissoes={{ separacao: true, producao: true, entregas: true, fiscal: true, financeiro: true }}
                />
              </section>
              <section id="c-indisponivel">
                <SaldoItemNegociacao saldo={null} />
              </section>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-saldo-item-'));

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

    assert.match(dom, /data-testid="saldo-item-sem-permissao"/);
    assert.match(dom, /Sem vínculo verificável/);
    assert.match(dom, /data-testid="saldo-item-divergencia"/);
    assert.match(dom, /data-testid="saldo-item-indisponivel"/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
