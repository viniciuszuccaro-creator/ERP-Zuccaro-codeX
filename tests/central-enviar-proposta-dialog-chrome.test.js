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

test('Chrome real: EnviarPropostaDialog troca canal para E-mail, atualiza destinatário e envia proposta com follow-up', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import EnviarPropostaDialog from './src/components/comercial/EnviarPropostaDialog.jsx';

        const negociacao = {
          chave: 'orc-1',
          numero: 'ORC-360',
          cliente_nome: 'Carlos Silva',
          condicao_pagamento: '30 dias',
          prazo: '5 dias úteis',
          validade: '2026-12-30',
          itens: [{ descricao: 'Vergalhão', quantidade: 10, unidade: 'BR', valor_unitario: 50, valor_total: 500 }],
          totais: { total: 500 },
        };
        const cliente = {
          id: 'c1',
          whatsapp: '11999990001',
          email: 'carlos@empresa.com.br',
        };

        function App() {
          const [enviado, setEnviado] = useState('pendente');
          useEffect(() => {
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const emailBtn = document.querySelector('[data-testid="enviar-canal-email"]');
                if (emailBtn) { emailBtn.click(); step = 1; }
              } else if (step === 1) {
                const assunto = document.querySelector('[data-testid="enviar-assunto"]');
                const dest = document.querySelector('[data-testid="enviar-destinatario"]');
                if (assunto && dest?.value === 'carlos@empresa.com.br') {
                  document.querySelector('[data-testid="enviar-proposta-confirmar"]')?.click();
                  step = 2;
                  clearInterval(iv);
                }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);
          return (
            <div>
              <EnviarPropostaDialog
                aberto={true}
                negociacao={negociacao}
                cliente={cliente}
                contexto="Empresa Alfa"
                dataFollowUpPadrao="2026-12-24"
                onEnviar={async (payload) => {
                  setEnviado(payload.canal + ':' + payload.destinatario + ':' + payload.assunto);
                  return false;
                }}
              />
              <div data-testid="envio-resultado">{enviado}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-enviar-prop-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=4000',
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

    assert.match(dom, /Enviar proposta ORC-360/);
    const resultado = dom.match(/data-testid="envio-resultado"[^>]*>([^<]*)</)?.[1];
    assert.equal(resultado, 'email:carlos@empresa.com.br:Proposta ORC-360 — Empresa Alfa');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});

test('Chrome real: EnviarPropostaDialog com 13 itens entrega lista integral e total correspondente ao callback', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import EnviarPropostaDialog from './src/components/comercial/EnviarPropostaDialog.jsx';

        const itens = Array.from({ length: 13 }, (_, idx) => ({
          descricao: 'Item ' + (idx + 1),
          quantidade: 1,
          unidade: 'UN',
          valor_unitario: 100,
          valor_total: 100,
        }));
        const negociacao = {
          chave: 'orc-13',
          numero: 'ORC-13',
          cliente_nome: 'Maria Souza',
          condicao_pagamento: '30 dias',
          prazo: '3 dias',
          validade: '2026-12-30',
          itens,
          totais: { total: 1300 },
        };

        function App() {
          const [msgEntregue, setMsgEntregue] = useState('');
          useEffect(() => {
            const iv = setInterval(() => {
              const btn = document.querySelector('[data-testid="enviar-proposta-confirmar"]');
              const ta = document.querySelector('[data-testid="enviar-mensagem"]');
              if (btn && !btn.disabled && ta?.value?.includes('13. Item 13')) {
                btn.click();
                clearInterval(iv);
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);
          return (
            <div>
              <EnviarPropostaDialog
                aberto={true}
                negociacao={negociacao}
                cliente={{ id: 'c2', whatsapp: '11988880002' }}
                onEnviar={async (payload) => { setMsgEntregue(payload.mensagem); return false; }}
              />
              <pre data-testid="msg-13">{msgEntregue}</pre>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-enviar-13-'));

  try {
    const dom = await new Promise((resolve, reject) => {
      const child = spawn(binary, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        `--user-data-dir=${userDataDir}`,
        '--virtual-time-budget=4000',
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

    const msg = dom.match(/data-testid="msg-13"[^>]*>([\s\S]*?)<\/pre>/)?.[1] || '';
    assert.match(msg, /1\. Item 1/);
    assert.match(msg, /13\. Item 13/);
    assert.match(msg, /1\.300,00/);
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
