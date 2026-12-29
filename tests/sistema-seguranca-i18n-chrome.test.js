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
  const chromeBin = process.env.CHROME_BIN || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((candidate) => fs.existsSync(candidate));
  assert.ok(chromeBin, 'Chrome/Chromium binary not found; set CHROME_BIN to run browser test');
  try {
    const { stdout } = await execFileAsync(chromeBin, [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Painel/);
    assert.match(stdout, /Configurações JWT/);
    assert.match(stdout, /Autenticação de Dois Fatores/);
    assert.match(stdout, /Política de Senhas/);
    assert.match(stdout, /Controle de Sessões/);
    assert.match(stdout, /Checkup &amp; Execução das 5 Etapas/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
