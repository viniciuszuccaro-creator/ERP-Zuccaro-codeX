import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve('.');

test('central-vendas-360 paineis e Cliente360Lateral renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-v360-paineis-chrome-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    window.addEventListener('error', (e) => {
      const el = document.getElementById('root');
      if (el && !el.innerHTML) el.textContent = 'WINDOW_ERROR: ' + (e.error?.stack || e.message);
    });
    window.localStorage.setItem('erp_grupo_id', 'g1');
    window.localStorage.setItem('erp_empresa_id', 'e1');
    if (typeof window.ResizeObserver === 'undefined') {
      window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    }
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import { orcamentoParaNegociacao } from '@/components/comercial/central-vendas-360/negociacaoUtils';
    import Cliente360Lateral from '@/components/comercial/central-vendas-360/Cliente360Lateral';
    import PainelCliente from '@/components/comercial/central-vendas-360/paineis/PainelCliente';
    import PainelCopiloto from '@/components/comercial/central-vendas-360/paineis/PainelCopiloto';
    import PainelResumo from '@/components/comercial/central-vendas-360/paineis/PainelResumo';
    import PainelRegistros from '@/components/comercial/central-vendas-360/paineis/PainelRegistros';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const clienteMock = {
      id: 'c1',
      nome_fantasia: 'Construtora Sigma',
      cpf_cnpj: '12.345.678/0001-99',
      email: 'contato@sigma.com.br',
      status: 'Ativo',
    };

    const negOrc = orcamentoParaNegociacao({
      id: 'o1',
      numero_orcamento: 'ORC-0200',
      cliente_id: 'c1',
      cliente_nome: 'Construtora Sigma',
      status: 'Pendente',
      data_validade: '2026-12-31',
      condicoes_pagamento: '30 dias',
      itens: [{ id: 'i1', descricao: 'Tela Q138', quantidade: 10, valor_unitario: 90, valor_total: 900 }],
    });

    function App() {
      return (
        <div id="v360-paineis-root" className="p-4 space-y-4">
          <Cliente360Lateral
            negociacao={negOrc}
            cliente={clienteMock}
            recolhido={false}
            onToggle={() => {}}
            alertas={[]}
            validacao={{ checagens: [], erros: [], avisos: [] }}
          />
          <PainelCliente cliente={clienteMock} />
          <PainelCopiloto negociacao={negOrc} alertas={[]} validacao={{ checagens: [], descontoPercentual: 0 }} />
          <PainelResumo
            linhas={[{ label: 'Resumo Teste', valor: 'OK' }]}
            bloco={
              <PainelRegistros
                entity="ContaReceber"
                filter={{ cliente_id: 'c1' }}
                registros={[{ id: 'r1', descricao: 'Parcela 1/2', status: 'Pendente' }]}
                carregando={false}
                vazio="Vazio"
                campos={[{ key: 'descricao', destaque: true }, { key: 'status', label: 'Situação', tipo: 'situacao' }]}
              />
            }
          />
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <WindowProvider>
            <App />
          </WindowProvider>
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
    const { stdout } = await execFileAsync(
      '/usr/bin/google-chrome',
      ['--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { maxBuffer: 20 * 1024 * 1024 }
    );
    assert.ok(stdout.includes('Cliente 360°'), `Deveria renderizar Cliente360Lateral. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('Construtora Sigma'), 'Deveria renderizar PainelCliente');
    assert.ok(stdout.includes('Analisar com IA'), 'Deveria renderizar PainelCopiloto');
    assert.ok(stdout.includes('Parcela 1/2'), 'Deveria renderizar PainelRegistros');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
