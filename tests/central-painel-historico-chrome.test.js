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

test('PainelHistorico renderiza em Chrome real com RBAC fail-closed, isolamento de escopo, virada SP, zero numerico e accordion', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelHistorico from '@/components/comercial/PainelHistorico.jsx';

    const EVENTOS = [
      { id: 'ev1', group_id: 'grp-1', empresa_id: 'emp-A', cliente_id: 'cli-1', titulo_evento: 'Pedido aprovado', data_evento: '2026-12-21T01:00:00Z' },
      { id: 'ev2', group_id: 'grp-1', empresa_id: 'emp-A', cliente_id: 'cli-1', titulo_evento: 'Timestamp invalido', data_evento: '2026-12-21T99:99:99Z' },
      { id: 'ev_sem_meta', titulo_evento: 'Sem metadados em array avulso', data_evento: '2026-12-20' },
      { id: 'ev_b', group_id: 'grp-1', empresa_id: 'emp-B', cliente_id: 'cli-1', titulo_evento: 'Evento de outra empresa', data_evento: '2026-12-20' },
    ];

    const PEDIDOS = [
      { id: 'p1', group_id: 'grp-1', empresa_id: 'emp-A', cliente_id: 'cli-1', numero_pedido: 'PED-100', status: 'Entregue', valor_total: 0 },
      { id: 'p2', group_id: 'grp-1', empresa_id: 'emp-A', cliente_id: 'cli-1', numero_pedido: 'PED-101', status: 'Aprovado', valor_total: '   ' },
      { id: 'p_b', group_id: 'grp-1', empresa_id: 'emp-B', cliente_id: 'cli-1', numero_pedido: 'PED-B', status: 'Entregue', valor_total: 999 },
    ];

    function Harness() {
      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelHistorico
              clienteId="cli-1"
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              eventos={EVENTOS}
              pedidosAnteriores={PEDIDOS}
            />
          </div>

          <div data-testid="cenario-incompleto">
            <PainelHistorico
              permitido={true}
              clienteId="cli-1"
              empresaAtual={null}
              grupoAtual={{ id: 'grp-1' }}
              eventos={EVENTOS}
              pedidosAnteriores={PEDIDOS}
            />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelHistorico
              permitido={true}
              clienteId="cli-1"
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              eventos={null}
              pedidosAnteriores={null}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelHistorico
              permitido={true}
              clienteId="cli-1"
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              eventos={EVENTOS}
              pedidosAnteriores={PEDIDOS}
            />
          </div>

          <div data-testid="cenario-central-origem">
            <PainelHistorico
              permitido={true}
              clienteId="cli-1"
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              eventos={[]}
              pedidosAnteriores={{
                items: [
                  { id: 'pc1', numero: 'PED-360', situacao: 'Faturado', total: 1234.5 },
                  { id: 'pc_b', empresa_id: 'emp-B', numero: 'PED-B-OUTRO', total: 500 },
                ],
                groupId: 'grp-1',
                empresaId: 'emp-A',
                clienteId: 'cli-1',
              }}
            />
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      const toggle = ativo?.querySelector('[data-testid="historico-toggle-pedidos"]');
      document.body.setAttribute('data-expanded-antes', toggle?.getAttribute('aria-expanded') || '');
      toggle?.click();
      document.querySelector('[data-testid="cenario-central-origem"] [data-testid="historico-toggle-pedidos"]')?.click();
      setTimeout(() => {
        document.body.setAttribute('data-expanded-depois', toggle?.getAttribute('aria-expanded') || '');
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
    assert.match(dom, /data-expanded-antes="false"/);
    assert.match(dom, /data-expanded-depois="true"/);

    // 1. Fail-closed RBAC
    assert.match(
      dom,
      /data-testid="painel-historico-bloqueado"[^>]*>Sem permissão de leitura no módulo Comercial\/Clientes\./
    );

    // 2. Contexto incompleto
    assert.match(dom, /data-testid="painel-historico-contexto-incompleto"/);

    // 3. Indisponivel -> traco (nunca 0)
    const indMatch = dom.match(/data-testid="cenario-indisponivel">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(indMatch, 'bloco indisponivel deve existir');
    assert.match(indMatch[1], /Linha do tempo \(<!-- -->—<!-- -->\)|Linha do tempo \(—\)/);
    assert.match(indMatch[1], /Pedidos anteriores \(<!-- -->—<!-- -->\)|Pedidos anteriores \(—\)/);
    assert.match(indMatch[1], /data-testid="historico-eventos-indisponivel"/);

    // 4. Ativo -> virada SP (20/12/2026), timestamp malformado -> —, sem metadados/emp-B excluidos, accordion aberto com R$ 0,00 e —
    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-central-origem"/);
    assert.ok(ativoMatch, 'bloco ativo deve existir');
    assert.match(ativoMatch[1], /data-testid="historico-evento-ev1"[\s\S]*?20\/12\/2026/);
    assert.match(ativoMatch[1], /data-testid="historico-evento-ev2"[\s\S]*?>—<\/span>/);
    assert.doesNotMatch(ativoMatch[1], /Sem metadados em array avulso/);
    assert.doesNotMatch(ativoMatch[1], /Evento de outra empresa/);
    assert.doesNotMatch(ativoMatch[1], /PED-B/);
    assert.match(ativoMatch[1], /data-testid="historico-pedido-p1"[\s\S]*?>R\$(?:&nbsp;|\s)*0,00<\/span>/);
    assert.match(ativoMatch[1], /data-testid="historico-pedido-p2"[\s\S]*?>—<\/span>/);

    // 5. Origem confirmada com numero e total da Central + filtro de origem preservado (exclui emp-B)
    const centralMatch = dom.match(/data-testid="cenario-central-origem">([\s\S]*)$/);
    assert.ok(centralMatch, 'bloco central-origem deve existir');
    assert.match(centralMatch[1], /PED-360/);
    assert.match(centralMatch[1], /Faturado/);
    assert.match(centralMatch[1], /R\$(?:&nbsp;|\s)*1\.234,50/);
    assert.doesNotMatch(centralMatch[1], /PED-B-OUTRO/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
