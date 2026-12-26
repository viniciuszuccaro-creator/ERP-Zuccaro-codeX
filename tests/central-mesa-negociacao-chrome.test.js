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

test('MesaNegociacao renderiza em Chrome real com RBAC fail-closed, bloqueio cross-company, rascunho pendente e acoes rapidas', async (t) => {
  const chromeBin = resolveChromeBinary();
  if (!chromeBin) {
    t.skip('Chrome/Chromium nao disponivel neste ambiente');
    return;
  }

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import MesaNegociacao from '@/components/comercial/MesaNegociacao.jsx';

    const NEG = {
      chave: 'orc-10',
      id: 'orc-10',
      numero: 'ORC-010',
      origem: 'orcamento',
      grupo: 'aguardando',
      situacao: 'Pendente',
      cliente_id: 'cli-1',
      cliente_nome: 'Aco Alfa',
      group_id: 'grp-1',
      empresa_id: 'emp-A',
      totais: { total: 12500 },
      itens: [{ id: 'it1', descricao: 'Vergalhao 10mm', valor_total: 12500 }],
      registro: { id: 'orc-10', status: 'Pendente', updated_date: 'v2', group_id: 'grp-1', empresa_id: 'emp-A' },
    };

    const CONCORRENTES = [
      { chave: 'orc-11', numero: 'ORC-011', situacao: 'Pendente', cliente_id: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-A' },
      { chave: 'orc-95', numero: 'ORC-SEM-ESCOPO', situacao: 'Aprovado', cliente_id: 'cli-1' },
      { chave: 'orc-96', numero: 'ORC-OUTRA-EMP-CAMEL', situacao: 'Aprovado', clienteId: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-A', groupId: 'grp-1', empresaId: 'emp-B' },
      { chave: 'orc-97', numero: 'ORC-OUTRO-GRP-CAMEL', situacao: 'Aprovado', clienteId: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-A', groupId: 'grp-2', empresaId: 'emp-A' },
      { chave: 'orc-98', numero: 'ORC-REG-OUTRA-EMP', situacao: 'Aprovado', cliente_id: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-A', registro: { cliente_id: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-B' } },
      { chave: 'orc-99', numero: 'ORC-REG-OUTRO-GRP', situacao: 'Aprovado', cliente_id: 'cli-1', group_id: 'grp-1', empresa_id: 'emp-A', registro: { cliente_id: 'cli-1', group_id: 'grp-2', empresa_id: 'emp-A' } },
      { chave: 'orc-100', numero: 'ORC-CLI-CONFLITO', situacao: 'Aprovado', cliente_id: 'cli-1', clienteId: 'cli-2', group_id: 'grp-1', empresa_id: 'emp-A' },
    ];

    function Harness() {
      const [avancou, setAvancou] = useState(0);
      const [acoesEmitidas, setAcoesEmitidas] = useState([]);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <MesaNegociacao negociacao={NEG} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} />
          </div>

          <div data-testid="cenario-divergente">
            <MesaNegociacao
              permitido={true}
              negociacao={NEG}
              empresaAtual={{ id: 'emp-B' }}
              grupoAtual={{ id: 'grp-1' }}
            />
          </div>

          <div data-testid="cenario-rascunho">
            <MesaNegociacao
              permitido={true}
              negociacao={NEG}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              permissoes={{ podeEditar: true, podeAprovar: true, podeExportar: true }}
              rascunho={{ pendente: { versao: 'v1', itens: [], dados: {} } }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <MesaNegociacao
              permitido={true}
              negociacao={NEG}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              concorrentes={CONCORRENTES}
              permissoes={{ podeEditar: true, podeAprovar: true, podeExportar: true }}
              sujo={true}
              onAcoesRapidas={(lista) => setAcoesEmitidas(lista.map((a) => ({ id: a.id, disabled: Boolean(a.disabled) })))}
              onAvancar={() => setAvancou((n) => n + 1)}
            />
            <span data-testid="avancou-count">{avancou}</span>
            <span data-testid="acoes-emitidas">{JSON.stringify(acoesEmitidas)}</span>
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);

    setTimeout(() => {
      const ativo = document.querySelector('[data-testid="cenario-ativo"]');
      ativo?.querySelector('[data-testid="mesa-btn-avancar"]')?.click();
      setTimeout(() => {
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

    // 1. Fail-closed RBAC
    assert.match(dom, /data-testid="mesa-negociacao-bloqueada"/);

    // 2. Cross-company bloqueado
    assert.match(dom, /data-testid="mesa-negociacao-contexto-divergente"/);

    // 3. Rascunho pendente -> alerta de versao e botao avancar desabilitado
    const rascMatch = dom.match(/data-testid="cenario-rascunho">([\s\S]*?)data-testid="cenario-ativo"/);
    assert.ok(rascMatch, 'bloco rascunho deve existir');
    assert.match(rascMatch[1], /data-testid="mesa-rascunho-pendente"/);
    assert.match(rascMatch[1], /A versão no servidor mudou/);
    assert.match(rascMatch[1], /data-testid="mesa-btn-avancar"[^>]*disabled/);

    // 4. Ativo -> concorrentes filtrados (apenas ORC-011 (Pendente) de 7 registros), Enviar desabilitado por sujo=true, Fechar orcamento acionado
    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*)$/);
    assert.ok(ativoMatch, 'bloco ativo deve existir');
    assert.match(ativoMatch[1], /data-testid="mesa-concorrentes-alerta"[^>]*>.*?ORC-011 \(Pendente\)/);
    assert.doesNotMatch(ativoMatch[1], /ORC-SEM-ESCOPO|ORC-OUTRA-EMP-CAMEL|ORC-OUTRO-GRP-CAMEL|ORC-REG-OUTRA-EMP|ORC-REG-OUTRO-GRP|ORC-CLI-CONFLITO/);
    assert.match(ativoMatch[1], /data-testid="avancou-count">1<\/span>/);
    assert.match(
      ativoMatch[1],
      /data-testid="acoes-emitidas">\[\{"id":"imprimir","disabled":false\},\{"id":"enviar","disabled":true\},\{"id":"fechar","disabled":false\}\]<\/span>/
    );
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
