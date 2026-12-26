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

test('despesa-recorrente e transportadora renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-desp-transp-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useDespesaRecorrenteForm from '@/components/cadastros/despesa-recorrente/useDespesaRecorrenteForm';
    import DespesaRecorrenteTabGeral from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabGeral';
    import DespesaRecorrenteTabRecorrencia from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabRecorrencia';
    import DespesaRecorrenteTabRateio from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabRateio';
    import DespesaRecorrenteTabAutomacao from '@/components/cadastros/despesa-recorrente/DespesaRecorrenteTabAutomacao';
    import TransportadoraFormDados from '@/components/cadastros/transportadora/TransportadoraFormDados';
    import TransportadoraFormContato from '@/components/cadastros/transportadora/TransportadoraFormContato';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const desp = useDespesaRecorrenteForm({
        descricao: 'Aluguel Galpão Central',
        valor_base: 4500,
        periodicidade: 'Mensal',
        dia_vencimento: 5,
        data_inicio: '2026-01-01',
        meses_aplicacao: [1, 2, 3],
        gerar_automaticamente: true,
        rateio_automatico: true,
        empresas_rateio: [{ empresa_id: 'e1', percentual: 100 }],
      });
      const [transp, setTransp] = useState({ razao_social: 'TransAço Express', cnpj: '12.345.678/0001-90', cep: '01310-100' });

      return (
        <div className="p-4 space-y-6">
          <DespesaRecorrenteTabGeral formData={desp.formData} setFormData={desp.setFormData} />
          <DespesaRecorrenteTabRecorrencia formData={desp.formData} setFormData={desp.setFormData} />
          <DespesaRecorrenteTabRateio formData={desp.formData} setFormData={desp.setFormData} empresas={[{ id: 'e1', nome_fantasia: 'Matriz' }]} />
          <DespesaRecorrenteTabAutomacao formData={desp.formData} setFormData={desp.setFormData} />
          <TransportadoraFormDados formData={transp} setFormData={setTransp} />
          <TransportadoraFormContato formData={transp} setFormData={setTransp} />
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
    assert.match(stdout, /Empresa Proprietária/);
    assert.match(stdout, /Meses de Aplicação/);
    assert.match(stdout, /Rateio Automático entre Empresas/);
    assert.match(stdout, /RNTRC \(ANTT\)/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
