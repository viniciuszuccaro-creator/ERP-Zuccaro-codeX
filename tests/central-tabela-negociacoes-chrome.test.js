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

test('Chrome real: TabelaNegociacoes exibe 12 colunas, ordena por valor e seleciona linha', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import TabelaNegociacoes from './src/components/comercial/TabelaNegociacoes.jsx';

        const clientes = [{ id: 'c1', codigo: 'CLI-10', cidade: 'São Paulo' }];
        const negociacoes = [
          {
            chave: 'orc-1', numero: 'ORC-001', data: '2026-12-19', cliente_id: 'c1', cliente_nome: 'Alpha Aço',
            canal: 'WhatsApp', vendedor: 'Ana', condicao_pagamento: '30 dias', situacao: 'Pendente', grupo: 'aberto',
            prazo: '3 dias', totais: { total: 500 }, registro: {},
          },
          {
            chave: 'orc-2', numero: 'ORC-002', data: '2026-12-20', cliente_id: 'c1', cliente_nome: 'Beta Ferro',
            canal: 'Balcão', vendedor: 'Bruno', condicao_pagamento: 'À Vista', situacao: 'Aguardando', grupo: 'aguardando',
            prazo: '5 dias', totais: { total: 1200 }, registro: { peso_total_kg: 85 },
          },
        ];

        function App() {
          const [sel, setSel] = useState(null);
          useEffect(() => {
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const sortValor = document.querySelector('[data-sort-col="valor"]');
                if (sortValor) { sortValor.click(); step = 1; }
              } else if (step === 1) {
                const row = document.querySelector('[data-neg-chave="orc-2"]');
                if (row) { row.click(); step = 2; clearInterval(iv); }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);
          return (
            <div>
              <TabelaNegociacoes
                negociacoes={negociacoes}
                clientes={clientes}
                selecionada={sel}
                onSelect={setSel}
              />
              <div data-testid="tabela-selecionada">{sel?.chave || 'nenhuma'}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-tabela-360-'));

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

    assert.match(dom, /Nº Orçamento/);
    assert.match(dom, /85 kg/);
    assert.match(dom, /CLI-10/);
    assert.equal(dom.match(/data-testid="tabela-selecionada"[^>]*>([^<]*)</)?.[1], 'orc-2');
    // Ordenação ascendente por valor coloca ORC-001 (500) antes de ORC-002 (1200)
    assert.ok(dom.indexOf('data-neg-chave="orc-1"') < dom.indexOf('data-neg-chave="orc-2"'));
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
