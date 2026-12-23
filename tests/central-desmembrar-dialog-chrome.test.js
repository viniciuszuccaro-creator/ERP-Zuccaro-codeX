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
  const windowsCandidates = process.platform === 'win32'
    ? [
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      ]
    : [];
  return (
    process.env.CHROME_BIN
    || [...windowsCandidates, '/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync)
  );
}

test('Chrome real: DesmembrarDialog exige seleção + conferência e confirma itens escolhidos', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesmembrarDialog from './src/components/comercial/DesmembrarDialog.jsx';

        const itens = [
          { id: 'i1', descricao: 'Vergalhão 10mm', quantidade: 5, unidade: 'BR', valor_total: 250 },
          { id: 'i2', descricao: 'Arame Recozido', quantidade: 2, unidade: 'KG', valor_total: 40 },
        ];

        function App() {
          const [resultado, setResultado] = useState('pendente');
          useEffect(() => {
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const cb = document.querySelector('[data-item-checkbox="i1"]');
                if (cb) { cb.click(); step = 1; }
              } else if (step === 1) {
                const rev = document.querySelector('[data-testid="desmembrar-revisado"]');
                if (rev && !rev.checked) { rev.click(); step = 2; }
              } else if (step === 2) {
                const btn = document.querySelector('[data-testid="desmembrar-confirmar"]');
                if (btn && !btn.disabled) { btn.click(); step = 3; clearInterval(iv); }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);
          return (
            <div>
              <DesmembrarDialog
                aberto={true}
                itens={itens}
                onConfirmar={(ids, rev) => setResultado(ids.join(',') + ':' + String(rev))}
              />
              <div data-testid="desmembrar-resultado">{resultado}</div>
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
    if (req.url?.startsWith('/api/')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ id: 'u1', full_name: 'Operador Teste', email: 'op@teste.local' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desmembrar-dlg-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=5000',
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

    assert.match(dom, /Desmembrar itens/);
    const resumo = dom.match(/data-testid="desmembrar-resumo"[^>]*>([\s\S]*?)<\/span>/)?.[1] || '';
    assert.match(resumo, /^1/);
    const resultado = dom.match(/data-testid="desmembrar-resultado"[^>]*>([^<]*)</)?.[1];
    assert.equal(resultado, 'i1:true');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test('Chrome real: DesmembrarDialog bloqueia confirmacao ao retomar pendente com dois itens e indice 7', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import DesmembrarDialog from './src/components/comercial/DesmembrarDialog.jsx';

        const itens = [
          { id: 'i1', descricao: 'Vergalhão 10mm', quantidade: 5, unidade: 'BR', valor_total: 250 },
          { id: 'i2', descricao: 'Arame Recozido', quantidade: 2, unidade: 'KG', valor_total: 40 },
        ];

        function App() {
          const [resultado, setResultado] = useState('bloqueado');
          useEffect(() => {
            const timer = setTimeout(() => {
              const rev = document.querySelector('[data-testid="desmembrar-revisado"]');
              if (rev && !rev.checked) rev.click();
              setTimeout(() => {
                const btn = document.querySelector('[data-testid="desmembrar-confirmar"]');
                document.body.setAttribute('data-confirmar-disabled', String(Boolean(btn?.disabled)));
                btn?.click();
                setTimeout(() => {
                  document.body.setAttribute('data-harness-ready', 'true');
                }, 50);
              }, 50);
            }, 80);
            return () => clearTimeout(timer);
          }, []);
          return (
            <div>
              <DesmembrarDialog
                aberto={true}
                itens={itens}
                modo="desmembrar"
                controle={{ operacao_id: 'op-7', acao: 'desmembrar', fase: 'pendente', indices: [7] }}
                onConfirmar={(ids, rev) => setResultado(ids.join(',') + ':' + String(rev))}
              />
              <div data-testid="desmembrar-resultado">{resultado}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-desmembrar-idx7-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=5000',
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

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-confirmar-disabled="true"/);
    assert.match(dom, /data-testid="desmembrar-selecao-invalida"/);
    const resultado = dom.match(/data-testid="desmembrar-resultado"[^>]*>([^<]*)</)?.[1];
    assert.equal(resultado, 'bloqueado');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
