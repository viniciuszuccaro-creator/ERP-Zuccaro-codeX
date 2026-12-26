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

test('comercial/page e CentralVendas360/MesaNegociacao renderizam em Chrome real', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comercial-page-360-'));
  const entryPath = path.join(tmpDir, 'entry.jsx');
  const outJs = path.join(tmpDir, 'bundle.js');

  fs.writeFileSync(entryPath, `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { WindowProvider } from '@/components/lib/WindowManager';
    import ComercialKPIsStrip from '@/components/comercial/page/ComercialKPIsStrip';
    import { buildComercialModules } from '@/components/comercial/page/comercialModulesConfig';
    import CentralVendas360 from '@/components/comercial/central-vendas-360/CentralVendas360';
    import MesaNegociacao from '@/components/comercial/central-vendas-360/MesaNegociacao';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });

    const clienteMock = { id: 'c1', nome_fantasia: 'Construtora Alfa', cidade: 'São Paulo' };
    const negOrc = {
      chave: 'orc-1',
      origem: 'orcamento',
      numero: 'ORC-100',
      cliente_id: 'c1',
      cliente_nome: 'Construtora Alfa',
      vendedor: 'Ana',
      canal: 'Balcão',
      grupo: 'aberto',
      situacao: 'Pendente',
      editavel: true,
      validade: '2026-12-31',
      prazo: '5 dias úteis',
      condicao_pagamento: '30 dias',
      totais: { produtos: 1000, desconto: 0, frete: 0, total: 1000 },
      itens: [{ id: 'i1', descricao: 'Vergalhão 10mm', quantidade: 10, unidade: 'BR', valor_unitario: 100, desconto_percentual: 0, valor_total: 1000, tipo: 'revenda' }],
      registro: { id: 'o1', status: 'Pendente', updated_date: '2026-12-25', group_id: 'g1', empresa_id: 'e1' },
    };

    const modules = buildComercialModules({
      clientes: [clienteMock],
      pedidos: [],
      empresas: [{ id: 'e1', nome: 'Matriz' }],
      comissoes: [],
      notasFiscais: [],
      tabelasPreco: [],
      pedidosEntrega: 2,
      pedidosRetirada: 1,
      pedidosPendentesAprovacao: 3,
    });

    function App() {
      return (
        <div id="app-root" className="p-4 space-y-4">
          <div id="mod-count">{modules.length}</div>
          <ComercialKPIsStrip
            derived={{
              clientesAtivos: 1,
              totalVendas: 1000,
              ticketMedio: 1000,
              valorFaturado: 500,
              valorPendenteFaturamento: 500,
              pesoTotalVendido: 100,
              pesoFaturado: 50,
              pesoPendenteFaturamento: 50,
              pedidosFaturados: 1,
              pedidosFaturamentoParcial: 0,
              pedidosCancelados: 0,
              margemBruta: 200,
              margemPercentual: 20,
              margemFaturada: 100,
              totalEtapasEntrega: 1,
              etapasFaturadas: 1,
              etapasPendentes: 0,
              pedidosComProducao: 0,
              pedidosSomenteRevenda: 1,
              percentualFaturado: 50,
              ticketFaturado: 500,
              pedidosEmProducao: 0,
              pedidosProntoFaturar: 0,
              pedidosEmExpedicao: 0,
              pedidosEmTransito: 0,
              pedidosEntregues: 1,
              quantidadesPorTipo: {},
              quantidadeTotalItens: 1,
              margemPorTipo: {},
              taxaEntregaSucesso: 100,
              taxaCancelamento: 0,
              funilStatus: {},
              pedidosExternosPendentes: 1,
            }}
            totalPedidosServer={5}
            totalClientesServer={2}
          />
          <CentralVendas360 pedidos={[]} clientes={[clienteMock]} empresas={[{ id: 'e1', nome: 'Matriz' }]} />
          <MesaNegociacao negociacao={negOrc} clientes={[clienteMock]} empresa={{ id: 'e1', nome: 'Matriz' }} grupo={{ id: 'g1', nome: 'Grupo' }} />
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
    const { stdout } = await execFileAsync('/usr/bin/google-chrome', [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--virtual-time-budget=3000',
      '--dump-dom',
      `http://127.0.0.1:${port}/`,
    ]);
    assert.match(stdout, /1 pedido\(s\) externo\(s\) a validar/);
    assert.match(stdout, /Vergalhão 10mm/);
    assert.match(stdout, /<div id="mod-count">9<\/div>/);
  } finally {
    server.closeAllConnections?.();
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
