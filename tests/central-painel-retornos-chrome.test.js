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

test('PainelRetornos renderiza em Chrome real com RBAC fail-closed, traco para indisponivel, filtro por categoria e validacao de data', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelRetornos from '@/components/comercial/PainelRetornos.jsx';

    const REGISTROS = [
      { id: 'r1', titulo: 'Cobrar boleto vencido', proxima_acao: 'Ligar financeiro', data_proxima_acao: '2026-12-19' },
      { id: 'r2', titulo: 'Confirmar entrega obra', proxima_acao: 'WhatsApp motorista', data_proxima_acao: '2026-12-21T01:00:00Z' },
      { id: 'r3', titulo: 'Retornar orcamento vergalhao', proxima_acao: 'Enviar revisao', data_proxima_acao: '2026-12-25' },
      { id: 'r4', titulo: 'Timestamp malformado', proxima_acao: 'Checar', data_proxima_acao: '2026-12-21T99:99:99Z' },
      { id: 'r5', titulo: 'Timestamp sem fuso', proxima_acao: 'Checar', data_proxima_acao: '2026-12-21T12:00:00' },
    ];

    function Harness() {
      const [selecionadoId, setSelecionadoId] = useState('');

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelRetornos clienteId="cli-1" registros={REGISTROS} />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelRetornos permitido={true} clienteId="cli-1" registros={null} />
          </div>

          <div data-testid="cenario-sem-cliente">
            <PainelRetornos permitido={true} clienteId={null} registros={[]} />
          </div>

          <div data-testid="cenario-somente-leitura">
            <PainelRetornos
              permitido={true}
              editarPermitido={false}
              clienteId="cli-1"
              hojeReferencia="2026-12-20"
              registros={[REGISTROS[0]]}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelRetornos
              permitido={true}
              editarPermitido={true}
              clienteId="cli-1"
              hojeReferencia="2026-12-20"
              registros={REGISTROS}
              onRegistrarDesfecho={(reg) => setSelecionadoId(reg.id)}
            />
            <span data-testid="desfecho-clicado">{selecionadoId}</span>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      document.body.setAttribute(
        'data-totais-antes',
        JSON.stringify({
          total: ativo?.querySelector('[data-testid="retornos-resumo-total"] dd')?.textContent,
          atrasados: ativo?.querySelector('[data-testid="retornos-resumo-atrasados"] dd')?.textContent,
          hoje: ativo?.querySelector('[data-testid="retornos-resumo-hoje"] dd')?.textContent,
          agendados: ativo?.querySelector('[data-testid="retornos-resumo-agendados"] dd')?.textContent,
        })
      );
      document.body.setAttribute(
        'data-r2-texto',
        ativo?.querySelector('[data-testid="retorno-card-r2"]')?.textContent || ''
      );
      document.body.setAttribute(
        'data-r4-texto',
        ativo?.querySelector('[data-testid="retorno-card-r4"]')?.textContent || ''
      );
      document.body.setAttribute(
        'data-r5-texto',
        ativo?.querySelector('[data-testid="retorno-card-r5"]')?.textContent || ''
      );

      ativo?.querySelector('[data-testid="retornos-chip-Cobrança"]')?.click();

      setTimeout(() => {
        const cards = ativo?.querySelectorAll('[data-testid^="retorno-card-"]') || [];
        document.body.setAttribute('data-cards-apos-filtro', String(cards.length));
        ativo?.querySelector('[data-testid="retorno-registrar-r1"]')?.click();
        setTimeout(() => {
          document.body.setAttribute('data-harness-ready', 'true');
        }, 40);
      }, 60);
    }, 120);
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
    assert.match(dom, /data-cards-apos-filtro="1"/);
    assert.match(
      dom,
      /data-totais-antes="\{&quot;total&quot;:&quot;5&quot;,&quot;atrasados&quot;:&quot;1&quot;,&quot;hoje&quot;:&quot;1&quot;,&quot;agendados&quot;:&quot;1&quot;\}"/
    );
    // Virada UTC/SP: 2026-12-21T01:00:00Z eh 20/12 em Sao Paulo -> Hoje
    assert.match(dom, /data-r2-texto="[^"]*Hoje[^"]*20\/12\/2026/);
    // Malformado e sem fuso rejeitados -> Sem data e —
    assert.match(dom, /data-r4-texto="[^"]*Sem data[^"]*—/);
    assert.match(dom, /data-r5-texto="[^"]*Sem data[^"]*—/);

    // 1. Fail-closed RBAC
    assert.match(dom, /data-testid="painel-retornos-bloqueado"[^>]*>Sem permissão de leitura no módulo CRM\./);

    // 2. Indisponivel -> traco (nunca 0)
    const indMatch = dom.match(/data-testid="cenario-indisponivel">([\s\S]*?)data-testid="cenario-sem-cliente"/);
    assert.ok(indMatch, 'bloco indisponivel deve existir');
    assert.match(indMatch[1], /data-testid="retornos-resumo-total"[\s\S]*?>—<\/dd>/);
    assert.match(indMatch[1], /data-testid="retornos-indisponiveis"[^>]*>Retornos indisponíveis no momento\./);

    // 3. Sem cliente
    assert.match(dom, /data-testid="retornos-sem-cliente"[^>]*>Negociação sem cliente vinculado — sem retornos a cobrar\./);

    // 4. Somente leitura -> botao desabilitado
    const slMatch = dom.match(/data-testid="cenario-somente-leitura">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(slMatch, 'bloco somente leitura deve existir');
    assert.match(slMatch[1], /data-testid="retorno-registrar-r1"[^>]*disabled/);

    // 5. Ativo -> filtro Cobranca selecionado + clique em Registrar desfecho
    assert.match(dom, /data-testid="desfecho-clicado">r1<\/span>/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
