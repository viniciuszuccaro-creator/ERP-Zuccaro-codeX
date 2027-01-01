import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';

import { renderChromeDom } from './helpers/adminChrome.js';
const ROOT = process.cwd();

test('configuracoes-usuario renderiza em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-user-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useConfiguracoesUsuario from '@/components/configuracoes-usuario/useConfiguracoesUsuario';
    import ConfigTabAparencia from '@/components/configuracoes-usuario/ConfigTabAparencia';
    import ConfigTabNotificacoes from '@/components/configuracoes-usuario/ConfigTabNotificacoes';
    import ConfigTabSeguranca from '@/components/configuracoes-usuario/ConfigTabSeguranca';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const { preferencesForm, updateNotificationPref, updateSystemPref, pushHabilitado, handleSolicitarPush, testarPushNotification } = useConfiguracoesUsuario();
      return (
        <div className="p-4 space-y-6">
          <ConfigTabAparencia preferencesForm={preferencesForm} updateSystemPref={updateSystemPref} />
          <ConfigTabNotificacoes preferencesForm={preferencesForm} updateNotificationPref={updateNotificationPref} pushHabilitado={pushHabilitado} handleSolicitarPush={handleSolicitarPush} testarPushNotification={testarPushNotification} />
          <ConfigTabSeguranca user={{ id: 'usuario-teste', email: 'admin@zuccaro.com', role: 'admin', created_date: new Date().toISOString() }} />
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
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true, VITE_LOCAL_ONLY: 'true' }),
    },
  });

  const html = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: "Preferências de Exibição",
    tmpDir,
  });
  assert.match(html, /Preferências de Exibição/);
  assert.match(html, /Preferências de Notificações/);
  assert.match(html, /Segurança da Conta/);
  assert.match(html, /Solicite a redefinição de senha ao administrador/);
  assert.doesNotMatch(html, /Alterar Senha|type="password"/);
  assert.match(html, /admin@zuccaro\.com/);
});
