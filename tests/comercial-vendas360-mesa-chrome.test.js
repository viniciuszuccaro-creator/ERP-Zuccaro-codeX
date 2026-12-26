import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import esbuild from 'esbuild';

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
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { orcamentoParaNegociacao, recalcularTotalItem, totalizarItens } from '@/components/comercial/central-vendas-360/negociacaoUtils';
    import ItensNegociacaoGrid from '@/components/comercial/central-vendas-360/ItensNegociacaoGrid';
    import NovaNegociacaoDialog from '@/components/comercial/central-vendas-360/NovaNegociacaoDialog';
    import PainelValidacaoFechamento from '@/components/comercial/central-vendas-360/PainelValidacaoFechamento';
    import PainelVendedor from '@/components/comercial/central-vendas-360/paineis/PainelVendedor';
    import RodapeNegociacao from '@/components/comercial/central-vendas-360/RodapeNegociacao';
    import SaldoItemNegociacao from '@/components/comercial/central-vendas-360/SaldoItemNegociacao';
    import TabelaNegociacoes from '@/components/comercial/central-vendas-360/TabelaNegociacoes';

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });

    queryClient.setQueryData(['ConfiguracaoSistema-meta-vendedor', 'sem-grupo-sem-empresa-anon'], [
      { id: 'meta-local-sintetica', numero: 987654 },
    ]);

    const negOrc = orcamentoParaNegociacao({
      id: 'o1',
      numero_orcamento: 'ORC-0150',
      cliente_id: 'c1',
      cliente_nome: 'Construtora Omega',
      status: 'Pendente',
      data_validade: '2026-12-31',
      condicoes_pagamento: '30 dias',
      subtotal: '150.000000',
      desconto: '20.000000',
      total: '130.000000',
      itens: [
        { id: 'i1', descricao: 'Viga I 150', quantidade: '2.000000', preco_unitario: '50.000000', desconto: '20.000000', subtotal: '100.000000', total: '80.000000', tipo: 'fabricacao' },
        { id: 'i2', descricao: 'Viga sem desconto', quantidade: '1.000000', preco_unitario: '50.000000', subtotal: '50.000000', total: '50.000000', tipo: 'fabricacao' },
      ],
    });

    const fracionado = orcamentoParaNegociacao({ itens: [
      { descricao: 'Item fracionado', quantidade: '2.500000', preco_unitario: '3.330000', total: '7.325000', desconto: '1.000000' },
    ] }).itens[0];
    const editado = { ...fracionado, quantidade: 5 };
    editado.valor_total = recalcularTotalItem(editado);
    const truncado = { id: 'truncado', descricao: 'Item editado sem desconto', quantidade: 1.00058, valor_unitario: 8.62, tipo: 'revenda' };
    truncado.valor_total = recalcularTotalItem(truncado);

    function App() {
      const [itens, setItens] = useState(negOrc.itens);
      useEffect(() => {
        fetch('/report', { method: 'POST', body: document.getElementById('v360-mesa-root').innerHTML });
      }, []);

      return (
        <div id="v360-mesa-root" className="p-4 space-y-4">
          <div id="vendedor-http"><PainelVendedor /></div>
          <div id="fracao">{fracionado.valor_total}|{totalizarItens([fracionado]).total}|{editado.valor_total}|{totalizarItens([editado]).total}</div>
          <section id="edicao-sem-desconto">
            <span id="total-micros">{truncado.valor_total}|{totalizarItens([truncado]).total}</span>
            <ItensNegociacaoGrid itens={[truncado]} editavel={false} />
            <RodapeNegociacao totais={totalizarItens([truncado])} editavel={false} />
          </section>
          <span id="fim-edicao-sem-desconto" hidden />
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
      'import.meta.env': JSON.stringify({ MODE: 'test', DEV: false, PROD: true, VITE_ERP_BACKEND: 'http' }),
    },
  });

  const jsCode = fs.readFileSync(outJs, 'utf8');
  let report;
  const rendered = new Promise((resolve) => { report = resolve; });
  const server = http.createServer((req, res) => {
    if (req.url === '/report' && req.method === 'POST') {
      let html = '';
      req.setEncoding('utf8');
      req.on('data', (chunk) => { html += chunk; });
      req.on('end', () => { res.end(); report(html); });
      return;
    }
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

  const isolatedProcessGroup = process.platform !== 'win32';
  const browser = spawn(process.env.CHROME_BIN || '/usr/bin/google-chrome', [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-breakpad', '--disable-crash-reporter',
    '--user-data-dir=' + path.join(tmpDir, 'chrome'), `http://127.0.0.1:${port}/`,
  ], { stdio: 'ignore', detached: isolatedProcessGroup });
  let timeout;
  try {
    const html = await Promise.race([rendered, new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error('Chrome não confirmou a renderização')), 30000);
      browser.once('error', reject);
      browser.once('exit', (code) => reject(new Error(`Chrome encerrou antes da renderização (${code})`)));
    })]);
    const stdout = html.replaceAll('&nbsp;', ' ');
    assert.match(stdout, /<div id="fracao">7\.325\|7\.325\|14\.65\|14\.65<\/div>/);
    assert.match(stdout, /<div id="vendedor-http"><p[^>]*>Indicadores, meta e retornos do vendedor indisponíveis na API oficial\.<\/p><\/div>/);
    assert.doesNotMatch(stdout, /meta-local-sintetica|987\.654/);
    const blocoTruncado = stdout.match(/<section id="edicao-sem-desconto">([\s\S]*?)<span id="fim-edicao-sem-desconto"/)?.[1];
    assert.ok(blocoTruncado, 'O cenário de edição aparece na grade');
    assert.match(blocoTruncado, /8\.624999\|8\.624999/);
    assert.match(blocoTruncado, /Item editado sem desconto[\s\S]*?R\$\s*8,62/);
    assert.match(blocoTruncado, /Total: R\$\s*8,62/);
    assert.match(blocoTruncado, /Total da negociação[\s\S]*?R\$\s*8,62/);
    assert.ok(stdout.includes('ORC-0150'), `Deveria renderizar TabelaNegociacoes. DOM: ${stdout.slice(0, 600)}`);
    assert.ok(stdout.includes('Corte e Dobra / Montagem'), 'Deveria renderizar ItensNegociacaoGrid');
    assert.ok(stdout.includes('Viga I 150'), 'Deveria renderizar ItemNegociacaoLinha');
    assert.ok(stdout.includes('Fechamento: pronto'), 'Deveria renderizar PainelValidacaoFechamento');
    assert.match(stdout, /Viga I 150[\s\S]*?R\$\s*80,00/, 'A linha deve mostrar o total com desconto');
    assert.match(stdout, /Desconto: R\$\s*20,00[\s\S]*?Total: R\$\s*130,00/, 'A grade deve somar os dois itens');
    assert.match(stdout, /Viga sem desconto[\s\S]*?R\$\s*50,00/, 'A linha deve mostrar o total sem desconto');
    assert.match(stdout, /Total da negociação[\s\S]*?R\$\s*130,00/, 'O rodapé deve mostrar o total oficial');
  } finally {
    clearTimeout(timeout);
    if (browser.pid && browser.exitCode === null && browser.signalCode === null) {
      await new Promise((resolve) => {
        browser.once('close', resolve);
        if (isolatedProcessGroup) process.kill(-browser.pid, 'SIGKILL');
        else browser.kill();
      });
    }
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
