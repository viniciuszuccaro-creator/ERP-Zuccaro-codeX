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

test('HubAtendimentoListaConversas valida RBAC, contexto, grupo/empresa divergentes, hora SP e selecao em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import HubAtendimentoListaConversas from '@/components/hub-atendimento/HubAtendimentoListaConversas.jsx';

    const CONVERSAS = [
      {
        id: 'conv-1',
        cliente_nome: 'Construtora Alpha',
        canal: 'WhatsApp',
        intent_principal: 'Orçamento de vergalhão',
        status: 'Em Progresso',
        tipo_atendimento: 'Humano',
        prioridade: 'Urgente',
        data_ultima_mensagem: '2026-12-24T01:30:00Z',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        grupo_id: 'grp-1',
      },
      {
        id: 'conv-outro-grupo',
        cliente_nome: 'VAZOU_GRUPO_SOLO',
        canal: 'WhatsApp',
        empresa_id: 'emp-A',
        grupo_id: 'grp-2',
      },
      {
        id: 'conv-grupo-div',
        cliente_nome: 'VAZOU_GRUPO_DIV',
        canal: 'WhatsApp',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        grupo_id: 'grp-2',
      },
      {
        id: 'conv-outra-emp',
        cliente_nome: 'VAZOU_EMPRESA',
        canal: 'Instagram',
        empresa_id: 'emp-B',
        group_id: 'grp-1',
      },
    ];

    function Harness() {
      const [selecionada, setSelecionada] = useState(null);

      useEffect(() => {
        const t = setTimeout(() => {
          document.querySelector('[data-testid="cenario-ativo"] [data-testid="hub-conversa-item-conv-1"]')?.click();
          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 40);
        }, 50);
        return () => clearTimeout(t);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <HubAtendimentoListaConversas empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} conversasFiltradas={CONVERSAS} />
          </div>

          <div data-testid="cenario-sem-ctx">
            <HubAtendimentoListaConversas permitido={true} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} conversasFiltradas={CONVERSAS} />
          </div>

          <div data-testid="cenario-indisp">
            <HubAtendimentoListaConversas permitido={true} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} conversasFiltradas={null} metricas={{ naoAtribuidas: '0x10' }} />
          </div>

          <div data-testid="cenario-negativo">
            <HubAtendimentoListaConversas permitido={true} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} conversasFiltradas={[]} metricas={{ naoAtribuidas: -2 }} />
          </div>

          <div data-testid="cenario-decimal">
            <HubAtendimentoListaConversas permitido={true} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} conversasFiltradas={[]} metricas={{ naoAtribuidas: '1.6' }} />
          </div>

          <div data-testid="cenario-data-impossivel">
            <HubAtendimentoListaConversas
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversasFiltradas={[{ ...CONVERSAS[0], id: 'conv-data-inv', data_ultima_mensagem: '2026-02-30T01:30:00Z' }]}
              metricas={{ naoAtribuidas: 0 }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <HubAtendimentoListaConversas
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              conversasFiltradas={CONVERSAS}
              conversaSelecionada={selecionada}
              setConversaSelecionada={setSelecionada}
              metricas={{ naoAtribuidas: 3 }}
            />
            <span data-testid="selecionada-id">{selecionada?.id || ''}</span>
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
    assert.match(dom, /data-testid="hub-lista-bloqueado"/);
    assert.match(dom, /data-testid="hub-lista-contexto-incompleto"/);

    const indispMatch = dom.match(/data-testid="cenario-indisp">([\s\S]*?)data-testid="cenario-negativo"/)?.[1] || '';
    assert.match(indispMatch, /data-testid="hub-lista-indisponivel"/);
    assert.match(indispMatch, /data-testid="hub-lista-novas"[^>]*>—</);
    assert.doesNotMatch(indispMatch, /0x10|NaN/);

    const negMatch = dom.match(/data-testid="cenario-negativo">([\s\S]*?)data-testid="cenario-decimal"/)?.[1] || '';
    assert.match(negMatch, /data-testid="hub-lista-novas"[^>]*>—</);
    assert.doesNotMatch(negMatch, /-2 novas/);

    const decMatch = dom.match(/data-testid="cenario-decimal">([\s\S]*?)data-testid="cenario-data-impossivel"/)?.[1] || '';
    assert.match(decMatch, /data-testid="hub-lista-novas"[^>]*>—</);
    assert.doesNotMatch(decMatch, /2 novas|1\.6/);

    const dataImpMatch = dom.match(/data-testid="cenario-data-impossivel">([\s\S]*?)data-testid="cenario-ativo"/)?.[1] || '';
    assert.match(dataImpMatch, /data-testid="hub-lista-novas"[^>]*>0 novas</);
    assert.match(dataImpMatch, /<div class="shrink-0 text-xs tabular-nums text-slate-500">—<\/div>/);
    assert.doesNotMatch(dataImpMatch, /22:30/);

    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*)$/)?.[1] || '';
    assert.match(ativoMatch, /data-testid="hub-lista-titulo"[^>]*>Conversas \(1\)</);
    assert.match(ativoMatch, /data-testid="hub-lista-novas"[^>]*>3 novas</);
    assert.match(ativoMatch, /Construtora Alpha/);
    assert.match(ativoMatch, /22:30/);
    assert.match(ativoMatch, /aria-pressed="true"[^>]*data-testid="hub-conversa-item-conv-1"/);
    assert.match(ativoMatch, /data-testid="selecionada-id">conv-1</);
    assert.doesNotMatch(ativoMatch, /VAZOU_GRUPO_SOLO|VAZOU_GRUPO_DIV|VAZOU_EMPRESA/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
