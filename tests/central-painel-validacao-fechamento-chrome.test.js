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

test('PainelValidacaoFechamento renderiza em Chrome real com RBAC, contexto e detalhamento', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelValidacaoFechamento from '@/components/comercial/PainelValidacaoFechamento.jsx';

    const VALIDACAO_BLOQUEADA = {
      carregando: false,
      erros: [{ chave: 'credito', titulo: 'Limite excedido' }],
      avisos: [{ chave: 'validade', titulo: 'Validade vence hoje' }],
      checagens: [
        {
          chave: 'credito',
          status: 'erro',
          titulo: 'Limite de crédito excedido',
          detalhe: 'Saldo disponível R$ 5.000,00; pedido R$ 12.000,00.',
          acao: 'Solicitar liberação financeira',
        },
        {
          chave: 'validade',
          status: 'atencao',
          titulo: 'Validade próxima',
          detalhe: 'Vence em 23/12/2026.',
        },
      ],
    };

    function Harness() {
      const [empAtiva, setEmpAtiva] = useState({ id: 'emp-A' });

      return (
        <div className="space-y-3 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelValidacaoFechamento
              validacao={VALIDACAO_BLOQUEADA}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-sem-contexto">
            <PainelValidacaoFechamento
              permitido={true}
              validacao={VALIDACAO_BLOQUEADA}
              empresaAtual={null}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-divergente">
            <PainelValidacaoFechamento
              permitido={true}
              validacao={{ ...VALIDACAO_BLOQUEADA, empresa_id: 'emp-B', group_id: 'grp-1' }}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelValidacaoFechamento
              permitido={true}
              validacao={VALIDACAO_BLOQUEADA}
              negociacao={{ id: 'orc-1', empresa_id: 'emp-A', group_id: 'grp-1' }}
              empresaAtual={empAtiva}
              grupoAtual={{ id: 'grp-1' }}
            />
            <button
              type="button"
              data-testid="btn-trocar-emp"
              onClick={() => setEmpAtiva({ id: 'emp-B' })}
            >
              Trocar emp
            </button>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      ativo?.querySelector('[data-testid="validacao-fechamento-toggle"]')?.click();
      setTimeout(() => {
        document.body.setAttribute(
          'data-detalhe-aberto',
          ativo?.querySelector('[data-testid="validacao-fechamento-lista"]') ? '1' : '0'
        );
        document.body.setAttribute('data-harness-ready', 'true');
      }, 60);
    }, 100);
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
    assert.match(dom, /data-detalhe-aberto="1"/);
    assert.match(dom, /data-testid="painel-validacao-fechamento-bloqueado"/);
    assert.match(dom, /data-testid="painel-validacao-fechamento-contexto-incompleto"/);
    assert.match(dom, /data-testid="painel-validacao-fechamento-contexto-divergente"/);

    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*)$/);
    assert.ok(ativoMatch, 'cenario ativo deve existir');
    assert.match(ativoMatch[1], /1 bloqueio\(s\)/);
    assert.match(ativoMatch[1], /data-testid="validacao-checagem-credito"/);
    assert.match(ativoMatch[1], /Solicitar liberação financeira/);
    assert.match(ativoMatch[1], /data-testid="validacao-checagem-validade"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
