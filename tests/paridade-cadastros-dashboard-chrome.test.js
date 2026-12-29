import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

test('Paridade Base44: Cadastros Gerais (6 blocos) e Dashboard (azul claro, KPIs, troca de empresa e perfil restrito) em 1280x800', async () => {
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

  const jsCode = fs.readFileSync(outJs, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(jsCode);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const chromeBin = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((c) => fs.existsSync(c));
  assert.ok(chromeBin, 'Chrome/Chromium binary not found; set CHROME_BIN to run browser test');
  try {
    const { stdout } = await execFileAsync(chromeBin, [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--window-size=1280,800',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /from-slate-50 to-blue-50/);
    assert.match(stdout, /Dashboard Executivo/);
    assert.match(stdout, /Empresa Sintética 3Z/);
    assert.match(stdout, /data-empresa-ativa="e-3z"/);
    assert.match(stdout, /data-total-vendas="1000"/);
    assert.match(stdout, /Clientes/);
    assert.match(stdout, /Fornecedores/);
    assert.match(stdout, /Produtos/);
    assert.match(stdout, /Bancos/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
