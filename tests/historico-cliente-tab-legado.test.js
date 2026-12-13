import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

// Executa a consulta e a derivação reais da aba, antes do JSX, com hooks simulados.
const source = readFileSync(new URL('../src/components/comercial/HistoricoClienteTab.jsx', import.meta.url), 'utf8');
const start = source.indexOf('const PEDIDOS_PAGE_LIMIT');
const end = source.indexOf('const contasList', start);
assert.ok(start >= 0 && end > start);
const body = source.slice(start, end).replace(/^export (default )?/gm, '');

async function historico(count, http = false) {
  const rows = Array.from({ length: count }, (_, i) => ({
    id: i, status: 'Entregue', valor_total: i === 50 ? 52 : 1,
    itens: [{ produto_id: 'produto', quantidade: 1, total: 1 }],
  }));
  let consulta;
  let page;
  const render = runInNewContext(body + '\nreturn { resolved, produtosFrequentes }; }\nHistoricoClienteTab', {
    useContextoVisual: () => ({
      contexto: 'empresa', empresaAtual: { id: 'A', group_id: 'grupo' },
      filterInContext(entity, filter, order, limit) {
        assert.equal(http, false);
        assert.equal(entity, 'Pedido');
        assert.equal(filter.cliente_id, 'cliente');
        assert.equal(order, '-data_pedido');
        assert.equal(limit, 51);
        return rows.slice(0, limit);
      },
    }),
    usePermissions: () => ({ hasPermission: key => key === 'Comercial.Pedido.visualizar' }),
    resolveErpBackendMode: () => http ? 'http' : 'local',
    readErpHttpSession: () => ({ actorId: 'ator' }),
    historicoSessionCacheKey: () => 'sessao',
    loadPedidosHistoricoHttp({ limit, empresaId }) {
      assert.equal(http, true);
      assert.equal(empresaId, 'A');
      assert.equal(limit, 50);
      return { data: rows.slice(0, limit), meta: { total: count, hasMore: count > limit } };
    },
    useMemo: fn => fn(),
    useQuery(options) {
      if (options.queryKey[0] !== 'historico-cliente-tab-pedidos') return {};
      consulta = options;
      return { data: page, isError: false };
    },
  });
  const props = { formData: { cliente_id: 'cliente' } };
  render(props);
  assert.equal(consulta.enabled, true);
  page = await consulta.queryFn({});
  return { page, ...render(props) };
}

for (const count of [0, 49, 50]) {
  test(`Histórico legado completo com ${count} pedidos`, async () => {
    const { page, resolved, produtosFrequentes } = await historico(count);
    assert.equal(page.meta.hasMore, false);
    assert.equal(resolved.moneyIncomplete, false);
    assert.equal(resolved.totalPedidos, count);
    assert.equal(resolved.valorTotalHistorico, count);
    assert.equal(resolved.ticketMedio, count ? 1 : 0);
    assert.equal(resolved.taxaEntrega, count ? 100 : 0);
    assert.equal(produtosFrequentes.length, count ? 1 : 0);
  });
}

for (const http of [false, true]) {
  test(`Histórico parcial ${http ? 'HTTP' : 'legado'} preserva só contagem comprovada`, async () => {
    const { page, resolved, produtosFrequentes } = await historico(51, http);
    assert.equal(page.data.length, 50);
    assert.equal(page.data.at(-1).id, 49);
    assert.equal(page.meta.hasMore, true);
    assert.equal(resolved.totalPedidos, http ? 51 : null);
    assert.equal(resolved.moneyIncomplete, true);
    assert.equal(resolved.ticketMedio, null);
    assert.equal(resolved.valorTotalHistorico, null);
    assert.equal(resolved.taxaEntrega, null);
    assert.equal(produtosFrequentes.length, 0);
  });
}
