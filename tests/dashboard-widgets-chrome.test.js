import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import esbuild from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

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

  return renderChromeDom({
    bundle: await fs.readFile(outPath, 'utf8'),
    readySelector: '#estoque-previsao-fixture',
    readyText: 'Construtora Alfa',
    tmpDir,
  });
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
              <section id="auditoria-sem-dados">
                <DashboardMultiempresaStatus autoLoad={false} initialGrupo={{ id: 'g1' }} />
              </section>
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
  const auditoriaSemDados = dom.match(/<section id="auditoria-sem-dados">([\s\S]*?)<\/section>/)?.[1];
  assert.ok(auditoriaSemDados);
  assert.match(auditoriaSemDados, /Auditoria indisponível/);
  assert.doesNotMatch(auditoriaSemDados, /íntegro|Sem erros na amostra/);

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
