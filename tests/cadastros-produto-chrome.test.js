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

test('cadastros/produto subcomponentes e hooks renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'produto-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useProdutoForm from '@/components/cadastros/produto/useProdutoForm';
    import DadosGeraisTab from '@/components/cadastros/produto/DadosGeraisTab';
    import ConversoesTab from '@/components/cadastros/produto/ConversoesTab';
    import EcommerceTab from '@/components/cadastros/produto/EcommerceTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const produtoMock = {
      id: 'prod-1',
      codigo: '0042',
      descricao: 'Vergalhão CA-50 10mm 12m',
      eh_bitola: true,
      peso_teorico_kg_m: 0.617,
      bitola_diametro_mm: 10,
      tipo_aco: 'CA-50',
      comprimento_barra_padrao_m: 12,
      unidade_principal: 'KG',
      unidades_secundarias: ['PÇ', 'KG', 'MT'],
      exibir_no_site: true,
    };

    function App() {
      const hook = useProdutoForm({ produto: produtoMock });
      return (
        <div className="p-4 space-y-6">
          <DadosGeraisTab
            formData={hook.formData}
            setFormData={hook.setFormData}
            produto={produtoMock}
            setores={[{ id: 's1', nome: 'Siderurgia', icone: '🏭' }]}
            grupos={[{ id: 'g1', nome_grupo: 'Bitola', codigo: 'BIT', icone: '📦' }]}
            marcas={[{ id: 'm1', nome_marca: 'Gerdau', pais_origem: 'Brasil' }]}
            iaSugestao={hook.iaSugestao}
            modoManual={hook.modoManual}
            processandoIA={hook.processandoIA}
            analisarDescricaoIA={hook.analisarDescricaoIA}
            aplicarSugestaoIA={hook.aplicarSugestaoIA}
            gerarImagemIA={hook.gerarImagemIA}
            uploadingFoto={hook.uploadingFoto}
            handleUploadFoto={hook.handleUploadFoto}
            calculoConversao={hook.calculoConversao}
          />
          <ConversoesTab
            formData={hook.formData}
            setFormData={hook.setFormData}
            toggleUnidadeSecundaria={hook.toggleUnidadeSecundaria}
            calculoConversao={hook.calculoConversao}
          />
          <EcommerceTab
            formData={hook.formData}
            setFormData={hook.setFormData}
            modoManual={hook.modoManual}
            gerarDescricaoSEO={hook.gerarDescricaoSEO}
            gerandoDescricaoSEO={hook.gerandoDescricaoSEO}
          />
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
    assert.match(stdout, /Identificação do Produto/);
    assert.match(stdout, /V22\.0: Unidades e Conversões/);
    assert.match(stdout, /Canais de Venda/);
    assert.match(stdout, /Descrição SEO/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
