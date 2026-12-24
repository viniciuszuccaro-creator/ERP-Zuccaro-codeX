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

test('PedidosEntregaKPIs e PedidosEntregaFiltros validam contadores e filtros em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import PedidosEntregaKPIs from '@/components/comercial/pedidos-entrega/PedidosEntregaKPIs';
    import PedidosEntregaFiltros from '@/components/comercial/pedidos-entrega/PedidosEntregaFiltros';

    const PEDIDOS = [
      { id: 'p1', numero_pedido: 'PED-1', cliente_nome: 'Alpha', status: 'Em Expedição', regiao: 'Sul' },
      { id: 'p2', numero_pedido: 'PED-2', cliente_nome: 'Beta', status: 'Em Trânsito', regiao: 'Norte' },
      { id: 'p3', numero_pedido: 'PED-3', cliente_nome: 'Gama', status: 'Em Trânsito', regiao: 'Sul' },
    ];
    const POR_REGIAO = { Sul: [PEDIDOS[0], PEDIDOS[2]], Norte: [PEDIDOS[1]] };

    function App() {
      const [busca, setBusca] = useState('');
      const [regiao, setRegiao] = useState('todas');
      const [status, setStatus] = useState('todos');

      useEffect(() => {
        const t = setTimeout(() => {
          const sel = document.querySelector('[data-testid="entrega-status-select"]');
          if (sel) {
            sel.value = 'Em Trânsito';
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          }
          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 40);
        }, 50);
        return () => clearTimeout(t);
      }, []);

      const filtrados = PEDIDOS.filter((p) => {
        const mStatus = status === 'todos' || p.status === status;
        const mRegiao = regiao === 'todas' || p.regiao === regiao;
        return mStatus && mRegiao;
      });

      return (
        <div>
          <PedidosEntregaKPIs pedidosParaEntrega={PEDIDOS} pedidosPorRegiao={POR_REGIAO} />
          <PedidosEntregaFiltros
            busca={busca}
            setBusca={setBusca}
            regiaoFiltro={regiao}
            setRegiaoFiltro={setRegiao}
            statusFiltro={status}
            setStatusFiltro={setStatus}
            pedidosPorRegiao={POR_REGIAO}
          />
          <span data-testid="filtrados-count">{filtrados.length}</span>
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

    assert.match(dom, /data-harness-ready="true"/);
    assert.match(dom, /data-testid="kpi-total-entrega">3</);
    assert.match(dom, /data-testid="kpi-em-expedicao">1</);
    assert.match(dom, /data-testid="kpi-em-transito">2</);
    assert.match(dom, /data-testid="kpi-regioes">2</);
    assert.match(dom, /data-testid="filtrados-count">2</);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
