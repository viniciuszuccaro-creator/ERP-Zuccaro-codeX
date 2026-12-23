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

test('PainelMapaEntregas renderiza em Chrome real com RBAC fail-closed, rejeicao de 09:xx/latitude em branco e isolamento A -> B', async (t) => {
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
    const ENTREGAS_A = [
      {
        id: 'e1',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        pedido_id: 'ped-1',
        cliente_nome: 'Aco Alfa',
        status: 'Em Trânsito',
        janela_entrega_inicio: '09:00',
        endereco_entrega_completo: { latitude: -23.5505, longitude: -46.6333 },
      },
      {
        id: 'e2',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        pedido_id: 'ped-1',
        cliente_nome: 'Construtora Beta',
        status: 'Entregue',
        janela_entrega_inicio: '14:30',
        endereco_entrega_completo: { latitude: -23.561, longitude: -46.655 },
      },
      {
        id: 'e3',
        group_id: 'grp-1',
        empresa_id: 'emp-A',
        pedido_id: 'ped-1',
        cliente_nome: 'Janela Invalida 09:xx',
        status: 'Entrega Frustrada',
        janela_entrega_inicio: '09:xx',
        endereco_entrega_completo: { latitude: '   ', longitude: -45 },
      },
    ];

    function Harness() {
      const [chamadasRota, setChamadasRota] = useState(0);
      const [empresaTroca, setEmpresaTroca] = useState({ id: 'emp-A' });
      const [entregasTroca, setEntregasTroca] = useState(ENTREGAS_A);
      const [payloadsTroca, setPayloadsTroca] = useState([]);
      const [negP1P2, setNegP1P2] = useState({ id: 'ped-1', cliente_id: 'cli-1' });
      const [payloadP2, setPayloadP2] = useState(null);
      const [ctxTransicao, setCtxTransicao] = useState({ emp: { id: 'emp-A' }, grp: { id: 'grp-1' } });
      const [grpTransicao, setGrpTransicao] = useState({ id: 'grp-1' });
      const [entregasGrp, setEntregasGrp] = useState(ENTREGAS_A);
      const [chamadasG2, setChamadasG2] = useState(0);
      const [payloadG2, setPayloadG2] = useState(null);
      const [entregasMesmoPedido, setEntregasMesmoPedido] = useState(ENTREGAS_A);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelMapaEntregas negociacao={NEGOCIACAO} entregas={ENTREGAS_A} />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelMapaEntregas
              permitido={true}
              negociacao={NEGOCIACAO}
              entregas={null}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-sem-empresa">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={ENTREGAS_A}
              empresaAtual={null}
              onOtimizarRota={async () => ({ total_distance_m: 1000, total_duration_s: 60 })}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={ENTREGAS_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              onOtimizarRota={async () => {
                setChamadasRota((n) => n + 1);
                await new Promise((resolve) => setTimeout(resolve, 80));
                return {
                  total_distance_m: 12400,
                  total_duration_s: 1500,
                  ordered: [{ entrega_id: 'e2' }, { entrega_id: 'e1' }],
                };
              }}
            />
            <span data-testid="chamadas-rota">{chamadasRota}</span>
          </div>

          <div data-testid="cenario-troca-ab">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={entregasTroca}
              empresaAtual={empresaTroca}
              grupoAtual={{ id: 'grp-1' }}
              onOtimizarRota={async (payload) => {
                setPayloadsTroca((prev) => [...prev, payload]);
                await new Promise((resolve) => setTimeout(resolve, 140));
                return {
                  total_distance_m: 12400,
                  total_duration_s: 1500,
                  ordered: [{ entrega_id: 'e2' }, { entrega_id: 'e1' }],
                };
              }}
            />
            <button
              type="button"
              data-testid="btn-trocar-emp-b"
              onClick={() => {
                setEmpresaTroca({ id: 'emp-B' });
              }}
            >
              Trocar B
            </button>
            <button
              type="button"
              data-testid="btn-carregar-entregas-b"
              onClick={() => {
                setEntregasTroca([
                  {
                    id: 'b1',
                    group_id: 'grp-1',
                    empresa_id: 'emp-B',
                    cliente_nome: 'Cliente B',
                    status: 'Em Trânsito',
                    janela_entrega_inicio: '10:00',
                    endereco_entrega_completo: { latitude: -23.51, longitude: -46.61 },
                  },
                ]);
              }}
            >
              Entregas B
            </button>
            <span data-testid="payloads-troca">{JSON.stringify(payloadsTroca)}</span>
          </div>

          <div data-testid="cenario-p1-p2">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={negP1P2}
              entregas={[
                {
                  id: 'ep2',
                  group_id: 'grp-1',
                  empresa_id: 'emp-A',
                  pedido_id: 'ped-2',
                  cliente_nome: 'Entrega P2',
                  status: 'Em Trânsito',
                  janela_entrega_inicio: '10:00',
                  endereco_entrega_completo: { latitude: -23.52, longitude: -46.62 },
                },
                {
                  id: 'e_sem_pedido',
                  group_id: 'grp-1',
                  empresa_id: 'emp-A',
                  pedido_id: null,
                  cliente_nome: 'Entrega sem pedido_id',
                  status: 'Em Trânsito',
                  janela_entrega_inicio: '11:00',
                  endereco_entrega_completo: { latitude: -23.53, longitude: -46.63 },
                },
              ]}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              onOtimizarRota={async (payload) => {
                setPayloadP2(payload);
                return { total_distance_m: 3200, total_duration_s: 600, ordered: [{ entrega_id: 'ep2' }] };
              }}
            />
            <button
              type="button"
              data-testid="btn-ir-p2"
              onClick={() => setNegP1P2({ id: 'ped-2', cliente_id: 'cli-1' })}
            >
              Ir P2
            </button>
            <span data-testid="payload-p2">{JSON.stringify(payloadP2)}</span>
          </div>

          <div data-testid="cenario-a-sem-ctx-b">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={ENTREGAS_A}
              empresaAtual={ctxTransicao.emp}
              grupoAtual={ctxTransicao.grp}
            />
            <button
              type="button"
              data-testid="btn-sem-ctx"
              onClick={() => setCtxTransicao({ emp: null, grp: null })}
            >
              Sem contexto
            </button>
            <button
              type="button"
              data-testid="btn-ctx-b"
              onClick={() => setCtxTransicao({ emp: { id: 'emp-B' }, grp: { id: 'grp-1' } })}
            >
              Contexto B
            </button>
          </div>

          <div data-testid="cenario-g1-sem-grp-g2">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={entregasGrp}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={grpTransicao}
              onOtimizarRota={async (payload) => {
                setChamadasG2((n) => n + 1);
                setPayloadG2(payload);
                return { total_distance_m: 4100, total_duration_s: 700, ordered: [{ entrega_id: 'eg2' }] };
              }}
            />
            <button
              type="button"
              data-testid="btn-sem-grp"
              onClick={() => setGrpTransicao(null)}
            >
              Sem grupo
            </button>
            <button
              type="button"
              data-testid="btn-grp-g2"
              onClick={() => setGrpTransicao({ id: 'grp-2' })}
            >
              Grupo G2
            </button>
            <button
              type="button"
              data-testid="btn-lista-g2"
              onClick={() =>
                setEntregasGrp([
                  {
                    id: 'eg2',
                    group_id: 'grp-2',
                    empresa_id: 'emp-A',
                    pedido_id: 'ped-1',
                    cliente_nome: 'Cliente G2',
                    status: 'Em Trânsito',
                    janela_entrega_inicio: '11:00',
                    endereco_entrega_completo: { latitude: -23.54, longitude: -46.64 },
                  },
                ])
              }
            >
              Lista G2
            </button>
            <span data-testid="chamadas-g2">{chamadasG2}</span>
            <span data-testid="payload-g2">{JSON.stringify(payloadG2)}</span>
          </div>

          <div data-testid="cenario-troca-entregas-mesmo-pedido">
            <PainelMapaEntregas
              permitido={true}
              editarPermitido={true}
              negociacao={NEGOCIACAO}
              entregas={entregasMesmoPedido}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              onOtimizarRota={async () => {
                await new Promise((resolve) => setTimeout(resolve, 140));
                return {
                  total_distance_m: 12400,
                  total_duration_s: 1500,
                  ordered: [{ entrega_id: 'e2' }, { entrega_id: 'e1' }],
                };
              }}
            />
            <button
              type="button"
              data-testid="btn-trocar-e4"
              onClick={() =>
                setEntregasMesmoPedido([
                  {
                    id: 'e4',
                    group_id: 'grp-1',
                    empresa_id: 'emp-A',
                    pedido_id: 'ped-1',
                    cliente_nome: 'Entrega E4',
                    status: 'Em Trânsito',
                    janela_entrega_inicio: '15:00',
                    endereco_entrega_completo: { latitude: -23.58, longitude: -46.68 },
                  },
                ])
              }
            >
              Trocar E4
            </button>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const semEmp = document.querySelector('[data-testid="cenario-sem-empresa"]');
      semEmp?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();

      // Troca de entregas no mesmo pedido/empresa/grupo: inicia e1/e2 e troca para e4 antes da resposta (40ms)
      const mesmaLista = document.querySelector('[data-testid="cenario-troca-entregas-mesmo-pedido"]');
      mesmaLista?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();
      setTimeout(() => {
        mesmaLista?.querySelector('[data-testid="btn-trocar-e4"]')?.click();
      }, 40);

      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      const btnOtimizar = ativo?.querySelector('[data-testid="mapa-otimizar-btn"]');
      btnOtimizar?.click();
      btnOtimizar?.click();

      // A -> B com atraso: inicia otimizacao em A, troca para B antes da resposta (40ms)
      const ab = document.querySelector('[data-testid="cenario-troca-ab"]');
      ab?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();
      setTimeout(() => {
        ab?.querySelector('[data-testid="btn-trocar-emp-b"]')?.click();
      }, 40);

      // P1 -> P2 na mesma empresa: muda para P2 e otimiza rota
      const p1p2 = document.querySelector('[data-testid="cenario-p1-p2"]');
      p1p2?.querySelector('[data-testid="btn-ir-p2"]')?.click();
      setTimeout(() => {
        p1p2?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();
      }, 60);

      // A -> sem grupo nem empresa -> B com lista anterior preservada
      const aSemB = document.querySelector('[data-testid="cenario-a-sem-ctx-b"]');
      document.body.setAttribute(
        'data-pontos-a',
        String((aSemB?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
      );
      aSemB?.querySelector('[data-testid="btn-sem-ctx"]')?.click();
      setTimeout(() => {
        document.body.setAttribute(
          'data-pontos-sem-ctx',
          String((aSemB?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
        );
        document.body.setAttribute(
          'data-kpi-sem-ctx',
          aSemB?.querySelector('[data-testid="mapa-kpi-total"] p:last-child')?.textContent || ''
        );
        document.body.setAttribute(
          'data-aviso-sem-ctx',
          aSemB?.querySelector('[data-testid="mapa-contexto-incompleto"]') ? '1' : '0'
        );
        aSemB?.querySelector('[data-testid="btn-ctx-b"]')?.click();
        setTimeout(() => {
          document.body.setAttribute(
            'data-pontos-b',
            String((aSemB?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
          );
        }, 40);
      }, 40);

      // G1 -> sem grupo -> G2 mantendo empresa e pedido: sem pontos nem chamada ate receber lista de G2
      const g1SemG2 = document.querySelector('[data-testid="cenario-g1-sem-grp-g2"]');
      document.body.setAttribute(
        'data-g1-pontos',
        String((g1SemG2?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
      );
      g1SemG2?.querySelector('[data-testid="btn-sem-grp"]')?.click();
      setTimeout(() => {
        document.body.setAttribute(
          'data-sem-grp-pontos',
          String((g1SemG2?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
        );
        g1SemG2?.querySelector('[data-testid="btn-grp-g2"]')?.click();
        setTimeout(() => {
          document.body.setAttribute(
            'data-g2-anterior-pontos',
            String((g1SemG2?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
          );
          g1SemG2?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();
          document.body.setAttribute(
            'data-g2-chamadas-antes',
            g1SemG2?.querySelector('[data-testid="chamadas-g2"]')?.textContent || '0'
          );
          g1SemG2?.querySelector('[data-testid="btn-lista-g2"]')?.click();
          setTimeout(() => {
            document.body.setAttribute(
              'data-g2-propria-pontos',
              String((g1SemG2?.querySelectorAll('[data-testid^="mapa-ponto-"]') || []).length)
            );
            g1SemG2?.querySelector('[data-testid="mapa-otimizar-btn"]')?.click();
          }, 40);
        }, 40);
      }, 40);

      setTimeout(() => {
        const itens = [...(ativo?.querySelectorAll('[data-testid^="mapa-ponto-"]') || [])].map(
          (el) => el.getAttribute('data-testid')
        );
        document.body.setAttribute('data-ordem-pontos', JSON.stringify(itens));
        document.body.setAttribute('data-harness-ready', 'true');
      }, 260);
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

    // 3. Sem empresa -> contexto incompleto (nao exibe pontos nem KPI numerico)
    const semEmpMatch = dom.match(/data-testid="cenario-sem-empresa">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(semEmpMatch, 'bloco sem empresa deve existir');
    assert.match(semEmpMatch[1], /data-testid="mapa-contexto-incompleto"/);
    assert.match(semEmpMatch[1], /data-testid="mapa-kpi-total"[\s\S]*?>—<\/p>/);
    assert.doesNotMatch(semEmpMatch[1], /mapa-ponto-/);

    // 4. Ativo -> dupla chamada bloqueada (1), e2 antes de e1, e3 (09:xx e latitude em branco) rejeitado, Manha=1
    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-troca-ab"/);
    assert.ok(ativoMatch, 'bloco ativo deve existir');
    assert.match(ativoMatch[1], /data-testid="chamadas-rota">1<\/span>/);
    assert.match(
      dom,
      /data-ordem-pontos="\[&quot;mapa-ponto-e2&quot;,&quot;mapa-ponto-e1&quot;\]"/
    );
    assert.match(ativoMatch[1], /Manhã \(até 12h\)<\/span><span[^>]*>1<\/span>/);
    assert.match(ativoMatch[1], /Sem janela<\/span><span[^>]*>1<\/span>/);
    assert.match(ativoMatch[1], /data-testid="mapa-rota-metricas"[^>]*>12\.4 km • 25 min<\/span>/);

    // 5. Troca A -> B com atraso: B nao herda entregas de A, nao mostra sucesso nem 12.4 km de A, e payload nao mistura B com IDs de A
    const abMatch = dom.match(/data-testid="cenario-troca-ab">([\s\S]*?)data-testid="cenario-p1-p2"/);
    assert.ok(abMatch, 'bloco troca A->B deve existir');
    assert.doesNotMatch(abMatch[1], /12\.4 km/);
    assert.doesNotMatch(abMatch[1], /Rota otimizada para as entregas desta negociação/);
    assert.match(abMatch[1], /data-testid="mapa-entregas-vazio"/);
    assert.doesNotMatch(abMatch[1], /"empresa_id":"emp-B"[^}]*"e1"/);

    // 6. P1 -> P2 na mesma empresa: entrega sem pedido_id nao entra na lista nem na otimizacao de P2
    const p1p2Match = dom.match(/data-testid="cenario-p1-p2">([\s\S]*?)data-testid="cenario-a-sem-ctx-b"/);
    assert.ok(p1p2Match, 'bloco P1->P2 deve existir');
    assert.match(p1p2Match[1], /data-testid="mapa-ponto-ep2"/);
    assert.doesNotMatch(p1p2Match[1], /e_sem_pedido/);
    assert.match(p1p2Match[1], /data-testid="payload-p2">\{"empresa_id":"emp-A","group_id":"grp-1","entrega_ids":\["ep2"\]\}<\/span>/);

    // 7. A -> sem grupo nem empresa -> B: estado intermediario sem contexto zera pontos e exibe aviso (2 -> 0 -> 0)
    const aSemCtxBMatch = dom.match(/data-testid="cenario-a-sem-ctx-b">([\s\S]*?)data-testid="cenario-g1-sem-grp-g2"/);
    assert.ok(aSemCtxBMatch, 'bloco A->sem ctx->B deve existir');
    assert.match(aSemCtxBMatch[1], /data-testid="mapa-entregas-vazio"/);
    assert.match(dom, /data-pontos-a="2"/);
    assert.match(dom, /data-pontos-sem-ctx="0"/);
    assert.match(dom, /data-kpi-sem-ctx="—"/);
    assert.match(dom, /data-aviso-sem-ctx="1"/);
    assert.match(dom, /data-pontos-b="0"/);

    // 8. G1 -> sem grupo -> G2 mantendo empresa e pedido: 2 -> 0 -> 0 e 0 chamadas ate G2 receber sua propria lista
    const g1SemG2Match = dom.match(/data-testid="cenario-g1-sem-grp-g2">([\s\S]*?)data-testid="cenario-troca-entregas-mesmo-pedido"/);
    assert.ok(g1SemG2Match, 'bloco G1->sem grp->G2 deve existir');
    assert.match(dom, /data-g1-pontos="2"/);
    assert.match(dom, /data-sem-grp-pontos="0"/);
    assert.match(dom, /data-g2-anterior-pontos="0"/);
    assert.match(dom, /data-g2-chamadas-antes="0"/);
    assert.match(dom, /data-g2-propria-pontos="1"/);
    assert.match(g1SemG2Match[1], /data-testid="chamadas-g2">1<\/span>/);
    assert.match(g1SemG2Match[1], /data-testid="payload-g2">\{"empresa_id":"emp-A","group_id":"grp-2","entrega_ids":\["eg2"\]\}<\/span>/);

    // 9. Troca de entregas e1/e2 -> e4 no mesmo pedido/empresa/grupo: resposta tardia de e1/e2 nao marca sucesso nem 12.4 km em e4
    const mesmaListaMatch = dom.match(/data-testid="cenario-troca-entregas-mesmo-pedido">([\s\S]*)$/);
    assert.ok(mesmaListaMatch, 'bloco troca entregas no mesmo pedido deve existir');
    assert.match(mesmaListaMatch[1], /data-testid="mapa-ponto-e4"/);
    assert.doesNotMatch(mesmaListaMatch[1], /data-testid="mapa-ponto-e1"|data-testid="mapa-ponto-e2"/);
    assert.doesNotMatch(mesmaListaMatch[1], /12\.4 km|25 min|data-testid="mapa-rota-metricas"/);
    assert.doesNotMatch(mesmaListaMatch[1], /Rota otimizada para as entregas desta negociação/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
