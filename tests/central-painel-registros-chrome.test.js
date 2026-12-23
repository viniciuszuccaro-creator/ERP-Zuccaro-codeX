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

test('PainelRegistros renderiza em Chrome real com RBAC, filtro de escopo e data America/Sao_Paulo', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelRegistros from '@/components/comercial/PainelRegistros.jsx';

    const CAMPOS = [
      { key: 'descricao', destaque: true },
      { key: 'valor', label: 'Valor', tipo: 'moeda' },
      { key: 'data_vencimento', label: 'Vencimento', tipo: 'data' },
      { key: 'status', label: 'Situação', tipo: 'situacao' },
    ];

    const REGISTROS = [
      {
        id: 'reg-ok',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        descricao: 'Parcela 1/2',
        valor: 1500,
        data_vencimento: '2026-12-23T01:30:00Z',
        status: 'Em Aberto',
      },
      {
        id: 'reg-arr',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        descricao: 'Valor Array',
        valor: [],
        data_vencimento: '2026-02-29',
        status: 'Pendente',
      },
      {
        id: 'reg-hex',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        descricao: 'Valor Hex',
        valor: '0x10',
        data_vencimento: '2026-02-29T12:00:00Z',
        status: 'Pendente',
      },
      {
        id: 'reg-zero',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        descricao: 'Zero Bissexto',
        valor: 0,
        data_vencimento: '2024-02-29',
        status: 'Pago',
      },
      {
        id: 'reg-sem-escopo',
        descricao: 'Sem Escopo',
        valor: 999,
      },
      {
        id: 'reg-conflito',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        empresaId: 'emp-B',
        descricao: 'Conflito Empresa',
        valor: 888,
      },
    ];

    function Harness() {
      return (
        <div className="space-y-3 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelRegistros campos={CAMPOS} registros={REGISTROS} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} />
          </div>
          <div data-testid="cenario-sem-ctx">
            <PainelRegistros permitido={true} campos={CAMPOS} registros={REGISTROS} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} />
          </div>
          <div data-testid="cenario-indisponivel">
            <PainelRegistros permitido={true} campos={CAMPOS} registros={null} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} />
          </div>
          <div data-testid="cenario-ativo">
            <PainelRegistros
              permitido={true}
              campos={CAMPOS}
              registros={REGISTROS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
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
    assert.match(dom, /data-testid="painel-registros-bloqueado"/);
    assert.match(dom, /data-testid="painel-registros-contexto-incompleto"/);
    assert.match(dom, /data-testid="painel-registros-indisponivel"/);

    const ativo = dom.match(/data-testid="cenario-ativo">([\s\S]*)$/)?.[1] || '';
    assert.match(ativo, /data-testid="painel-registro-reg-ok"/);
    assert.match(ativo, /Parcela 1\/2/);
    assert.match(ativo, /1\.500,00/);
    assert.match(ativo, /22\/12\/2026/);
    assert.doesNotMatch(ativo, /Sem Escopo|Conflito Empresa/);

    const arrCard = ativo.match(/data-testid="painel-registro-reg-arr"[\s\S]*?data-testid="painel-registro-reg-hex"/)?.[0] || '';
    assert.doesNotMatch(arrCard, /0,00|29\/02\/2026|01\/03\/2026/);
    assert.match(arrCard, /Valor<\/span><span[^>]*>—<\/span>/);
    assert.match(arrCard, /Vencimento<\/span><span[^>]*>—<\/span>/);

    const hexCard = ativo.match(/data-testid="painel-registro-reg-hex"[\s\S]*?data-testid="painel-registro-reg-zero"/)?.[0] || '';
    assert.doesNotMatch(hexCard, /16,00|29\/02\/2026|01\/03\/2026/);
    assert.match(hexCard, /Valor<\/span><span[^>]*>—<\/span>/);
    assert.match(hexCard, /Vencimento<\/span><span[^>]*>—<\/span>/);

    const zeroCard = ativo.match(/data-testid="painel-registro-reg-zero"[\s\S]*$/)?.[0] || '';
    assert.match(zeroCard, /0,00/);
    assert.match(zeroCard, /29\/02\/2024/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
