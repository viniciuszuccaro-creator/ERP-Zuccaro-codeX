import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import esbuild from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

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

  const dom = await renderChromeDom({
    bundle: fs.readFileSync(outJs, 'utf8'),
    readyText: 'Detectar Anomalias com IA',
    tmpDir,
  });
  assert.match(dom, /Backup Automático/);
  assert.match(dom, /Provedor de Armazenamento/);
  assert.match(dom, /Segurança e Criptografia/);
  assert.match(dom, /Limites de Performance/);
  assert.match(dom, /Configuração de Alertas/);
  assert.match(dom, /Detectar Anomalias com IA/);
});
