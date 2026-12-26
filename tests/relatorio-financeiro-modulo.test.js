import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  calcularRelatorioFinanceiro,
  dataCivilTitulo,
  filtrarTitulosRelatorio,
  formatarReaisDeCentavos,
  hojeCivilSaoPaulo,
  lerTitulosPaginados,
  tituloNoPeriodo,
  valorEmCentavos,
} from '../src/components/financeiro/relatorioFinanceiroCalculo.js';
import { createLocalEntityReadApi, runLocalEntityReadFunction } from '../src/api/localEntityReadApi.js';

const src = readFileSync(new URL('../src/components/financeiro/RelatorioFinanceiro.jsx', import.meta.url), 'utf8');

test('soma 10,10 e 10,20 em centavos e o rótulo preserva os centavos', () => {
  assert.equal(10.10 + 10.20, 20.299999999999997);
  assert.equal((10.25).toFixed(0), '10');
  const centavos = valorEmCentavos('10.10') + valorEmCentavos('10.20');
  assert.equal(centavos, 2030n);
  assert.equal(formatarReaisDeCentavos(centavos), '20,30');
  assert.equal(formatarReaisDeCentavos(valorEmCentavos(10.25)), '10,25');
  assert.match(src, /formatarReaisDeCentavos\(centavos\)/);
  assert.doesNotMatch(src, /toFixed\(0\)/);
});

test('período civil inclui vencimento com hora no dia final e exclui o dia seguinte', () => {
  const noDia = { data_vencimento: '2026-12-20T15:00:00.000Z' };
  const diaSeguinte = { data_vencimento: '2026-12-21T15:00:00.000Z' };
  assert.equal('2026-12-20T15:00:00.000Z' > '2026-12-20', true);
  assert.equal(tituloNoPeriodo(noDia, '2026-12-01', '2026-12-20'), true);
  assert.equal(tituloNoPeriodo(diaSeguinte, '2026-12-01', '2026-12-20'), false);
  const viradaUtc = { status: 'Pendente', valor: '10.25', data_vencimento: '2026-12-21T02:00:00.000Z' };
  assert.equal(dataCivilTitulo(viradaUtc.data_vencimento), '2026-12-20');
  assert.equal(tituloNoPeriodo(viradaUtc, '2026-12-01', '2026-12-20'), true);
  assert.equal(filtrarTitulosRelatorio([viradaUtc], { periodoInicio: '2026-12-01', periodoFim: '2026-12-20' }).length, 1);
});

test('título recebido com valor_recebido zero continua somando o valor do título', () => {
  const resultado = calcularRelatorioFinanceiro({
    receber: [{ status: 'Recebido', valor: 100, valor_recebido: 0, forma_recebimento: 'PIX' }],
  });
  assert.equal(resultado.dadosFormaPagamento[0].quantidade, 1);
  assert.equal(resultado.dadosFormaPagamento[0].centavos, 10000n);
  assert.equal(formatarReaisDeCentavos(resultado.dadosFormaPagamento[0].centavos), '100,00');
});

test('desconto que zera o líquido mantém recebimento zero e não volta ao valor do título', () => {
  const zerado = calcularRelatorioFinanceiro({
    receber: [{ status: 'Recebido', valor: 100, valor_recebido: 0, desconto: 100, juros: 0, multa: 0, forma_recebimento: 'PIX' }],
  });
  const parcial = calcularRelatorioFinanceiro({
    receber: [{ status: 'Recebido', valor: 100, valor_recebido: 40, desconto: 60, forma_recebimento: 'PIX' }],
  });
  assert.equal(zerado.dadosFormaPagamento[0].centavos, 0n);
  assert.equal(formatarReaisDeCentavos(zerado.dadosFormaPagamento[0].centavos), '0,00');
  assert.equal(parcial.dadosFormaPagamento[0].centavos, 4000n);
  assert.equal(formatarReaisDeCentavos(parcial.dadosFormaPagamento[0].centavos), '40,00');
});

