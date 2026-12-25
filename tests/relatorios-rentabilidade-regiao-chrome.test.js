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

test('relatorios rentabilidade-produto e vendas-por-regiao renderizam BRL e calculam ABC/regioes em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import RentabilidadeKPIs from '@/components/relatorios/rentabilidade-produto/RentabilidadeKPIs';
    import RentabilidadeTable from '@/components/relatorios/rentabilidade-produto/RentabilidadeTable';
    import RentabilidadeCharts from '@/components/relatorios/rentabilidade-produto/RentabilidadeCharts';
    import { useRentabilidadeProduto, useCurvaABC } from '@/components/relatorios/rentabilidade-produto/useRentabilidadeProduto';
    import RegiaoKPIs from '@/components/relatorios/vendas-por-regiao/RegiaoKPIs';
    import RegiaoDetalheCard from '@/components/relatorios/vendas-por-regiao/RegiaoDetalheCard';
    import { useVendasPorRegiao } from '@/components/relatorios/vendas-por-regiao/useVendasPorRegiao';

    function App() {
      const hojeISO = new Date().toISOString();
      const produtos = [
        { id: 'pr1', codigo: 'CA50', descricao: 'Vergalhao 10mm', unidade_medida: 'BR', classificacao_abc: 'A', estoque_atual: 50 },
        { id: 'pr2', codigo: 'CA60', descricao: 'Tela Q196', unidade_medida: 'PC', classificacao_abc: 'B', estoque_atual: 20 },
        { id: 'pr3', codigo: 'AR18', descricao: 'Arame Recozido', unidade_medida: 'KG', classificacao_abc: 'C', estoque_atual: 100 },
      ];
      const pedidos = [
        {
          id: 'p1',
          cliente_id: 'c1',
          data_pedido: hojeISO,
          status: 'Faturado',
          valor_total: 2000,
          itens_revenda: [
            { produto_id: 'pr1', quantidade: 10, valor_item: 8000, custo_unitario: 400 },
            { produto_id: 'pr2', quantidade: 5, valor_item: 1500, custo_unitario: 150 },
            { produto_id: 'pr3', quantidade: 10, valor_item: 500, custo_unitario: 20 },
          ],
        },
      ];
      const dadosProd = useRentabilidadeProduto(produtos, pedidos, 12, 'margem_valor');
      const curvaABC = useCurvaABC(dadosProd);

      const regioes = [{ id: 'r1', nome_regiao: 'Grande SP', tipo_regiao: 'Metropolitana', comercial: { meta_vendas_mensal: 4000 } }];
      const clientes = [{ id: 'c1', regiao_atendimento_id: 'r1' }];
      const { dadosPorRegiao, totaisGerais } = useVendasPorRegiao(regioes, pedidos, clientes, '30', 'todos');

      return (
        <div>
          <span data-testid="calc-meta">
            {JSON.stringify({
              prodCount: dadosProd.length,
              curvaClass: curvaABC[0]?.classe,
              regiaoValor: dadosPorRegiao[0]?.valorTotal,
            })}
          </span>
          <RentabilidadeKPIs dados={dadosProd} totalReceita={2000} totalMargem={800} margemMediaPonderada={40} produtosMargemNegativa={[]} />
          <RentabilidadeTable top20={dadosProd} />
          <RentabilidadeCharts top20={dadosProd} curvaABCData={curvaABC} />
          <RegiaoKPIs totais={totaisGerais} />
          {dadosPorRegiao[0] && <RegiaoDetalheCard regiao={dadosPorRegiao[0]} />}
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(<App />);
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    const meta = JSON.parse(dom.match(/data-testid="calc-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.prodCount, 3);
    assert.equal(meta.curvaClass, 'A');
    assert.equal(meta.regiaoValor, 2000);

    assert.match(dom, /Vergalhao 10mm/);
    assert.match(dom, /Grande SP/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*2\.000,00/);
    assert.match(dom, /50\.0% da meta/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
