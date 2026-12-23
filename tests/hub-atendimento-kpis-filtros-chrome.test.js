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

test('HubAtendimentoKPIs e HubAtendimentoFiltros validam RBAC, contexto, parse estrito e filtros em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar instalado no ambiente');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import HubAtendimentoFiltros from '@/components/hub-atendimento/HubAtendimentoFiltros.jsx';
    import HubAtendimentoKPIs from '@/components/hub-atendimento/HubAtendimentoKPIs.jsx';

    function Harness() {
      const [busca, setBusca] = useState('');
      const [status, setStatus] = useState('Todas');
      const [canal, setCanal] = useState('Todos');
      const [prioridade, setPrioridade] = useState('Todas');
      const [refreshCount, setRefreshCount] = useState(0);

      useEffect(() => {
        const t = setTimeout(() => {
          const box = document.querySelector('[data-testid="cenario-ativo"]');
          const input = box?.querySelector('[data-testid="hub-filtro-busca"]');
          const selStatus = box?.querySelector('[data-testid="hub-filtro-status"]');
          const selCanal = box?.querySelector('[data-testid="hub-filtro-canal"]');
          const selPrio = box?.querySelector('[data-testid="hub-filtro-prioridade"]');
          const btnRefresh = box?.querySelector('[data-testid="hub-filtro-refresh"]');

          if (input) {
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(input, 'Aço Zuccaro');
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }
          const selSetter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
          if (selStatus) {
            selSetter.call(selStatus, 'Em Progresso');
            selStatus.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (selCanal) {
            selSetter.call(selCanal, 'WhatsApp');
            selCanal.dispatchEvent(new Event('change', { bubbles: true }));
          }
          if (selPrio) {
            selSetter.call(selPrio, 'Urgente');
            selPrio.dispatchEvent(new Event('change', { bubbles: true }));
          }
          btnRefresh?.click();

          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 50);
        }, 60);
        return () => clearTimeout(t);
      }, []);

      return (
        <div className="space-y-4 p-2">
          <div data-testid="cenario-bloqueado">
            <HubAtendimentoFiltros empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} />
            <HubAtendimentoKPIs empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} />
          </div>

          <div data-testid="cenario-sem-ctx">
            <HubAtendimentoFiltros permitido={true} empresaAtual={null} grupoAtual={{ id: 'grp-1' }} />
            <HubAtendimentoKPIs permitido={true} empresaAtual={{ id: 'emp-A' }} grupoAtual={null} />
          </div>

          <div data-testid="cenario-indisp">
            <HubAtendimentoKPIs permitido={true} empresaAtual={{ id: 'emp-A' }} grupoAtual={{ id: 'grp-1' }} metricas={null} />
          </div>

          <div data-testid="cenario-invalido">
            <HubAtendimentoKPIs
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              metricas={{ total: [], emProgresso: '0x10', aguardando: '', naoAtribuidas: null, resolvidasHoje: 5, taxaResolucaoBot: 'abc' }}
              botSla={{ chats: [], sla_ok: '0x10', sla_total: 10 }}
            />
          </div>

          <div data-testid="cenario-ativo">
            <HubAtendimentoKPIs
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              metricas={{ total: 18, emProgresso: 6, aguardando: 4, naoAtribuidas: 2, resolvidasHoje: 6, taxaResolucaoBot: 72 }}
              botSla={{ chats: 42, sla_ok: 17, sla_total: 20 }}
            />
            <HubAtendimentoFiltros
              permitido={true}
              empresaAtual={{ id: 'emp-A' }}
              grupoAtual={{ id: 'grp-1' }}
              buscaTexto={busca}
              setBuscaTexto={setBusca}
              filtroStatus={status}
              setFiltroStatus={setStatus}
              filtroCanal={canal}
              setFiltroCanal={setCanal}
              filtroPrioridade={prioridade}
              setFiltroPrioridade={setPrioridade}
              onRefresh={() => setRefreshCount((c) => c + 1)}
            />
            <span data-testid="filtros-estado">
              {JSON.stringify({ busca, status, canal, prioridade, refreshCount })}
            </span>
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

    assert.ok(dom.includes('data-harness-ready="true"'), `DOM sem harness-ready: ${dom.slice(dom.indexOf('<body'), dom.indexOf('<body') + 800)}`);
    assert.match(dom, /data-testid="hub-filtros-bloqueado"/);
    assert.match(dom, /data-testid="hub-kpis-bloqueado"/);
    assert.match(dom, /data-testid="hub-filtros-contexto-incompleto"/);
    assert.match(dom, /data-testid="hub-kpis-contexto-incompleto"/);
    assert.match(dom, /data-testid="hub-kpis-indisponivel"/);

    const invMatch = dom.match(/data-testid="cenario-invalido">([\s\S]*?)data-testid="cenario-ativo"/)?.[1] || '';
    assert.doesNotMatch(invMatch, /NaN|0x10/);
    assert.match(invMatch, /data-testid="hub-kpi-total"[\s\S]*?>—</);
    assert.match(invMatch, /data-testid="hub-kpi-emProgresso"[\s\S]*?>—</);
    assert.match(invMatch, /data-testid="hub-kpi-resolvidasHoje"[\s\S]*?>5</);
    assert.match(invMatch, /data-testid="hub-sla-pct"[^>]*>—</);

    const ativoMatch = dom.match(/data-testid="cenario-ativo">([\s\S]*)$/)?.[1] || '';
    assert.match(ativoMatch, /data-testid="hub-kpi-total"[\s\S]*?>18</);
    assert.match(ativoMatch, /data-testid="hub-kpi-taxaResolucaoBot"[\s\S]*?>72%</);
    assert.match(ativoMatch, /data-testid="hub-sla-chats"[^>]*>42</);
    assert.match(ativoMatch, /data-testid="hub-sla-pct"[^>]*>85%</);

    const filtrosEstadoMatch = ativoMatch.match(/data-testid="filtros-estado">([^<]*)<\/span>/);
    assert.ok(filtrosEstadoMatch, 'filtros-estado presente');
    assert.deepEqual(JSON.parse(filtrosEstadoMatch[1]), {
      busca: 'Aço Zuccaro',
      status: 'Em Progresso',
      canal: 'WhatsApp',
      prioridade: 'Urgente',
      refreshCount: 1,
    });
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
