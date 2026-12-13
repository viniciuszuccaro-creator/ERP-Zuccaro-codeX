import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileFunction } from 'node:vm';
import { consolidateTopProdutosFromPedidos } from '../src/components/comercial/historicoComprasClientePolicy.js';

// Executa a consulta e o efeito reais antes do JSX, sem montar React.
const fonte = readFileSync(new URL('../src/components/comercial/SugestoesProdutos.jsx', import.meta.url), 'utf8');
const inicio = fonte.indexOf('const PEDIDOS_SUGESTOES_LIMIT');
const fim = fonte.indexOf('if (!clienteId)', inicio);
assert.ok(inicio >= 0 && fim > inicio);
const corpo = fonte.slice(inicio, fim).replace('export default ', '');
const componente = compileFunction(`${corpo}
    return { paginaIncompleta, dadosPedidosDisponiveis };
  }
  return SugestoesProdutos;
`, ['useState', 'useQuery', 'useEffect', 'useContextoVisual', 'usePermissions', 'resolveErpBackendMode',
  'readErpHttpSession', 'historicoSessionCacheKey', 'loadPedidosHistoricoHttp', 'consolidateTopProdutosFromPedidos']);

const produtos = ['A', 'B'].map((id) => ({ id, status: 'Ativo', preco_venda: id === 'A' ? 2 : 1 }));
const pedidos = Array.from({ length: 101 }, (_, i) => ({
  id: i + 1,
  itens_revenda: [{ produto_id: i < 50 ? 'A' : 'B', quantidade: 1, preco_unitario: i < 50 ? 2 : 1 }],
}));

function preparar({ legado = assert.fail, http } = {}) {
  let consultar;
  let estado = {};
  let sugestoes = [];
  const render = componente(
    () => [sugestoes, (valor) => { sugestoes = typeof valor === 'function' ? valor(sugestoes) : valor; }],
    ({ queryKey, queryFn }) => {
      if (queryKey[0] === 'produtosSugestoesContexto') return { data: produtos };
      consultar = queryFn;
      return estado;
    },
    (efeito) => efeito(),
    () => ({ filterInContext: legado, contexto: 'empresa', grupoAtual: { id: 'grupo' }, empresaAtual: { id: 'CPA' } }),
    () => ({ hasPermission: (p) => p === 'Comercial.Pedido.visualizar' }),
    () => http ? 'http' : 'legado',
    () => ({ actorId: 'ator' }), () => 'sessao', http ?? assert.fail, consolidateTopProdutosFromPedidos,
  );
  render({ clienteId: 'cliente' });
  return {
    consultar,
    atualizar(proximo, itensAtuais = []) {
      estado = proximo;
      const flags = render({ clienteId: 'cliente', itensAtuais });
      return { ...flags, ranking: sugestoes.map((p) => [p.id, p.frequencia]) };
    },
  };
}

for (const n of [99, 100, 101]) {
  test(`Legado com ${n} pedidos usa somente os primeiros 100 para frequência`, async () => {
    const chamadas = [];
    const { consultar, atualizar } = preparar({ legado: (...args) => {
      chamadas.push(args);
      return pedidos.slice(0, n).slice(0, args[3]);
    } });
    const data = await consultar({});
    assert.deepEqual(data.meta, { limit: 100, offset: 0, total: n === 101 ? null : n, hasMore: n === 101 });
    assert.deepEqual(data.data, pedidos.slice(0, Math.min(n, 100)));
    const b = n === 99 ? 49 : 50;
    assert.deepEqual(atualizar({ data }), {
      paginaIncompleta: n === 101, dadosPedidosDisponiveis: true, ranking: [['A', 50], ['B', b]],
    });
    assert.deepEqual(atualizar({ data }, [{ produto_id: 'A' }]).ranking, [['B', b]]);
    if (n === 101) {
      assert.deepEqual(chamadas, [['Pedido', { cliente_id: 'cliente' }, '-data_pedido', 101]]);
      // Contraprova: incluir o pedido de sondagem inverteria a ordem.
      assert.deepEqual(atualizar({ data: { data: pedidos } }).ranking, [['B', 51], ['A', 50]]);
    }
  });
}

test('HTTP preserva escopo, sinal e página parcial do servidor', async () => {
  const signal = new AbortController().signal;
  const dataHttp = [0, 50, 51].map((i) => ({ itens: pedidos[i].itens_revenda }));
  const pagina = { data: dataHttp, meta: { total: 130, hasMore: true } };
  const { consultar, atualizar } = preparar({ http: (params) => {
    assert.equal(params.signal, signal);
    assert.deepEqual(params, {
      clienteId: 'cliente', groupId: 'grupo', empresaId: 'CPA', signal, limit: 100, offset: 0,
      expectedActorId: 'ator', expectedSessionKey: 'sessao',
    });
    return pagina;
  } });
  const data = await consultar({ signal });
  assert.deepEqual(data, pagina);
  assert.deepEqual(atualizar({ data }), {
    paginaIncompleta: true, dadosPedidosDisponiveis: true, ranking: [['B', 2], ['A', 1]],
  });
});

test('Falha e resposta inválida não viram histórico vazio confirmado', async () => {
  const erro = new Error('indisponível');
  const { consultar, atualizar } = preparar({ legado: async () => { throw erro; } });
  await assert.rejects(consultar({}), erro);
  await assert.rejects(preparar({ http: async () => { throw erro; } }).consultar({}), erro);
  await assert.rejects(preparar({ legado: () => null }).consultar({}));
  const anterior = { data: pedidos.slice(0, 1) };
  assert.deepEqual(atualizar({ data: anterior }).ranking, [['A', 1]]);
  assert.deepEqual(atualizar({ data: anterior, isError: true }), {
    paginaIncompleta: false, dadosPedidosDisponiveis: false, ranking: [],
  });
  const vazio = await preparar({ legado: () => [] }).consultar({});
  assert.deepEqual(vazio.meta, { limit: 100, offset: 0, total: 0, hasMore: false });
  assert.deepEqual(vazio.data, []);
  assert.deepEqual(await preparar({ http: () => vazio }).consultar({}), vazio);
  atualizar({ data: anterior });
  assert.deepEqual(atualizar({ data: vazio }), {
    paginaIncompleta: false, dadosPedidosDisponiveis: true, ranking: [],
  });
});
