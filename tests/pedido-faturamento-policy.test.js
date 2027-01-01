import {
  assertFaturamentoDentroDoPedido,
  evaluatePedidoCredito,
  pedidoJaTemReservaEstoque,
  pedidoJaTemSaidaEstoque,
  remainingValorFaturar,
  resolveStatusFaturamentoPedido,
} from '../src/components/lib/pedidoFaturamentoPolicy.js';
import { applyCodigoOnCreate } from '../src/api/localCadastroMasterPolicy.js';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const pedido = { id: 'ped-1', valor_total: 1000 };

test('partial billing keeps remaining balance on the order', () => {
  const notas = [{ id: 'nf-1', pedido_id: 'ped-1', valor_total: 400, status: 'Autorizada' }];
  assert.equal(remainingValorFaturar({ pedido, notasExistentes: notas }), 600);
  assert.equal(resolveStatusFaturamentoPedido({ pedido, notasExistentes: notas, notaNova: { valor_total: 200 } }), 'Faturado Parcial');
  assert.equal(resolveStatusFaturamentoPedido({ pedido, notasExistentes: notas, notaNova: { valor_total: 600 } }), 'Faturado');
});

test('billing above the order is blocked', () => {
  const notas = [{ id: 'nf-1', pedido_id: 'ped-1', valor_total: 800, status: 'Pendente' }];
  assert.throws(
    () => assertFaturamentoDentroDoPedido({ pedido, notasExistentes: notas, notaNova: { valor_total: 300 } }),
    /Faturamento acima do pedido bloqueado/,
  );
});

test('cancelled notes do not consume the remaining balance', () => {
  const notas = [{ id: 'nf-c', pedido_id: 'ped-1', valor_total: 1000, status: 'Cancelada' }];
  assert.equal(remainingValorFaturar({ pedido, notasExistentes: notas }), 1000);
});

test('pedido numbers are reserved with prefix on create, not invented in the form', () => {
  const record = applyCodigoOnCreate({
    entityName: 'Pedido',
    record: { group_id: 'local_grupo_cpa' },
    records: [{ numero_pedido: 'PED-000004' }],
    sequenceValue: 4,
  });
  assert.equal(record.numero_pedido, 'PED-000005');
});

test('credit evaluation fails closed without client, limit or alcada', () => {
  assert.equal(evaluatePedidoCredito({ pedido: { valor_total: 100 }, cliente: null }).aprovado, false);
  assert.equal(evaluatePedidoCredito({
    pedido: { cliente_id: 'c1', valor_total: 100 },
    cliente: { condicao_comercial: { limite_credito: 0 } },
  }).aprovado, false);
  assert.equal(evaluatePedidoCredito({
    pedido: { cliente_id: 'c1', valor_total: 100, limite_credito_override: true },
    cliente: { condicao_comercial: { limite_credito: 50 } },
    permitirOverride: false,
  }).aprovado, false);
  assert.equal(evaluatePedidoCredito({
    pedido: { cliente_id: 'c1', valor_total: 80, limite_credito_override: true, limite_credito_justificativa: 'ok' },
    cliente: { condicao_comercial: { limite_credito: 50, limite_credito_utilizado: 0 } },
    permitirOverride: true,
  }).aprovado, true);
  assert.equal(evaluatePedidoCredito({
    pedido: { cliente_id: 'c1', valor_total: 80 },
    cliente: { condicao_comercial: { limite_credito: 100, limite_credito_utilizado: 10 } },
  }).aprovado, true);
});

test('stock movement idempotency helpers detect reserva and saida', () => {
  const movimentos = [
    { tipo_movimento: 'reserva', origem_documento_id: 'ped-1', produto_id: 'p1' },
    { tipo_movimento: 'liberacao_reserva', origem_documento_id: 'ped-1', produto_id: 'p2' },
  ];
  assert.equal(pedidoJaTemReservaEstoque({ movimentos, pedidoId: 'ped-1', produtoId: 'p1' }), true);
  assert.equal(pedidoJaTemReservaEstoque({ movimentos, pedidoId: 'ped-1', produtoId: 'p2' }), false);
  assert.equal(pedidoJaTemSaidaEstoque({ movimentos, pedidoId: 'ped-1', produtoId: 'p2' }), true);
  assert.equal(pedidoJaTemSaidaEstoque({ movimentos, pedidoId: 'ped-1', produtoId: 'p1' }), false);
});

