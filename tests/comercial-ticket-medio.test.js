import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

// O hook contém apenas JavaScript. Carregue o arquivo real sem exigir um loader JSX.
const source = await readFile(new URL('../src/components/comercial/hooks/useComercialDerivedData.jsx', import.meta.url));
const { default: derive } = await import(`data:text/javascript;base64,${source.toString('base64')}`);

const venda = valor_total => ({ status: 'Faturado', valor_total });
const cancelado = { status: 'Cancelado', valor_total: 200 };

for (const [caso, pedidos, total, ticket] of [
  ['venda e cancelamento', [venda(100), cancelado], 100, 100],
  ['somente cancelados', [cancelado, cancelado], 0, 0],
  ['nenhum pedido', [], 0, 0],
  ['venda de valor zero', [venda(0)], 0, 0],
  ['zero válido entra no divisor', [venda(0), venda(100), cancelado], 100, 50],
  ['mais de cem pedidos fornecidos ao hook', [...Array.from({ length: 100 }, () => venda(1)), cancelado, venda(102)], 202, 2],
]) {
  test(`Ticket médio do Comercial — ${caso}`, () => {
    const { totalVendas, ticketMedio } = derive({ pedidos });
    assert.equal(totalVendas, total);
    assert.equal(ticketMedio, ticket);
  });
}
