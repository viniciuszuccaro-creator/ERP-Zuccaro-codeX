import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/security-metrics-chrome-');
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outPath = path.join(tmpDir, 'bundle.js');
  await fs.writeFile(entryPath, entrySource, 'utf8');

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outPath,
    format: 'iife',
    loader: { '.js': 'jsx', '.jsx': 'jsx' },
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': '{}',
    },
  });

  const bundle = await fs.readFile(outPath, 'utf8');
  const html = '<!doctype html><html><head><meta charset="utf-8"/></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>';

  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(bundle);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--disable-gpu',
      '--no-sandbox',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('administracao-sistema/seguranca-governanca/SecurityMetricsPanel renderiza KPIs, alertas e RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import SecurityMetricsPanel from '@/components/administracao-sistema/seguranca-governanca/SecurityMetricsPanel';

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <div>
            <SecurityMetricsPanel
              autoLoad={false}
              podeVisualizar={true}
              initialMetrics={{
                bloqueios15: 2,
                rlsBlocks: 0,
                adminOnlyBlocks: 1,
                piiOps: 5,
                offHour: 0,
                sodConflitos: 1,
                analisados: 140,
              }}
              initialAlerts={[
                { tipo: 'Tentativa Admin-Only', severidade: 'Alta', detalhes: 'Escrita bloqueada em PerfilAcesso' },
              ]}
              initialSodPerfis={[
                { id: 'perf-1', nome_perfil: 'Financeiro', conflitos_sod_detectados: [{ regra: 'SOD-01', severidade: 'Alta', descricao: 'Cria e aprova pagamento' }] },
              ]}
            />
            <div data-testid="readonly">
              <SecurityMetricsPanel autoLoad={false} podeVisualizar={false} />
            </div>
          </div>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /Segurança em Tempo Real/);
  assert.match(dom, /140/);
  assert.match(dom, /Tentativa Admin-Only/);
  assert.match(dom, /Escrita bloqueada em PerfilAcesso/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
