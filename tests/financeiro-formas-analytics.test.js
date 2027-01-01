import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('src/components/financeiro/DashboardFormasPagamento.jsx', 'utf8');

const hook = readFileSync('src/components/financeiro/formas-pagamento/useAnaliseFormasPagamento.js', 'utf8');
const relatorio = readFileSync('src/components/financeiro/RelatorioFormasPagamento.jsx', 'utf8');

test('dashboard e relatório compartilham o escopo, as permissões e as fontes', () => {
  assert.match(hook, /contextKey = \[user\?\.id, groupId, empresaId, scopeType, filtroEmpresa\]/);
  assert.match(hook, /analysisKey = \[\.\.\.contextKey, dataInicio, maxPages\]/);
  assert.equal(hook.match(/queryKey: \['[^']+', \.\.\.(?:contextKey|analysisKey)\]/g)?.length, 4);
  assert.match(hook, /user\?\.id && contextoValido && !isLoading && canViewDashboard && podeLerCatalogo/);
  assert.match(hook, /podeConsultar && podeVerPedidos && podeVerReceber && podeVerCaixa/);
  assert.equal(hook.match(/enabled: podeVerAnalise/g)?.length, 3);
  assert.match(hook, /analiseDisponivel = podeVerAnalise && consultas\.every\(consulta => consulta\.isSuccess\)/);
  assert.match(source, /\{analiseDisponivel && <>/);
  assert.match(relatorio, /useAnaliseFormasPagamento\(\{ dataInicio, maxPages: 4 \}\)/);
  assert.match(relatorio, /if \(!canExport\) return;/);
  assert.match(relatorio, /row\.map\(encodeCsvCell\)/);
  assert.doesNotMatch(relatorio, /base44\.entities/);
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
  const start = hook.indexOf('  async function consultarAmostra');
  const end = hook.indexOf('  const consultaFormas', start);
  const chamadas = [];
  const consultar = new Function('filterInContext', 'dataInicio', 'maxPages', hook.slice(start, end) + 'return consultarAmostra;')(
    async (...args) => {
      chamadas.push(args);
      return args[5] ? [{ id: 'segunda-pagina' }] : Array.from({ length: 500 }, () => ({ id: 'primeira-pagina' }));
    }, '2026-12-01', 2,
  );
  const linhas = await consultar('CaixaMovimento', '-data_movimento', 'data_movimento');
  assert.equal(linhas.length, 501);
  assert.deepEqual(chamadas, [
    ['CaixaMovimento', { data_movimento: { $gte: '2026-12-01' } }, '-data_movimento', 500, 'empresa_id', 0],
    ['CaixaMovimento', { data_movimento: { $gte: '2026-12-01' } }, '-data_movimento', 500, 'empresa_id', 500],
  ]);
});
