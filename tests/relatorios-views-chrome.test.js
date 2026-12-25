import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { build } from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');
const CHROME_BIN = '/usr/bin/google-chrome';

test('relatorios views, configs e hooks renderizam no Chrome real', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'relatorios-views-chrome-'));
  const entryFile = path.join(tmpDir, 'entry.jsx');
  const bundleFile = path.join(tmpDir, 'bundle.js');

  await fs.writeFile(
    entryFile,
    `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { relatoriosEstrategicos, buildRelatoriosPredefinidos } from '@/components/relatorios/relatoriosConfig';
    import RelatoriosIAInsights from '@/components/relatorios/RelatoriosIAInsights';
    import AgendarRelatorioDialog from '@/components/relatorios/AgendarRelatorioDialog';
    import useRelatoriosData from '@/components/relatorios/hooks/useRelatoriosData';
    import useInadimplencia from '@/components/relatorios/inadimplencia/useInadimplencia';
    import RelatorioConfigPanel from '@/components/relatorios/relatorio-personalizado/RelatorioConfigPanel';
    import RelatorioVisualizacao from '@/components/relatorios/relatorio-personalizado/RelatorioVisualizacao';
    import useRentabilidadeCliente from '@/components/relatorios/rentabilidade-cliente/useRentabilidadeCliente';
    import RentabilidadeCharts from '@/components/relatorios/rentabilidade-produto/RentabilidadeCharts';
    import RentabilidadeKPIs from '@/components/relatorios/rentabilidade-produto/RentabilidadeKPIs';
    import RentabilidadeTable from '@/components/relatorios/rentabilidade-produto/RentabilidadeTable';
    import { useRentabilidadeProduto, useCurvaABC } from '@/components/relatorios/rentabilidade-produto/useRentabilidadeProduto';
    import RegiaoDetalheCard from '@/components/relatorios/vendas-por-regiao/RegiaoDetalheCard';
    import RegiaoKPIs from '@/components/relatorios/vendas-por-regiao/RegiaoKPIs';
    import { useVendasPorRegiao } from '@/components/relatorios/vendas-por-regiao/useVendasPorRegiao';

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    function Harness() {
      const [openDialog, setOpenDialog] = useState(false);
      const [config, setConfig] = useState({
        entidade: 'Pedido',
        tipo_visualizacao: 'tabela',
        agrupamento: 'status',
        data_inicio: '2026-01-01',
        data_fim: '2026-12-31',
        campos: ['numero_pedido', 'valor_total'],
      });
      const relHook = useRelatoriosData({ data_inicio: '2026-01-01', data_fim: '2026-12-31' }, setOpenDialog);
      const inad = useInadimplencia([], [], 'emp-1');
      const rentCli = useRentabilidadeCliente({ empresaId: 'emp-1', periodo: 12 });
      const pedidosMock = [{
        id: 'p1',
        numero_pedido: 'PED-100',
        status: 'Faturado',
        data_pedido: '2026-12-20',
        valor_total: 12000,
        cliente_id: 'c1',
        itens_revenda: [{ produto_id: 'pr1', codigo_sku: 'VER-10', descricao: 'Vergalhão 10mm', unidade: 'UN', quantidade: 100, valor_item: 12000, custo_unitario: 80 }],
      }];
      const produtosMock = [{ id: 'pr1', codigo: 'VER-10', descricao: 'Vergalhão 10mm', classificacao_abc: 'A', estoque_atual: 50 }];
      const rentProd = useRentabilidadeProduto(produtosMock, pedidosMock, 12, 'margem_valor');
      const curvaABC = useCurvaABC(rentProd);
      const regioes = useVendasPorRegiao([{ id: 'reg1', nome_regiao: 'Grande SP', tipo_regiao: 'Metropolitana', comercial: { meta_vendas_mensal: 20000 } }], pedidosMock, [{ id: 'c1', regiao_atendimento_id: 'reg1' }], '30', 'todos');
      const predef = buildRelatoriosPredefinidos(relHook.relatorioVendasPorCliente);

      return (
        <div id="relatorios-root" data-estrat={String(relatoriosEstrategicos.length)} data-predef={String(predef.length)} data-inad={String(inad.totais.totalVencido)} data-rcli={String(rentCli.totalFaturamento)}>
          <RelatoriosIAInsights pedidos={pedidosMock} contas={[]} empresaAtual={{ nome_fantasia: 'Zuccaro' }} />
          <AgendarRelatorioDialog open={openDialog} onOpenChange={setOpenDialog} selectedReport={{ titulo: 'DRE' }} onSubmit={() => {}} />
          <RelatorioConfigPanel
            config={config}
            setConfig={setConfig}
            entidadeAtual={{ campos: ['numero_pedido', 'valor_total'] }}
            entidadesDisponiveis={[{ value: 'Pedido', label: 'Pedidos' }]}
            onGerar={() => {}}
          />
          <RelatorioVisualizacao
            tipo="tabela"
            dados={pedidosMock}
            dadosGrafico={[]}
            camposExibir={['numero_pedido', 'valor_total']}
            isLoading={false}
          />
          <RentabilidadeKPIs dados={rentProd} totalReceita={12000} totalMargem={4000} margemMediaPonderada={33.3} produtosMargemNegativa={[]} />
          <RentabilidadeCharts top20={rentProd} curvaABCData={curvaABC} />
          <RentabilidadeTable top20={rentProd} />
          <RegiaoKPIs totais={regioes.totaisGerais} />
          {regioes.dadosPorRegiao.map((r) => <RegiaoDetalheCard key={r.id} regiao={r} />)}
        </div>
      );
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
    `,
    'utf8'
  );

  await build({
    entryPoints: [entryFile],
    bundle: true,
    outfile: bundleFile,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });

  const bundleCode = await fs.readFile(bundleFile, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundleCode);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      CHROME_BIN,
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 10 * 1024 * 1024, timeout: 25000 }
    );
    assert.doesNotMatch(dom, /data-error="true"/);
    assert.match(dom, /Insights IA/);
    assert.match(dom, /Gerar Relatório/);
    assert.match(dom, /PED-100/);
    assert.match(dom, /Vergalhão 10mm/);
    assert.match(dom, /Grande SP/);
    assert.match(dom, /data-estrat="8"/);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
