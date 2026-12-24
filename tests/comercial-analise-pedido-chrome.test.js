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
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

test('AnalisePedidoAprovacao subcomponentes calculam descontos sem valor negativo e respeitam bloqueios em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useEffect, useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import { TooltipProvider } from '@/components/ui/tooltip';
    import AnalisePedidoInfoCard from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoInfoCard';
    import AnalisePedidoDescontoGeral from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoDescontoGeral';
    import AnalisePedidoItensTable from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoItensTable';
    import AnalisePedidoResumoFinanceiro from '@/components/comercial/analise-pedido-aprovacao/AnalisePedidoResumoFinanceiro';
    import {
      calcularValoresItemPuro,
      calcularTotaisPedidoPuro,
    } from '@/components/comercial/analise-pedido-aprovacao/useAnalisePedidoCalculo';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const PEDIDO = {
      id: 'ped-1',
      numero_pedido: 'PED-2026',
      cliente_nome: 'Construtora Alpha',
      vendedor: 'Marcos',
      empresa_id: 'emp-A',
      group_id: 'grp-1',
      valor_frete: 50,
      margem_minima_produto: 10,
      itens_revenda: [
        {
          id_interno: 'revenda_0',
          tipo: 'Revenda',
          produto_id: 'prod-1',
          descricao: 'Barra CA-50 10mm',
          quantidade: 10,
          preco_unitario: 100,
          custo_unitario: 70,
        },
      ],
    };

    function Harness() {
      const [descPerc, setDescPerc] = useState(10);
      const [descVal, setDescVal] = useState(0);
      const [comentarios, setComentarios] = useState('');
      const [fecharAuto, setFecharAuto] = useState(false);

      const totais = calcularTotaisPedidoPuro({
        todosItens: PEDIDO.itens_revenda,
        descontosItens: {},
        descontoGeralPercentual: descPerc,
        descontoGeralValor: descVal,
        valorFrete: PEDIDO.valor_frete,
      });

      const totaisClamp = calcularTotaisPedidoPuro({
        todosItens: PEDIDO.itens_revenda,
        descontosItens: {},
        descontoGeralPercentual: 0,
        descontoGeralValor: 99999,
        valorFrete: 0,
      });

      useEffect(() => {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        const t = setTimeout(() => {
          const inp = document.querySelector('[data-testid="input-desc-geral-perc"]');
          if (inp) {
            setter.call(inp, '150');
            inp.dispatchEvent(new Event('input', { bubbles: true }));
          }
          setTimeout(() => {
            document.body.setAttribute('data-harness-ready', 'true');
          }, 60);
        }, 80);
        return () => clearTimeout(t);
      }, []);

      return (
        <QueryClientProvider client={queryClient}>
          <UserProvider>
            <TooltipProvider>
              <span data-testid="totais-json">{JSON.stringify(totais)}</span>
              <span data-testid="clamp-json">{JSON.stringify(totaisClamp)}</span>
              <AnalisePedidoInfoCard pedido={PEDIDO} totais={totais} />
              <AnalisePedidoDescontoGeral
                descontoGeralPercentual={descPerc}
                setDescontoGeralPercentual={setDescPerc}
                descontoGeralValor={descVal}
                setDescontoGeralValor={setDescVal}
                descontoGeralCalculado={totais.descontoGeral}
              />
              <AnalisePedidoItensTable
                todosItens={PEDIDO.itens_revenda}
                descontosItens={{}}
                calcularValoresItem={(it) => calcularValoresItemPuro(it, {}, { disponivel: true, estoque: 25 })}
                handleDescontoItemChange={() => {}}
              />
              <div data-testid="resumo-estoque-baixo">
                <AnalisePedidoResumoFinanceiro
                  pedido={PEDIDO}
                  totais={totais}
                  comentarios={comentarios}
                  setComentarios={setComentarios}
                  fecharAutomatico={fecharAuto}
                  setFecharAutomatico={setFecharAuto}
                  temEstoqueInsuficiente={true}
                  permitido={true}
                />
              </div>
            </TooltipProvider>
          </UserProvider>
        </QueryClientProvider>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<Harness />);
  `;

  const built = await esbuild.build({
    stdin: {
      contents: entrySource,
      resolveDir: process.cwd(),
      loader: 'jsx',
    },
    bundle: true,
    format: 'esm',
    jsx: 'automatic',
    write: false,
    alias: { '@': path.resolve('src') },
    define: { 'import.meta.env': '{}' },
  });

  const jsBundle = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(jsBundle);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(
      chromeBin,
      [
        '--headless',
        '--disable-gpu',
        '--no-sandbox',
        '--virtual-time-budget=3000',
        '--dump-dom',
        `http://127.0.0.1:${port}/`,
      ],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );

    assert.match(dom, /data-harness-ready="true"/);

    const totais = JSON.parse(dom.match(/data-testid="totais-json">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(totais.subtotal, 1000);
    assert.equal(totais.descontoGeral, 100);
    assert.equal(totais.valorFinal, 950);

    const clamp = JSON.parse(dom.match(/data-testid="clamp-json">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(clamp.descontoGeral, 1000);
    assert.equal(clamp.valorFinal, 0);

    assert.match(dom, /data-testid="desconto-geral-erro"/);
    assert.match(dom, /data-testid="alerta-estoque-insuficiente"/);
    assert.match(dom, /data-testid="btn-aprovar-pedido"[^>]*\sdisabled(?:=""|>)/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*950,00/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
