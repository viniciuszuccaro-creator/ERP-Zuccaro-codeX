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

test('Chrome real: HeaderNegociacao exibe contexto, edita prazo e atualiza estado para Alterações não salvas', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import HeaderNegociacao from './src/components/comercial/HeaderNegociacao.jsx';

        const negociacao = {
          numero: 'ORC-777',
          cliente_nome: 'Construtora Alpha',
          vendedor: 'Marcos',
          obra: 'Obra Centro',
          canal: 'WhatsApp',
          grupo: 'aberto',
          situacao: 'Pendente',
          validade: '2026-12-30',
        };

        function App() {
          const [dados, setDados] = useState({ data_validade: '2026-12-30', condicoes_pagamento: '30 dias', prazo_entrega: '5 dias' });
          const [sujo, setSujo] = useState(false);
          useEffect(() => {
            const t = setTimeout(() => {
              const inp = document.querySelector('[data-testid="header-neg-prazo-input"]');
              if (inp) {
                const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
                setter.call(inp, '10 dias');
                inp.dispatchEvent(new Event('input', { bubbles: true }));
              }
            }, 60);
            return () => clearTimeout(t);
          }, []);
          return (
            <div>
              <HeaderNegociacao
                negociacao={negociacao}
                empresa={{ id: 'e1', nome: 'Zuccaro Matriz' }}
                dados={dados}
                sujo={sujo}
                onAlterar={(campo, valor) => {
                  setDados((d) => ({ ...d, [campo]: valor }));
                  setSujo(true);
                }}
              />
              <div id="leitura-invalida-1">
                <HeaderNegociacao negociacao={{ ...negociacao, validade: '2026-02-31' }} empresa={{ id: 'e1', nome: 'Zuccaro Matriz' }} />
              </div>
              <div id="leitura-invalida-2">
                <HeaderNegociacao negociacao={{ ...negociacao, validade: '2026-02-31T12:00:00Z' }} empresa={{ id: 'e1', nome: 'Zuccaro Matriz' }} />
              </div>
              <div id="leitura-bissexto">
                <HeaderNegociacao negociacao={{ ...negociacao, validade: '2028-02-29' }} empresa={{ id: 'e1', nome: 'Zuccaro Matriz' }} />
              </div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-header-neg-'));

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

    assert.match(dom, /Zuccaro Matriz/);
    assert.match(dom, /ORC-777/);
    assert.match(dom, /Obra Centro/);
    assert.match(dom, /Alterações não salvas/);
    assert.match(dom, /id="leitura-invalida-1"[\s\S]*?Validade:(?:<!-- -->)?\s*—/);
    assert.match(dom, /id="leitura-invalida-2"[\s\S]*?Validade:(?:<!-- -->)?\s*—/);
    assert.match(dom, /id="leitura-bissexto"[\s\S]*?Validade:(?:<!-- -->)?\s*29\/02\/2028/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
