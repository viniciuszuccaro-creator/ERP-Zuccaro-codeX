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

test('ItensRevenda calcula item com desconto, renderiza busca e tabela em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel para o teste real');

  const entrySource = `
    import React, { useState } from 'react';
    import { createRoot } from 'react-dom/client';
    import ItensRevendaBuscaCard from '@/components/comercial/itens-revenda/ItensRevendaBuscaCard';
    import ItensRevendaTabela from '@/components/comercial/itens-revenda/ItensRevendaTabela';
    import { calcularNovoItemRevenda } from '@/components/comercial/itens-revenda/useItensRevenda';

    const PRODUTO = {
      id: 'prod-1',
      codigo: 'CA50-10',
      descricao: 'Vergalhao CA-50 10mm',
      preco_venda: 100,
      custo_medio: 60,
      estoque_disponivel: 50,
    };

    const itemCalculado = calcularNovoItemRevenda({
      produto: PRODUTO,
      quantidade: 3,
      unidadeVenda: 'UN',
      descontoItem: 10,
    });

    function App() {
      const [itens, setItens] = useState([itemCalculado]);
      const [qtd, setQtd] = useState(3);
      const [un, setUn] = useState('UN');
      const [desc, setDesc] = useState(10);

      return (
        <div>
          <span data-testid="item-calculado-json">{JSON.stringify(itemCalculado)}</span>
          <ItensRevendaBuscaCard
            search=""
            setSearch={() => {}}
            produtosFiltrados={[PRODUTO]}
            selecionarProduto={() => {}}
            copiarUltimoPedido={() => {}}
            formData={{ cliente_id: 'cli-1' }}
            produtoSelecionado={PRODUTO}
            quantidade={qtd}
            setQuantidade={setQtd}
            unidadeVenda={un}
            setUnidadeVenda={setUn}
            descontoItem={desc}
            setDescontoItem={setDesc}
            adicionarItem={() => {}}
            sugerirQuantidadeIA={() => {}}
          />
          <ItensRevendaTabela
            itensRevenda={itens}
            removerItem={(idx) => setItens((prev) => prev.filter((_, i) => i !== idx))}
            onNext={() => {}}
          />
        </div>
      );
    }

    const root = createRoot(document.getElementById('root'));
    root.render(<App />);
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

    const item = JSON.parse(dom.match(/data-testid="item-calculado-json">([^<]*)<\/span>/)?.[1] || '{}');
    assert.equal(item.preco_unitario, 90);
    assert.equal(item.valor_item, 270);
    assert.equal(item.desconto_item_valor, 30);

    assert.match(dom, /Itens Adicionados \(1\)/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*270,00/);
    assert.match(dom, /data-testid="btn-proximo-armado"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
