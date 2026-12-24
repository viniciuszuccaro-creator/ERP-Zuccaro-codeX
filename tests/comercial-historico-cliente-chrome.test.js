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

test('HistoricoCliente calcula metricas apenas no escopo ativo e renderiza HistoricoListaCard em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { ShoppingBag } from 'lucide-react';
    import HistoricoListaCard from '@/components/comercial/historico-cliente/HistoricoListaCard';
    import { calcularMetricasHistorico } from '@/components/comercial/historico-cliente/useHistoricoCliente';

    const pedidos = [
      {
        id: 'ped-1',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        status: 'Entregue',
        valor_total: 1000.25,
        data_pedido: '2026-12-20',
        itens_revenda: [{ produto_id: 'p1', descricao: 'Vergalhao 10mm', quantidade: 10, valor_item: 1000.25 }],
      },
      {
        id: 'ped-cross',
        empresa_id: 'emp-B',
        group_id: 'grp-1',
        status: 'Entregue',
        valor_total: 99999,
        data_pedido: '2026-12-21',
        itens_revenda: [{ produto_id: 'p2', descricao: 'Outro Escopo', quantidade: 50, valor_item: 99999 }],
      },
    ];

    const contas = [
      { id: 'c1', empresa_id: 'emp-A', group_id: 'grp-1', status: 'Recebido' },
      { id: 'c2', empresa_id: 'emp-A', group_id: 'grp-1', status: 'Atrasado' },
      { id: 'c-cross', empresa_id: 'emp-B', group_id: 'grp-1', status: 'Atrasado' },
    ];

    const metricas = calcularMetricasHistorico({
      pedidos,
      contas,
      empresaId: 'emp-A',
      groupId: 'grp-1',
    });

    function App() {
      return (
        <div>
          <span data-testid="metricas-json">{JSON.stringify(metricas)}</span>
          <div data-testid="card-pedidos">
            <HistoricoListaCard
              icon={ShoppingBag}
              title="Pedidos Anteriores"
              items={metricas.pedidosEscopo}
              bgColor="bg-blue-50"
              badgeColors={{ Entregue: 'bg-green-600 text-white' }}
              getPrimaryText={(p) => p.id}
              getSecondaryText={(p) => 'R$ ' + p.valor_total.toFixed(2)}
              getBadgeValue={(p) => p.status}
              emptyMessage="Sem pedidos"
            />
          </div>
          <div data-testid="card-vazio">
            <HistoricoListaCard
              icon={ShoppingBag}
              title="Vazio"
              items={[]}
              emptyMessage="Nenhum pedido no escopo"
            />
          </div>
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<App />);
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

    const metricasRaw = dom.match(/data-testid="metricas-json">([^<]*)<\/span>/)?.[1];
    assert.ok(metricasRaw, 'metricas-json presente');
    const metricas = JSON.parse(metricasRaw);
    assert.equal(metricas.totalPedidos, 1);
    assert.equal(metricas.valorTotalHistorico, 1000.25);
    assert.equal(metricas.contasPagas, 1);
    assert.equal(metricas.contasAtrasadas, 1);
    assert.equal(metricas.produtosFrequentes.length, 1);
    assert.equal(metricas.produtosFrequentes[0].descricao, 'Vergalhao 10mm');

    const cardPedidos = dom.match(/data-testid="card-pedidos">([\s\S]*?)data-testid="card-vazio"/)?.[1] || '';
    assert.match(cardPedidos, /Pedidos Anteriores \(1\)/);
    assert.match(cardPedidos, /ped-1/);
    assert.doesNotMatch(cardPedidos, /ped-cross/);

    assert.match(dom, /Nenhum pedido no escopo/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
