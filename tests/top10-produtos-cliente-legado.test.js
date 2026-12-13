import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileFunction } from 'node:vm';
import { consolidateTopProdutosFromPedidos } from '../src/components/comercial/historicoComprasClientePolicy.js';

// Exercita a consulta e a indicação de página parcial do JSX sem montar React.
const jsx = readFileSync(new URL('../src/components/comercial/Top10ProdutosCliente.jsx', import.meta.url), 'utf8');
const consultar = compileFunction(`
  ${jsx.match(/const PEDIDOS_TOP10_LIMIT\s*=[^;]+;/)[0]}
  const clienteId = 'cliente', groupId = 'grupo-cpa', empresaId = 'cpa';
  const sessionActorId = 'ator', sessionCacheKey = 'sessao';
  const { contextoValido = true, podeVisualizarHistorico = true } = acesso || {};
  const queryFn = ${jsx.match(/queryFn:\s*([\s\S]*?),\s*enabled:/)[1]};
  return queryFn({ signal }).then(pedidosPage => {
    ${jsx.match(/const pedidos\s*=[^;]+;/)[0]}
    ${jsx.match(/const paginaIncompleta\s*=[^;]+;/)[0]}
    return { pedidos, meta: pedidosPage.meta, paginaIncompleta };
  });
`, ['httpMode', 'filterInContext', 'loadPedidosHistoricoHttp', 'signal', 'acesso']);

const pedidos = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1, itens_revenda: [{ produto_id: 'A', quantidade: 1, valor_item: 1 }],
}));
pedidos.push({ id: 201, itens_revenda: [{ produto_id: 'B', quantidade: 1, valor_item: 250 }] });

async function consultarLegado(rows) {
  const chamadas = [];
  const resultado = await consultar(false, async (...args) => {
    chamadas.push(args);
    return rows.slice(0, args[3]);
  }, assert.fail);
  return { ...resultado, chamadas };
}

for (const total of [0, 199, 200]) {
  test(`Top 10 no legado com ${total} pedidos confirma a página completa`, async () => {
    const rows = pedidos.slice(0, total);
    const resultado = await consultarLegado(rows);
    assert.deepEqual(resultado.pedidos, rows);
    assert.deepEqual(resultado.meta, { limit: 200, offset: 0, total, hasMore: false });
    assert.equal(resultado.paginaIncompleta, false);
  });
}

test('O 201º pedido muda o líder global, mas fica fora do ranking parcial', async () => {
  const resultado = await consultarLegado(pedidos);
  assert.equal(resultado.paginaIncompleta, true);
  assert.deepEqual(resultado.chamadas, [['Pedido', { cliente_id: 'cliente' }, '-data_pedido', 201]]);
  assert.deepEqual(resultado.meta, { limit: 200, offset: 0, total: null, hasMore: true });
  assert.deepEqual(resultado.pedidos, pedidos.slice(0, 200));
  const ranking = (rows) => consolidateTopProdutosFromPedidos(rows, { limit: 10 }).map(p => [p.produto_id, p.valor_total]);
  assert.deepEqual(ranking(resultado.pedidos), [['A', 200]]);
  assert.deepEqual(ranking(pedidos), [['B', 250], ['A', 200]]);
});

test('Falha ou retorno não-array de filterInContext não vira histórico vazio', async () => {
  const falha = new Error('consulta indisponível');
  await assert.rejects(consultar(false, async () => { throw falha; }), falha);
  await assert.rejects(consultar(false, async () => ({ data: [] })));
});

test('Sem contexto ou sem permissão, não há leitura no legado nem no HTTP', async () => {
  for (const acesso of [{ contextoValido: false }, { podeVisualizarHistorico: false }]) {
    for (const http of [false, true]) {
      await assert.rejects(consultar(http, assert.fail, assert.fail, undefined, acesso), {
        code: 'TOP10_CONTEXT_DENIED',
      });
    }
  }
});

test('HTTP conserva escopo, limite de 200 e indicação parcial por hasMore ou total', async () => {
  const { signal } = new AbortController();
  const data = pedidos.slice(0, 200);
  for (const meta of [{ hasMore: true, total: null }, { hasMore: false, total: 201 }]) {
    const resultado = await consultar(true, assert.fail, async (args) => {
      assert.deepEqual(args, {
        clienteId: 'cliente', groupId: 'grupo-cpa', empresaId: 'cpa', signal,
        limit: 200, offset: 0, expectedActorId: 'ator', expectedSessionKey: 'sessao',
      });
      return { data, meta };
    }, signal);
    assert.deepEqual(resultado, { pedidos: data, meta, paginaIncompleta: true });
  }
});
