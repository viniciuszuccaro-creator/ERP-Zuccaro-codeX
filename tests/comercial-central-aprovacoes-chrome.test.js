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

test('CentralAprovacoes subcomponentes validam contadores, RBAC fail-closed e formatacao SP em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import AprovacoesKPIs from '@/components/comercial/central-aprovacoes/AprovacoesKPIs';
    import AprovacoesTable from '@/components/comercial/central-aprovacoes/AprovacoesTable';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const PENDENTES = [
      {
        id: 'ped-1',
        numero_pedido: 'PED-101',
        cliente_nome: 'Construtora Alpha',
        valor_total: 2500.5,
        desconto_solicitado_percentual: 12,
        margem_aplicada_vendedor: 8.5,
        vendedor: 'Carlos',
        created_date: '2026-12-24T02:30:00Z',
      },
    ];

    const HISTORICO = [
      {
        id: 'ped-2',
        numero_pedido: 'PED-100',
        cliente_nome: 'Obra Beta',
        desconto_aprovado_percentual: 5,
        status_aprovacao: 'aprovado',
        usuario_aprovador_id: 'usr-gerente',
        data_aprovacao: '2026-12-24T02:30:00Z',
      },
    ];

    function App() {
      const [opened, setOpened] = useState(0);
      window.__currentOpenWindow = () => setOpened((c) => c + 1);

      return (
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <WindowProvider>
              <div data-testid="kpis-invalidos">
                <AprovacoesKPIs pendentes={-3} aprovados="1.5" negados={4} />
              </div>
              <div data-testid="tabela-negada">
                <AprovacoesTable
                  pendentes={PENDENTES}
                  historico={[]}
                  permitido={false}
                />
              </div>
              <div data-testid="tabela-permitida">
                <AprovacoesTable
                  pendentes={PENDENTES}
                  historico={HISTORICO}
                  permitido={true}
                />
              </div>
              <span data-testid="opened-count">{opened}</span>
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

    const kpiBox = dom.match(/data-testid="kpis-invalidos">([\s\S]*?)data-testid="tabela-negada"/)?.[1] || '';
    assert.match(kpiBox, /data-testid="kpi-pendentes">0</);
    assert.match(kpiBox, /data-testid="kpi-aprovados">0</);
    assert.match(kpiBox, /data-testid="kpi-negados">4</);

    const negadaBox = dom.match(/data-testid="tabela-negada">([\s\S]*?)data-testid="tabela-permitida"/)?.[1] || '';
    assert.match(negadaBox, /data-testid="btn-analisar-ped-1"[^>]*\sdisabled(?:=""|>)/);
    assert.match(negadaBox, /data-testid="btn-aprovar-fechar-ped-1"[^>]*\sdisabled(?:=""|>)/);

    const permitidaBox = dom.match(/data-testid="tabela-permitida">([\s\S]*?)data-testid="opened-count"/)?.[1] || '';
    assert.match(permitidaBox, /R\$(?:&nbsp;|\s)*2\.500,50/);
    assert.match(permitidaBox, /23\/12\/2026/);
    assert.match(permitidaBox, /23\/12\/2026.*23:30/);
    assert.doesNotMatch(permitidaBox, /data-testid="btn-analisar-ped-1"[^>]*\sdisabled(?:=""|>)/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
