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

test('cadastros/canais-origem renderiza KPIs, tabela, charts e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import CanaisKPIs from '@/components/cadastros/canais-origem/CanaisKPIs';
    import CanaisPerformanceTable from '@/components/cadastros/canais-origem/CanaisPerformanceTable';
    import CanaisCharts from '@/components/cadastros/canais-origem/CanaisCharts';
    import useDashboardCanais from '@/components/cadastros/canais-origem/useDashboardCanais';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function HookProbe() {
      const hook = useDashboardCanais();
      return (
        <span data-testid="canais-meta">
          {JSON.stringify({ hasCores: Boolean(hook.CORES?.blue), hasMetricas: typeof hook.metricas === 'object' })}
        </span>
      );
    }

    function App() {
      const metricas = {
        ERP: {
          nome: 'ERP Balcao',
          canal: 'ERP',
          tipo: 'Manual',
          cor: 'blue',
          ativo: true,
          totalPedidos: 10,
          valorTotal: 15000,
          pedidosAprovados: 8,
          taxaConversao: 80,
          ticketMedio: 1500,
        },
      };
      const CORES = { blue: '#3b82f6' };

      return (
        <div>
          <HookProbe />
          <CanaisKPIs canaisAtivos={[metricas.ERP]} totalGeralPedidos={10} totalGeralValor={15000} />
          <div id="sem-perm">
            <CanaisPerformanceTable metricas={metricas} totalGeralPedidos={10} CORES={CORES} podeExportar={false} />
          </div>
          <div id="com-perm">
            <CanaisPerformanceTable metricas={metricas} totalGeralPedidos={10} CORES={CORES} podeExportar={true} />
          </div>
          <CanaisCharts
            dadosBarras={[metricas.ERP]}
            dadosPizza={[{ name: 'ERP', value: 10 }]}
            metricas={metricas}
            CORES={CORES}
            insights={[{ tipo: 'success', texto: 'Canal ERP líder' }]}
          />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <App />
        </UserProvider>
      </QueryClientProvider>
    );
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

    const meta = JSON.parse(dom.match(/data-testid="canais-meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.hasCores, true);
    assert.equal(meta.hasMetricas, true);

    assert.match(dom, /ERP Balcao/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*15\.000,00/);
    assert.match(dom, /Canal ERP líder/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, semPerm, comPerm] = dom.split(/<div id="(?:sem-perm|com-perm)">/);
    assert.match(semPerm.match(/<button[^>]*btn-exportar-canais-disabled[^>]*>/)[0], dis);
    assert.doesNotMatch(comPerm, /btn-exportar-canais-disabled/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
