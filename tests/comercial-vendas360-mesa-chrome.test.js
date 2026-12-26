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

test('central-vendas-360 mesa, grid, tabela, rodape e validacao renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-v360-mesa-chrome-'));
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
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { orcamentoParaNegociacao } from '@/components/comercial/central-vendas-360/negociacaoUtils';
    import ItensNegociacaoGrid from '@/components/comercial/central-vendas-360/ItensNegociacaoGrid';
    import NovaNegociacaoDialog from '@/components/comercial/central-vendas-360/NovaNegociacaoDialog';
    import PainelValidacaoFechamento from '@/components/comercial/central-vendas-360/PainelValidacaoFechamento';
    import RodapeNegociacao from '@/components/comercial/central-vendas-360/RodapeNegociacao';
    import SaldoItemNegociacao from '@/components/comercial/central-vendas-360/SaldoItemNegociacao';
    import TabelaNegociacoes from '@/components/comercial/central-vendas-360/TabelaNegociacoes';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    const negOrc = orcamentoParaNegociacao({
      id: 'o1',
      numero_orcamento: 'ORC-0150',
      cliente_id: 'c1',
      cliente_nome: 'Construtora Omega',
      status: 'Pendente',
      data_validade: '2026-12-31',
      condicoes_pagamento: '30 dias',
      itens: [{ id: 'i1', descricao: 'Viga I 150', quantidade: 4, valor_unitario: 250, valor_total: 1000, tipo: 'fabricacao' }],
    });

    function App() {
      const [itens, setItens] = useState(negOrc.itens);

      return (
        <div id="v360-mesa-root" className="p-4 space-y-4">
          <TabelaNegociacoes
            negociacoes={[negOrc]}
            clientes={[{ id: 'c1', codigo: 'CLI-1', cidade: 'São Paulo' }]}
            selecionada={negOrc}
            onSelect={() => {}}
          />
          <ItensNegociacaoGrid
            itens={itens}
            setItens={setItens}
            editavel={true}
            permiteDesconto={true}
          />
          <SaldoItemNegociacao
            saldo={{ unidade: 'UN', separada: 2, conferida: 2, entregue: 0, retirada: 0, saldo_atender: 2, faturada: 0, saldo_faturar: 4, valor_faturado: 0, cobrado: 0, saldo_cobrar: 1000 }}
            permissoes={{ separacao: true, producao: false, entregas: true, fiscal: true, financeiro: true }}
            fabricacao={true}
          />
          <PainelValidacaoFechamento
            validacao={{ checagens: [{ chave: 'ok', titulo: 'Cliente', status: 'ok', detalhe: 'Ativo' }], erros: [], avisos: [] }}
          />
          <RodapeNegociacao
            totais={negOrc.totais}
            condicaoPagamento="30 dias"
            prazo="7 dias"
            editavel={true}
            sujo={false}
            salvando={false}
            acaoLabel="Aprovar"
            onSalvar={() => {}}
            onVoltar={() => {}}
            onAvancar={() => {}}
            onEnviar={() => {}}
          />
          <NovaNegociacaoDialog aberto={false} onOpenChange={() => {}} clientes={[]} onConfirmar={() => {}} />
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
    assert.ok(stdout.includes('ORC-0150'), `Deveria renderizar TabelaNegociacoes. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('Corte e Dobra / Montagem'), 'Deveria renderizar ItensNegociacaoGrid');
    assert.ok(stdout.includes('Viga I 150'), 'Deveria renderizar ItemNegociacaoLinha');
    assert.ok(stdout.includes('Fechamento: pronto'), 'Deveria renderizar PainelValidacaoFechamento');
    assert.ok(stdout.includes('Total da negociação'), 'Deveria renderizar RodapeNegociacao');
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
