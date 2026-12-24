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

test('ComissoesTab subcomponentes calculam metricas por escopo e renderizam KPIs/tabela em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import ComissoesKPIs from '@/components/comercial/comissoes-tab/ComissoesKPIs';
    import ComissoesTable from '@/components/comercial/comissoes-tab/ComissoesTable';
    import { calcularMetricasComissoes } from '@/components/comercial/comissoes-tab/useComissoesTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const COMISSOES = [
      {
        id: 'com-1',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        vendedor: 'Ana',
        numero_pedido: 'PED-10',
        data_venda: '2026-12-23',
        valor_venda: 5000,
        percentual_comissao: 5,
        valor_comissao: 250.5,
        status: 'Pendente',
      },
      {
        id: 'com-2',
        empresa_id: 'emp-A',
        group_id: 'grp-1',
        vendedor: 'Bruno',
        numero_pedido: 'PED-11',
        data_venda: '2026-12-22',
        valor_venda: 2005,
        percentual_comissao: 5,
        valor_comissao: 100.25,
        status: 'Paga',
      },
      {
        id: 'com-cross',
        empresa_id: 'emp-B',
        group_id: 'grp-1',
        vendedor: 'Outro',
        numero_pedido: 'PED-99',
        data_venda: '2026-12-22',
        valor_venda: 99999,
        percentual_comissao: 10,
        valor_comissao: 9999.9,
        status: 'Pendente',
      },
    ];

    const metricas = calcularMetricasComissoes(COMISSOES, {
      empresaId: 'emp-A',
      groupId: 'grp-1',
    });

    function App() {
      return (
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <WindowProvider>
                <span data-testid="metricas-json">{JSON.stringify(metricas)}</span>
                <ComissoesKPIs
                  pendentes={metricas.comissoesPendentes}
                  aprovadas={metricas.comissoesAprovadas}
                  totalPendente={metricas.totalPendente}
                  totalPago={metricas.totalPago}
                />
                <ComissoesTable
                  comissoes={metricas.listaEscopo}
                  empresas={[{ id: 'emp-A', nome_fantasia: 'Zuccaro SP' }]}
                  pedidos={[]}
                />
              </WindowProvider>
            </TooltipProvider>
          </UserProvider>
        </QueryClientProvider>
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

    const metricas = JSON.parse(dom.match(/data-testid="metricas-json">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(metricas.comissoesPendentes, 1);
    assert.equal(metricas.totalPendente, 250.5);
    assert.equal(metricas.totalPago, 100.25);

    assert.match(dom, /data-testid="kpi-comissoes-pendentes">1</);
    assert.match(dom, /R\$(?:&nbsp;|\s)*250,50/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*100,25/);
    assert.match(dom, /data-testid="comissao-row-com-1"/);
    assert.doesNotMatch(dom, /data-testid="comissao-row-com-cross"/);
    assert.match(dom, /23\/12\/2026/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
