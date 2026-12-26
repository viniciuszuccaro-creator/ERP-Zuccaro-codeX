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

test('Chrome real: DesfechoRetornoDialog exige permissão e reagenda data em Sem Resposta', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesfechoRetornoDialog from './src/components/comercial/DesfechoRetornoDialog.jsx';

        const retorno = { id: 'r1', titulo: 'Cobrar proposta', cliente_nome: 'Carlos Silva', categoria: 'Negociação', proxima_acao: 'Ligar novamente' };

        function App() {
          const [salvo, setSalvo] = useState('pendente');
          useEffect(() => {
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const opt = document.querySelector('[data-resultado="Sem Resposta"]');
                if (opt) { opt.click(); step = 1; }
              } else if (step === 1) {
                const dt = document.querySelector('[data-testid="desfecho-nova-data"]');
                if (dt) {
                  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
                  setter.call(dt, '2026-12-28');
                  dt.dispatchEvent(new Event('input', { bubbles: true }));
                  step = 2;
                }
              } else if (step === 2) {
                const btn = document.querySelector('[data-testid="desfecho-salvar"]');
                if (btn && !btn.disabled) { btn.click(); step = 3; clearInterval(iv); }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);
          return (
            <div>
              <DesfechoRetornoDialog
                aberto={true}
                retorno={retorno}
                permitido={true}
                onSalvar={async (_ret, dados) => {
                  setSalvo(dados.resultado + ':' + dados.novaData + ':' + dados.proximaAcao);
                  return false;
                }}
              />
              <div data-testid="desfecho-salvo">{salvo}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desfecho-ret-'));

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

    assert.match(dom, /Registrar desfecho do retorno/);
    assert.equal(dom.match(/data-testid="desfecho-salvo"[^>]*>([^<]*)</)?.[1], 'Sem Resposta:2026-12-28:Ligar novamente');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
