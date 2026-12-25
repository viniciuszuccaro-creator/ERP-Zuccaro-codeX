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
  const tmpDir = await fs.mkdtemp('/tmp/admin-fases-chrome-');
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

test('administracao-sistema/seguranca-governanca Fase1..5StatusCard renderizam com RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import Fase1StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase1StatusCard';
    import Fase2StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase2StatusCard';
    import Fase3StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase3StatusCard';
    import Fase4StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase4StatusCard';
    import Fase5StatusCard from '@/components/administracao-sistema/seguranca-governanca/Fase5StatusCard';

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <div>
            <Fase1StatusCard
              autoRun={false}
              podeExecutar={true}
              initialScore={100}
              initialItems={[{ id: 'entity_guard_rls', ok: true, detail: 'RLS ativo' }]}
            />
            <Fase2StatusCard
              autoRun={false}
              podeExecutar={true}
              initialScore={90}
              initialItems={[{ id: 'isolamento_group_empresa_id', ok: true }]}
            />
            <Fase3StatusCard
              autoRun={false}
              podeExecutar={true}
              initialScore={100}
              initialItems={[{ id: 'module_event_bus', ok: true }]}
            />
            <Fase4StatusCard
              autoRun={false}
              podeExecutar={true}
              initialScore={100}
              initialItems={[{ id: 'chatbot_crm_linked', ok: true }]}
            />
            <Fase5StatusCard
              autoRun={false}
              podeExecutar={true}
              initialScore={100}
              initialItems={[{ id: 'rate_limiting', ok: true }]}
            />
            <div data-testid="readonly">
              <Fase1StatusCard autoRun={false} podeExecutar={false} />
            </div>
          </div>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /Fase 1 — Segurança &amp; RBAC/);
  assert.match(dom, /Fase 2 — Multi-empresa \(Estrutural\)/);
  assert.match(dom, /Fase 3 — Orquestração de Módulos/);
  assert.match(dom, /Fase 4 — Omnicanal Integrado/);
  assert.match(dom, /Fase 5 — Marketplace &amp; Integrações/);
  assert.match(dom, /EntityGuard — RLS Multiempresa/);
  assert.match(dom, /Sem permissão para executar verificação de segurança/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