test('provisão usa data civil de São Paulo e deixa o vencido fora do aging', () => {
  const referencia = new Date('2026-12-20T15:00:00-03:00');
  assert.equal(hojeCivilSaoPaulo(referencia), '2026-12-20');
  assert.equal(dataCivilTitulo('2026-12-20'), '2026-12-20');
  assert.equal(dataCivilTitulo('2026-12-20T00:00:00.000Z'), '2026-12-20');
  assert.equal(new Date('2026-12-20') < referencia, true);

  const resultado = calcularRelatorioFinanceiro({
    referencia,
    receber: [
      { status: 'Pendente', valor: '10.25', data_vencimento: '2026-12-19' },
      { status: 'Pendente', valor: '10.10', data_vencimento: '2026-12-20' },
      { status: 'Pendente', valor: '10.20', data_vencimento: '2026-12-20T00:00:00.000Z' },
      { status: 'Pendente', valor: '5.00', data_vencimento: '2027-01-19' },
      { status: 'Cancelado', valor: '99.00', data_vencimento: '2026-12-21' },
      { status: 'Recebido', valor: '7.00', valor_recebido: '7.00', forma_recebimento: 'PIX', data_vencimento: '2026-12-10' },
    ],
  });

  assert.equal(resultado.provisaoCentavos.ate30, 2530n);
  assert.equal(formatarReaisDeCentavos(resultado.provisaoCentavos.ate30), '25,30');
  assert.equal(resultado.dadosFormaPagamento[0].centavos, 700n);
  assert.equal(formatarReaisDeCentavos(resultado.dadosFormaPagamento[0].centavos), '7,00');
});

test('troca CPA para 3Z e de volta não mistura o recebido', () => {
  const titulos = [
    { id: 'cpa', status: 'Recebido', valor_recebido: '10.25', forma_recebimento: 'PIX', empresa_id: 'empresa-cpa', group_id: 'grupo-cpa', data_vencimento: '2026-12-10' },
    { id: '3z', status: 'Recebido', valor_recebido: '3.40', forma_recebimento: 'PIX', empresa_id: 'empresa-3z', group_id: 'grupo-cpa', data_vencimento: '2026-12-10' },
  ];
  const cpa = calcularRelatorioFinanceiro({
    receber: filtrarTitulosRelatorio(titulos, { empresaId: 'empresa-cpa', groupId: 'grupo-cpa' }),
  });
  const tresZ = calcularRelatorioFinanceiro({
    receber: filtrarTitulosRelatorio(titulos, { empresaId: 'empresa-3z', groupId: 'grupo-cpa' }),
  });
  const cpaDeNovo = calcularRelatorioFinanceiro({
    receber: filtrarTitulosRelatorio(titulos, { empresaId: 'empresa-cpa', groupId: 'grupo-cpa' }),
  });
  assert.equal(cpa.dadosFormaPagamento[0].centavos, 1025n);
  assert.equal(tresZ.dadosFormaPagamento[0].centavos, 340n);
  assert.equal(cpaDeNovo.dadosFormaPagamento[0].centavos, 1025n);
});

