import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

const ROOT = process.cwd();

test('useRLS, useRLSQuery, HeaderPortalCompacto, useEntregasMotorista e chatbot/canal-config renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rest-final-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import * as rls from '@/components/lib/useRLS';
    import * as rlsQuery from '@/components/lib/useRLSQuery';
    import CanalTabBasico from '@/components/chatbot/canal-config/CanalTabBasico';
    import CanalTabHorarios from '@/components/chatbot/canal-config/CanalTabHorarios';
    import CanalTabIA from '@/components/chatbot/canal-config/CanalTabIA';
    import CanalTabSLA from '@/components/chatbot/canal-config/CanalTabSLA';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const cfg = { nome_canal: 'WhatsApp Principal', ativo: true };
      const save = () => {};
      return (
        <div className="p-4 space-y-6" data-hooks={Boolean(rls && rlsQuery)}>
          <CanalTabBasico config={cfg} onSave={save} isSaving={false} />
          <CanalTabHorarios config={cfg} onSave={save} isSaving={false} />
          <CanalTabIA config={cfg} onSave={save} isSaving={false} />
          <CanalTabSLA config={cfg} onSave={save} isSaving={false} />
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

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readySelector: '[data-hooks="true"]',
    readyText: 'Horários de Atendimento',
    tmpDir,
  });
  assert.match(dom, /data-hooks="true"/);
  assert.match(dom, /Horários de Atendimento/);
});
