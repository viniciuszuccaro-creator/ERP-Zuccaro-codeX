import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();

test('agenda components renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agenda-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import AgendaToolbar from '@/components/agenda/AgendaToolbar';
    import AgendaCalendarioView from '@/components/agenda/AgendaCalendarioView';
    import AgendaListaView from '@/components/agenda/AgendaListaView';
    import AgendaFormDialog from '@/components/agenda/AgendaFormDialog';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const eventosMock = [
      {
        id: 'ev1',
        titulo: 'Reunião Obra Alfa',
        data_inicio: new Date().toISOString(),
        data_fim: new Date().toISOString(),
        hora_inicio: '10:00',
        hora_fim: '11:00',
        status: 'Confirmado',
        local: 'Escritório Central',
        responsavel_id: 'u1',
      },
    ];

    function App() {
      const [vis, setVis] = useState('calendario');
      const [dataAtual, setDataAtual] = useState(new Date());
      const [filtroUsuario, setFiltroUsuario] = useState(null);
      return (
        <div className="p-4 space-y-4">
          <AgendaToolbar
            visualizacao={vis}
            setVisualizacao={setVis}
            filtroUsuario={filtroUsuario}
            setFiltroUsuario={setFiltroUsuario}
            usuarios={[{ id: 'u1', full_name: 'Carlos Silva' }]}
            onNovoEvento={() => {}}
            onDeleteEvento={() => {}}
            eventoSelecionado={eventosMock[0]}
          />
          <AgendaCalendarioView
            dataAtual={dataAtual}
            setDataAtual={setDataAtual}
            eventos={eventosMock}
            onEventoClick={() => {}}
            filtroUsuario={filtroUsuario}
          />
          <AgendaListaView
            eventos={eventosMock}
            filtroUsuario={filtroUsuario}
            onEventoClick={() => {}}
          />
          <AgendaFormDialog
            open={false}
            onOpenChange={() => {}}
            clientes={[{ id: 'c1', nome_fantasia: 'Construtora Alfa' }]}
            onSave={() => {}}
            isLoading={false}
          />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() {
        if (this.state.error) return <pre id="err">{String(this.state.error?.stack || this.state.error)}</pre>;
        return this.props.children;
      }
    }

    createRoot(document.getElementById('root')).render(
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <App />
          </UserProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  `);

  await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    outfile: outJs,
    format: 'esm',
    jsx: 'automatic',
    nodePaths: [path.join(ROOT, 'node_modules')],
    alias: { '@': path.join(ROOT, 'src') },
    loader: { '.png': 'dataurl' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true }),
    },
  });

  const jsCode = fs.readFileSync(outJs, 'utf8');
  const server = http.createServer((req, res) => {
    if (req.url === '/bundle.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(jsCode);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><div id="root"></div><script type="module" src="/bundle.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Reunião Obra Alfa/);
    assert.match(stdout, /1[\s\S]*?Eventos/);
    assert.match(stdout, /Novo Evento/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
