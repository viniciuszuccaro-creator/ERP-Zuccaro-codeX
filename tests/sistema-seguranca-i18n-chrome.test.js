import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

const ROOT = process.cwd();

test('sistema/seguranca, useI18n, CheckupRelatorio e Guards renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sistema-seg-i18n-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { normalizeSecurityConfig } from '@/components/sistema/seguranca/securityConfigDefaults';
    import SegurancaJWTTab from '@/components/sistema/seguranca/SegurancaJWTTab';
    import SegurancaMFATab from '@/components/sistema/seguranca/SegurancaMFATab';
    import SegurancaSenhasTab from '@/components/sistema/seguranca/SegurancaSenhasTab';
    import SegurancaSessoesTab from '@/components/sistema/seguranca/SegurancaSessoesTab';
    import { useI18n } from '@/components/sistema/i18n/useI18n';
    import CheckupRelatorio from '@/components/sistema/CheckupRelatorio';
    import EmpresaOnboardingGuard from '@/components/sistema/EmpresaOnboardingGuard';
    import EmpresaSelectorGuard from '@/components/sistema/EmpresaSelectorGuard';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [formData, setFormData] = useState(() => normalizeSecurityConfig({ exigir_mfa: true }));
      const { t } = useI18n();

      return (
        <EmpresaSelectorGuard>
          <EmpresaOnboardingGuard>
            <div className="p-4 space-y-6">
              <div id="i18n-check">{t('dashboard')}</div>
              <SegurancaJWTTab formData={formData} setFormData={setFormData} />
              <SegurancaMFATab formData={formData} setFormData={setFormData} />
              <SegurancaSenhasTab formData={formData} setFormData={setFormData} />
              <SegurancaSessoesTab formData={formData} setFormData={setFormData} />
              <CheckupRelatorio />
            </div>
          </EmpresaOnboardingGuard>
        </EmpresaSelectorGuard>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <MemoryRouter>
            <App />
          </MemoryRouter>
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
    readyText: 'Checkup & Execução das 5 Etapas',
    tmpDir,
  });
  assert.match(dom, /Painel/);
  assert.match(dom, /Configurações JWT/);
  assert.match(dom, /Autenticação de Dois Fatores/);
  assert.match(dom, /Política de Senhas/);
  assert.match(dom, /Controle de Sessões/);
  assert.match(dom, /Checkup &amp; Execução das 5 Etapas/);
});
