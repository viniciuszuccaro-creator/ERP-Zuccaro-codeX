import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

async function renderInChrome(entrySource) {
  const tmpDir = await fs.mkdtemp('/tmp/cliente-timeline-ia-portal-chrome-');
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
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { maxBuffer: 10 * 1024 * 1024 }
    );
    return stdout;
  } finally {
    server.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

test('cliente timeline, IAContextualModulo e HeaderPortalCompacto renderizam no Chrome real', async () => {
  const dom = await renderInChrome(`
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import TimelineFilters from '@/components/cliente/timeline-cliente/TimelineFilters';
    import TimelineEventCard from '@/components/cliente/timeline-cliente/TimelineEventCard';
    import { useTimelineCliente } from '@/components/cliente/timeline-cliente/useTimelineCliente';
    import IAContextualModulo from '@/components/ia/IAContextualModulo';
    import HeaderPortalCompacto from '@/components/portal/portal-launchpad/HeaderPortalCompacto';

    function Harness() {
      const tl = useTimelineCliente({ clienteId: 'cli-1' });
      return (
        <div>
          <HeaderPortalCompacto clienteNome="Construtora Alpha" />
          <IAContextualModulo modulo="Comercial" />
          <TimelineFilters
            busca={tl.busca}
            setBusca={tl.setBusca}
            filtroModulo={tl.filtroModulo}
            setFiltroModulo={tl.setFiltroModulo}
            filtroTipo={tl.filtroTipo}
            setFiltroTipo={tl.setFiltroTipo}
          />
          <TimelineEventCard
            isLast={true}
            evento={{
              id: 'ev-1',
              titulo_evento: 'Pedido Aprovado',
              modulo_origem: 'Comercial',
              tipo_evento: 'Aprovacao',
              referencia_tipo: 'Pedido',
              referencia_numero: 'PED-777',
              data_evento: '2026-12-25T15:00:00Z',
              valor_relacionado: 4500.5,
              usuario_responsavel: 'Vendedor Silva',
            }}
          />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre data-error="true">{String(this.state.error.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={qc}>
          <UserProvider>
            <Harness />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  `);

  assert.doesNotMatch(dom, /data-error="true"/);
  assert.match(dom, /Portal do Cliente/);
  assert.match(dom, /Bem-vindo, Construtora Alpha/);
  assert.match(dom, /Sugestões IA — Comercial/);
  assert.match(dom, /Pedido Aprovado/);
  assert.match(dom, /4\.500,50/);
});
