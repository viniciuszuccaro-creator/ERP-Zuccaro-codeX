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

test('central-vendas-360 UI headers, atalhos, faixas e validacao renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-v360-ui-chrome-'));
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
    import useSaldosItensPedido from '@/components/comercial/central-vendas-360/useSaldosItensPedido';
    import useValidacaoFechamento from '@/components/comercial/central-vendas-360/useValidacaoFechamento';
    import AcoesRapidas360 from '@/components/comercial/central-vendas-360/AcoesRapidas360';
    import AtalhosLateral from '@/components/comercial/central-vendas-360/AtalhosLateral';
    import DesmembrarDialog from '@/components/comercial/central-vendas-360/DesmembrarDialog';
    import DestinoPedidoDialog from '@/components/comercial/central-vendas-360/DestinoPedidoDialog';
    import EnviarPropostaDialog from '@/components/comercial/central-vendas-360/EnviarPropostaDialog';
    import FaixaAtendimento from '@/components/comercial/central-vendas-360/FaixaAtendimento';
    import HeaderCentral360 from '@/components/comercial/central-vendas-360/HeaderCentral360';
    import HeaderNegociacao from '@/components/comercial/central-vendas-360/HeaderNegociacao';
    import ImportarItensDialog from '@/components/comercial/central-vendas-360/ImportarItensDialog';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const negOrc = orcamentoParaNegociacao({
      id: 'o1',
      numero_orcamento: 'ORC-0099',
      cliente_id: 'c1',
      cliente_nome: 'Construtora Delta',
      status: 'Pendente',
      data_validade: '2026-12-31',
      condicoes_pagamento: '30 dias',
      itens: [{ id: 'i1', descricao: 'Estribo CA-60', quantidade: 20, valor_unitario: 15, valor_total: 300 }],
    });

    function App() {
      const saldos = useSaldosItensPedido(null, false);
      const validacao = useValidacaoFechamento({ negociacao: negOrc, cliente: { id: 'c1', nome: 'Construtora Delta', cpf_cnpj: '12345678000199' } });

      return (
        <div id="v360-ui-root" className="p-4 space-y-4">
          <div data-saldos={String(saldos.permitido)} data-validacao={String(validacao.checagens.length)} />
          <HeaderCentral360
            empresa={{ id: 'e1', nome: 'Zuccaro Matriz' }}
            grupo={{ id: 'g1', nome: 'Grupo Zuccaro' }}
            busca=""
            setBusca={() => {}}
            grupoFiltro="todas"
            setGrupoFiltro={() => {}}
            total={1}
            modo="central"
            setModo={() => {}}
            onNovo={() => {}}
          />
          <HeaderNegociacao
            negociacao={negOrc}
            empresa={{ id: 'e1', nome: 'Zuccaro Matriz' }}
            sujo={false}
            salvando={false}
          />
          <AcoesRapidas360 acoes={[{ id: 'a1', label: 'Gerar Proposta', onClick: () => {} }]} />
          <AtalhosLateral ativo="cliente" onSelect={() => {}} />
          <FaixaAtendimento negociacao={negOrc} aberta={true} onToggle={() => {}} />
          <DesmembrarDialog aberto={false} onOpenChange={() => {}} itens={negOrc.itens} onConfirmar={() => {}} />
          <DestinoPedidoDialog aberto={false} onOpenChange={() => {}} onConfirmar={() => {}} numero="PED-99" />
          <EnviarPropostaDialog aberto={false} onOpenChange={() => {}} negociacao={negOrc} />
          <ImportarItensDialog aberto={false} onOpenChange={() => {}} clienteId="c1" onImportar={() => {}} />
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
    assert.ok(stdout.includes('Central de Vendas 360°'), `Deveria renderizar HeaderCentral360. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('ORC-0099'), 'Deveria renderizar HeaderNegociacao');
    assert.ok(stdout.includes('Gerar Proposta'), 'Deveria renderizar AcoesRapidas360');
    assert.ok(stdout.includes('Atendimento'), 'Deveria renderizar FaixaAtendimento');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
