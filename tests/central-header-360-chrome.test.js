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

test('Chrome real: HeaderCentral360 inicia em ORCAMENTOS_ABERTOS, troca para ENTREGA e respeita RBAC', { timeout: 30000 }, async () => {
  const binary = resolveChromeBinary();
  assert.ok(binary && existsSync(binary), 'Chrome existente necessário');

  const bundle = await build({
    stdin: {
      loader: 'jsx',
      resolveDir: process.cwd(),
      contents: `
        import React, { useEffect, useState } from 'react';
        import { createRoot } from 'react-dom/client';
        import HeaderCentral360 from './src/components/comercial/HeaderCentral360.jsx';
        import { CENTRAL_VENDAS360_DEFAULT_SITUACAO } from './src/components/comercial/centralVendas360Layout.js';

        function App() {
          const [situacao, setSituacao] = useState(CENTRAL_VENDAS360_DEFAULT_SITUACAO);
          const [escopo, setEscopo] = useState({
            grupo: { id: 'g1', nome_do_grupo: 'Grupo Zuccaro Oficial' },
            empresa: { id: 'e1', nome_fantasia: 'Aço Matriz Fantasia' },
          });
          const [historicoContexto, setHistoricoContexto] = useState([]);

          useEffect(() => {
            const capturar = () => document.querySelector('[data-testid="header-360-contexto"]')?.textContent?.trim() || '';
            let step = 0;
            const iv = setInterval(() => {
              if (step === 0) {
                const c1 = capturar();
                if (c1.includes('Aço Matriz Fantasia')) {
                  setHistoricoContexto((h) => [...h, c1]);
                  setEscopo({
                    grupo: { id: 'g1', nome_do_grupo: 'Grupo Zuccaro Oficial' },
                    empresa: { id: 'e2', razao_social: 'Filial B Razão Ltda' },
                  });
                  step = 1;
                }
              } else if (step === 1) {
                const c2 = capturar();
                if (c2.includes('Filial B Razão Ltda')) {
                  setHistoricoContexto((h) => [...h, c2]);
                  setEscopo({
                    grupo: { id: 'g1', nome_do_grupo: 'Grupo Zuccaro Oficial' },
                    empresa: null,
                  });
                  step = 2;
                }
              } else if (step === 2) {
                const c3 = capturar();
                if (c3.includes('Grupo Zuccaro Oficial')) {
                  setHistoricoContexto((h) => [...h, c3]);
                  document.querySelector('[data-situacao-id="ENTREGA"]')?.click();
                  step = 3;
                  clearInterval(iv);
                }
              }
            }, 40);
            return () => clearInterval(iv);
          }, []);

          return (
            <div>
              <HeaderCentral360
                empresa={escopo.empresa}
                grupo={escopo.grupo}
                situacaoAtiva={situacao}
                setSituacaoAtiva={setSituacao}
                contadores={{ ORCAMENTOS_ABERTOS: 7, ENTREGA: null }}
                podeCriar={false}
              />
              <div data-testid="situacao-atual">{situacao}</div>
              <div data-testid="historico-contexto">{historicoContexto.join(' | ')}</div>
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
  const userDataDir = await mkdtemp(join(tmpdir(), 'chrome-header-360-'));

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

    const hist = dom.match(/data-testid="historico-contexto"[^>]*>([^<]*)</)?.[1] || '';
    assert.match(hist, /Aço Matriz Fantasia/);
    assert.match(hist, /Filial B Razão Ltda/);
    assert.match(hist, /Grupo Zuccaro Oficial/);
    assert.doesNotMatch(dom, /data-testid="header-360-novo"/);
    assert.match(dom, /aria-selected="true"[^>]*data-situacao-id="ENTREGA"/);
    assert.equal(dom.match(/data-testid="situacao-atual"[^>]*>([^<]*)</)?.[1], 'ENTREGA');
  } finally {
    server.close();
    await rm(userDataDir, { recursive: true, force: true });
  }
});