test('commercial billing persists the NF instead of logging it', async () => {
  const fechamento = await readFile(new URL('../src/components/comercial/FechamentoFinanceiroTab.jsx', import.meta.url), 'utf8');
  const fluxo = await readFile(new URL('../src/components/lib/useFluxoPedido.jsx', import.meta.url), 'utf8');
  const wizard = await readFile(new URL('../src/components/comercial/wizard/WizardEtapa1Cliente.jsx', import.meta.url), 'utf8');
  const form = await readFile(new URL('../src/components/comercial/PedidoForm.jsx', import.meta.url), 'utf8');
  const formCompleto = await readFile(new URL('../src/components/comercial/PedidoFormCompleto.jsx', import.meta.url), 'utf8');
  const central = await readFile(new URL('../src/components/comercial/CentralAprovacoesManager.jsx', import.meta.url), 'utf8');
  const stockFn = await readFile(new URL('../base44/functions/applyOrderStockMovements/entry.ts', import.meta.url), 'utf8');

  assert.doesNotMatch(fechamento, /console\.log\('Emitir NF-e'/);
  assert.match(fechamento, /assertFaturamentoDentroDoPedido/);
  assert.match(fechamento, /createInContext\('NotaFiscal'/);
  assert.match(fechamento, /disabled=\{isHttpBackendMode \|\| !contextoValido/);
  assert.match(fechamento, /onEmitir=\{async \(dadosNFe\) => \{\s*if \(isHttpBackendMode\) throw new Error\(faturamentoHttpIndisponivel\);/);
  assert.match(fluxo, /assertFaturamentoDentroDoPedido/);
  assert.match(fluxo, /reservarEstoqueItemAprovacao/);
  assert.match(fluxo, /evaluatePedidoCredito|validarLimiteCredito/);
  assert.doesNotMatch(fluxo, /Baixa automatica - Pedido .* aprovado/);
  assert.doesNotMatch(wizard, /PED-\$\{Date\.now/);
  assert.doesNotMatch(form, /PED-\$\{Date\.now/);
  assert.doesNotMatch(formCompleto, /applyOrderStockMovements/);
  assert.match(central, /validarLimiteCredito/);
  assert.doesNotMatch(central, /hasPermission\("Comercial", "Pedido", "editar"\)/);
  assert.match(stockFn, /modo: 'reserva'/);
  assert.match(stockFn, /Comercial\.Pedido\.aprovar/);
  assert.doesNotMatch(stockFn, /tipo_movimento: 'saida'/);
});

test('fechamento com reserva incompleta para antes de criar títulos ou entrega', async () => {
  const fluxo = await readFile(new URL('../src/components/lib/useFluxoPedido.jsx', import.meta.url), 'utf8');
  const start = fluxo.indexOf('export async function executarFechamentoCompleto(');
  const end = fluxo.indexOf('export async function validarEstoqueCompleto(', start);
  const writers = [];
  const errors = [];
  const run = new Function('normalizarContextoOperacao', 'reservarEstoqueItemAprovacao', 'createScoped',
    `${fluxo.slice(fluxo.indexOf('function agruparItensParaReserva('), fluxo.indexOf('async function reservarEstoqueItemAprovacao('))}
${fluxo.slice(start, end).replace('export ', '')}
return executarFechamentoCompleto;`)(
    () => ({ empresaId: 'empresa-teste', groupId: 'grupo-teste' }),
    async (item) => {
      if (item.produto_id === 'sem-saldo') throw new Error('Estoque insuficiente');
      return { produto_id: item.produto_id };
    },
    async (entity) => { writers.push(entity); return { id: 'registro-teste' }; },
  );
  const result = await run({
    id: 'pedido-teste',
    itens_revenda: [{ produto_id: 'com-saldo', quantidade: 1 }, { produto_id: 'sem-saldo', quantidade: 1 }],
  }, 'empresa-teste', { onError: error => errors.push(error.message) });
  assert.deepEqual(result.estoque.itens, [{ produto_id: 'com-saldo' }]);
  assert.equal(result.estoque.sucesso, false);
  assert.equal(result.financeiro.sucesso, false);
  assert.equal(result.logistica.sucesso, false);
  assert.deepEqual(writers, []);
  assert.deepEqual(errors, ['Reserva de estoque incompleta; pedido nao marcado como pronto para faturar.']);
});

test('reserva rejeita quantidade ou saldo inválido antes de movimentar estoque', async () => {
  const fluxo = await readFile(new URL('../src/components/lib/useFluxoPedido.jsx', import.meta.url), 'utf8');
  const start = fluxo.indexOf('async function reservarEstoqueItemAprovacao(');
  const end = fluxo.indexOf('\nasync function ', start + 1);
  const writes = [];
  const scoped = new Function('normalizarContextoOperacao', 'filterScoped', 'pedidoJaTemReservaEstoque', 'getUsuarioAtual', 'createScoped',
    `${fluxo.slice(start, end)}\nreturn reservarEstoqueItemAprovacao;`);
  for (const [quantity, stock, message] of [
    ['inválida', { estoque_atual: 10, estoque_reservado: 0 }, /Quantidade invalida/],
    [Infinity, { estoque_atual: 10, estoque_reservado: 0 }, /Quantidade invalida/],
    [1, { estoque_atual: 'inválido', estoque_reservado: 0 }, /Saldo de estoque invalido/],
    [1, { estoque_atual: 0, estoque_reservado: -1 }, /Saldo de estoque invalido/],
  ]) {
    const reserve = scoped(
      () => ({ groupId: 'grupo-teste', empresaId: 'empresa-teste' }),
      async (entity) => entity === 'Produto' ? [stock] : [],
      () => false,
      async () => ({}),
      async (entity) => { writes.push(entity); },
    );
    await assert.rejects(reserve({ produto_id: 'produto-teste', quantidade: quantity }, { id: 'pedido-teste' }, 'empresa-teste'), message);
  }
  assert.deepEqual(writes, []);
});

test('fechamento retoma estoque, financeiro e logística após falhas intermediárias', async () => {
  const fluxo = await readFile(new URL('../src/components/lib/useFluxoPedido.jsx', import.meta.url), 'utf8');
  const reserveStart = fluxo.indexOf('function agruparItensParaReserva(');
  const reserveEnd = fluxo.indexOf('\nasync function gerarOPAutomatica(', reserveStart);
  const closeStart = fluxo.indexOf('export async function executarFechamentoCompleto(');
  const closeEnd = fluxo.indexOf('export async function validarEstoqueCompleto(', closeStart);
  const scope = { groupId: 'grupo-teste', empresaId: 'empresa-teste' };
  const products = new Map([
    ['disponivel', { id: 'disponivel', estoque_atual: 2, estoque_reservado: 0 }],
    ['repor', { id: 'repor', estoque_atual: 0, estoque_reservado: 0 }],
  ]);
  const records = [];
  const statusUpdates = [];
  let failEntity = null;
  const run = new Function('normalizarContextoOperacao', 'filterScoped', 'pedidoJaTemReservaEstoque',
    'getUsuarioAtual', 'createScoped', 'updateScoped', 'auditar',
    `${fluxo.slice(reserveStart, reserveEnd)}\n${fluxo.slice(closeStart, closeEnd).replace('export ', '')}\nreturn executarFechamentoCompleto;`)(
    () => scope,
    async (entity, filter) => entity === 'Produto'
      ? [products.get(filter.id)]
      : records.filter(record => record.entity === entity && Object.entries(filter).every(([key, value]) => record[key] === value)),
    pedidoJaTemReservaEstoque,
    async () => ({ id: 'ator-teste' }),
    async (entity, data) => {
      if (entity === failEntity && (entity !== 'ContaReceber' || data.numero_parcela === '2/2')) throw new Error('Falha temporária');
      const row = { entity, id: `registro-${records.length + 1}`, ...data };
      records.push(row);
      return row;
    },
    async (entity, id, data) => {
      if (entity === 'Produto') Object.assign(products.get(id), data);
      if (entity === 'Pedido' && data.status) {
        if (failEntity === 'Pedido') throw new Error('Falha temporária');
        statusUpdates.push(data.status);
      }
      return { before: {}, updated: data };
    },
    async () => {},
  );
  const order = {
    id: 'pedido-teste',
    numero_pedido: 'P-1',
    valor_total: 20,
    numero_parcelas: 2,
    itens_revenda: [{ produto_id: 'disponivel', quantidade: 1 }, { produto_id: 'repor', quantidade: 1 }],
    itens_armado_padrao: [{ produto_id: 'disponivel', quantidade: 1 }],
  };

  const interrupted = await run(order, scope.empresaId);
  assert.equal(interrupted.estoque.sucesso, false);
  assert.deepEqual(records.map(row => row.entity), ['MovimentacaoEstoque']);
  assert.equal(records[0].quantidade, 2);
  records[0].quantidade = 1;
  const priorPartial = await run(order, scope.empresaId);
  assert.match(priorPartial.estoque.erros[0], /reserva existente difere/);
  assert.equal(priorPartial.financeiro.sucesso, false);
  records[0].quantidade = 2;
  products.get('repor').estoque_atual = 1;

  failEntity = 'ContaReceber';
  const financeFailure = await run(order, scope.empresaId);
  assert.equal(financeFailure.financeiro.sucesso, false);
  assert.equal(financeFailure.logistica.sucesso, false);
  assert.deepEqual(statusUpdates, []);
  assert.equal(records.filter(row => row.entity === 'ContaReceber').length, 1);
  assert.equal(records.filter(row => row.entity === 'Entrega').length, 0);

  failEntity = 'Entrega';
  const deliveryFailure = await run(order, scope.empresaId);
  assert.equal(deliveryFailure.financeiro.sucesso, true);
  assert.equal(deliveryFailure.logistica.sucesso, false);
  assert.deepEqual(statusUpdates, []);
  assert.equal(records.filter(row => row.entity === 'ContaReceber').length, 2);

  failEntity = 'Pedido';
  const statusFailure = await run(order, scope.empresaId);
  assert.equal(statusFailure.logistica.sucesso, true);
  assert.equal(statusFailure.status.sucesso, false);
  assert.equal(records.filter(row => row.entity === 'Entrega').length, 1);

  failEntity = null;
  const completed = await run(order, scope.empresaId);
  assert.equal(completed.status.sucesso, true);
  assert.deepEqual(statusUpdates, ['Pronto para Faturar']);
  assert.deepEqual(records.map(row => row.entity), ['MovimentacaoEstoque', 'MovimentacaoEstoque', 'ContaReceber', 'ContaReceber', 'Entrega']);
  assert.deepEqual(records.filter(row => row.entity === 'MovimentacaoEstoque').map(row => row.produto_id), ['disponivel', 'repor']);
  assert.deepEqual([...products.values()].map(row => row.estoque_reservado), [2, 1]);
});
