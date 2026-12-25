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
  const tmpDir = await fs.mkdtemp('/tmp/agenda-views-chrome-');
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

test('agenda views e dialog renderizam e respeitam RBAC fail-closed no Chrome', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AgendaToolbar from '@/components/agenda/AgendaToolbar';
    import AgendaCalendarioView from '@/components/agenda/AgendaCalendarioView';
    import AgendaListaView from '@/components/agenda/AgendaListaView';
    import AgendaFormDialog from '@/components/agenda/AgendaFormDialog';

    const eventos = [
      {
        id: 'ev-1',
        titulo: 'Visita Técnica Obra Centro',
        data_inicio: '2026-12-25T13:00:00Z',
        data_fim: '2026-12-25T14:00:00Z',
        hora_inicio: '10:00',
        hora_fim: '11:00',
        status: 'Confirmado',
        local: 'Obra Centro',
      },
    ];

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={qc}>
        <UserProvider>
          <div>
            <AgendaToolbar
              visualizacao="calendario"
              usuarios={[{ id: 'u1', full_name: 'Carlos Mendes' }]}
              eventoSelecionado={eventos[0]}
              podeCriar={true}
              podeExcluir={true}
            />
            <AgendaCalendarioView
              dataAtual={new Date('2026-12-25T12:00:00Z')}
              eventos={eventos}
            />
            <AgendaListaView eventos={eventos} />
            <AgendaFormDialog
              open={true}
              evento={eventos[0]}
              clientes={[{ id: 'c1', nome_fantasia: 'Construtora Alfa' }]}
              podeEditar={true}
            />
            <div data-testid="readonly">
              <AgendaToolbar podeCriar={false} podeExcluir={false} />
            </div>
          </div>
        </UserProvider>
      </QueryClientProvider>
    );
  `);

  assert.match(dom, /Visita Técnica Obra Centro/);
  assert.match(dom, /1 Eventos/);
  assert.match(dom, /Editar Evento/);
  assert.match(dom, /Construtora Alfa/);
  assert.match(dom, /data-testid="readonly".*disabled=""/s);
});
