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

test('Componentes extras de relatorios renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'relatorios-extra-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import RelatoriosIAInsights from '@/components/relatorios/RelatoriosIAInsights';
    import RelatorioConfigPanel from '@/components/relatorios/relatorio-personalizado/RelatorioConfigPanel';
    import RelatorioVisualizacao from '@/components/relatorios/relatorio-personalizado/RelatorioVisualizacao';
    import RentabilidadeKPIs from '@/components/relatorios/rentabilidade-produto/RentabilidadeKPIs';
    import RentabilidadeTable from '@/components/relatorios/rentabilidade-produto/RentabilidadeTable';
    import RegiaoKPIs from '@/components/relatorios/vendas-por-regiao/RegiaoKPIs';
    import RegiaoDetalheCard from '@/components/relatorios/vendas-por-regiao/RegiaoDetalheCard';
    import AgendarRelatorioDialog from '@/components/relatorios/AgendarRelatorioDialog';
    import { COLORS } from '@/components/relatorios/relatoriosConfig';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [cfg, setCfg] = useState({
        entidade: 'Pedido', tipo_visualizacao: 'tabela', agrupamento: 'status',
        data_inicio: '2026-01-01', data_fim: '2026-12-31', campos: ['numero_pedido'],
      });
      return (
        <div className="p-4 space-y-6" data-colors={COLORS.length}>
          <RelatoriosIAInsights pedidos={[{ status: 'Faturado', valor_total: 10000 }]} contas={[]} empresaAtual={{ nome_fantasia: 'Zuccaro Matriz' }} />
          <RelatorioConfigPanel config={cfg} setConfig={setCfg} entidadeAtual={{ campos: ['numero_pedido', 'status'] }} entidadesDisponiveis={[{ value: 'Pedido', label: 'Pedidos' }]} onGerar={() => {}} />
          <RelatorioVisualizacao tipo="tabela" dados={[{ id: '1', numero_pedido: 'PED-01' }]} dadosGrafico={[]} camposExibir={['numero_pedido']} isLoading={false} />
          <RentabilidadeKPIs dados={[{ id: '1' }]} totalReceita={5000} totalMargem={1500} margemMediaPonderada={30} produtosMargemNegativa={[]} />
          <RentabilidadeTable top20={[{ codigo: 'SKU1', descricao: 'Vergalhão 10mm', classificacao_abc: 'A', quantidade_vendida: 100, unidade: 'KG', receita_total: 5000, custo_total: 3500, margem_valor: 1500, margem_percentual: 30, preco_medio_venda: 50, giro_estoque: 2.5 }]} />
          <RegiaoKPIs totais={{ totalClientes: 12, totalPedidos: 30, totalVendas: 45000 }} />
          <RegiaoDetalheCard regiao={{ nome: 'Grande São Paulo', tipo: 'Metropolitana', totalClientes: 12, quantidadePedidos: 30, valorTotal: 45000, ticketMedio: 1500, metaMensal: 40000, percentualMeta: 112.5 }} corFallback="#3b82f6" />
          <AgendarRelatorioDialog open={false} onOpenChange={() => {}} selectedReport={{ titulo: 'Vendas' }} onSubmit={() => {}} />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err }; }
      render() {
        if (this.state.err) return <pre id="err">{String(this.state.err?.stack || this.state.err)}</pre>;
        return this.props.children;
      }
    }

    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <App />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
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
  try {
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Insights IA/);
    assert.match(stdout, /PED-01/);
    assert.match(stdout, /Vergalhão 10mm/);
    assert.match(stdout, /Grande São Paulo/);
    assert.match(stdout, /data-colors="8"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
