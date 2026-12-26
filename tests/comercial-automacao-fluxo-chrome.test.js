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

test('AutomacaoFluxo subcomponentes respeitam RBAC fail-closed, progresso 100% e logs SP em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import FluxoActions from '@/components/comercial/automacao-fluxo/FluxoActions';
    import FluxoEtapas from '@/components/comercial/automacao-fluxo/FluxoEtapas';
    import FluxoLogs from '@/components/comercial/automacao-fluxo/FluxoLogs';

    function App() {
      const [clicks, setClicks] = useState(0);
      return (
        <div>
          <div data-testid="cenario-negado">
            <FluxoActions
              executando={false}
              progresso={0}
              permitido={false}
              onExecutar={() => setClicks((c) => c + 1)}
            />
          </div>
          <div data-testid="cenario-concluido">
            <FluxoActions
              executando={false}
              progresso={100}
              permitido={true}
              onExecutar={() => setClicks((c) => c + 1)}
            />
            <FluxoEtapas
              executando={false}
              etapaConcluida={{ estoque: true, financeiro: true, logistica: false, status: false }}
            />
            <FluxoLogs
              logs={[
                { mensagem: 'Estoque baixado', tipo: 'success', timestamp: '2026-12-24T02:30:00Z' },
                { mensagem: 'Timestamp invalido', tipo: 'error', timestamp: 'invalido' },
              ]}
            />
          </div>
          <span data-testid="clicks">{clicks}</span>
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

    const negado = dom.match(/data-testid="cenario-negado">([\s\S]*?)data-testid="cenario-concluido"/)?.[1] || '';
    assert.match(negado, /data-testid="fluxo-alerta-negado"/);
    assert.match(negado, /data-testid="btn-executar-fluxo"[^>]*\sdisabled(?:=""|>)/);

    const concluido = dom.match(/data-testid="cenario-concluido">([\s\S]*?)data-testid="clicks"/)?.[1] || '';
    assert.match(concluido, /data-testid="fluxo-alerta-concluido"/);
    assert.match(concluido, /data-testid="btn-executar-fluxo"[^>]*\sdisabled(?:=""|>)/);
    assert.match(concluido, /Estoque baixado/);
    assert.match(concluido, /23:30:00/);
    assert.match(concluido, /Horário indisponível/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