test('título recebido da segunda página entra no total paginado e some na leitura limitada', async () => {
  const titulos = Array.from({ length: 501 }, (_, index) => ({
    id: `cr-${index}`,
    status: 'Recebido',
    valor: index === 500 ? 10.25 : 1,
    valor_recebido: index === 500 ? 10.25 : 1,
    forma_recebimento: 'PIX',
    data_vencimento: index === 500 ? '2020-01-01' : '2026-06-01',
    group_id: 'grupo-cpa',
    empresa_id: 'empresa-cpa',
  }));
  const api = createLocalEntityReadApi('ContaReceber', {
    loadDb: () => ({ ContaReceber: titulos }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, list) => list,
    getStore: (db, name) => db[name] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (list, order) => {
      const sorted = [...list];
      if (order === '-data_vencimento') {
        sorted.sort((left, right) => String(right.data_vencimento).localeCompare(String(left.data_vencimento)) || String(right.id).localeCompare(String(left.id)));
      }
      return sorted;
    },
    listeners: new Map(),
  });
  const limitada = await runLocalEntityReadFunction('entityListSorted', {
    entityName: 'ContaReceber',
    filter: { group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' },
    sortField: 'data_vencimento',
    sortDirection: 'desc',
    limit: 5000,
  }, {
    expandFilter: (_entity, filter) => filter,
    listEntity: (_entity, filter, order, limit, skip) => api.filter(filter, order, limit, skip),
  });
  const paginada = await lerTitulosPaginados(
    (filter, order, limit, skip) => api.filter(filter, order, limit, skip),
    { group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' },
  );
  const totalLimitado = calcularRelatorioFinanceiro({ receber: limitada.data });
  const totalPaginado = calcularRelatorioFinanceiro({ receber: paginada });

  assert.equal(limitada.data.length, 500);
  assert.equal(limitada.data.some((row) => row.id === 'cr-500'), false);
  assert.equal(totalLimitado.dadosFormaPagamento[0].centavos, 50000n);
  assert.equal(paginada.length, 501);
  assert.equal(paginada.some((row) => row.id === 'cr-500'), true);
  assert.equal(totalPaginado.dadosFormaPagamento[0].centavos, 51025n);
  assert.equal(formatarReaisDeCentavos(totalPaginado.dadosFormaPagamento[0].centavos), '510,25');
  assert.match(src, /lerTitulosPaginados/);
  assert.match(src, /skip/);
  assert.doesNotMatch(src, /filterInContext\('ContaReceber'/);
  assert.match(src, /user\?\.id \|\| 'anon'/);
  assert.match(src, /data-estado="erro"/);
  assert.match(src, /data-estado="vazio"/);
  assert.match(src, /data-estado="negado"/);
  assert.match(src, /data-estado="sem-contexto"/);
  assert.match(src, /\{leituraPronta && \(/);
  assert.doesNotMatch(src, /leituraPronta \|\| !contextoValido \|\| !canViewRelatorio/);
  assert.match(src, /canViewRelatorio/);
});

test('página inválida após primeira página cheia rejeita o relatório sem liberar total parcial', async () => {
  const primeira = Array.from({ length: 200 }, (_, id) => ({ id: String(id), valor: 1, data_vencimento: '2026-12-22' }));
  for (const paginaInvalida of [null, { data: [] }, [null], [{}], [{ error: 'indisponível' }],
    [{ ...primeira[0], id: 'novo', valor_recebido: 'inválido' }]]) {
    await assert.rejects(
      lerTitulosPaginados(async (_filtro, _ordem, _limite, skip) => skip === 0 ? primeira : paginaInvalida, {}),
      { message: 'RELATORIO_FINANCEIRO_PAGINA_INVALIDA' },
    );
  }
  await assert.rejects(
    lerTitulosPaginados(async (_filtro, _ordem, _limite, skip) => skip === 0 ? primeira : [primeira[199]], {}),
    { message: 'RELATORIO_FINANCEIRO_PAGINA_SOBREPOSTA' },
  );
});

test('vencimento com dia impossível é recusado antes da normalização pelo Date', async () => {
  for (const data_vencimento of ['2026-02-30', '2026-02-30T00:00:00.000Z', '2025-02-29T15:00:00Z']) {
    assert.equal(dataCivilTitulo(data_vencimento), null);
    await assert.rejects(
      lerTitulosPaginados(async () => [{ id: 'sintetico', valor: 100, data_vencimento }], {}),
      { message: 'RELATORIO_FINANCEIRO_PAGINA_INVALIDA' },
    );
  }
  assert.equal(dataCivilTitulo('2024-02-29'), '2024-02-29');
  assert.equal(dataCivilTitulo('2024-02-29T00:00:00.000Z'), '2024-02-29');
});

test('vencimento com horário exige fuso explícito para compor o relatório', async () => {
  for (const data_vencimento of ['2026-12-21T01:00:00', '2026-12-21 01:00:00']) {
    assert.equal(dataCivilTitulo(data_vencimento), null);
    await assert.rejects(
      lerTitulosPaginados(async () => [{ id: 'sintetico', valor: 100, data_vencimento }], {}),
      { message: 'RELATORIO_FINANCEIRO_PAGINA_INVALIDA' },
    );
  }
  for (const timestamp of ['2026-12-21T01:00:00Z', '2026-12-20T22:00:00-03:00']) {
    assert.equal(dataCivilTitulo(timestamp), '2026-12-20');
    assert.equal(tituloNoPeriodo({ data_vencimento: timestamp }, '2026-12-01', '2026-12-20'), true);
  }
});


test('período invertido bloqueia os totais sem perder a leitura parcial de Receber', () => {
  const src = readFileSync('src/components/financeiro/RelatorioFinanceiro.jsx', 'utf8');
  assert.match(src, /const periodoInvalido = Boolean\(periodoInicio && periodoFim && periodoInicio > periodoFim\)/);
  assert.equal([...src.matchAll(/enabled: podeConsultar/g)].length, 2);
  assert.match(src, /const leituraPronta = podeConsultar && receberQuery.isSuccess/);
  assert.match(src, /data-estado="periodo-invalido"/);
});
