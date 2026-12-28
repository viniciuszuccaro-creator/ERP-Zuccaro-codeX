import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import { tmpdir } from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp(path.join(tmpdir(), 'dashboard-widgets-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outPath = path.join(tmpDir, 'bundle.js');
  await fs.writeFile(entryPath, entrySource, 'utf8');

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outPath,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': '{}',
    },
  });

  const bundle = await fs.readFile(outPath, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      `--user-data-dir=${path.join(tmpDir, 'chrome-profile')}`,
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ], { timeout: 30000 });
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('dashboard widgets (IAInsights, MetasProgress, MultiempresaStatus, ERPHealthBanner, PedidosResumoPanel) renderizam no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import WidgetEstoqueCritico from '@/components/estoque/WidgetEstoqueCritico';
    import DashboardIAInsightsStrip from '@/components/dashboard/DashboardIAInsightsStrip';
    import DashboardMetasProgress from '@/components/dashboard/DashboardMetasProgress';
    import DashboardMultiempresaStatus from '@/components/dashboard/DashboardMultiempresaStatus';
    import ERPHealthBanner from '@/components/dashboard/ERPHealthBanner';
    import PedidosResumoPanel from '@/components/dashboard/PedidosResumoPanel';

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <div>
              <ERPHealthBanner
                autoLoad={false}
                initialContext={{
                  empresaAtual: { id: 'e1', nome_fantasia: 'Zuccaro Matriz' },
                  grupoAtual: { id: 'g1', nome_do_grupo: 'Grupo Zuccaro' },
                  estaNoGrupo: true,
                  empresasDoGrupo: [{ id: 'e1' }, { id: 'e2' }],
                }}
                initialConfigs={[{ chave: 'integracao_nfe', ativa: true }]}
              />
              <DashboardMultiempresaStatus
                autoLoad={false}
                initialGrupo={{ id: 'g1', nome_do_grupo: 'Grupo Zuccaro' }}
                initialStats={{ ativas: 2, inativas: 0, propagacoes: 4, operacoes: 18, erros: 0, integridade: 100 }}
              />
              <DashboardIAInsightsStrip
                anomaliasIA={{ details: [{ severity: 'alto' }] }}
                previsoesIA={{ previsoes: [{ risco_ruptura: 'alto' }] }}
              />
              <DashboardIAInsightsStrip />
              <section id="estoque-previsao-fixture">
                <WidgetEstoqueCritico preds14Count={null} preds30Count={0} />
              </section>
              <DashboardMetasProgress totalVendas={75000} metaVendasMensal={100000} entregasConcluidas={40} metaEntregasMensal={50} taxaInadimplencia={7} metaInadimplenciaMax={5} />
              <DashboardMetasProgress totalVendas={0} metaVendasMensal={100000} />
              <PedidosResumoPanel
                pedidosRecentes={[{ id: 'p1', numero_pedido: '1001', cliente_nome: 'Construtora Alfa', data_pedido: '2026-12-24T12:00:00Z', status: 'Faturado', valor_total: 8900.5 }]}
                pedidosPendentes={[]}
                pedidosAguardandoAprovacao={[]}
              />
            </div>
          </UserProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  `);

  assert.match(dom, /Grupo Zuccaro/);
  assert.match(dom, /100% íntegro/);
  assert.match(dom, /1 detectada/);
  assert.match(dom, /1 produto em risco/);
  const rupturas = dom.match(/<section id="estoque-previsao-fixture">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(rupturas);
  assert.match(rupturas, />Dados indisponíveis<\/div>/);
  assert.match(rupturas, />0<\/div>/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*75\.000/);
  assert.match(dom, /7% \/ 5%/);
  assert.match(dom, /140% do limite/);
  assert.match(dom, /Anomalias<[^>]+><[^>]+>Dados indisponíveis/);
  assert.doesNotMatch(dom, /Operação normal/);
  assert.match(dom, /Entregas Concluídas · Dados indisponíveis/);
  assert.match(dom, /0% da meta/);
  assert.match(dom, /Construtora Alfa/);
  assert.match(dom, /R\$(?:&nbsp;|\s)*8\.900,50/);
});

test('ErrorBoundary local preserva os demais painéis quando o carregamento e a auditoria falham', async () => {
  const dom = await renderInChrome(`
    import React, { lazy, Suspense } from 'react';
    import { createRoot } from 'react-dom/client';
    import ErrorBoundary from '@/components/lib/ErrorBoundary';
    import { base44 } from '@/api/base44Client';

    base44.entities = { AuditLog: { create: async () => {
      document.body.dataset.auditAttempted = 'true';
      throw new Error('Auditoria indisponível');
    } } };
    window.addEventListener('unhandledrejection', () => {
      document.body.dataset.unhandledRejection = 'true';
    });

    const MapaTempoReal = lazy(() => Promise.reject(new Error('Falha ao carregar o mapa')));

    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <h1>Dashboard</h1>
        <section aria-label="Mapa em tempo real">
          <ErrorBoundary fallback={<p role="status">Mapa em tempo real indisponível.</p>}>
            <Suspense fallback={<p>Carregando mapa</p>}>
              <MapaTempoReal />
            </Suspense>
          </ErrorBoundary>
        </section>
        <section>Pedidos recentes</section>
      </ErrorBoundary>
    );
  `);

  assert.match(dom, /data-audit-attempted="true"/);
  assert.doesNotMatch(dom, /data-unhandled-rejection/);
  assert.match(dom, /<h1>Dashboard<\/h1>/);
  assert.match(dom, /<section aria-label="Mapa em tempo real"><p role="status">Mapa em tempo real indisponível\.<\/p><\/section>/);
  assert.match(dom, /<section>Pedidos recentes<\/section>/);
  assert.doesNotMatch(dom, /Ocorreu um erro inesperado|Carregando mapa/);
});
