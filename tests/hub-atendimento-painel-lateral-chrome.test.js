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

test('HubAtendimentoPainelLateral valida RBAC, escopo grupo/empresa, parse estrito, abas e transferencia em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import HubAtendimentoPainelLateral from '@/components/hub-atendimento/HubAtendimentoPainelLateral.jsx';

    const CONV_VALIDA = {
      id: 'conv-1',
      cliente_id: 'cli-1',
      cliente_email: 'contato@alpha.com.br',
      cliente_telefone: '+5511999990001',
      canal_id_externo: 'wa-01',
      total_mensagens: 12,
      mensagens_bot: 4,
      mensagens_cliente: 8,
      sentimento_geral: 'Positivo',
      empresa_id: 'emp-A',
      group_id: 'grp-1',
      grupo_id: 'grp-1',
    };

    const CONV_INVALIDA_METRICAS = {
      ...CONV_VALIDA,
      id: 'conv-inv',
      total_mensagens: -2,
      mensagens_bot: '1.6',
      mensagens_cliente: '0x10',
    };

    const CONV_ZERO_METRICAS = {
      ...CONV_VALIDA,
      id: 'conv-zero',
      total_mensagens: 0,
      mensagens_bot: 0,
      mensagens_cliente: 0,
    };

    const CONV_B = {
      ...CONV_VALIDA,
      id: 'conv-B',
      cliente_id: 'cli-B',
      cliente_email: 'contato@beta.com.br',
    };

    function Harness() {
      const [tab, setTab] = useState('info');
      const [respostas, setRespostas] = useState([]);
      const [transferencias, setTransferencias] = useState([]);
      const [convTroca, setConvTroca] = useState(CONV_VALIDA);
      const [tabTroca, setTabTroca] = useState('transferir');
      const [transferenciasTroca, setTransferenciasTroca] = useState([]);

      useEffect(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const t = setTimeout(() => {
          const box = document.querySelector('[data-testid="cenario-ativo"]');
          box?.querySelector('[data-testid="hub-lateral-tab-respostas"]')?.click();
          setTimeout(() => {
            box?.querySelector('[data-testid="hub-lateral-resposta-r1"]')?.click();
            box?.querySelector('[data-testid="hub-lateral-tab-transferir"]')?.click();
            setTimeout(() => {
              const btnTransf = box?.querySelector('[data-testid="hub-lateral-btn-transferir"]');
              btnTransf?.click();
              btnTransf?.click();
            }, 30);
          }, 30);

          // Cenario A -> B sem desmontar
          const trocaBox = document.querySelector('[data-testid="cenario-troca-a-b"]');
          const inputA = trocaBox?.querySelector('[data-testid="hub-lateral-motivo-transferencia"]');
          if (inputA) {
            setter.call(inputA, 'Motivo de A');
            inputA.dispatchEvent(new Event('input', { bubbles: true }));
          }
          setTimeout(() => {
            trocaBox?.querySelector('[data-testid="hub-lateral-btn-transferir"]')?.click();
            setTimeout(() => {
              setConvTroca(CONV_B);
              setTimeout(() => {
                const inputB = trocaBox?.querySelector('[data-testid="hub-lateral-motivo-transferencia"]');
                document.body.setAttribute('data-motivo-ao-trocar-para-b', inputB?.value ?? 'MISSING');
                setTimeout(() => {
                  document.body.setAttribute(
                    'data-erro-em-b-antes-clique',
                    trocaBox?.querySelector('[data-testid="hub-lateral-erro"]')?.textContent || ''
                  );
                  const inputB2 = trocaBox?.querySelector('[data-testid="hub-lateral-motivo-transferencia"]');
                  if (inputB2) {
                    setter.call(inputB2, 'Motivo de B');
                    inputB2.dispatchEvent(new Event('input', { bubbles: true }));
                  }
                  setTimeout(() => {
                    const btnB = trocaBox?.querySelector('[data-testid="hub-lateral-btn-transferir"]');
                    btnB?.click();
                    btnB?.click();
                    setTimeout(() => {
                      document.body.setAttribute('data-harness-ready', 'true');
                    }, 150);
                  }, 25);
                }, 110);
              }, 25);
            }, 20);
          }, 25);
        }, 50);
        return () => clearTimeout(t);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <HubAtendimentoPainelLateral empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} conversaSelecionada={CONV_VALIDA} />
          </div>

          <div data-testid="cenario-sem-ctx">
            <HubAtendimentoPainelLateral permitido={true} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} conversaSelecionada={CONV_VALIDA} />
          </div>

          <div data-testid="cenario-sem-conversa">
            <HubAtendimentoPainelLateral permitido={true} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} conversaSelecionada={null} />
          </div>

          <div data-testid="cenario-grupo-div">
            <HubAtendimentoPainelLateral
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversaSelecionada={{ ...CONV_VALIDA, group_id: 'grp-1', grupo_id: 'grp-2' }}
            />
          </div>

          <div data-testid="cenario-metricas-inv">
            <HubAtendimentoPainelLateral
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversaSelecionada={CONV_INVALIDA_METRICAS}
            />
          </div>

          <div data-testid="cenario-metricas-zero">
            <HubAtendimentoPainelLateral
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversaSelecionada={CONV_ZERO_METRICAS}
            />
          </div>

          <div data-testid="cenario-ativo">
            <HubAtendimentoPainelLateral
              permitido={true}
              podeEditar={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversaSelecionada={CONV_VALIDA}
              painelLateralConteudo={tab}
              setPainelLateralConteudo={setTab}
              respostasRapidas={[{ id: 'r1', titulo: 'Saudação', texto: 'Olá, já estamos analisando.' }]}
              onSelecionarResposta={(texto, ctx) => setRespostas((prev) => [...prev, { texto, ctx }])}
              onTransferirHumano={async (payload) => {
                setTransferencias((prev) => [...prev, payload]);
                await new Promise((r) => setTimeout(r, 120));
              }}
            />
            <span data-testid="respostas-json">{JSON.stringify(respostas)}</span>
            <span data-testid="transferencias-json">{JSON.stringify(transferencias)}</span>
          </div>

          <div data-testid="cenario-troca-a-b">
            <HubAtendimentoPainelLateral
              permitido={true}
              podeEditar={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversaSelecionada={convTroca}
              painelLateralConteudo={tabTroca}
              setPainelLateralConteudo={setTabTroca}
              onTransferirHumano={async (payload) => {
                if (payload.conversa_id === 'conv-1') {
                  await new Promise((_, reject) =>
                    setTimeout(() => {
                      document.body.setAttribute('data-rejeicao-a-concluida', 'true');
                      reject(new Error('Erro tardio de A'));
                    }, 90)
                  );
                  return;
                }
                setTransferenciasTroca((prev) => [...prev, payload]);
                await new Promise((r) => setTimeout(r, 100));
              }}
            />
            <span data-testid="transferencias-troca-json">{JSON.stringify(transferenciasTroca)}</span>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);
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
    assert.match(dom, /data-testid="hub-lateral-bloqueado"/);
    assert.match(dom, /data-testid="hub-lateral-contexto-incompleto"/);
    assert.match(dom, /data-testid="hub-lateral-sem-conversa"/);
    assert.match(dom, /data-testid="hub-lateral-escopo-divergente"/);

    const invMatch = dom.match(/data-testid="cenario-metricas-inv">([\s\S]*?)data-testid="cenario-metricas-zero"/)?.[1] || '';
    assert.doesNotMatch(invMatch, /0x10|NaN/);
    assert.match(invMatch, /data-testid="hub-lateral-total-msgs"[^>]*>—</);
    assert.match(invMatch, /data-testid="hub-lateral-bot-msgs"[^>]*>—</);
    assert.match(invMatch, /data-testid="hub-lateral-cli-msgs"[^>]*>—</);

    const zeroMatch = dom.match(/data-testid="cenario-metricas-zero">([\s\S]*?)data-testid="cenario-ativo"/)?.[1] || '';
    assert.match(zeroMatch, /data-testid="hub-lateral-total-msgs"[^>]*>0</);
    assert.match(zeroMatch, /data-testid="hub-lateral-bot-msgs"[^>]*>0</);
    assert.match(zeroMatch, /data-testid="hub-lateral-cli-msgs"[^>]*>0</);

    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-troca-a-b"/)?.[1] || '';
    assert.match(ativoMatch, /data-testid="hub-lateral-total-msgs"[^>]*>12</);
    assert.match(ativoMatch, /data-testid="hub-lateral-bot-msgs"[^>]*>4</);
    assert.match(ativoMatch, /data-testid="hub-lateral-cli-msgs"[^>]*>8</);
    assert.match(ativoMatch, /data-testid="hub-lateral-email"[^>]*>contato@alpha\.com\.br</);
    const respMatch = ativoMatch.match(/data-testid="respostas-json">([^<]*)<\/span>/);
    assert.ok(respMatch, 'respostas-json presente');
    assert.deepEqual(JSON.parse(respMatch[1]), [
      {
        texto: 'Olá, já estamos analisando.',
        ctx: { conversa_id: 'conv-1', cliente_id: 'cli-1', empresa_id: 'emp-A', group_id: 'grp-1' },
      },
    ]);
    const transfMatch = ativoMatch.match(/data-testid="transferencias-json">([^<]*)<\/span>/);
    assert.ok(transfMatch, 'transferencias-json presente');
    assert.deepEqual(JSON.parse(transfMatch[1]), [
      {
        conversa_id: 'conv-1',
        cliente_id: 'cli-1',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        motivo: 'Solicitação do operador',
      },
    ]);

    assert.match(dom, /data-motivo-ao-trocar-para-b=""/);
    assert.match(dom, /data-rejeicao-a-concluida="true"/);
    assert.match(dom, /data-erro-em-b-antes-clique=""/);
    const trocaMatch = dom.match(/data-testid="cenario-troca-a-b">([\s\S]*)$/)?.[1] || '';
    assert.doesNotMatch(trocaMatch, /data-testid="hub-lateral-erro"|Erro tardio de A/);
    const trocaJsonMatch = trocaMatch.match(/data-testid="transferencias-troca-json">([^<]*)<\/span>/);
    assert.ok(trocaJsonMatch, 'transferencias-troca-json presente');
    assert.deepEqual(JSON.parse(trocaJsonMatch[1]), [
      {
        conversa_id: 'conv-B',
        cliente_id: 'cli-B',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        motivo: 'Motivo de B',
      },
    ]);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
