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

test('cadastros/fornecedor subcomponentes e hook renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fornecedor-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useFornecedorForm from '@/components/cadastros/fornecedor/useFornecedorForm';
    import FornecedorTabDadosGerais from '@/components/cadastros/fornecedor/FornecedorTabDadosGerais';
    import FornecedorTabContato from '@/components/cadastros/fornecedor/FornecedorTabContato';
    import FornecedorTabAvaliacoes from '@/components/cadastros/fornecedor/FornecedorTabAvaliacoes';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const fornecedorMock = {
      id: 'forn-1',
      nome: 'Siderúrgica Paulista Ltda',
      razao_social: 'Siderúrgica Paulista Ltda',
      nome_fantasia: 'SiderPaulista',
      cnpj: '12.345.678/0001-99',
      categoria: 'Matéria Prima',
      status_fornecedor: 'Ativo',
      status: 'Ativo',
      prazo_entrega_padrao: 7,
      nota_media: 4.5,
      avaliacoes: [{ nota: 5, data: '2026-12-01', comentario: 'Entrega pontual', avaliador: 'Compras' }],
    };

    function App() {
      const { formData, setFormData, handleDadosCNPJ, handleDadosCEP, handleDadosRNTRC, ConfirmExcluirDialog } = useFornecedorForm({ fornecedor: fornecedorMock });
      return (
        <div className="p-4 space-y-6">
          <FornecedorTabDadosGerais
            formData={formData}
            setFormData={setFormData}
            fornecedor={fornecedorMock}
            handleDadosCNPJ={handleDadosCNPJ}
            handleDadosRNTRC={handleDadosRNTRC}
          />
          <FornecedorTabContato
            formData={formData}
            setFormData={setFormData}
            handleDadosCEP={handleDadosCEP}
          />
          <FornecedorTabAvaliacoes formData={formData} fornecedor={fornecedorMock} />
          <ConfirmExcluirDialog />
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
    assert.match(stdout, /Histórico de Avaliações/);
    assert.match(stdout, /Entrega pontual/);
    assert.match(stdout, /Contato Responsável/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
