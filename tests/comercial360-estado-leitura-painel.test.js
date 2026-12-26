import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoLeituraPainel } from '../src/components/comercial/central-vendas-360/paineis/estadoLeituraPainel.js';

test('painéis distinguem carregamento, falha com ou sem cache e lista vazia confirmada', () => {
  assert.equal(estadoLeituraPainel({ isLoading: true }, 200), 'carregando');
  assert.equal(estadoLeituraPainel({ isError: true }, 200), 'indisponivel');
  assert.equal(estadoLeituraPainel({ isError: true, data: [{}] }, 40), 'indisponivel');
  assert.equal(estadoLeituraPainel({ isSuccess: true, data: [] }, 40), 'completa');
});

for (const limite of [40, 200]) {
  test(`painel com limite ${limite} distingue lista completa de amostra`, () => {
    const consulta = { isSuccess: true, data: Array.from({ length: limite }, () => ({})) };
    assert.equal(estadoLeituraPainel(consulta, limite), 'completa');
    consulta.data.push({});
    assert.equal(estadoLeituraPainel(consulta, limite), 'amostra');
  });
}

test('títulos HTTP usam os valores confirmados do pedido, inclusive com base local vazia', async () => {
  const { normalizarTitulosPedido } = await import('../src/components/comercial/central-vendas-360/paineis/titulosPedidoPainel.js');
  const pedido = 'pedido-empresa-a';
  const respostaHttp = [{ pedido_id: pedido, parcela: 1, valor: '100.00', valor_recebido: '25.00', saldo: '75.00' }];
  const titulos = normalizarTitulosPedido(respostaHttp, pedido);
  assert.equal(titulos[0].valor, '100.00');
  assert.equal(titulos[0].saldo, '75.00');
  assert.equal(titulos[0].status, 'Parcial');
  assert.deepEqual(normalizarTitulosPedido([], pedido), []);
  assert.throws(() => normalizarTitulosPedido(respostaHttp, 'pedido-empresa-b'), /inválida/);
  assert.throws(() => normalizarTitulosPedido([{ ...respostaHttp[0], valor: null }], pedido), /inválida/);
});
