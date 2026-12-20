import test from 'node:test';
import assert from 'node:assert/strict';
import { validarFechamentoNegociacao, diasAteSaoPaulo } from '../src/components/comercial/centralFechamentoValidacao.js';

const base = () => ({
  negociacao: {
    cliente_id: 'c1', cliente_nome: 'Cliente A', condicao_pagamento: '30 dias', origem: 'orcamento',
    registro: { data_validade: '2026-12-30' },
    itens: [{ produto_id: 'p1', descricao: 'Vergalhão', quantidade: 10, valor_unitario: 5, valor_total: 50 }],
  },
  cliente: { id: 'c1', status: 'Ativo', cpf_cnpj: '1', email: 'a@b.c' },
  produtosPorId: { p1: { estoque_atual: 20 } },
  limiteDescontoPercentual: 10,
  agora: new Date('2026-12-20T12:00:00Z'),
});
const st = (r, k) => r.checagens.find((c) => c.chave === k)?.status;

test('fechamento: caso válido não tem erros', () => {
  const r = validarFechamentoNegociacao(base());
  assert.equal(r.ok, true);
  assert.equal(st(r, 'estoque'), 'ok');
  assert.equal(st(r, 'desconto'), 'ok');
});

test('fechamento: cliente bloqueado, sem itens e sem pagamento geram erro', () => {
  const p = base();
  p.cliente.status = 'Bloqueado';
  p.negociacao.itens = [];
  p.negociacao.condicao_pagamento = '';
  const r = validarFechamentoNegociacao(p);
  assert.equal(r.ok, false);
  assert.deepEqual(r.erros.map((e) => e.chave).sort(), ['cliente', 'itens', 'pagamento']);
});

test('fechamento: saldo indisponível ou insuficiente é atenção, nunca ok', () => {
  const p = base();
  p.produtosPorId = null;
  assert.equal(st(validarFechamentoNegociacao(p), 'estoque'), 'atencao');
  const q = base();
  q.produtosPorId = { p1: { estoque_atual: 1 } };
  assert.equal(st(validarFechamentoNegociacao(q), 'estoque'), 'atencao');
  const s = base();
  s.produtosPorId = {};
  assert.equal(st(validarFechamentoNegociacao(s), 'estoque'), 'atencao');
});

test('fechamento: alçada de desconto não é inventada', () => {
  const p = base();
  p.negociacao.itens[0].valor_total = 40; // 20%
  assert.equal(validarFechamentoNegociacao(p).acimaDoLimite, true);
  assert.equal(st(validarFechamentoNegociacao(p), 'desconto'), 'atencao');
  p.limiteDescontoPercentual = null;
  const r = validarFechamentoNegociacao(p);
  assert.equal(r.acimaDoLimite, false);
  assert.match(r.checagens.find((c) => c.chave === 'desconto').detalhe, /não configurada/);
});

test('fechamento: validade usa dia civil de São Paulo', () => {
  // 2026-12-21T01:00Z ainda é 20/12 em SP
  const agora = new Date('2026-12-21T01:00:00Z');
  assert.equal(diasAteSaoPaulo('2026-12-20', agora), 0);
  assert.equal(diasAteSaoPaulo('2026-12-19', agora), -1);
  const p = base();
  p.negociacao.registro.data_validade = '2026-12-19';
  p.agora = agora;
  const r = validarFechamentoNegociacao(p);
  assert.equal(st(r, 'validade'), 'erro');
  p.negociacao.registro.data_validade = '2026-12-22';
  assert.equal(st(validarFechamentoNegociacao(p), 'validade'), 'atencao');
  p.negociacao.registro.data_validade = undefined;
  assert.equal(st(validarFechamentoNegociacao(p), 'validade'), 'erro');
});

test('fechamento: itens inválidos e desconto fora de faixa', () => {
  const p = base();
  p.negociacao.itens = [{ descricao: '', quantidade: 'x', valor_unitario: 0, desconto_percentual: 120 }];
  const r = validarFechamentoNegociacao(p);
  assert.ok(['dados_itens', 'faixa_desconto', 'quantidade', 'preco'].every((k) => st(r, k) === 'erro'));
});

test('fechamento: exige o mestre do cliente ativo de mesmo ID', () => {
  for (const cliente of [null, { id: 'c2', status: 'Ativo' }, { id: 'c1', status: 'BLOQUEADO' },
    { id: 'c1', status: 'Inativo' }, { id: 'c1', status: 'Ativo', ativo: false }]) {
    assert.equal(st(validarFechamentoNegociacao({ ...base(), cliente }), 'cliente'), 'erro');
  }
  assert.equal(st(validarFechamentoNegociacao({
    ...base(), cliente: { id: 'c1', status: ' ATIVO ' },
  }), 'cliente'), 'ok');
});

test('fechamento: rejeita datas inexistentes e preserva dia bissexto', () => {
  const agora = new Date('2027-02-25T12:00:00Z');
  for (const data of ['2027-02-30', '2027-02-29', '2027-04-31', '2027-02-30T12:00:00Z']) {
    assert.equal(diasAteSaoPaulo(data, agora), null);
  }
  assert.equal(diasAteSaoPaulo('2028-02-29', new Date('2028-02-28T12:00:00Z')), 1);
});
