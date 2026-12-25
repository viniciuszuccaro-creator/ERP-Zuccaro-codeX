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
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('HubAtendimentoTabs e useHubAtendimentoData aplicam RBAC fail-closed, datas SP e filtro em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import HubAtendimentoTabs from '@/components/hub-atendimento/HubAtendimentoTabs';
    import {
      useHubAtendimentoData,
      calcularMetricasAtendimento,
      filtrarConversasHub,
      dataCivilSP,
    } from '@/components/hub-atendimento/useHubAtendimentoData';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const CONVERSAS = [
      { id: '1', status: 'Em Progresso', prioridade: 'Alta', cliente_nome: 'Maria', tags: ['orcamento'] },
      { id: '2', status: 'Resolvida', prioridade: 'Normal', cliente_nome: 'Joao', data_finalizacao: '2026-12-25T01:30:00Z' },
      { id: '3', status: 'Aguardando', prioridade: 'Alta', cliente_nome: 'Carlos', data_finalizacao: '2026-12-24T20:00:00Z' },
    ];

    const metricas = calcularMetricasAtendimento(CONVERSAS, '2026-12-24');
    const filtradas = filtrarConversasHub(CONVERSAS, { buscaTexto: 'orcamento', filtroPrioridade: 'Alta' });

    function Probe() {
      const hub = useHubAtendimentoData({ filtroStatus: 'Todas', filtroCanal: 'Todos', filtroPrioridade: 'Todas' });
      return (
        <div>
          <span data-testid="probe">
            {JSON.stringify({
              metricas,
              filtradasIds: filtradas.map((c) => c.id),
              spDia: dataCivilSP('2026-12-25T01:30:00Z'),
              podeEditarTipo: typeof hub.podeEditarHub,
              temEnviar: typeof hub.enviarMensagemMutation?.mutate === 'function',
            })}
          </span>
          <div id="tabs-parcial">
            <HubAtendimentoTabs
              abaAtiva="atendimento"
              permissoesPorAba={{ atendimento: true, analytics: false }}
            />
          </div>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <Probe />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, format: 'esm', jsx: 'automatic', write: false,
    alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); res.end(js); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    const data = JSON.parse(dom.match(/data-testid="probe">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(data.spDia, '2026-12-24');
    assert.equal(data.metricas.total, 3);
    assert.equal(data.metricas.emProgresso, 1);
    assert.equal(data.metricas.aguardando, 1);
    assert.equal(data.metricas.resolvidasHoje, 2);
    assert.deepEqual(data.filtradasIds, ['1']);
    assert.equal(data.podeEditarTipo, 'boolean');
    assert.equal(data.temEnviar, true);

    const dis = /\sdisabled(?:=""|>)/;
    assert.doesNotMatch(dom.match(/<button[^>]*hub-tab-atendimento[^>]*>/)[0], dis);
    assert.match(dom.match(/<button[^>]*hub-tab-analytics[^>]*>/)[0], dis);
    assert.match(dom.match(/<button[^>]*hub-tab-sla[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
