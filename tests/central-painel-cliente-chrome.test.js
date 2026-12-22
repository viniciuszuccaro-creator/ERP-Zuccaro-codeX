import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import * as esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    ...(process.platform === 'win32'
      ? [
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

test('PainelCliente renderiza em Chrome real com RBAC fail-closed, ocultacao financeira, isolamento de contexto e zero numerico', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelCliente from '@/components/comercial/PainelCliente.jsx';

    const CLIENTE_A = {
      id: 'cli-1',
      group_id: 'grp-1',
      empresa_id: 'emp-A',
      nome_fantasia: 'Aco Alfa',
      razao_social: 'Aco Alfa Ltda',
      cnpj: '12.345.678/0001-90',
      email: 'compras@acoalfa.local',
      status: 'Ativo',
      limite_credito: 0,
      credito_disponivel: '   ',
    };

    const CLIENTE_B = {
      id: 'cli-2',
      group_id: 'grp-1',
      empresa_id: 'emp-B',
      nome_fantasia: 'Empresa B Secreta',
    };

    function Harness() {
      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelCliente
              cliente={CLIENTE_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-incompleto">
            <PainelCliente
              permitido={true}
              cliente={CLIENTE_A}
              empresaAtual={null}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-divergente">
            <PainelCliente
              permitido={true}
              cliente={CLIENTE_B}
              negociacao={{ cliente_id: 'cli-1' }}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-sem-financeiro">
            <PainelCliente
              permitido={true}
              podeFinanceiro={false}
              cliente={CLIENTE_A}
              negociacao={{ cliente_id: 'cli-1' }}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-com-financeiro">
            <PainelCliente
              permitido={true}
              podeFinanceiro={true}
              cliente={CLIENTE_A}
              negociacao={{ cliente_id: 'cli-1' }}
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
    }, 80);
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

    // 1. Fail-closed RBAC
    assert.match(
      dom,
      /data-testid="painel-cliente-bloqueado"[^>]*>Sem permissão de leitura no módulo Comercial\/Cadastros\./
    );

    // 2. Contexto incompleto
    assert.match(dom, /data-testid="painel-cliente-contexto-incompleto"/);

    // 3. Cliente divergente -> bloqueado e nao vaza Empresa B Secreta
    const divMatch = dom.match(/data-testid="cenario-divergente">([\s\S]*?)data-testid="cenario-sem-financeiro"/);
    assert.ok(divMatch, 'bloco divergente deve existir');
    assert.match(divMatch[1], /data-testid="painel-cliente-divergente"/);
    assert.doesNotMatch(divMatch[1], /Empresa B Secreta/);

    // 4. Sem financeiro -> oculta limite_credito e credito_disponivel
    const semFinMatch = dom.match(/data-testid="cenario-sem-financeiro">([\s\S]*?)data-testid="cenario-com-financeiro"/);
    assert.ok(semFinMatch, 'bloco sem financeiro deve existir');
    assert.match(semFinMatch[1], /Aco Alfa Ltda/);
    assert.doesNotMatch(semFinMatch[1], /painel-cliente-campo-limite_credito/);
    assert.doesNotMatch(semFinMatch[1], /painel-cliente-campo-credito_disponivel/);

    // 5. Com financeiro -> preserva zero numerico (R$ 0,00) e rejeita espacos (—)
    const comFinMatch = dom.match(/data-testid="cenario-com-financeiro">([\s\S]*)$/);
    assert.ok(comFinMatch, 'bloco com financeiro deve existir');
    assert.match(comFinMatch[1], /data-testid="painel-cliente-campo-limite_credito"[\s\S]*?>R\$(?:&nbsp;|\s)*0,00<\/dd>/);
    assert.match(comFinMatch[1], /data-testid="painel-cliente-campo-credito_disponivel"[\s\S]*?>—<\/dd>/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
