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

test('HubAtendimentoChatPanel valida RBAC, homonimo, revogacao, edicao pos-aprovacao, falha de envio, resposta tardia e transferencia humana em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import HubAtendimentoChatPanel from '@/components/hub-atendimento/HubAtendimentoChatPanel.jsx';

    const CONV_A = {
      id: 'conv-A',
      sessao_id: 'sess-A',
      cliente_id: 'cli-1',
      cliente_nome: 'João Silva',
      destinatario: '+5511999990001',
      empresa_id: 'emp-A',
      group_id: 'grp-1',
    };
    const CONV_B = {
      id: 'conv-B',
      sessao_id: 'sess-B',
      cliente_id: 'cli-2',
      cliente_nome: 'João Silva',
      destinatario: '+5511999990002',
      empresa_id: 'emp-B',
      group_id: 'grp-1',
    };

    const MSGS = [
      { id: 'm1', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-1', sessao_id: 'sess-A', tipo_remetente: 'Cliente', remetente_nome: 'João Silva', mensagem: 'Oi A', data_envio: '2026-12-23T12:00:00Z' },
      { id: 'm1-c2', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-2', sessao_id: 'sess-A', tipo_remetente: 'Cliente', remetente_nome: 'Outro Cliente', mensagem: 'VAZOU_CLIENTE_SNAKE', data_envio: '2026-12-23T12:01:00Z' },
      { id: 'm1-c2c', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', clienteId: 'cli-2', sessaoId: 'sess-A', tipo_remetente: 'Cliente', remetente_nome: 'Outro Cliente', mensagem: 'VAZOU_CLIENTE_CAMEL', data_envio: '2026-12-23T12:02:00Z' },
      { id: 'm1-s2', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', cliente_id: 'cli-1', sessao_id: 'sess-2', tipo_remetente: 'Cliente', remetente_nome: 'Outra Sessao', mensagem: 'VAZOU_SESSAO_SNAKE', data_envio: '2026-12-23T12:03:00Z' },
      { id: 'm1-s2c', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', clienteId: 'cli-1', sessaoId: 'sess-2', tipo_remetente: 'Cliente', remetente_nome: 'Outra Sessao', mensagem: 'VAZOU_SESSAO_CAMEL', data_envio: '2026-12-23T12:04:00Z' },
      { id: 'm1-g2-solo', conversa_id: 'conv-A', empresa_id: 'emp-A', grupo_id: 'grp-2', cliente_id: 'cli-1', sessao_id: 'sess-A', tipo_remetente: 'Cliente', remetente_nome: 'Outro Grupo', mensagem: 'VAZOU_GRUPO_SOZINHO', data_envio: '2026-12-23T12:04:10Z' },
      { id: 'm1-g2-mix', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', grupo_id: 'grp-2', cliente_id: 'cli-1', sessao_id: 'sess-A', tipo_remetente: 'Cliente', remetente_nome: 'Grupo Divergente', mensagem: 'VAZOU_GRUPO_DIVERGENTE', data_envio: '2026-12-23T12:04:20Z' },
      { id: 'm1-g1-ok', conversa_id: 'conv-A', empresa_id: 'emp-A', group_id: 'grp-1', grupo_id: 'grp-1', cliente_id: 'cli-1', sessao_id: 'sess-A', tipo_remetente: 'Cliente', remetente_nome: 'João Silva', mensagem: 'CONTROLE_G1_G1', data_envio: '2026-12-23T12:04:30Z' },
      { id: 'm2', conversa_id: 'conv-B', empresa_id: 'emp-B', group_id: 'grp-1', cliente_id: 'cli-2', sessao_id: 'sess-B', tipo_remetente: 'Cliente', remetente_nome: 'João Silva', mensagem: 'Oi B', data_envio: '2026-12-23T12:05:00Z' },
    ];

    function Harness() {
      const [convTroca, setConvTroca] = useState(CONV_A);
      const [empTroca, setEmpTroca] = useState({ id: 'emp-A' });
      const [envios, setEnvios] = useState([]);
      const [enviosAprovGrupo, setEnviosAprovGrupo] = useState([]);
      const [transferencias, setTransferencias] = useState([]);

      const aprovA = {
        aprovado: true,
        revogado: false,
        texto: 'Proposta A aprovada',
        conversa_id: 'conv-A',
        sessao_id: 'sess-A',
        cliente_id: 'cli-1',
        destinatario: '+5511999990001',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
      };

      useEffect(() => {
        const t1 = setTimeout(() => {
          // Falha de envio
          const falhaBox = document.querySelector('[data-testid="cenario-falha"]');
          falhaBox?.querySelector('[data-testid="hub-btn-enviar"]')?.click();

          // A -> B com resposta tardia
          const trocaBox = document.querySelector('[data-testid="cenario-troca-tardia"]');
          trocaBox?.querySelector('[data-testid="hub-btn-enviar"]')?.click();
          setTimeout(() => {
            setConvTroca(CONV_B);
            setEmpTroca({ id: 'emp-B' });
          }, 40);

          // Envio valido + transferencia humana
          const ativoBox = document.querySelector('[data-testid="cenario-ativo"]');
          ativoBox?.querySelector('[data-testid="hub-btn-enviar"]')?.click();
          ativoBox?.querySelector('[data-testid="hub-btn-transferir"]')?.click();

          // Aprovacao com grupo contraditorio (G1/G2 -> 0) e controle (G1/G1 -> 1)
          document.querySelector('[data-testid="cenario-aprovacao-grupo-divergente"] [data-testid="hub-btn-enviar"]')?.click();
          document.querySelector('[data-testid="cenario-aprovacao-grupo-controle"] [data-testid="hub-btn-enviar"]')?.click();

          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 220);
        }, 80);
        return () => clearTimeout(t1);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <HubAtendimentoChatPanel
              conversaSelecionada={CONV_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-homonimo">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              destinatarioEsperado="+5511999990002"
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-revogado">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              mensagemAtendente="Proposta A aprovada"
              aprovacaoRascunho={{ ...aprovA, revogado: true }}
              onEnviarMensagem={async () => {}}
            />
          </div>

          <div data-testid="cenario-editado">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              mensagemAtendente="Proposta A editada"
              aprovacaoRascunho={aprovA}
              onEnviarMensagem={async () => {}}
            />
          </div>

          <div data-testid="cenario-falha">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              mensagemAtendente="Proposta A aprovada"
              aprovacaoRascunho={aprovA}
              onEnviarMensagem={async () => ({ error: 'Gateway offline' })}
            />
          </div>

          <div data-testid="cenario-troca-tardia">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={convTroca}
              empresaAtual={empTroca}
              grupoAtual={{ id: 'grp-1' }}
              mensagens={MSGS}
              mensagemAtendente={convTroca.id === 'conv-A' ? 'Proposta A aprovada' : 'Rascunho B'}
              aprovacaoRascunho={aprovA}
              onEnviarMensagem={async () => {
                await new Promise((resolve) => setTimeout(resolve, 140));
                return {};
              }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              mensagens={MSGS}
              mensagemAtendente="Proposta A aprovada"
              aprovacaoRascunho={aprovA}
              onEnviarMensagem={async (p) => {
                setEnvios((prev) => [...prev, p]);
                return {};
              }}
              onTransferirHumano={async (p) => {
                setTransferencias((prev) => [...prev, p]);
                return {};
              }}
            />
            <span data-testid="envios-json">{JSON.stringify(envios)}</span>
            <span data-testid="transferencias-json">{JSON.stringify(transferencias)}</span>
          </div>

          <div data-testid="cenario-conv-grupo-sozinho">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={{ ...CONV_A, group_id: undefined, grupo_id: 'grp-2' }}
              mensagens={MSGS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-conv-grupo-divergente">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={{ ...CONV_A, group_id: 'grp-1', grupo_id: 'grp-2' }}
              mensagens={MSGS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-aprovacao-grupo-divergente">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              mensagens={MSGS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              mensagemAtendente="Proposta A aprovada"
              aprovacaoRascunho={{ ...aprovA, group_id: 'grp-1', grupo_id: 'grp-2' }}
              onEnviarMensagem={async () => {
                setEnviosAprovGrupo((prev) => [...prev, 'G1/G2']);
                return {};
              }}
            />
          </div>

          <div data-testid="cenario-aprovacao-grupo-controle">
            <HubAtendimentoChatPanel
              permitido={true}
              podeEditar={true}
              conversaSelecionada={CONV_A}
              mensagens={MSGS}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              mensagemAtendente="Proposta A aprovada"
              aprovacaoRascunho={{ ...aprovA, group_id: 'grp-1', grupo_id: 'grp-1' }}
              onEnviarMensagem={async () => {
                setEnviosAprovGrupo((prev) => [...prev, 'G1/G1']);
                return {};
              }}
            />
          </div>
          <span data-testid="envios-aprov-grupo-json">{JSON.stringify(enviosAprovGrupo)}</span>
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
    assert.match(dom, /data-testid="hub-chat-bloqueado"/);
    assert.match(dom, /data-testid="hub-chat-erro-destinatario-divergente"/);

    const revMatch = dom.match(/data-testid="cenario-revogado">([\s\S]*?)data-testid="cenario-editado"/)?.[1] || '';
    assert.match(revMatch, /data-testid="hub-aprovacao-revogado"/);
    assert.match(revMatch, /data-testid="hub-btn-enviar"[^>]*disabled/);

    const editMatch = dom.match(/data-testid="cenario-editado">([\s\S]*?)data-testid="cenario-falha"/)?.[1] || '';
    assert.match(editMatch, /data-testid="hub-aprovacao-rascunho-alterado"/);
    assert.match(editMatch, /data-testid="hub-btn-enviar"[^>]*disabled/);

    const falhaMatch = dom.match(/data-testid="cenario-falha">([\s\S]*?)data-testid="cenario-troca-tardia"/)?.[1] || '';
    assert.match(falhaMatch, /data-testid="hub-envio-erro"[^>]*>Gateway offline/);

    const trocaMatch = dom.match(/data-testid="cenario-troca-tardia">([\s\S]*?)data-testid="cenario-ativo"/)?.[1] || '';
    assert.doesNotMatch(trocaMatch, /data-testid="hub-envio-sucesso"/);
    assert.doesNotMatch(trocaMatch, /Oi A/);
    assert.match(trocaMatch, /Oi B/);

    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-conv-grupo-sozinho"/)?.[1] || '';
    assert.match(ativoMatch, /Oi A/);
    assert.match(ativoMatch, /CONTROLE_G1_G1/);
    assert.doesNotMatch(ativoMatch, /VAZOU_CLIENTE_SNAKE|VAZOU_CLIENTE_CAMEL|VAZOU_SESSAO_SNAKE|VAZOU_SESSAO_CAMEL|VAZOU_GRUPO_SOZINHO|VAZOU_GRUPO_DIVERGENTE/);
    assert.match(ativoMatch, /data-testid="hub-envio-sucesso"[^>]*>Enviado para \+5511999990001\./);
    assert.match(ativoMatch, /data-testid="hub-transferido-contexto"/);
    assert.match(ativoMatch, /"conversa_id":"conv-A","sessao_id":"sess-A","cliente_id":"cli-1","empresa_id":"emp-A","group_id":"grp-1","destinatario":"\+5511999990001"/);

    const convGrupoSozinhoMatch = dom.match(/data-testid="cenario-conv-grupo-sozinho">([\s\S]*?)data-testid="cenario-conv-grupo-divergente"/)?.[1] || '';
    assert.match(convGrupoSozinhoMatch, /data-testid="hub-chat-erro-escopo"/);
    assert.doesNotMatch(convGrupoSozinhoMatch, /Oi A|CONTROLE_G1_G1/);

    const convGrupoDivergenteMatch = dom.match(/data-testid="cenario-conv-grupo-divergente">([\s\S]*?)data-testid="cenario-aprovacao-grupo-divergente"/)?.[1] || '';
    assert.match(convGrupoDivergenteMatch, /data-testid="hub-chat-erro-escopo"/);
    assert.doesNotMatch(convGrupoDivergenteMatch, /Oi A|CONTROLE_G1_G1/);

    const aprovGrupoDivMatch = dom.match(/data-testid="cenario-aprovacao-grupo-divergente">([\s\S]*?)data-testid="cenario-aprovacao-grupo-controle"/)?.[1] || '';
    assert.match(aprovGrupoDivMatch, /data-testid="hub-aprovacao-aprovacao-divergente"/);
    assert.match(aprovGrupoDivMatch, /data-testid="hub-btn-enviar"[^>]*disabled/);

    const enviosAprovMatch = dom.match(/data-testid="envios-aprov-grupo-json">([^<]*)<\/span>/);
    assert.ok(enviosAprovMatch, 'envios-aprov-grupo-json presente');
    assert.deepEqual(JSON.parse(enviosAprovMatch[1]), ['G1/G1']);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
