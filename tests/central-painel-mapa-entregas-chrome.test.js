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

test('PainelMapaEntregas renderiza em Chrome real com RBAC fail-closed, traco para indisponivel e otimizacao de rota', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelMapaEntregas from '@/components/comercial/PainelMapaEntregas.jsx';

    const NEGOCIACAO = { id: 'ped-1', cliente_id: 'cli-1' };
    const ENTREGAS = [
      {
        id: 'e1',
        cliente_nome: 'Aco Alfa',
        status: 'Em Trânsito',
        janela_entrega_inicio: '09:00',
        endereco_entrega_completo: { latitude: -23.5505, longitude: -46.6333 },
      },
      {
        id: 'e2',
        cliente_nome: 'Construtora Beta',
        status: 'Entregue',
        janela_entrega_inicio: '14:30',
        endereco_entrega_completo: { latitude: -23.561, longitude: -46.655 },
      },
      {
        id: 'e3',
        cliente_nome: 'Ponto Zero Ignorado',
        status: 'Entrega Frustrada',
        janela_entrega_inicio: '99:99',
        endereco_entrega_completo: { latitude: 0, longitude: 0 },
      },
    ];

    function Harness() {
      const [chamadasRota, setChamadasRota] = useState(0);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelMapaEntregas negociacao={NEGOCIACAO} entregas={ENTREGAS} />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelMapaEntregas permitido={true} negociacao={NEGOCIACAO} entregas={null} />
          </div>

          <div data-testid="cenario-sem-empresa">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={ENTREGAS}
              empresaAtual={null}
              onOtimizarRota={async () => ({ total_distance_m: 1000, total_duration_s: 60 })}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={ENTREGAS}
              empresaAtual={{ id: 'emp-1' }}
              grupoAtual={{ id: 'grp-1' }}
              onOtimizarRota={async () => {
                setChamadasRota((n) => n + 1);
                await new Promise((resolve) => setTimeout(resolve, 100));
                return {
                  total_distance_m: 12400,
                  total_duration_s: 1500,
                  ordered: [{ entrega_id: 'e2' }, { entrega_id: 'e1' }],
                };
              }}
            />
            <span data-testid="chamadas-rota">{chamadasRota}</span>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const semEmp = document.querySelector('[data-testid="cenario-sem-empresa"]');
      semEmp?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();

      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      const btnOtimizar = ativo?.querySelector('[data-testid="mapa-otimizar-btn"]');
      btnOtimizar?.click();
      btnOtimizar?.click();

      setTimeout(() => {
        const itens = [...(ativo?.querySelectorAll('[data-testid^="mapa-ponto-"]') || [])].map(
          (el) => el.getAttribute('data-testid')
        );
        document.body.setAttribute('data-ordem-pontos', JSON.stringify(itens));
        document.body.setAttribute('data-harness-ready', 'true');
      }, 180);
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

    // 1. Fail-closed RBAC
    assert.match(
      dom,
      /data-testid="painel-mapa-entregas-bloqueado"[^>]*>Sem permissão de leitura no módulo Expedição\/Logística\./
    );

    // 2. Indisponivel -> traco (nunca 0)
    const indMatch = dom.match(/data-testid="cenario-indisponivel">([\s\S]*?)data-testid="cenario-sem-empresa"/);
    assert.ok(indMatch, 'bloco indisponivel deve existir');
    assert.match(indMatch[1], /data-testid="mapa-kpi-total"[\s\S]*?>—<\/p>/);
    assert.match(indMatch[1], /data-testid="mapa-entregas-indisponivel"[^>]*>Entregas indisponíveis no momento\./);

    // 3. Sem empresa -> alerta inline
    const semEmpMatch = dom.match(/data-testid="cenario-sem-empresa">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(semEmpMatch, 'bloco sem empresa deve existir');
    assert.match(semEmpMatch[1], /data-testid="mapa-rota-erro"[^>]*>Selecione uma empresa para otimizar a rota\./);

    // 4. Ativo -> dupla chamada bloqueada (1), e2 antes de e1, e3 [0,0] ignorado, metricas exibidas
    assert.match(dom, /data-testid="chamadas-rota">1<\/span>/);
    assert.match(
      dom,
      /data-ordem-pontos="\[&quot;mapa-ponto-e2&quot;,&quot;mapa-ponto-e1&quot;\]"/
    );
    assert.match(dom, /data-testid="mapa-rota-metricas"[^>]*>12\.4 km • 25 min<\/span>/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
