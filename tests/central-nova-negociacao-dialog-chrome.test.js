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

test('Chrome real: NovaNegociacaoDialog envia condicao_pagamento_id oficial e invalida seleção ao trocar empresa', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import NovaNegociacaoDialog from './src/components/comercial/NovaNegociacaoDialog.jsx';

        const clientes = [
          { id: 'c1', group_id: 'g1', empresa_id: 'e1', nome: 'Carlos Silva', cpf_cnpj: '111.111.111-11', cidade: 'São Paulo', ativo: true },
          { id: 'c2', group_id: 'g1', empresa_id: 'e1', nome: 'Carlos Silva', cpf_cnpj: '222.222.222-22', cidade: 'Campinas', ativo: true },
          { id: 'c3', group_id: 'g1', empresa_id: 'e2', nome: 'Maria Filial', cpf_cnpj: '333.333.333-33', cidade: 'Santos', ativo: true },
          { id: 'cOrfao', nome: 'Sem Escopo', cpf_cnpj: '999.999.999-99', cidade: 'Nenhuma', ativo: true },
        ];
        const condicoes = [
          { id: 'cond-e1', group_id: 'g1', empresa_id: 'e1', nome: '30 dias E1', ativo: true },
          { id: 'cond-e2', group_id: 'g1', empresa_id: 'e2', nome: 'À Vista E2', ativo: true },
          { id: 'cond-orfa', nome: 'Condição Sem Escopo', ativo: true },
        ];

        function App() {
          const [empresaId, setEmpresaId] = useState('e1');
          const [resultado, setResultado] = useState('pendente');
          const [bloqueioTroca, setBloqueioTroca] = useState('nao-verificado');

          useEffect(() => {
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const cli = document.querySelector('[data-cliente-id="c2"]');
                if (cli) { cli.click(); step = 1; }
              } else if (step === 1) {
                const sel = document.querySelector('[data-testid="nova-neg-condicao"]');
                if (sel) {
                  sel.value = 'cond-e1';
                  sel.dispatchEvent(new Event('change', { bubbles: true }));
                  step = 2;
                }
              } else if (step === 2) {
                const btn = document.querySelector('[data-testid="nova-neg-confirmar"]');
                if (btn && !btn.disabled) {
                  btn.click();
                  setEmpresaId('e2');
                  step = 3;
                }
              } else if (step === 3) {
                const btn = document.querySelector('[data-testid="nova-neg-confirmar"]');
                const sel = document.querySelector('[data-testid="nova-neg-condicao"]');
                if (btn && sel && !document.querySelector('[data-cliente-id="c2"]')) {
                  setBloqueioTroca(btn.disabled && sel.value === '' ? 'bloqueado' : 'vazou');
                  step = 4;
                  clearInterval(iv);
                }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);

          return (
            <div>
              <NovaNegociacaoDialog
                aberto={true}
                groupId="g1"
                empresaId={empresaId}
                clientes={clientes}
                condicoesPagamento={condicoes}
                validadePadrao="2026-12-30"
                onConfirmar={(p) => setResultado([p.tipo, p.empresaId, p.cliente.id, p.condicao_pagamento_id].join(':'))}
              />
              <div data-testid="nova-neg-resultado">{resultado}</div>
              <div data-testid="nova-neg-bloqueio-troca">{bloqueioTroca}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-nova-neg-'));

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

    assert.doesNotMatch(dom, /cOrfao|cond-orfa/);
    assert.equal(dom.match(/data-testid="nova-neg-resultado"[^>]*>([^<]*)</)?.[1], 'orcamento:e1:c2:cond-e1');
    assert.equal(dom.match(/data-testid="nova-neg-bloqueio-troca"[^>]*>([^<]*)</)?.[1], 'bloqueado');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
