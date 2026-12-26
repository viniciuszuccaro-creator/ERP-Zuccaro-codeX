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

test('PainelCopiloto renderiza em Chrome real com RBAC fail-closed, traco para indisponivel, trava de duplo envio e descarte de resposta tardia', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PainelCopiloto from '@/components/comercial/PainelCopiloto.jsx';

    const NEG1 = {
      chave: 'orc-1',
      numero: 'ORC-100',
      origem: 'orcamento',
      cliente_nome: 'Aco Alfa',
      data: '2026-12-22',
      totais: { total: 15000, desconto: 500 },
      itens: [{ descricao: 'Vergalhao 10mm', quantidade: 100, unidade: 'BR', valor_total: 15000 }],
    };
    const NEG2 = {
      chave: 'orc-2',
      numero: 'ORC-200',
      origem: 'orcamento',
      cliente_nome: 'Construtora Beta',
      data: '2026-02-31',
      totais: { total: null, desconto: null },
      itens: [],
    };
    const ALERTAS = [
      {
        chave: 'orc-1',
        tipo: 'validade',
        severidade: 'critico',
        numero: 'ORC-100',
        cliente: 'Aco Alfa',
        titulo: 'Validade vence hoje',
        detalhe: 'Revisar condicao',
        negociacao: NEG1,
      },
    ];

    function Harness() {
      const [selecionada, setSelecionada] = useState(NEG1);
      const [chamadas, setChamadas] = useState(0);
      const [auditorias, setAuditorias] = useState(0);
      const [negTroca, setNegTroca] = useState(NEG1);
      const [analiseTardiaChamada, setAnaliseTardiaChamada] = useState(0);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <PainelCopiloto negociacao={NEG1} alertas={ALERTAS} />
          </div>

          <div data-testid="cenario-indisponivel">
            <PainelCopiloto
              permitido={true}
              podeAnalisarIA={false}
              negociacao={NEG2}
              alertas={null}
            />
          </div>

          <div data-testid="cenario-ativo">
            <PainelCopiloto
              permitido={true}
              podeAnalisarIA={true}
              negociacao={selecionada}
              alertas={ALERTAS}
              empresaAtual={{ id: 'emp-1', nome_fantasia: 'Zuccaro Matriz' }}
              grupoAtual={{ id: 'grp-1', nome_do_grupo: 'Grupo Zuccaro' }}
              onSelecionarNegociacao={(neg) => setSelecionada(neg)}
              onAnalisar={async ({ prompt }) => {
                setChamadas((n) => n + 1);
                await new Promise((resolve) => setTimeout(resolve, 90));
                if (!prompt.includes('Zuccaro Matriz')) throw new Error('Contexto ausente');
                return 'RESUMO: Negociacao saudavel.';
              }}
              onRegistrarAuditoria={async () => {
                setAuditorias((n) => n + 1);
              }}
            />
            <span data-testid="chamadas-ia">{chamadas}</span>
            <span data-testid="auditorias-ia">{auditorias}</span>
          </div>

          <div data-testid="cenario-tardia">
            <PainelCopiloto
              permitido={true}
              podeAnalisarIA={true}
              negociacao={negTroca}
              alertas={[]}
              empresaAtual={{ id: 'emp-1', nome_fantasia: 'Zuccaro Matriz' }}
              onAnalisar={async () => {
                setAnaliseTardiaChamada((n) => n + 1);
                await new Promise((resolve) => setTimeout(resolve, 140));
                return 'RESUMO: Analise tardia de ORC-100';
              }}
            />
            <button
              type="button"
              data-testid="btn-trocar-neg2"
              onClick={() => setNegTroca(NEG2)}
            >
              Trocar
            </button>
            <span data-testid="tardia-chamadas">{analiseTardiaChamada}</span>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      ativo?.querySelector('[data-testid="copiloto-alerta-0"]')?.click();
      const btnAnalisar = ativo?.querySelector('[data-testid="copiloto-analisar-btn"]');
      btnAnalisar?.click();
      btnAnalisar?.click();

      const tardia = document.querySelector('[data-testid="cenario-tardia"]');
      tardia?.querySelector('[data-testid="copiloto-analisar-btn"]')?.click();
      setTimeout(() => {
        tardia?.querySelector('[data-testid="btn-trocar-neg2"]')?.click();
      }, 40);

      setTimeout(() => {
        document.body.setAttribute('data-harness-ready', 'true');
      }, 250);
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
      /data-testid="painel-copiloto-bloqueado"[^>]*>Sem permissão de leitura no módulo Comercial\./
    );

    // 2. Indisponivel + sem permissao IA -> traco e botao desabilitado
    const indMatch = dom.match(/data-testid="cenario-indisponivel">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(indMatch, 'bloco indisponivel deve existir');
    assert.match(indMatch[1], /Alertas proativos \(<!-- -->—<!-- -->\)|Alertas proativos \(—\)/);
    assert.match(indMatch[1], /data-testid="copiloto-alertas-indisponivel"[^>]*>Alertas indisponíveis no momento\./);
    assert.match(indMatch[1], /data-testid="copiloto-negociacao-resumo"[\s\S]*?—<\/p>/);
    assert.match(indMatch[1], /data-testid="copiloto-analisar-btn"[^>]*disabled/);

    // 3. Ativo -> dupla chamada bloqueada (1), auditoria (1), resultado renderizado
    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*?)data-testid="cenario-tardia"/);
    assert.ok(ativoMatch, 'bloco ativo deve existir');
    assert.match(ativoMatch[1], /data-testid="chamadas-ia">1<\/span>/);
    assert.match(ativoMatch[1], /data-testid="auditorias-ia">1<\/span>/);
    assert.match(ativoMatch[1], /data-testid="copiloto-analise-resultado"[^>]*>RESUMO: Negociacao saudavel\./);

    // 4. Resposta tardia apos troca para NEG2 nao vaza para NEG2
    const tardiaMatch = dom.match(/data-testid="cenario-tardia">([\s\S]*)$/);
    assert.ok(tardiaMatch, 'bloco resposta tardia deve existir');
    assert.match(tardiaMatch[1], /data-testid="tardia-chamadas">1<\/span>/);
    assert.match(tardiaMatch[1], /ORC-200/);
    assert.doesNotMatch(tardiaMatch[1], /Analise tardia de ORC-100/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
