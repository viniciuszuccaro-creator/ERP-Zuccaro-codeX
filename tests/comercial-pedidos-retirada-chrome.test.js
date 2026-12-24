import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

test('RetiradaConfirmDialog valida recebedor obrigatorio, RBAC e valor BRL em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import RetiradaConfirmDialog from '@/components/comercial/pedidos-retirada/RetiradaConfirmDialog';

    function App() {
      const [nome, setNome] = useState('');
      const [doc, setDoc] = useState('');
      const [obs, setObs] = useState('');
      const [confirmou, setConfirmou] = useState(0);

      useEffect(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const t = setTimeout(() => {
          const btnInicial = document.querySelector('[data-testid="btn-confirmar-retirada"]');
          document.body.setAttribute('data-inicial-disabled', String(Boolean(btnInicial?.disabled)));

          const inp = document.querySelector('[data-testid="retirada-input-nome"]');
          if (inp) {
            setter.call(inp, 'João da Silva');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }
          setTimeout(() => {
            const btnDepois = document.querySelector('[data-testid="btn-confirmar-retirada"]');
            document.body.setAttribute('data-depois-disabled', String(Boolean(btnDepois?.disabled)));
            btnDepois?.click();
            setTimeout(() => {
              document.body.setAttribute('data-harness-ready', 'true');
            }, 40);
          }, 50);
        }, 80);
        return () => clearTimeout(t);
      }, []);

      return (
        <div>
          <RetiradaConfirmDialog
            detalhesOpen={true}
            setDetalhesOpen={() => {}}
            pedidoSelecionado={{
              id: 'ped-ret-1',
              numero_pedido: 'PED-RET-1',
              cliente_nome: 'Construtora Beta',
              valor_total: 1850.75,
            }}
            nomeRecebedor={nome}
            setNomeRecebedor={setNome}
            docRecebedor={doc}
            setDocRecebedor={setDoc}
            observacoes={obs}
            setObservacoes={setObs}
            handleConfirmarRetirada={() => setConfirmou((c) => c + 1)}
            confirmarRetiradaMutation={{ isPending: false }}
            permitido={true}
          />
          <span data-testid="confirmou-count">{confirmou}</span>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<App />);
  `;

  const built = await esbuild.build({
    stdin: {
      contents: entrySource,
      resolveDir: process.cwd(),
      loader: 'jsx',
    },
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    write: false,
    alias: { '@': path.resolve('src') },
    define: { 'import.meta.env': '{}' },
  });

  const jsBundle = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(jsBundle);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-inicial-disabled="true"/);
    assert.match(dom, /data-depois-disabled="false"/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*1\.850,75/);
    assert.match(dom, /data-testid="confirmou-count">1</);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
