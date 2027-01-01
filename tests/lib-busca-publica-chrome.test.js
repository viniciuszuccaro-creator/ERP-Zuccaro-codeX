import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('lib/busca-publica renderiza e valida CPF em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lib-busca-pub-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { BotaoBuscaAutomatica } from '@/components/lib/busca-publica/BotaoBuscaAutomatica';
    import { buscarDadosCPF } from '@/components/lib/busca-publica/buscaCPF';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [cpfCheck, setCpfCheck] = useState('');
      useEffect(() => {
        buscarDadosCPF('52998224725').then((res) => setCpfCheck(res?.dados?.formatado || 'err'));
      }, []);

      return (
        <div className="p-4 space-y-4" data-cpf={cpfCheck}>
          <BotaoBuscaAutomatica tipo="cnpj" valor="12345678000199" onDadosEncontrados={() => {}} />
          <BotaoBuscaAutomatica tipo="cep" valor="01001000" onDadosEncontrados={() => {}} />
          <BotaoBuscaAutomatica tipo="cpf" valor="52998224725" onDadosEncontrados={() => {}} />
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
    readySelector: '[data-cpf="529.982.247-25"]',
    tmpDir,
  });
  assert.match(html, /Buscar CNPJ Real/);
  assert.match(html, /Buscar CEP/);
  assert.match(html, /data-cpf="529\.982\.247-25"/);
});
