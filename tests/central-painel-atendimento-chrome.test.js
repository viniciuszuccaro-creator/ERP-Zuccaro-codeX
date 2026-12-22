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

test('PainelAtendimento renderiza em Chrome real com vinculo de contexto, origem canonica e transicao A -> incompleto -> B', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelAtendimento from '@/components/comercial/PainelAtendimento.jsx';

    const NEG_A = {
      chave: 'orc-A',
      numero: 'ORC-101',
      group_id: 'grp-1',
      empresa_id: 'emp-A',
      cliente_id: 'cli-1',
      cliente_nome: 'Aco Alfa',
      canal: 'WhatsApp',
      vendedor: 'Marcos',
      proxima_acao: 'Enviar boleto atualizado',
      registro: { group_id: 'grp-1', empresa_id: 'emp-A', updated_date: '2026-12-21T01:00:00Z', observacoes: 'Cliente VIP' },
    };

    const NEG_B = {
      chave: 'orc-B',
      numero: 'ORC-202',
      group_id: 'grp-1',
      empresa_id: 'emp-B',
      cliente_id: 'cli-2',
      cliente_nome: 'Obra Beta',
      canal: 'Telefone',
      vendedor: 'Ana',
      proxima_acao: 'Confirmar pedido B',
      registro: { group_id: 'grp-1', empresa_id: 'emp-B', updated_date: '2026-12-22', observacoes: 'Obs B' },
    };

    const CLIENTE_A = {
      id: 'cli-1',
      group_id: 'grp-1',
      empresa_id: 'emp-A',
      nome: 'Aco Alfa',
      whatsapp: '(11) 99999-0000',
      contatos: [
        { id: 'c1', tipo: 'whatsapp', valor: '(11) 99999-0000', nome: 'Compras' },
        { id: 'c2', tipo: 'whatsapp', valor: '(11) 98888-7777', nome: 'Obra' },
      ],
    };

    const CLIENTE_B = {
      id: 'cli-2',
      group_id: 'grp-1',
      empresa_id: 'emp-B',
      nome: 'Obra Beta',
      whatsapp: '(11) 97777-6666',
    };

    const INTERACOES_AVULSAS = [
      { id: 'i1', group_id: 'grp-1', empresa_id: 'emp-A', cliente_id: 'cli-1', titulo: 'Ligacao de alinhamento', tipo: 'Ligação', data_interacao: '2026-12-21T01:00:00Z', resultado: 'Positivo' },
      { id: 'i2', group_id: 'grp-1', empresa_id: 'emp-A', cliente_id: 'cli-1', titulo: 'Data invalida', tipo: 'E-mail', data_interacao: '2026-12-21T99:99:99Z', resultado: 'Neutro' },
      { id: 'i_sem_meta', titulo: 'Registro sem metadados em array avulso', tipo: 'Ligação', data_interacao: '2026-12-20', resultado: 'Positivo' },
      { id: 'i3', group_id: 'grp-1', empresa_id: 'emp-B', cliente_id: 'cli-1', titulo: 'Interacao de outra empresa', tipo: 'WhatsApp', data_interacao: '2026-12-20', resultado: 'Positivo' },
    ];

    function Harness() {
      const [whatsUrl, setWhatsUrl] = useState('');
      const [hubUrl, setHubUrl] = useState('');

      // Estado para testar A -> contexto incompleto -> B com resposta tardia de A
      const [faseTransicao, setFaseTransicao] = useState('A');
      const [negTrans, setNegTrans] = useState(NEG_A);
      const [cliTrans, setCliTrans] = useState(CLIENTE_A);
      const [empTrans, setEmpTrans] = useState({ id: 'emp-A' });
      const [respTrans, setRespTrans] = useState({
        items: [{ id: 'a1', titulo: 'Interacao exclusiva de A', tipo: 'WhatsApp', data_interacao: '2026-12-20', resultado: 'Positivo' }],
        groupId: 'grp-1',
        empresaId: 'emp-A',
        clienteId: 'cli-1',
      });

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelAtendimento
              negociacao={NEG_A}
              cliente={CLIENTE_A}
              interacoes={INTERACOES_AVULSAS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelAtendimento
              permitido={true}
              podeInteragir={false}
              negociacao={NEG_A}
              cliente={CLIENTE_A}
              interacoes={null}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelAtendimento
              permitido={true}
              podeInteragir={true}
              negociacao={NEG_A}
              cliente={CLIENTE_A}
              interacoes={INTERACOES_AVULSAS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              onAbrirWhatsApp={(url) => setWhatsUrl(url)}
              onAbrirHub={({ url }) => setHubUrl(url)}
            />
            <span data-testid="whats-url">{whatsUrl}</span>
            <span data-testid="hub-url">{hubUrl}</span>
          </div>

          <div data-testid="cenario-transicao">
            <PainelAtendimento
              permitido={true}
              podeInteragir={true}
              negociacao={negTrans}
              cliente={cliTrans}
              interacoes={respTrans}
              empresaAtual={empTrans}
              grupoAtual={{ id: 'grp-1' }}
            />
            <span data-testid="fase-transicao">{faseTransicao}</span>
            <button
              type="button"
              data-testid="btn-ir-incompleto"
              onClick={() => {
                setFaseTransicao('incompleto');
                setEmpTrans(null);
              }}
            >
              Incompleto
            </button>
            <button
              type="button"
              data-testid="btn-ir-b-com-tardia-a"
              onClick={() => {
                setFaseTransicao('B');
                setEmpTrans({ id: 'emp-B' });
                setNegTrans(NEG_B);
                setCliTrans(CLIENTE_B);
                // Simula resposta tardia de A chegando ja em B
                setTimeout(() => {
                  setRespTrans({
                    items: [{ id: 'a_tardia', titulo: 'Resposta tardia de A', tipo: 'WhatsApp', data_interacao: '2026-12-20', resultado: 'Positivo' }],
                    groupId: 'grp-1',
                    empresaId: 'emp-A',
                    clienteId: 'cli-1',
                  });
                }, 40);
              }}
            >
              Ir B
            </button>
          </div>

          <div data-testid="cenario-neg-a-em-b">
            <PainelAtendimento
              permitido={true}
              podeInteragir={true}
              negociacao={NEG_A}
              cliente={{ ...CLIENTE_A, empresas_compartilhadas_ids: ['emp-A', 'emp-B'] }}
              interacoes={[
                { id: 'ib1', group_id: 'grp-1', empresa_id: 'emp-B', cliente_id: 'cli-1', titulo: 'Interacao em B', tipo: 'WhatsApp', data_interacao: '2026-12-22', resultado: 'Positivo' },
              ]}
              empresaAtual={{ id: 'emp-B' }}
              grupoAtual={{ id: 'grp-1' }}
              onRegistrarInteracao={() => {
                document.body.setAttribute('data-neg-a-enviada', 'true');
              }}
            />
          </div>

          <div data-testid="cenario-neg-sem-cliente-id">
            <PainelAtendimento
              permitido={true}
              podeInteragir={true}
              negociacao={{
                ...NEG_A,
                empresa_id: 'emp-B',
                cliente_id: null,
                registro: { ...NEG_A.registro, empresa_id: 'emp-B', cliente_id: null },
              }}
              cliente={CLIENTE_B}
              interacoes={[
                { id: 'ib2', group_id: 'grp-1', empresa_id: 'emp-B', cliente_id: 'cli-2', titulo: 'Historico de B', tipo: 'WhatsApp', data_interacao: '2026-12-22', resultado: 'Positivo' },
              ]}
              empresaAtual={{ id: 'emp-B' }}
              grupoAtual={{ id: 'grp-1' }}
              onRegistrarInteracao={() => {
                document.body.setAttribute('data-neg-sem-cli-enviada', 'true');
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
      ativo?.querySelector('[data-testid="atendimento-btn-email"]')?.click();

      setTimeout(() => {
        const erroEmail = ativo?.querySelector('[data-testid="atendimento-erro"]')?.textContent || '';
        document.body.setAttribute('data-erro-email', erroEmail);

        ativo?.querySelector('[data-testid="atendimento-btn-whatsapp"]')?.click();
        setTimeout(() => {
          ativo?.querySelector('[data-testid="atendimento-contato-c2"]')?.click();
          ativo?.querySelector('[data-testid="atendimento-btn-hub"]')?.click();
        }, 40);
      }, 30);

      // Tenta clicar Registrar interacao no cenario onde negociacao ainda e de A com empresa B
      const negAemB = document.querySelector('[data-testid="cenario-neg-a-em-b"]');
      negAemB?.querySelector('[data-testid="atendimento-btn-interacao"]')?.click();

      // Tenta clicar Registrar interacao sem cliente_id na negociacao e registro
      const semCli = document.querySelector('[data-testid="cenario-neg-sem-cliente-id"]');
      semCli?.querySelector('[data-testid="atendimento-btn-interacao"]')?.click();

      // Transicao A -> incompleto -> B
      const trans = document.querySelector('[data-testid="cenario-transicao"]');
      trans?.querySelector('[data-testid="btn-ir-incompleto"]')?.click();
      setTimeout(() => {
        document.body.setAttribute(
          'data-incompleto-bloqueado',
          String(Boolean(trans?.querySelector('[data-testid="atendimento-contexto-pendente"]')))
        );
        document.body.setAttribute(
          'data-incompleto-oculta-a',
          String(!trans?.textContent?.includes('Interacao exclusiva de A'))
        );
        document.body.setAttribute(
          'data-incompleto-whats-disabled',
          String(Boolean(trans?.querySelector('[data-testid="atendimento-btn-whatsapp"]')?.disabled))
        );

        trans?.querySelector('[data-testid="btn-ir-b-com-tardia-a"]')?.click();
        setTimeout(() => {
          document.body.setAttribute('data-harness-ready', 'true');
        }, 120);
      }, 40);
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
    assert.match(dom, /data-erro-email="Cliente sem e-mail cadastrado\."/);
    assert.match(dom, /data-incompleto-bloqueado="true"/);
    assert.match(dom, /data-incompleto-oculta-a="true"/);
    assert.match(dom, /data-incompleto-whats-disabled="true"/);

    // 1. Fail-closed RBAC
    assert.match(
      dom,
      /data-testid="painel-atendimento-bloqueado"[^>]*>Sem permissão de leitura no módulo CRM\/Comercial\./
    );

    // 2. Indisponivel + somente leitura -> traco e botoes desabilitados
    const indMatch = dom.match(/data-testid="cenario-indisponivel">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(indMatch, 'bloco indisponivel deve existir');
    assert.match(indMatch[1], /Últimas interações \(<!-- -->—<!-- -->\)|Últimas interações \(—\)/);
    assert.match(indMatch[1], /data-testid="atendimento-interacoes-indisponiveis"[^>]*>Interações indisponíveis no momento\./);
    assert.match(indMatch[1], /data-testid="atendimento-btn-interacao"[^>]*disabled/);
    assert.match(indMatch[1], /data-testid="atendimento-btn-followup"[^>]*disabled/);

    // 3. Ativo -> WhatsApp multi-contato, Hub URL, data SP, sem metadados em array avulso excluido, emp-B excluida
    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-transicao"/);
    assert.ok(ativoMatch, 'bloco ativo deve existir');
    assert.match(ativoMatch[1], /data-testid="whats-url">https:\/\/wa\.me\/5511988887777<\/span>/);
    assert.match(ativoMatch[1], /data-testid="hub-url">\/HubAtendimento\?busca=11999990000<\/span>/);
    assert.match(ativoMatch[1], /data-testid="atendimento-interacao-i1"[\s\S]*?20\/12\/2026/);
    assert.match(ativoMatch[1], /data-testid="atendimento-interacao-i2"[\s\S]*?>—<\/span>/);
    assert.doesNotMatch(ativoMatch[1], /Registro sem metadados em array avulso/);
    assert.doesNotMatch(ativoMatch[1], /Interacao de outra empresa/);

    // 4. Transicao A -> incompleto -> B: resposta tardia de A nao aparece em B
    const transMatch = dom.match(/data-testid="cenario-transicao">([\s\S]*?)data-testid="cenario-neg-a-em-b"/);
    assert.ok(transMatch, 'bloco transicao deve existir');
    assert.doesNotMatch(transMatch[1], /Interacao exclusiva de A/);
    assert.doesNotMatch(transMatch[1], /Resposta tardia de A/);
    assert.match(transMatch[1], /data-testid="atendimento-interacoes-indisponiveis"/);

    // 5. Mesmo cliente e empresa/historico em B, mas negociacao ainda de A -> bloqueia contexto, oculta notas e nao envia A ao callback
    const negAemBMatch = dom.match(/data-testid="cenario-neg-a-em-b">([\s\S]*?)data-testid="cenario-neg-sem-cliente-id"/);
    assert.ok(negAemBMatch, 'bloco neg-a-em-b deve existir');
    assert.match(negAemBMatch[1], /data-testid="atendimento-contexto-pendente"/);
    assert.doesNotMatch(negAemBMatch[1], /Enviar boleto atualizado/);
    assert.doesNotMatch(negAemBMatch[1], /Cliente VIP/);
    assert.match(negAemBMatch[1], /data-testid="atendimento-btn-interacao"[^>]*disabled/);
    assert.doesNotMatch(dom, /data-neg-a-enviada="true"/);

    // 6. Negociacao A e registro sem cliente_id na empresa B com cliente/historico B -> bloqueia contexto e nao mistura notas de A com historico de B
    const semCliMatch = dom.match(/data-testid="cenario-neg-sem-cliente-id">([\s\S]*)$/);
    assert.ok(semCliMatch, 'bloco neg-sem-cliente-id deve existir');
    assert.match(semCliMatch[1], /data-testid="atendimento-contexto-pendente"/);
    assert.doesNotMatch(semCliMatch[1], /Enviar boleto atualizado/);
    assert.doesNotMatch(semCliMatch[1], /Cliente VIP/);
    assert.doesNotMatch(semCliMatch[1], /Historico de B/);
    assert.match(semCliMatch[1], /data-testid="atendimento-btn-interacao"[^>]*disabled/);
    assert.doesNotMatch(dom, /data-neg-sem-cli-enviada="true"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
