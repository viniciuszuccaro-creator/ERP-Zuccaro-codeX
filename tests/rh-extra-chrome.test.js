import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('FeriasTab, RHIAPanel, BiometriaValidation e PontosHojeList renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rh-extra-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import FeriasTab from '@/components/rh/FeriasTab';
    import RHIAPanel from '@/components/rh/RHIAPanel';
    import BiometriaValidation from '@/components/rh/ponto-eletronico/BiometriaValidation';
    import PontosHojeList from '@/components/rh/ponto-eletronico/PontosHojeList';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      return (
        <div className="p-4 space-y-6">
          <FeriasTab />
          <RHIAPanel
            colaboradores={[{ status: 'Ativo' }]}
            pontos={[{ data: new Date().toISOString() }]}
            ferias={[{ status: 'Solicitada' }]}
          />
          <BiometriaValidation
            videoRef={{ current: null }}
            cameraAtiva={false}
            registroPonto={{ localizacao_gps: { latitude: 0, longitude: 0 }, foto_facial_url: '', biometria_validada: false }}
            onAtivarCamera={() => {}}
            onCapturarFoto={() => {}}
            onSimularBiometria={() => {}}
            onCapturarLocalizacao={() => {}}
            setCameraAtiva={() => {}}
          />
          <PontosHojeList pontosHoje={[{ tipo: 'entrada', colaborador_nome: 'João Silva', data_hora: new Date().toISOString(), requer_aprovacao: false }]} />
        </div>
      );
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { err: null }; }
      static getDerivedStateFromError(err) { return { err }; }
      render() {
        if (this.state.err) return <pre id="err">{String(this.state.err?.stack || this.state.err)}</pre>;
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

  const html = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: "Solicitações de Férias",
    tmpDir,
  });
  assert.match(html, /Solicitações de Férias/);
  assert.match(html, /IA Recursos Humanos/);
  assert.match(html, /Validação Biométrica/);
  assert.match(html, /Registros de Hoje/);
  assert.match(html, /João Silva/);
});
