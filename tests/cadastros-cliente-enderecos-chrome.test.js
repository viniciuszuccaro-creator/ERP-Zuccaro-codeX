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

test('cadastros/cliente e cadastros/enderecos-cliente renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cadastros-cli-end-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { MemoryRouter } from 'react-router-dom';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import ClienteDadosGeraisTab from '@/components/cadastros/cliente/ClienteDadosGeraisTab';
    import ClienteFinanceiroTab from '@/components/cadastros/cliente/ClienteFinanceiroTab';
    import ClienteFiscalTab from '@/components/cadastros/cliente/ClienteFiscalTab';
    import EnderecosLista from '@/components/cadastros/enderecos-cliente/EnderecosLista';
    import EnderecoFormDialog from '@/components/cadastros/enderecos-cliente/EnderecoFormDialog';
    import { useGerenciarEnderecos } from '@/components/cadastros/enderecos-cliente/useGerenciarEnderecos';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    function App() {
      const [formData, setFormData] = useState({
        tipo: 'Pessoa Jurídica',
        status: 'Ativo',
        nome: 'Construtora Horizonte Ltda',
        cnpj: '11.222.333/0001-81',
        endereco_principal: { cep: '01310-100', cidade: 'São Paulo', estado: 'SP' },
        condicao_comercial: { limite_credito: 50000, limite_credito_utilizado: 10000, condicao_pagamento: '30 dias' },
        configuracao_fiscal: { regime_tributario: 'Simples Nacional', cfop_padrao_venda: '5102' },
      });
      const [enderecos, setEnderecos] = useState([
        { apelido: 'Obra Centro', tipo_endereco: 'Obra', logradouro: 'Av. Paulista', numero: '1000', bairro: 'Bela Vista', cidade: 'São Paulo', estado: 'SP', principal: true },
      ]);
      const hook = useGerenciarEnderecos({ enderecos, onChange: setEnderecos });

      return (
        <div className="p-4 space-y-6">
          <ClienteDadosGeraisTab formData={formData} setFormData={setFormData} />
          <ClienteFinanceiroTab formData={formData} setFormData={setFormData} calcularSituacaoCredito={() => 'OK'} />
          <ClienteFiscalTab formData={formData} setFormData={setFormData} />
          <EnderecosLista enderecos={enderecos} onEditar={hook.handleEditarEndereco} onExcluir={hook.handleExcluirEndereco} />
          <EnderecoFormDialog
            dialogAberto={hook.dialogAberto}
            setDialogAberto={hook.setDialogAberto}
            enderecoEditando={hook.enderecoEditando}
            novoEndereco={hook.novoEndereco}
            setNovoEndereco={hook.setNovoEndereco}
            handleSalvarEndereco={hook.handleSalvarEndereco}
            resetForm={hook.resetForm}
          />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <App />
          </UserProvider>
        </QueryClientProvider>
      </MemoryRouter>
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
    assert.match(stdout, /Endereço Principal/);
    assert.match(stdout, /Situação de Crédito: OK/);
    assert.match(stdout, /CFOP Padrão Vendas/);
    assert.match(stdout, /Obra Centro/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
