import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderChromeDom } from './helpers/adminChrome.js';
import esbuild from 'esbuild';

const ROOT = process.cwd();

test('AuthLayout, EmpresaOnboarding e OAuthConsent renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-onboarding-oauth-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { ShieldCheck } from 'lucide-react';
    import AuthLayout from '@/components/AuthLayout';
    import EmpresaOnboarding from '@/pages/EmpresaOnboarding';
    import OAuthConsent from '@/pages/OAuthConsent';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <MemoryRouter>
            <div className="space-y-6">
              <AuthLayout icon={ShieldCheck} title="AuthLayout Teste">
                <div>Conteúdo AuthLayout</div>
              </AuthLayout>
              <EmpresaOnboarding />
              <OAuthConsent />
            </div>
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
    readySelector: '#root',
    readyText: 'This authorization link is invalid or has expired',
    tmpDir,
  });
  assert.match(dom, /AuthLayout Teste/);
  assert.match(dom, /Bem-vindo ao ERP Zuccaro/);
  assert.match(dom, /<label for="razao_social"/);
  assert.match(dom, /<label for="cnpj"/);
  assert.match(dom, /<button[^>]*disabled[^>]*>Próximo<\/button>/);
  assert.match(dom, /href="\/Documentacao"/);
  assert.match(dom, /This authorization link is invalid or has expired/);
});
