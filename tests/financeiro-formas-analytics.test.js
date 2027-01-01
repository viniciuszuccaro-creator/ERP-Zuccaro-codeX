import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('src/components/financeiro/DashboardFormasPagamento.jsx', 'utf8');

test('formas de pagamento vincula as quatro consultas ao ator e escopo ativos', () => {
  assert.match(source, /contextKey = \[user\?\.id, groupId, empresaId, scopeType, filtroEmpresa\]/);
  assert.equal(source.match(/queryKey: \['[^']+', \.\.\.contextKey\]/g)?.length, 4);
  assert.match(source, /user\?\.id && contextoValido && !isLoading && canViewDashboard/);
  assert.match(source, /podeConsultar && podeVerPedidos && podeVerReceber && podeVerCaixa/);
  assert.equal(source.match(/enabled: podeVerAnalise/g)?.length, 3);
  assert.match(source, /analiseDisponivel = podeVerAnalise && consultas\.every\(consulta => consulta\.isSuccess\)/);
  assert.match(source, /\{analiseDisponivel && <>/);
});

test('ranking de volume difere do ranking monetário e soma valores numéricos', () => {
  const start = source.indexOf('  const analisarUso');
  const end = source.indexOf('  const COLORS', start);
  const calculate = new Function('formasPagamento', 'pedidos', 'contasReceber', 'movimentosCaixa', 'analiseDisponivel',
    source.slice(start, end) + 'return { dadosAnalytics, rankingVolume };');
  const { dadosAnalytics, rankingVolume } = calculate(
    [{ descricao: 'A' }, { descricao: 'B' }],
    [{ forma_pagamento: 'A', valor_total: '100' }, { forma_pagamento: 'B', valor_total: '10' }],
    [{ forma_recebimento: 'B', valor_recebido: '5' }, { forma_recebimento: 'A', valor_recebido: 0, valor: 20 }],
    [{ forma_pagamento: 'B' }], true,
  );
  assert.deepEqual(dadosAnalytics.map(row => row.valor_total), [100, 15]);
  assert.deepEqual(rankingVolume.map(row => row.forma.descricao), ['B', 'A']);
});

test('a amostra respeita o limite Base44 de 500 registros por página', async () => {
  const start = source.indexOf('  async function consultarAmostra');
  const end = source.indexOf('  const consultaFormas', start);
  const chamadas = [];
  const consultar = new Function('filterInContext', source.slice(start, end) + 'return consultarAmostra;')(
    async (...args) => {
      chamadas.push(args);
      return args[5] ? [{ id: 'segunda-pagina' }] : Array.from({ length: 500 }, () => ({ id: 'primeira-pagina' }));
    },
  );
  const linhas = await consultar('CaixaMovimento', '-data_movimento');
  assert.equal(linhas.length, 501);
  assert.deepEqual(chamadas, [
    ['CaixaMovimento', {}, '-data_movimento', 500],
    ['CaixaMovimento', {}, '-data_movimento', 500, 'empresa_id', 500],
  ]);
});
