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

test('cadastros/representante renderiza em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-repr-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import useRepresentanteForm from '@/components/cadastros/representante/useRepresentanteForm';
    import RepresentanteTabDadosGerais from '@/components/cadastros/representante/RepresentanteTabDadosGerais';
    import RepresentanteTabComissao from '@/components/cadastros/representante/RepresentanteTabComissao';
    import RepresentanteTabPagamento from '@/components/cadastros/representante/RepresentanteTabPagamento';
    import RepresentanteTabClientes from '@/components/cadastros/representante/RepresentanteTabClientes';
    import RepresentanteTabPerformance from '@/components/cadastros/representante/RepresentanteTabPerformance';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const hook = useRepresentanteForm({
        representante: {
          id: 'rep-1',
          nome: 'João Representações',
          tipo_pessoa: 'Pessoa Jurídica',
          tipo_representante: 'Representante Comercial',
          tipo_comissao: 'Percentual',
          percentual_comissao: 5,
          status: 'Ativo',
          forma_pagamento_comissao: 'PIX',
          dados_bancarios: { tipo_pix: 'CNPJ', tipo_conta: 'Corrente' },
          endereco: { cidade: 'São Paulo', estado: 'SP' },
        },
      });
      return (
        <div className="p-4 space-y-6">
          <RepresentanteTabDadosGerais
            formData={hook.formData}
            setFormData={hook.setFormData}
            regioes={[{ id: 'r1', nome_regiao: 'Grande SP', ativo: true }]}
            handleDadosCNPJ={hook.handleDadosCNPJ}
            handleDadosCEP={hook.handleDadosCEP}
          />
          <RepresentanteTabComissao formData={hook.formData} setFormData={hook.setFormData} />
          <RepresentanteTabPagamento formData={hook.formData} setFormData={hook.setFormData} />
          <RepresentanteTabClientes clientesIndicados={[{ id: 'c1', nome: 'Obra Alpha', tipo: 'Pessoa Jurídica', cnpj: '00.000.000/0001-00', status: 'Ativo' }]} />
          <RepresentanteTabPerformance
            clientesIndicados={[{ id: 'c1' }]}
            totais={{ totalVendas: 10000, totalComissao: 500, quantidadePedidos: 2 }}
            formData={hook.formData}
            representante={hook.representante}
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
    const { stdout } = await execFileAsync(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /Grande SP/);
    assert.match(stdout, /Simulação de Comissão/);
    assert.match(stdout, /Forma de Pagamento Preferencial/);
    assert.match(stdout, /Obra Alpha/);
    assert.match(stdout, /Performance Detalhada/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
