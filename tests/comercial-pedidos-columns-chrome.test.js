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

test('usePedidosColumns formata datas/valores BRL, bloqueia menu fail-closed e renderiza colunas em Chrome real', async () => {
  const chromeBin = resolveChromeBinary();
  assert.ok(chromeBin, 'Chrome/Chromium precisa estar disponivel');

  const entry = `
    import React from 'react';
    import { createRoot } from 'react-dom/client';
    import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
    import { UserProvider } from '@/components/lib/UserContext';
    import usePedidosColumns, {
      buildMenuItems,
      formatarDataPedido,
      formatarValorPedidoBRL,
    } from '@/components/comercial/pedidos-tab/pedidosColumns';

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const PEDIDO = {
      id: 'ped-1',
      numero_pedido: 'PED-2026-01',
      cliente_nome: 'Construtora Alpha',
      data_pedido: '2026-12-24',
      origem_pedido: 'ERP',
      valor_total: 12345.67,
      status: 'Aprovado',
      status_aprovacao: 'pendente',
      empresa_id: 'emp-1',
      group_id: 'grp-1',
    };

    const meta = JSON.stringify({
      dataCivil: formatarDataPedido('2026-12-24'),
      dataInvalida: formatarDataPedido('invalida'),
      valorOk: formatarValorPedidoBRL(12345.67),
      valorNeg: formatarValorPedidoBRL(-1),
      menuSemPerm: buildMenuItems({ pedido: PEDIDO }).length,
      menuComPerm: buildMenuItems({
        pedido: PEDIDO,
        permissoes: { podeVisualizar: true, podeAprovar: true, podeEmitirNFe: true },
      }).map((i) => i.key),
    });

    function Probe() {
      const cols = usePedidosColumns({ empresas: [{ id: 'emp-1', nome_fantasia: 'Zuccaro SP' }], queryClient });
      return (
        <div>
          <span data-testid="meta">{meta}</span>
          <table>
            <tbody>
              <tr>
                {cols.map((col) => (
                  <td key={col.key} data-testid={'col-' + col.key}>
                    {col.render ? col.render(PEDIDO) : PEDIDO[col.key]}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      );
    }

    createRoot(document.getElementById('root')).render(
      <QueryClientProvider client={queryClient}>
        <UserProvider>
          <Probe />
        </UserProvider>
      </QueryClientProvider>
    );
  `;

  const built = await esbuild.build({
    stdin: { contents: entry, resolveDir: process.cwd(), loader: 'jsx' },
    bundle: true, format: 'esm', jsx: 'automatic', write: false,
    alias: { '@': path.resolve('src') }, define: { 'import.meta.env': '{}' },
  });
  const js = built.outputFiles[0].text;
  const server = http.createServer((req, res) => {
    if (req.url === '/app.js') { res.writeHead(200, { 'Content-Type': 'application/javascript' }); res.end(js); return; }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><html><head><meta charset="utf-8"></head><body><div id="root"></div><script type="module" src="/app.js"></script></body></html>');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();

  try {
    const { stdout: dom } = await execFileAsync(chromeBin,
      ['--headless', '--disable-gpu', '--no-sandbox', '--virtual-time-budget=3000', '--dump-dom', `http://127.0.0.1:${port}/`],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });

    const meta = JSON.parse(dom.match(/data-testid="meta">([^<]*)</)[1].replace(/&quot;/g, '"'));
    assert.equal(meta.dataCivil, '24/12/2026');
    assert.equal(meta.dataInvalida, '—');
    assert.match(meta.valorOk, /^R\$(?:&nbsp;|\s)*12\.345,67$/);
    assert.equal(meta.valorNeg, '—');
    assert.equal(meta.menuSemPerm, 0);
    assert.deepEqual(meta.menuComPerm, ['ver', 'nfe', 'aprovar']);

    assert.match(dom, /data-testid="col-data_pedido"[^>]*><span>24\/12\/2026<\/span>/);
    assert.match(dom, /R\$(?:&nbsp;|\s)*12\.345,67/);
    assert.match(dom, /data-testid="btn-analisar-ped-1"/);
  } finally {
    server.closeAllConnections?.();
    server.close();
  }
});
