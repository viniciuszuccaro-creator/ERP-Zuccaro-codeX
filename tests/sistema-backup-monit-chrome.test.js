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

test('sistema/backup e sistema/monitoramento renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sistema-bkp-mon-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useConfigBackup from '@/components/sistema/backup/useConfigBackup';
    import BackupTabGeral from '@/components/sistema/backup/BackupTabGeral';
    import BackupTabArmazenamento from '@/components/sistema/backup/BackupTabArmazenamento';
    import BackupTabSeguranca from '@/components/sistema/backup/BackupTabSeguranca';
    import BackupTabNotificacoes from '@/components/sistema/backup/BackupTabNotificacoes';
    import useConfigMonitoramento from '@/components/sistema/monitoramento/useConfigMonitoramento';
    import MonitoramentoTabGeral from '@/components/sistema/monitoramento/MonitoramentoTabGeral';
    import MonitoramentoTabThresholds from '@/components/sistema/monitoramento/MonitoramentoTabThresholds';
    import MonitoramentoTabAlertas from '@/components/sistema/monitoramento/MonitoramentoTabAlertas';
    import MonitoramentoTabAvancado from '@/components/sistema/monitoramento/MonitoramentoTabAvancado';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const bkp = useConfigBackup({ empresaId: 'emp-1', grupoId: 'grp-1' });
      const mon = useConfigMonitoramento({ empresaId: 'emp-1', grupoId: 'grp-1' });

      return (
        <div className="p-4 space-y-6">
          <BackupTabGeral formData={bkp.formData} setFormData={bkp.setFormData} />
          <BackupTabArmazenamento formData={bkp.formData} setFormData={bkp.setFormData} />
          <BackupTabSeguranca formData={bkp.formData} setFormData={bkp.setFormData} />
          <BackupTabNotificacoes formData={bkp.formData} setFormData={bkp.setFormData} />
          <MonitoramentoTabGeral formData={mon.formData} setFormData={mon.setFormData} />
          <MonitoramentoTabThresholds formData={mon.formData} setFormData={mon.setFormData} />
          <MonitoramentoTabAlertas formData={mon.formData} setFormData={mon.setFormData} />
          <MonitoramentoTabAvancado formData={mon.formData} setFormData={mon.setFormData} />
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

  const chromeBin = process.env.CHROME_BIN
    || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => fs.existsSync(p))
    || 'google-chrome';

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    const { stdout } = await execFileAsync(chromeBin, [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Backup Automático/);
    assert.match(stdout, /Provedor de Armazenamento/);
    assert.match(stdout, /Segurança e Criptografia/);
    assert.match(stdout, /Limites de Performance/);
    assert.match(stdout, /Configuração de Alertas/);
    assert.match(stdout, /Detectar Anomalias com IA/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
