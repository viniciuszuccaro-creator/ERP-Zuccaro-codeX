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

test('SaldoItemNegociacao renderiza em Chrome real com RBAC granular, contexto e divergencia', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import SaldoItemNegociacao from '@/components/comercial/SaldoItemNegociacao.jsx';

    const SALDO = {
      empresa_id: 'emp-A',
      group_id: 'grp-1',
      unidade: 'KG',
      separada: 10,
      conferida: '   ',
      produzida: 0,
      entregue: 4,
      retirada: 0,
      saldo_atender: 6,
      faturada: 10,
      saldo_faturar: 0,
      valor_faturado: 1500,
      cobrado: 500,
      saldo_cobrar: 1000,
      divergencia: true,
    };

    function Harness() {
      return (
        <div className="space-y-3 p-2">
          <div data-testid="cenario-sem-ctx">
            <SaldoItemNegociacao saldo={SALDO} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} />
          </div>

          <div data-testid="cenario-divergente">
            <SaldoItemNegociacao
              saldo={{ ...SALDO, empresaId: 'emp-B' }}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              permissoes={{ entregas: true }}
            />
          </div>

          <div data-testid="cenario-sem-permissao">
            <SaldoItemNegociacao
              saldo={SALDO}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-parcial">
            <SaldoItemNegociacao
              saldo={SALDO}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              fabricacao={true}
              permissoes={{
                separacao: true,
                producao: true,
                entregas: true,
                fiscal: false,
                financeiro: false,
              }}
            />
          </div>

          <div data-testid="cenario-financeiro">
            <SaldoItemNegociacao
              saldo={SALDO}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              permissoes={{ financeiro: true }}
            />
          </div>

          <div data-testid="cenario-sem-emp-ab">
            <SaldoItemNegociacao
              saldo={{ ...SALDO, empresa_id: undefined, empresaId: undefined }}
              empresaAtual={{ id: 'emp-B' }}
              grupoAtual={{ id: 'grp-1' }}
              permissoes={{ financeiro: true }}
            />
          </div>

          <div data-testid="cenario-sem-grp-gh">
            <SaldoItemNegociacao
              saldo={{ ...SALDO, group_id: undefined, groupId: undefined }}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-2' }}
              permissoes={{ financeiro: true }}
            />
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);
    setTimeout(() => {
      document.body.setAttribute('data-harness-ready', 'true');
    }, 60);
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
        '--virtual-time-budget=2000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-testid="saldo-item-contexto-incompleto"/);
    assert.match(dom, /data-testid="saldo-item-contexto-divergente"/);
    assert.match(dom, /data-testid="saldo-item-sem-permissao"/);

    const parcial = dom.match(/data-testid="cenario-parcial">([\s\S]*?)data-testid="cenario-financeiro"/)?.[1] || '';
    assert.match(parcial, /Separada:.*?10 KG/);
    assert.match(parcial, /Conferida:.*?Sem vínculo verificável/);
    assert.match(parcial, /Produzida:.*?0 KG/);
    assert.match(parcial, /Saldo a atender:.*?6 KG/);
    assert.doesNotMatch(parcial, /Faturada:|Valor faturado:|Cobrado:/);
    assert.match(parcial, /data-testid="saldo-item-divergencia"/);

    const fin = dom.match(/data-testid="cenario-financeiro">([\s\S]*?)data-testid="cenario-sem-emp-ab"/)?.[1] || '';
    assert.match(fin, /Valor faturado:.*?1\.500,00/);
    assert.match(fin, /Cobrado:.*?500,00/);
    assert.match(fin, /data-testid="saldo-item-nota-rateio"/);
    assert.doesNotMatch(fin, /Separada:|Entregue:|Faturada:/);

    const semEmpAB = dom.match(/data-testid="cenario-sem-emp-ab">([\s\S]*?)data-testid="cenario-sem-grp-gh"/)?.[1] || '';
    assert.match(semEmpAB, /data-testid="saldo-item-contexto-divergente"/);
    assert.doesNotMatch(semEmpAB, /Valor faturado:|Cobrado:|Saldo a cobrar:|1\.500,00|500,00|1\.000,00/);
    assert.doesNotMatch(semEmpAB, /data-testid="saldo-item-nota-rateio"/);

    const semGrpGH = dom.match(/data-testid="cenario-sem-grp-gh">([\s\S]*)$/)?.[1] || '';
    assert.match(semGrpGH, /data-testid="saldo-item-contexto-divergente"/);
    assert.doesNotMatch(semGrpGH, /Valor faturado:|Cobrado:|Saldo a cobrar:|1\.500,00|500,00|1\.000,00/);
    assert.doesNotMatch(semGrpGH, /data-testid="saldo-item-nota-rateio"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
