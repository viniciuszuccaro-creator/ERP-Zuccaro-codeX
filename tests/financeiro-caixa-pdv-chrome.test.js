import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import esbuild from 'esbuild';

const execFileAsync = promisify(execFile);

function resolveChromeBinary() {
  return [process.env.CHROME_BIN, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .filter(Boolean)
    .find((c) => fs.existsSync(c)) || null;
}

test('financeiro/caixa-pdv renderiza movimentos BRL/SP e aplica RBAC fail-closed em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import CaixaPDVMovimentosTab from '@/components/financeiro/caixa-pdv/CaixaPDVMovimentosTab';
    import CaixaPDVTitulosTab from '@/components/financeiro/caixa-pdv/CaixaPDVTitulosTab';
    import CaixaPDVVendaTab from '@/components/financeiro/caixa-pdv/CaixaPDVVendaTab';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    function App() {
      return (
        <div>
          <div id="movimentos">
            <CaixaPDVMovimentosTab
              movimentosHoje={[
                {
                  id: 'm1',
                  data_movimento: '2026-12-25T15:30:00Z',
                  tipo_movimento: 'Entrada',
                  descricao: 'Venda balcao',
                  forma_pagamento: 'PIX',
                  pedido_id: 'p1',
                  valor: 150.5,
                },
              ]}
              somatoriaFormasPagamento={{
                PIX: { entradas: 150.5, saidas: 0, total: 150.5 },
              }}
              pedidos={[{ id: 'p1', numero_pedido: 'PED-101', cliente_nome: 'Construtora Alfa' }]}
            />
          </div>
          <div id="titulos-sem-perm">
            <CaixaPDVTitulosTab
              tipo="receber"
              titulos={[{ id: 't1', cliente: 'Cliente X', descricao: 'Parcela 1', valor: 200 }]}
              contextoValido={true}
              podeLiquidarTitulos={false}
            />
          </div>
          <div id="titulos-com-perm">
            <CaixaPDVTitulosTab
              tipo="pagar"
              titulos={[{ id: 't2', fornecedor: 'Fornecedor Y', descricao: 'Frete', valor: 80 }]}
              contextoValido={true}
              podeLiquidarTitulos={true}
            />
          </div>
          <div id="venda-sem-perm">
            <CaixaPDVVendaTab
              carrinho={[{ id: 'prod1', descricao: 'Vergalhao 10mm', preco_venda: 55, quantidade: 2 }]}
              produtosFiltrados={[{ id: 'prod1', descricao: 'Vergalhao 10mm', preco_venda: 55, estoque_atual: 10 }]}
              formasPagamentoVenda={[{ forma_id: 'f1', valor: 110, parcelas: 1 }]}
              formasPDV={[{ id: 'f1', descricao: 'PIX' }]}
              subtotal={110}
              totalVenda={110}
              totalPago={110}
              troco={0}
              podeCriar={false}
              podeEditar={false}
            />
          </div>
          <div id="venda-com-perm">
            <CaixaPDVVendaTab
              carrinho={[{ id: 'prod1', descricao: 'Vergalhao 10mm', preco_venda: 55, quantidade: 2 }]}
              produtosFiltrados={[{ id: 'prod1', descricao: 'Vergalhao 10mm', preco_venda: 55, estoque_atual: 10 }]}
              formasPagamentoVenda={[{ forma_id: 'f1', valor: 110, parcelas: 1 }]}
              formasPDV={[{ id: 'f1', descricao: 'PIX' }]}
              subtotal={110}
              totalVenda={110}
              totalPago={110}
              troco={0}
              podeCriar={true}
              podeEditar={true}
            />
          </div>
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
  `;

  const built = await esbuild.build({
    stdin: {
      contents: entry,
      resolveDir: process.cwd(),
      loader: 'jsx',
    },
    bundle: true,
    write: false,
    format: 'esm',
    alias: { '@': path.resolve(process.cwd(), 'src') },
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;

  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(js);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"><script>window.__errs=[];window.addEventListener("error",e=>window.__errs.push(e.message));window.addEventListener("unhandledrejection",e=>window.__errs.push(String(e.reason)));</script></head><body><div id="root"></div><script type="module" src="/app.js"></script><script>setTimeout(()=>{if(window.__errs.length)document.body.setAttribute("data-errs",JSON.stringify(window.__errs))},500)</script></body></html>');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /PED-101/);
    assert.match(dom, /Construtora Alfa/);
    assert.match(dom, /12:30/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*150,50/);

    const dis = /\sdisabled(?:=""|>)/;
    const [, titSem, titCom, vendaSem, vendaCom] = dom.split(/<div id="(?:titulos-sem-perm|titulos-com-perm|venda-sem-perm|venda-com-perm)">/);
    assert.match(titSem.match(/<button[^>]*liquidar-pix-t1[^>]*>/)[0], dis);
    assert.doesNotMatch(titCom.match(/<button[^>]*liquidar-pix-t2[^>]*>/)[0], dis);
    assert.match(vendaSem.match(/<button[^>]*finalizar-venda-btn[^>]*>/)[0], dis);
    assert.doesNotMatch(vendaCom.match(/<button[^>]*finalizar-venda-btn[^>]*>/)[0], dis);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
