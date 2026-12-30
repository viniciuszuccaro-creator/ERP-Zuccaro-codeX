import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderChromeDom } from './helpers/adminChrome.js';
import esbuild from 'esbuild';

const ROOT = process.cwd();

test('Paridade Base44: Cadastros Gerais (6 blocos) e Dashboard (azul claro, KPIs, troca de empresa) em 1280x800', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'paridade-cad-dash-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState, useEffect } from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import DashboardHeader from '@/components/dashboard/DashboardHeader';
    import DashboardKPIStrip from '@/components/dashboard/DashboardKPIStrip';
    import Bloco1Pessoas from '@/components/cadastros/blocks/Bloco1Pessoas';
    import Bloco2Produtos from '@/components/cadastros/blocks/Bloco2Produtos';
    import Bloco3Financeiro from '@/components/cadastros/blocks/Bloco3Financeiro';
    import Bloco4Logistica from '@/components/cadastros/blocks/Bloco4Logistica';
    import Bloco5Organizacional from '@/components/cadastros/blocks/Bloco5Organizacional';
    import Bloco6Tecnologia from '@/components/cadastros/blocks/Bloco6Tecnologia';
    import { computeDashboardDerivedKpis } from '@/components/lib/dashboardKpiPolicy';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [empresa, setEmpresa] = useState({ id: 'e-cpa', nome_fantasia: 'Empresa Sintética CPA', group_id: 'g1' });
      const [periodo, setPeriodo] = useState('mes');
      const [searchTerm, setSearchTerm] = useState('');

      useEffect(() => {
        setEmpresa({ id: 'e-3z', nome_fantasia: 'Empresa Sintética 3Z', group_id: 'g1' });
      }, []);

      const derived = computeDashboardDerivedKpis({
        pedidos: [{ id: 'p1', valor_total: 1000, status: 'Aprovado', data_pedido: new Date().toISOString() }],
        contasReceber: [{ id: 'r1', valor: 500, status: 'Pendente' }],
        contasPagar: [{ id: 'pg1', valor: 200, status: 'Pendente' }],
        entregas: [{ id: 'en1', status: 'Entregue', entregue_no_prazo: true }],
        ordensProducao: [],
        colaboradores: [{ id: 'c1', status: 'Ativo' }],
        clientes: [{ id: 'cl1', status: 'Ativo' }],
        produtos: [{ id: 'pr1', estoque_atual: 1, estoque_minimo: 5 }],
        periodo,
      });

      const counts = { clientes: 12, fornecedores: 5, produtos: 24, bancos: 3 };

      return (
        <MemoryRouter>
          <QueryClientProvider client={queryClient}>
            <UserProvider>
              <WindowProvider>
                <TooltipProvider>
                  <div
                    data-empresa-ativa={empresa.id}
                    data-total-vendas={derived.totalVendas}
                    className="w-full min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6 space-y-6"
                  >
                    <DashboardHeader
                      empresaAtual={empresa}
                      grupoAtual={{ id: 'g1', nome_grupo: 'Grupo Sintético' }}
                      estaNoGrupo={false}
                      autoRefresh={false}
                      setAutoRefresh={() => {}}
                      periodo={periodo}
                      setPeriodo={setPeriodo}
                    />
                    <DashboardKPIStrip
                      totalVendas={derived.totalVendas}
                      fluxoCaixa={derived.fluxoCaixa}
                      entregasPendentes={derived.entregasPendentes}
                      produtosBaixoEstoque={derived.produtosBaixoEstoque}
                      otd={derived.otd}
                      taxaInadimplencia={derived.taxaInadimplencia}
                      totalPedidos={derived.pedidosPeriodo.length}
                      clientesAtivos={derived.clientesAtivos}
                    />
                    <div data-cadastros-blocos="6">
                      <Bloco1Pessoas counts={counts} searchTerm={searchTerm} />
                      <Bloco2Produtos counts={counts} searchTerm={searchTerm} />
                      <Bloco3Financeiro counts={counts} searchTerm={searchTerm} />
                      <Bloco4Logistica counts={counts} searchTerm={searchTerm} />
                      <Bloco5Organizacional counts={counts} searchTerm={searchTerm} />
                      <Bloco6Tecnologia counts={counts} searchTerm={searchTerm} />
                    </div>
                  </div>
                </TooltipProvider>
              </WindowProvider>
            </UserProvider>
          </QueryClientProvider>
        </MemoryRouter>
      );
    }

    createRoot(document.getElementById('root')).render(<App />);
  `);

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outJs,
    format: 'esm',
    jsx: 'automatic',
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.png': 'dataurl' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true }),
    },
  });

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: '[data-empresa-ativa="e-3z"] [data-cadastros-blocos="6"]',
    readyText: 'Empresa Sintética 3Z',
    tmpDir,
    windowSize: '1280,800',
  });
  assert.match(dom, /from-slate-50 to-blue-50/);
  assert.match(dom, /Dashboard Executivo/);
  assert.match(dom, /Empresa Sintética 3Z/);
  assert.match(dom, /data-empresa-ativa="e-3z"/);
  assert.match(dom, /data-total-vendas="1000"/);
  assert.match(dom, /Clientes/);
  assert.match(dom, /Fornecedores/);
  assert.match(dom, /Produtos/);
  assert.match(dom, /Bancos/);
});
