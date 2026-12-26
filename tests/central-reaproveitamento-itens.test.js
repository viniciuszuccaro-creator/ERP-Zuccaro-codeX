import test from 'node:test';
import assert from 'node:assert/strict';
import {
  reaproveitarItensPedido,
  extrairItensPedidoParaReaproveitamento,
  totalizarItensNegociacao,
} from '../src/components/comercial/centralReaproveitamentoItens.js';

const pedido = {
  itens_revenda: [{ produto_id: 'p1', descricao: 'Arame', quantidade: 5, valor_unitario: 10, desconto_percentual: 20 }],
  itens_corte_dobra: [{ produto_id: 'p2', descricao: 'Estribo', quantidade: 10, valor_unitario: 8 }],
};

const produtosPorId = {
  p1: { id: 'p1', group_id: 'g1', empresa_id: 'e1', descricao: 'Arame Recozido', preco_venda: 14 },
  p2: { id: 'p2', group_id: 'g1', empresa_id: 'e9', empresas_compartilhadas_ids: ['e1'], preco_venda: 12 },
  pOutraEmp: { id: 'pOutraEmp', group_id: 'g1', empresa_id: 'e2', preco_venda: 99 },
};

test('reaproveitamento: recalcula preço oficial, zera desconto e preserva tipo', () => {
  const r = reaproveitarItensPedido({ pedido, produtosPorId, groupId: 'g1', empresaId: 'e1', timestamp: 100 });
  assert.equal(r.ok, true);
  assert.equal(r.itensSemPreco, 0);
  assert.equal(r.itens.length, 2);
  assert.deepEqual(
    {
      id: r.itens[0].id,
      valor_unitario: r.itens[0].valor_unitario,
      desconto_percentual: r.itens[0].desconto_percentual,
      valor_total: r.itens[0].valor_total,
      tipo: r.itens[0].tipo,
      preco_recalculado: r.itens[0].preco_recalculado,
    },
    { id: 'imp-100-0', valor_unitario: 14, desconto_percentual: 0, valor_total: 70, tipo: 'revenda', preco_recalculado: true }
  );
  assert.equal(r.itens[1].tipo, 'fabricacao');
  assert.equal(r.itens[1].valor_total, 120);
});

test('reaproveitamento: bloqueia catálogo indisponível, sem contexto ou pedido vazio', () => {
  assert.equal(reaproveitarItensPedido({ pedido, produtosPorId, groupId: null, empresaId: 'e1' }).ok, false);
  assert.equal(reaproveitarItensPedido({ pedido: {}, produtosPorId, groupId: 'g1', empresaId: 'e1' }).ok, false);
  const semCat = reaproveitarItensPedido({ pedido, produtosPorId: null, groupId: 'g1', empresaId: 'e1' });
  assert.equal(semCat.ok, false);
  assert.equal(semCat.itensSemPreco, 2);
});

test('reaproveitamento: produto de outra empresa ou sem preço nunca herda preço histórico', () => {
  const ped = {
    itens_revenda: [
      { produto_id: 'pOutraEmp', descricao: 'Restrito', quantidade: 3, valor_unitario: 50 },
      { produto_id: 'inexistente', descricao: 'Avulso', quantidade: 2, valor_unitario: 25 },
    ],
  };
  const r = reaproveitarItensPedido({ pedido: ped, produtosPorId, groupId: 'g1', empresaId: 'e1', timestamp: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.itensSemPreco, 2);
  assert.equal(r.itens[0].valor_unitario, 0);
  assert.equal(r.itens[0].preco_recalculado, false);
  assert.equal(r.itens[1].valor_total, 0);
});

test('extrair e totalizar: preserva armado e soma descontos corretamente', () => {
  const itens = extrairItensPedidoParaReaproveitamento({
    itens_armado_padrao: [{ descricao: 'Viga', quantidade: 2, valor_unitario: 100, desconto_percentual: 10 }],
  });
  assert.equal(itens.length, 1);
  assert.equal(itens[0].tipo, 'fabricacao');
  const t = totalizarItensNegociacao(itens);
  assert.equal(t.produtos, 200);
  assert.equal(t.desconto, 20);
  assert.equal(t.total, 180);
});
