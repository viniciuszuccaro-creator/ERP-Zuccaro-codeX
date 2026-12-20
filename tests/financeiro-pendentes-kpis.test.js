/**
 * Financeiro launchpad — Aprovações/Liquidações: amostra ≠ total; HTTP local ≠ oficial.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FINANCEIRO_PENDENTES_LIST_LIMIT,
  ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
  isFinanceiroPendentesSourceAuthoritative,
  deriveFinanceiroPendentesCount,
  formatFinanceiroPendentesBadge,
  invalidateCaixaOrdensLiquidacaoQueries,
  resolveOrdensLiquidacaoCoverage,
  resolveOrdensLiquidacaoDetailState,
} from '../src/components/financeiro/financeiroLaunchpadAccess.js';

test('detalhe liquidações: falha ≠ vazio confirmado ≠ 1 pendência', () => {
  assert.equal(resolveOrdensLiquidacaoDetailState({
    contextoValido: true,
    isLoading: false,
    isError: true,
    isSuccess: false,
    rows: undefined,
  }), 'unavailable');
  assert.equal(resolveOrdensLiquidacaoDetailState({
    contextoValido: true,
    isLoading: false,
    isError: false,
    isSuccess: true,
    rows: [],
  }), 'empty');
  assert.equal(resolveOrdensLiquidacaoDetailState({
    contextoValido: true,
    isLoading: false,
    isError: false,
    isSuccess: true,
    rows: [{ id: 'ord-1', status: 'Pendente' }],
  }), 'ready');
  assert.equal(resolveOrdensLiquidacaoDetailState({
    contextoValido: false,
    isLoading: false,
    isError: false,
    isSuccess: false,
    rows: [],
  }), 'unavailable');
});

test('cobertura liquidações: 99 confirmado; 100/101 no teto = amostra', () => {
  const c99 = resolveOrdensLiquidacaoCoverage({ rowCount: 99 });
  assert.equal(c99.amostraLimitada, false);
  assert.equal(c99.titleCount, '99');
  const c100 = resolveOrdensLiquidacaoCoverage({ rowCount: 100 });
  assert.equal(c100.amostraLimitada, true);
  assert.equal(c100.titleCount, '—');
  assert.match(c100.badge, /amostra/);
  // 101 no universo → página devolve 100 (teto)
  const page101 = resolveOrdensLiquidacaoCoverage({
    rowCount: Math.min(101, ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT),
  });
  assert.equal(page101.amostraLimitada, true);
  assert.equal(ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT, 100);
});

test('HTTP fora do piloto: fonte não autoritativa (não confiar no store local)', () => {
  assert.equal(isFinanceiroPendentesSourceAuthoritative('Pedido', {
    isHttpBackendMode: true,
    pilotEntities: ['Cliente'],
  }), false);
  assert.equal(isFinanceiroPendentesSourceAuthoritative('CaixaOrdemLiquidacao', {
    isHttpBackendMode: true,
    pilotEntities: new Set(['Marca']),
  }), false);
  assert.equal(isFinanceiroPendentesSourceAuthoritative('Pedido', {
    isHttpBackendMode: false,
    pilotEntities: [],
  }), true);
  assert.equal(isFinanceiroPendentesSourceAuthoritative('Pedido', {
    isHttpBackendMode: true,
    pilotEntities: ['Pedido'],
  }), true);
});

test('derive: HTTP não autoritativo → — (indisponível), não 0 falso', () => {
  const kpi = deriveFinanceiroPendentesCount({
    sample: [{ id: '1' }],
    authoritativeSource: false,
  });
  assert.equal(kpi.value, null);
  assert.equal(kpi.label, '—');
  assert.equal(kpi.state, 'unavailable');
});

test('derive: lista curta ok → zero confirmado e 1 confirmado', () => {
  const zero = deriveFinanceiroPendentesCount({
    sample: [],
    listStatus: 'ok',
    authoritativeSource: true,
  });
  assert.equal(zero.value, 0);
  assert.equal(zero.label, '0');
  assert.equal(zero.state, 'ok');

  const one = deriveFinanceiroPendentesCount({
    sample: [{ id: 'p1' }],
    listStatus: 'ok',
    authoritativeSource: true,
  });
  assert.equal(one.value, 1);
  assert.equal(one.label, '1');
});

test('derive: página cheia (50) sem count → indisponível (não falso 0)', () => {
  const sample = Array.from({ length: FINANCEIRO_PENDENTES_LIST_LIMIT }, (_, i) => ({ id: String(i) }));
  const kpi = deriveFinanceiroPendentesCount({
    sample,
    listStatus: 'ok',
    authoritativeSource: true,
  });
  assert.equal(kpi.value, null);
  assert.equal(kpi.label, '—');
  assert.equal(kpi.amostraLimitada, true);
});

test('derive: loading inicial → … ; count oficial vence amostra', () => {
  const loading = deriveFinanceiroPendentesCount({
    sample: [],
    listStatus: 'loading',
    authoritativeSource: true,
  });
  assert.equal(loading.label, '…');
  assert.equal(loading.state, 'loading');

  const withCount = deriveFinanceiroPendentesCount({
    sample: Array.from({ length: 50 }, (_, i) => ({ id: String(i) })),
    listStatus: 'ok',
    count: 51,
    countStatus: 'ok',
    authoritativeSource: true,
  });
  assert.equal(withCount.value, 51);
  assert.equal(withCount.amostraLimitada, true);
});

test('badge: loading / indisponível / >0 / zero', () => {
  assert.equal(formatFinanceiroPendentesBadge(null, 'loading'), '…');
  assert.equal(formatFinanceiroPendentesBadge(null, 'unavailable'), 'indisponível');
  assert.equal(formatFinanceiroPendentesBadge(3, 'ok'), '3 pendentes');
  assert.equal(formatFinanceiroPendentesBadge(0, 'ok'), null);
});

test('Financeiro.jsx: filtro Pendente em liquidações + derive/badge; Metricas usam labels', () => {
  const fin = readFileSync('src/pages/Financeiro.jsx', 'utf8');
  assert.match(fin, /status:\s*'Pendente'/);
  assert.match(fin, /deriveFinanceiroPendentesCount/);
  assert.match(fin, /formatFinanceiroPendentesBadge/);
  assert.match(fin, /isFinanceiroPendentesSourceAuthoritative/);
  assert.match(fin, /isHttpBackendMode/);
  assert.match(fin, /!contextoValido \|\| !liquidacaoSourceOk/);
  assert.match(fin, /contexto === 'grupo' \|\| estaNoGrupo/);
  assert.doesNotMatch(
    fin,
    /filtrarPorContexto\(\s*'CaixaOrdemLiquidacao',\s*\{\s*\},\s*'-created_date'/,
  );
  assert.doesNotMatch(fin, /status_ordem:\s*'Pendente'/);
  assert.doesNotMatch(fin, /empresasDoGrupo\?\.\[0\]\?\.group_id/);

  const access = readFileSync('src/components/financeiro/financeiroLaunchpadAccess.js', 'utf8');
  assert.match(access, /invalidateCaixaOrdensLiquidacaoQueries/);
  assert.match(access, /caixa-ordens-liquidacao-pendentes/);

  const keys = [];
  invalidateCaixaOrdensLiquidacaoQueries({
    invalidateQueries: ({ queryKey }) => keys.push(queryKey[0]),
  });
  assert.deepEqual(keys, [
    'caixa-ordens-liquidacao',
    'caixa-ordens-liquidacao-pendentes',
  ]);

  const metricas = readFileSync('src/components/financeiro/MetricasSecundariasLaunchpad.jsx', 'utf8');
  assert.match(metricas, /ordensLiquidacaoPendentesLabel/);
  assert.match(metricas, /totalPendentesAprovacaoLabel/);
  assert.match(metricas, /data-kpi="liquidacoes-pendentes"/);
  assert.match(metricas, /data-kpi="aprovacoes-pendentes"/);

  const ordens = readFileSync('src/components/financeiro/caixa-central/OrdensLiquidacaoPendentes.jsx', 'utf8');
  assert.match(ordens, /filterInContext\(\s*'CaixaOrdemLiquidacao',\s*\{\s*status:\s*'Pendente'\s*\}/);
  assert.match(ordens, /ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT/);
  assert.match(ordens, /buildFinanceiroQueryScopeKey/);
  assert.match(ordens, /Boolean\(groupId && empresaId\)/);
  assert.match(ordens, /isError:\s*ordensErro/);
  assert.match(ordens, /ordens-liquidacao-indisponivel/);
  assert.match(ordens, /ordens-liquidacao-cobertura/);
  assert.match(ordens, /detalheEstado === 'empty'/);
  assert.match(ordens, /ordens-liquidacao-vazio/);
  assert.match(ordens, /Ordem fora da lista pendente visível/);
  assert.match(ordens, /executeCaixaOrdemCancelamento/);
  assert.match(ordens, /executeOrdensPendentesLiquidacao/);
  assert.doesNotMatch(ordens, /valor_recebido: titulo\.valor_titulo/);
  assert.doesNotMatch(ordens, /valor_pago: titulo\.valor_titulo/);
  assert.doesNotMatch(
    ordens,
    /data:\s*ordensLiquidacao\s*=\s*\[\]/,
  );
  assert.doesNotMatch(
    ordens,
    /contextKey = empresaAtual\?\.id \|\| groupId/,
  );

  const central = readFileSync('src/components/comercial/CentralAprovacoesManager.jsx', 'utf8');
  assert.match(central, /status_aprovacao:\s*"pendente"/);
  assert.match(central, /status_aprovacao:\s*"aprovado"/);
  assert.match(central, /filterPedidoSemPersistirSort/);
  assert.match(central, /persistSort:\s*false/);
  assert.match(central, /pedidoDecisionSortMs/);
  assert.doesNotMatch(central, /localStorage\.getItem\(sortKey\)/);
  assert.doesNotMatch(central, /filterPedidoSemSequestrarSort/);
  assert.match(central, /status_aprovacao:\s*"aprovado".*"-data_aprovacao"/s);
  assert.match(central, /status_aprovacao:\s*"negado".*"-data_aprovacao"/s);
  assert.match(central, /invalidateCentralAprovacoesQueries/);
  assert.match(central, /formatPedidoDecisionDate/);
  assert.match(central, /formatCentralAprovacoesKpi/);
  assert.doesNotMatch(central, /pedidos\.filter\(p => p\.status_aprovacao === "pendente"\)/);

  const caixa = readFileSync('src/components/financeiro/CaixaCentral.jsx', 'utf8');
  assert.match(caixa, /serverFilter\.tipo_operacao = filtros\.tipo/);
  assert.match(caixa, /serverFilter\.origem = filtros\.origem/);
  assert.match(caixa, /caixaListaIndisponivel/);
  assert.match(caixa, /formatCaixaCentralTipoContador/);
  assert.match(caixa, /planCaixaCentralLiquidacao/);
  assert.match(caixa, /executeCaixaCentralLiquidacaoPlan/);
  assert.match(caixa, /filterInContext,/);
  assert.match(caixa, /caixaPodeLiquidar/);
  assert.match(caixa, /selecaoModalIds/);
  assert.match(caixa, /expectedIds: selecaoModalIds/);
  assert.match(caixa, /caixaCoverage\.badge/);
  assert.match(central, /historicoLinhas\.map/);
  assert.match(central, /resolveCentralAprovacoesHistoryRows/);
  assert.match(central, /Carregando histórico/);
});

test('histórico: leitura local real 500/501 — decisão recente e fallback created_date', async () => {
  const {
    createLocalEntityReadApi,
    sortLocalEntityRecords,
    pedidoDecisionSortMs,
  } = await import('../src/api/localEntityReadApi.js');

  const newest = {
    id: 'newest-decision',
    status_aprovacao: 'aprovado',
    created_date: '2020-01-01T00:00:00.000Z',
    data_aprovacao: '2026-12-13T12:00:00.000Z',
  };
  const withDates = Array.from({ length: 499 }, (_, i) => ({
    id: `d${i}`,
    status_aprovacao: 'aprovado',
    created_date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
    data_aprovacao: `2026-06-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
  }));
  // Sem data_aprovacao, created novembro — mesma regra da Central (fallback).
  const missingNov = {
    id: 'missing-nov',
    status_aprovacao: 'aprovado',
    created_date: '2026-11-01T00:00:00.000Z',
  };
  const juneDated = {
    id: 'june-dated',
    status_aprovacao: 'aprovado',
    created_date: '2026-01-15T00:00:00.000Z',
    data_aprovacao: '2026-06-20T00:00:00.000Z',
  };

  const deps = (rows) => ({
    loadDb: () => ({ Pedido: rows }),
    expandFilter: (_e, filter) => filter,
    applyReadScope: (_db, _e, list) => list,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter).every(([k, v]) => record[k] === v),
    sortRecords: sortLocalEntityRecords,
    listeners: new Map(),
  });

  // 500: newest + missingNov + 498 datados → missingNov fica (fallback nov > jun).
  const page500 = await createLocalEntityReadApi('Pedido', deps([
    ...withDates.slice(0, 498),
    missingNov,
    newest,
  ])).filter({ status_aprovacao: 'aprovado' }, '-data_aprovacao', 500);
  assert.equal(page500[0].id, 'newest-decision');
  assert.equal(page500[1].id, 'missing-nov');

  // 501: acrescenta junho datado — missingNov permanece (nov > jun); corte remove o mais antigo.
  const page501 = await createLocalEntityReadApi('Pedido', deps([
    ...withDates.slice(0, 498),
    missingNov,
    juneDated,
    newest,
  ])).filter({ status_aprovacao: 'aprovado' }, '-data_aprovacao', 500);
  assert.equal(page501.length, 500);
  assert.equal(page501[0].id, 'newest-decision');
  assert.equal(page501.some((r) => r.id === 'missing-nov'), true);
  assert.equal(page501.some((r) => r.id === 'june-dated'), true);

  // Histórico Central e sort local compartilham pedidoDecisionSortMs.
  assert.ok(pedidoDecisionSortMs(missingNov) > pedidoDecisionSortMs(juneDated));
  const historico = [missingNov, juneDated, newest]
    .sort((a, b) => pedidoDecisionSortMs(b) - pedidoDecisionSortMs(a));
  assert.deepEqual(historico.map((r) => r.id), ['newest-decision', 'missing-nov', 'june-dated']);
});

function extractCentralQueryOrder(source, status) {
  const match = source.match(new RegExp(
    `status_aprovacao: "${status}" \\}, "([^"]+)", CENTRAL_APROVACOES_LIST_LIMIT`,
  ));
  assert.ok(match, `consulta real ausente para ${status}`);
  return match[1];
}

function localPedidoDeps(rows, sortRecords) {
  return {
    loadDb: () => ({ Pedido: rows }),
    expandFilter: (_e, filter) => filter,
    applyReadScope: (_db, _e, list) => list,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter).every(([k, v]) => record[k] === v),
    sortRecords,
    listeners: new Map(),
  };
}

test('cada consulta real da Central: 500/501 aprovados e negados pela ordem do código', async () => {
  const { createLocalEntityReadApi, sortLocalEntityRecords } = await import('../src/api/localEntityReadApi.js');
  const central = readFileSync('src/components/comercial/CentralAprovacoesManager.jsx', 'utf8');

  for (const status of ['aprovado', 'negado']) {
    const order = extractCentralQueryOrder(central, status);
    assert.equal(order, '-data_aprovacao', `${status} deve ordenar por data_aprovacao`);
    const newest = {
      id: `${status}-newest`,
      status_aprovacao: status,
      created_date: '2020-01-01T00:00:00.000Z',
      data_aprovacao: '2026-12-13T12:00:00.000Z',
    };
    const older = Array.from({ length: 500 }, (_, i) => ({
      id: `${status}-old-${i}`,
      status_aprovacao: status,
      created_date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
      data_aprovacao: `2026-06-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
    }));
    const page500 = await createLocalEntityReadApi('Pedido', localPedidoDeps([...older.slice(0, 499), newest], sortLocalEntityRecords))
      .filter({ status_aprovacao: status }, order, 500);
    assert.equal(page500[0].id, newest.id);
    const page501 = await createLocalEntityReadApi('Pedido', localPedidoDeps([...older, newest], sortLocalEntityRecords))
      .filter({ status_aprovacao: status }, order, 500);
    assert.equal(page501.length, 500);
    assert.equal(page501[0].id, newest.id);

    const createdOrderPage = await createLocalEntityReadApi('Pedido', localPedidoDeps([...older, newest], sortLocalEntityRecords))
      .filter({ status_aprovacao: status }, '-created_date', 500);
    assert.equal(createdOrderPage.some((row) => row.id === newest.id), false);
  }
});

test('calendário: 30/02 e 29/02/2025 inválidos; 29/02/2024 válido; coluna sem fallback', async () => {
  const {
    parseStrictCalendarMs,
    formatPedidoDecisionDate,
    pedidoDecisionSortMs,
    createLocalEntityReadApi,
    sortLocalEntityRecords,
  } = await import('../src/api/localEntityReadApi.js');

  assert.equal(Number.isNaN(parseStrictCalendarMs('2026-02-30T00:00:00.000Z')), true);
  assert.equal(Number.isNaN(parseStrictCalendarMs('2025-02-29T00:00:00.000Z')), true);
  assert.equal(Number.isNaN(parseStrictCalendarMs('2024-02-29T00:00:00.000Z')), false);
  assert.equal(formatPedidoDecisionDate('2026-02-30T12:00:00.000Z'), '—');
  assert.equal(formatPedidoDecisionDate(null), '—');
  assert.notEqual(formatPedidoDecisionDate('2024-02-29T12:00:00.000Z'), '—');

  const impossibleNov = {
    id: 'impossible-nov',
    status_aprovacao: 'aprovado',
    data_aprovacao: '2026-02-30T00:00:00.000Z',
    updated_date: '2026-11-01T00:00:00.000Z',
    created_date: '2026-01-01T00:00:00.000Z',
  };
  const juneDated = {
    id: 'june-dated',
    status_aprovacao: 'aprovado',
    data_aprovacao: '2026-06-20T00:00:00.000Z',
    created_date: '2026-01-15T00:00:00.000Z',
  };
  assert.ok(pedidoDecisionSortMs(impossibleNov) > pedidoDecisionSortMs(juneDated));
  assert.equal(formatPedidoDecisionDate(impossibleNov.data_aprovacao), '—');

  const filler = Array.from({ length: 499 }, (_, i) => ({
    id: `f${i}`,
    status_aprovacao: 'aprovado',
    data_aprovacao: `2026-06-${String((i % 28) + 1).padStart(2, '0')}T00:00:00.000Z`,
    created_date: '2026-01-01T00:00:00.000Z',
  }));
  const extraJune = {
    id: 'extra-june',
    status_aprovacao: 'aprovado',
    data_aprovacao: '2026-06-21T00:00:00.000Z',
    created_date: '2026-01-02T00:00:00.000Z',
  };
  const page501 = await createLocalEntityReadApi('Pedido', {
    loadDb: () => ({ Pedido: [...filler, extraJune, impossibleNov] }),
    expandFilter: (_e, filter) => filter,
    applyReadScope: (_db, _e, list) => list,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter).every(([k, v]) => record[k] === v),
    sortRecords: sortLocalEntityRecords,
    listeners: new Map(),
  }).filter({ status_aprovacao: 'aprovado' }, '-data_aprovacao', 500);
  assert.equal(page501.some((row) => row.id === 'impossible-nov'), true);
});

test('Central KPIs: falha ≠ vazio; 499 confirmado; 500/501 amostra', async () => {
  const {
    resolveCentralAprovacoesListState,
    resolveCentralAprovacoesHistoryState,
    resolveCentralAprovacoesHistoryRows,
    resolveCentralAprovacoesCoverage,
    formatCentralAprovacoesKpi,
    invalidateCentralAprovacoesQueries,
  } = await import('../src/components/comercial/centralAprovacoesQueryPolicy.js');

  assert.equal(resolveCentralAprovacoesListState({
    contextoValido: true, isLoading: false, isError: true, isSuccess: false, rows: undefined,
  }), 'unavailable');
  assert.equal(resolveCentralAprovacoesListState({
    contextoValido: true, isLoading: false, isError: false, isSuccess: true, rows: [],
  }), 'empty');
  assert.equal(formatCentralAprovacoesKpi({ state: 'unavailable', rowCount: 0 }), '—');
  assert.equal(formatCentralAprovacoesKpi({ state: 'empty', rowCount: 0 }), '0');
  assert.equal(resolveCentralAprovacoesCoverage({ rowCount: 499 }).titleCount, '499');
  assert.equal(resolveCentralAprovacoesCoverage({ rowCount: 500 }).titleCount, '—');
  assert.equal(resolveCentralAprovacoesCoverage({ rowCount: 500 }).amostraLimitada, true);
  assert.equal(resolveCentralAprovacoesHistoryState({
    aprovadosState: 'loading', negadosState: 'loading', rowCount: 0,
  }), 'loading');
  assert.equal(resolveCentralAprovacoesHistoryState({
    aprovadosState: 'ready', negadosState: 'loading', rowCount: 3,
  }), 'loading');
  assert.equal(resolveCentralAprovacoesHistoryState({
    aprovadosState: 'unavailable', negadosState: 'ready', rowCount: 2,
  }), 'unavailable');
  assert.equal(resolveCentralAprovacoesHistoryState({
    aprovadosState: 'empty', negadosState: 'empty', rowCount: 0,
  }), 'empty');
  const cachedRows = [{ id: 'cache-1' }, { id: 'cache-2' }];
  assert.deepEqual(resolveCentralAprovacoesHistoryRows({
    historyState: 'loading', rows: cachedRows,
  }), []);
  assert.deepEqual(resolveCentralAprovacoesHistoryRows({
    historyState: 'unavailable', rows: cachedRows,
  }), []);
  assert.deepEqual(resolveCentralAprovacoesHistoryRows({
    historyState: 'ready', rows: cachedRows,
  }), cachedRows);

  const keys = [];
  invalidateCentralAprovacoesQueries({
    invalidateQueries: ({ queryKey }) => keys.push(queryKey[0]),
  });
  assert.deepEqual(keys, ['pedidos-aprovacoes-contexto', 'pedidos-pendentes-aprovacao']);

  for (const [before, after] of [[1, 0], [2, 1], [50, 49]]) {
    const pending = Array.from({ length: before }, (_, i) => ({ id: `p${i}`, status_aprovacao: 'pendente' }));
    pending[0].status_aprovacao = 'aprovado';
    assert.equal(pending.filter((row) => row.status_aprovacao === 'pendente').length, after);
  }
});

test('Caixa: tipo/origem no servidor encontra a 201ª; filtro depois do corte perde', async () => {
  const { createLocalEntityReadApi } = await import('../src/api/localEntityReadApi.js');
  const noise = Array.from({ length: 200 }, (_, i) => ({
    id: `n${i}`,
    status: 'Pendente',
    tipo_operacao: 'Pagamento',
    origem: 'Outra',
    created_date: `2026-01-01T00:00:${String(i % 60).padStart(2, '0')}.000Z`,
  }));
  const target = {
    id: 'target-201',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Pedido',
    created_date: '2020-01-01T00:00:00.000Z',
  };
  const deps = {
    loadDb: () => ({ CaixaOrdemLiquidacao: [...noise, target] }),
    expandFilter: (_e, filter) => filter,
    applyReadScope: (_db, _e, list) => list,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter).every(([k, v]) => record[k] === v),
    sortRecords: (rows) => [...rows].sort((a, b) => String(b.created_date).localeCompare(String(a.created_date))),
    listeners: new Map(),
  };
  const api = createLocalEntityReadApi('CaixaOrdemLiquidacao', deps);
  const afterCut = (await api.filter({ status: 'Pendente' }, '-created_date', 200))
    .filter((row) => row.tipo_operacao === 'Recebimento' && row.origem === 'Pedido');
  assert.equal(afterCut.length, 0);
  const beforeCut = await api.filter({
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Pedido',
  }, '-created_date', 200);
  assert.equal(beforeCut.length, 1);
  assert.equal(beforeCut[0].id, 'target-201');
});

test('Caixa Central: falha ≠ zero; vazio 0; 199 confirmado; 200/201 amostra', async () => {
  const {
    CAIXA_CENTRAL_LIST_LIMIT,
    formatCaixaCentralTipoContador,
    resolveCaixaCentralCoverage,
    resolveCaixaCentralListState,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const { createLocalEntityReadApi } = await import('../src/api/localEntityReadApi.js');

  assert.equal(CAIXA_CENTRAL_LIST_LIMIT, 200);
  assert.equal(resolveCaixaCentralListState({
    contextoValido: true, isLoading: false, isError: true, isSuccess: false, rows: undefined,
  }), 'unavailable');
  assert.equal(formatCaixaCentralTipoContador({
    state: 'unavailable', tipoCount: 0, rowCount: 0,
  }), '—');
  assert.equal(resolveCaixaCentralListState({
    contextoValido: true, isLoading: false, isError: false, isSuccess: true, rows: [],
  }), 'empty');
  assert.equal(formatCaixaCentralTipoContador({
    state: 'empty', tipoCount: 0, rowCount: 0,
  }), '0');

  const makeRows = (n, tipo) => Array.from({ length: n }, (_, i) => ({
    id: `${tipo}-${i}`,
    status: 'Pendente',
    tipo_operacao: tipo,
    origem: 'Pedido',
    created_date: `2026-01-01T00:00:${String(i % 60).padStart(2, '0')}.000Z`,
  }));
  const depsFor = (rows) => ({
    loadDb: () => ({ CaixaOrdemLiquidacao: rows }),
    expandFilter: (_e, filter) => filter,
    applyReadScope: (_db, _e, list) => list,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter).every(([k, v]) => record[k] === v),
    sortRecords: (list) => [...list].sort((a, b) => String(b.created_date).localeCompare(String(a.created_date))),
    listeners: new Map(),
  });

  const page199 = await createLocalEntityReadApi('CaixaOrdemLiquidacao', depsFor([
    ...makeRows(198, 'Pagamento'),
    { id: 'rec-199', status: 'Pendente', tipo_operacao: 'Recebimento', origem: 'Pedido', created_date: '2020-01-01T00:00:00.000Z' },
  ])).filter({ status: 'Pendente' }, '-created_date', 200);
  assert.equal(page199.length, 199);
  assert.equal(resolveCaixaCentralCoverage({ rowCount: page199.length }).amostraLimitada, false);
  assert.equal(formatCaixaCentralTipoContador({
    state: 'ready',
    tipoCount: page199.filter((row) => row.tipo_operacao === 'Recebimento').length,
    rowCount: page199.length,
  }), '1');

  const mixed201 = [
    ...makeRows(200, 'Pagamento'),
    { id: 'rec-201', status: 'Pendente', tipo_operacao: 'Recebimento', origem: 'Pedido', created_date: '2020-01-01T00:00:00.000Z' },
  ];
  const page200 = await createLocalEntityReadApi('CaixaOrdemLiquidacao', depsFor(mixed201))
    .filter({ status: 'Pendente' }, '-created_date', 200);
  assert.equal(page200.length, 200);
  assert.equal(page200.some((row) => row.id === 'rec-201'), false);
  assert.equal(resolveCaixaCentralCoverage({ rowCount: page200.length }).titleCount, '—');
  assert.equal(resolveCaixaCentralCoverage({ rowCount: page200.length }).badge, 'amostra ≤200');
  assert.equal(formatCaixaCentralTipoContador({
    state: 'ready',
    tipoCount: page200.filter((row) => row.tipo_operacao === 'Recebimento').length,
    rowCount: page200.length,
  }), '—');
  assert.equal(formatCaixaCentralTipoContador({
    state: 'ready',
    tipoCount: page200.filter((row) => row.tipo_operacao === 'Pagamento').length,
    rowCount: page200.length,
  }), '—');
});

test('Caixa Central: liquidar lote R$30+R$70 soma 100; seleção divergente ou falha = zero escritas', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');

  const ordem30 = {
    id: 'ord-30',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 30,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaReceber' }],
  };
  const ordem70 = {
    id: 'ord-70',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Venda Direta',
    valor_total: 70,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-70', tipo_titulo: 'ContaReceber' }],
  };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 };
  const user = { id: 'u1', full_name: 'Synthetic' };
  const scopedTitles = {
    't-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
    't-70': { id: 't-70', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 70 },
  };
  const scopedOrders = {
    'ord-30': ordem30,
    'ord-70': ordem70,
  };
  const filterInContext = async (entity, criterios = {}) => {
    const row = entity === 'CaixaOrdemLiquidacao'
      ? scopedOrders[criterios.id]
      : scopedTitles[criterios.id];
    return row ? [row] : [];
  };

  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-30', 'ord-70'],
    visibleOrders: [ordem30, ordem70],
    dados,
  });
  assert.equal(plan.items[0].titulos[0].valor_pago, 30);
  assert.equal(plan.items[1].titulos[0].valor_pago, 70);
  assert.equal(plan.items[0].valor_liquido + plan.items[1].valor_liquido, 100);

  const writes = [];
  const audits = [];
  await executeCaixaCentralLiquidacaoPlan({
    plan,
    updateInContext: async (...args) => { writes.push(args); },
    filterInContext,
    createAudit: async (row) => { audits.push(row); },
    user,
    dados,
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  const titlePays = writes
    .filter((row) => row[0] === 'ContaReceber')
    .map((row) => row[2].valor_recebido);
  assert.deepEqual(titlePays, [30, 70]);
  assert.equal(titlePays.reduce((sum, value) => sum + value, 0), 100);
  assert.equal(writes.filter((row) => row[0] === 'ContaReceber').every((row) => row[2].status === 'Recebido'), true);
  assert.deepEqual(audits.map((row) => row.detalhes.valor_liquido), [30, 70]);

  const divergentWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'ready',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: ['ord-30', 'ord-70'],
        visibleOrders: [ordem70],
        dados: { ...dados, valor_recebido: 70 },
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { divergentWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /Seleção divergente/,
  );
  assert.deepEqual(divergentWrites, []);

  const unavailableWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'unavailable',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: ['ord-70'],
        visibleOrders: [ordem70],
        dados: { ...dados, valor_recebido: 70 },
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { unavailableWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /indisponível/,
  );
  assert.deepEqual(unavailableWrites, []);

  const discounted = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-30', 'ord-70'],
    expectedIds: ['ord-30', 'ord-70'],
    visibleOrders: [ordem30, ordem70],
    dados: { ...dados, desconto: 10 },
  });
  assert.equal(discounted.items[0].titulos[0].valor_pago, 27);
  assert.equal(discounted.items[1].titulos[0].valor_pago, 63);
  assert.equal(
    discounted.items[0].titulos[0].valor_pago + discounted.items[1].titulos[0].valor_pago,
    90,
  );

  const prunedWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'ready',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: ['ord-30'],
        expectedIds: ['ord-30', 'ord-70'],
        visibleOrders: [ordem30],
        dados,
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { prunedWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /Seleção divergente/,
  );
  assert.deepEqual(prunedWrites, []);

  const six = Array.from({ length: 6 }, (_, index) => ({
    id: `ord-eq-${index}`,
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 1,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: `t-eq-${index}`, tipo_titulo: 'ContaReceber', valor_titulo: 1 }],
  }));
  const rounded = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: six.map((ordem) => ordem.id),
    visibleOrders: six,
    dados: { forma_pagamento: 'PIX', valor_recebido: 0.09, acrescimo: 0, desconto: 0 },
  });
  const roundedPays = rounded.items.map((item) => item.titulos[0].valor_pago);
  assert.equal(roundedPays.every((value) => value > 0), true);
  assert.equal(Math.round(roundedPays.reduce((sum, value) => sum + value, 0) * 100) / 100, 0.09);

  const four = six.slice(0, 4);
  const fourPlan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: four.map((ordem) => ordem.id),
    visibleOrders: six,
    dados: { forma_pagamento: 'PIX', valor_recebido: 0.06, acrescimo: 0, desconto: 0 },
  });
  const fourPays = fourPlan.items.map((item) => item.titulos[0].valor_pago);
  assert.equal(fourPays.every((value) => value > 0), true);
  assert.equal(Math.round(fourPays.reduce((sum, value) => sum + value, 0) * 100) / 100, 0.06);

  const tinyFace = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-tiny', 'ord-big'],
    visibleOrders: [
      {
        ...ordem30,
        id: 'ord-tiny',
        valor_total: 0.01,
        titulos_vinculados: [{ titulo_id: 't-tiny', tipo_titulo: 'ContaReceber', valor_titulo: 0.01 }],
      },
      {
        ...ordem70,
        id: 'ord-big',
        valor_total: 100,
        titulos_vinculados: [{ titulo_id: 't-big', tipo_titulo: 'ContaReceber', valor_titulo: 100 }],
      },
    ],
    dados: { forma_pagamento: 'PIX', valor_recebido: 0.02, acrescimo: 0, desconto: 0 },
  });
  assert.equal(tinyFace.items.every((item) => item.titulos[0].valor_pago > 0), true);
  assert.equal(
    Math.round(tinyFace.items.reduce((sum, item) => sum + item.titulos[0].valor_pago, 0) * 100) / 100,
    0.02,
  );

  const zeroWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'ready',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: six.slice(0, 3).map((ordem) => ordem.id),
        visibleOrders: six,
        dados: { forma_pagamento: 'PIX', valor_recebido: 0.02, acrescimo: 0, desconto: 0 },
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { zeroWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /ratear/,
  );
  assert.deepEqual(zeroWrites, []);

  const emptyWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'ready',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: ['ord-30', 'ord-empty'],
        visibleOrders: [
          ordem30,
          {
            ...ordem70,
            id: 'ord-empty',
            titulos_vinculados: [],
          },
        ],
        dados,
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { emptyWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /sem títulos vinculados/,
  );
  assert.deepEqual(emptyWrites, []);

  const craftedWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan: {
        items: [{
          ordem: ordem30,
          titulos: [{ entity: 'ContaReceber', titulo_id: 't-30', valor_pago: 0 }],
          valor_liquido: 0,
        }],
      },
      updateInContext: async (...args) => { craftedWrites.push(args); },
      filterInContext,
      createAudit: async () => {},
      user,
      dados,
    }),
    /ratear/,
  );
  assert.deepEqual(craftedWrites, []);

  const emptyPlanWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan: {
        items: [{
          ordem: { ...ordem70, id: 'ord-empty', titulos_vinculados: [] },
          titulos: [],
          valor_liquido: 70,
        }],
      },
      updateInContext: async (...args) => { emptyPlanWrites.push(args); },
      filterInContext,
      createAudit: async () => {},
      user,
      dados,
    }),
    /sem títulos vinculados/,
  );
  assert.deepEqual(emptyPlanWrites, []);

  const foreignWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { foreignWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          const ordem = criterios.id === 'ord-30' ? ordem30 : ordem70;
          return [ordem];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e2',
          status: 'Pendente',
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /fora do contexto/,
  );
  assert.deepEqual(foreignWrites, []);

  const missingLoaderWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { missingLoaderWrites.push(args); },
      createAudit: async () => {},
      user,
      dados,
    }),
    /fora do contexto/,
  );
  assert.deepEqual(missingLoaderWrites, []);

  const titleFailWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (entity, id, data) => {
        titleFailWrites.push([entity, id, data]);
        if (entity === 'ContaReceber') throw new Error('Permissao negada para baixar em ContaReceber.');
      },
      filterInContext,
      createAudit: async () => {},
      user,
      dados,
    }),
    /Permissao negada/,
  );
  assert.equal(titleFailWrites.some((row) => row[0] === 'CaixaOrdemLiquidacao'), false);
  assert.equal(writes[0][0], 'ContaReceber');
  assert.equal(writes[0][2].empresa_id, 'e1');

  const settledWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { settledWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          const ordem = criterios.id === 'ord-30' ? ordem30 : ordem70;
          return [ordem];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pago',
          valor_pago: 30,
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /já baixado/,
  );
  assert.deepEqual(settledWrites, []);

  const liquidatedWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { liquidatedWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          const ordem = criterios.id === 'ord-30' ? ordem30 : ordem70;
          return [{ ...ordem, status: 'Liquidado' }];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /não está pendente/,
  );
  assert.deepEqual(liquidatedWrites, []);

  const receivedWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { receivedWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          const ordem = criterios.id === 'ord-30' ? ordem30 : ordem70;
          return [ordem];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Recebido',
          valor_recebido: 30,
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /já baixado/,
  );
  assert.deepEqual(receivedWrites, []);

  const overdueWrites = [];
  await executeCaixaCentralLiquidacaoPlan({
    plan,
    updateInContext: async (...args) => { overdueWrites.push(args); },
    filterInContext: async (entity, criterios = {}) => {
      if (entity === 'CaixaOrdemLiquidacao') {
        const ordem = criterios.id === 'ord-30' ? ordem30 : ordem70;
        return [ordem];
      }
      return [{
        id: criterios.id,
        group_id: 'g1',
        empresa_id: 'e1',
        status: 'Atrasado',
        valor: criterios.id === 't-70' ? 70 : 30,
        valor_pago: 0,
        valor_recebido: 0,
      }];
    },
    createAudit: async () => {},
    user,
    dados,
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  assert.deepEqual(
    overdueWrites.filter((row) => row[0] === 'ContaReceber').map((row) => row[2].valor_recebido),
    [30, 70],
  );

  const extraTitleWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan: {
        items: [{
          ordem: ordem30,
          titulos: [{ entity: 'ContaReceber', titulo_id: 't-30', valor_pago: 30 }],
          valor_liquido: 30,
        }],
      },
      updateInContext: async (...args) => { extraTitleWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          return [{
            ...ordem30,
            titulos_vinculados: [
              { titulo_id: 't-30', tipo_titulo: 'ContaReceber' },
              { titulo_id: 't-extra', tipo_titulo: 'ContaReceber' },
            ],
          }];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /sem títulos vinculados/,
  );
  assert.deepEqual(extraTitleWrites, []);

  const duplicateTitleWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan: {
        items: [{
          ordem: {
            ...ordem30,
            titulos_vinculados: [
              { titulo_id: 't-30', tipo_titulo: 'ContaReceber' },
              { titulo_id: 't-30', tipo_titulo: 'ContaReceber' },
            ],
          },
          titulos: [
            { entity: 'ContaReceber', titulo_id: 't-30', valor_pago: 15 },
            { entity: 'ContaReceber', titulo_id: 't-30', valor_pago: 15 },
          ],
          valor_liquido: 30,
        }],
      },
      updateInContext: async (...args) => { duplicateTitleWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          return [{
            ...ordem30,
            titulos_vinculados: [
              { titulo_id: 't-30', tipo_titulo: 'ContaReceber' },
              { titulo_id: 't-extra', tipo_titulo: 'ContaReceber' },
            ],
          }];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /sem títulos vinculados/,
  );
  assert.deepEqual(duplicateTitleWrites, []);

  const ordemPagar = {
    ...ordem30,
    id: 'ord-pagar',
    tipo_operacao: 'Pagamento',
    origem: 'Contas a Pagar',
    titulos_vinculados: [{ titulo_id: 't-pagar', tipo_titulo: 'ContaPagar' }],
  };
  const mixedWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'ready',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: ['ord-30', 'ord-pagar'],
        visibleOrders: [ordem30, ordemPagar],
        dados: { ...dados, valor_recebido: 60 },
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { mixedWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /tipos de operação misturados/,
  );
  assert.deepEqual(mixedWrites, []);

  const crossedWrites = [];
  await assert.rejects(
    async () => {
      const bad = planCaixaCentralLiquidacao({
        listState: 'ready',
        contextoValido: true,
        podeLiquidar: true,
        selectedIds: ['ord-pagar-cruzado'],
        visibleOrders: [{
          ...ordemPagar,
          id: 'ord-pagar-cruzado',
          titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaReceber' }],
        }],
        dados: { ...dados, valor_recebido: 30 },
      });
      await executeCaixaCentralLiquidacaoPlan({
        plan: bad,
        updateInContext: async (...args) => { crossedWrites.push(args); },
        filterInContext,
        createAudit: async () => {},
        user,
        dados,
      });
    },
    /fora do contexto/,
  );
  assert.deepEqual(crossedWrites, []);

  const pagarPlan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-pagar'],
    visibleOrders: [ordemPagar],
    dados: { ...dados, valor_recebido: 30 },
  });
  const pagarWrites = [];
  await executeCaixaCentralLiquidacaoPlan({
    plan: pagarPlan,
    updateInContext: async (...args) => { pagarWrites.push(args); },
    filterInContext: async (entity, criterios = {}) => {
      if (entity === 'CaixaOrdemLiquidacao') return [ordemPagar];
      if (entity === 'ContaPagar') {
        return [{ id: criterios.id, group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 }];
      }
      return [];
    },
    createAudit: async () => {},
    user,
    dados: { ...dados, valor_recebido: 30 },
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  assert.equal(pagarWrites[0][0], 'ContaPagar');
  assert.equal(pagarWrites[0][2].status, 'Pago');
  assert.equal(pagarWrites[0][2].valor_pago, 30);
  assert.equal(pagarWrites[1][0], 'CaixaOrdemLiquidacao');
  assert.equal(pagarWrites[1][2].status, 'Liquidado');

  const tipoVivoWrites = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { tipoVivoWrites.push(args); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          const ordem = criterios.id === 'ord-30' ? ordem30 : ordem70;
          return [{ ...ordem, tipo_operacao: 'Pagamento' }];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
        }];
      },
      createAudit: async () => {},
      user,
      dados,
    }),
    /não está pendente/,
  );
  assert.deepEqual(tipoVivoWrites, []);
});

test('Caixa Pendentes: cancelar bloqueia ordem com título já baixado', async () => {
  const { executeCaixaOrdemCancelamento } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const ordem = {
    id: 'ord-30',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaReceber' }],
  };
  const user = { id: 'u1', full_name: 'Synthetic' };
  const unpaid = {
    'CaixaOrdemLiquidacao:ord-30': ordem,
    'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente' },
  };
  const filterFrom = (rows) => async (entity, criterios = {}) => {
    const row = rows[`${entity}:${criterios.id}`];
    return row ? [row] : [];
  };

  const writes = [];
  await executeCaixaOrdemCancelamento({
    ordem,
    filterInContext: filterFrom(unpaid),
    updateInContext: async (...args) => { writes.push(args); },
    user,
    groupId: 'g1',
    empresaId: 'e1',
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], 'CaixaOrdemLiquidacao');
  assert.equal(writes[0][2].status, 'Cancelado');
  assert.equal(writes[0][2].empresa_id, 'e1');

  const overdueWrites = [];
  await executeCaixaOrdemCancelamento({
    ordem,
    filterInContext: filterFrom({
      'CaixaOrdemLiquidacao:ord-30': ordem,
      'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Atrasado' },
    }),
    updateInContext: async (...args) => { overdueWrites.push(args); },
    user,
    groupId: 'g1',
    empresaId: 'e1',
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  assert.equal(overdueWrites.length, 1);
  assert.equal(overdueWrites[0][2].status, 'Cancelado');

  for (const settled of [
    { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pago', valor_pago: 30 },
    { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Recebido', valor_recebido: 30 },
  ]) {
    const blocked = [];
    await assert.rejects(
      () => executeCaixaOrdemCancelamento({
        ordem,
        filterInContext: filterFrom({
          'CaixaOrdemLiquidacao:ord-30': ordem,
          'ContaReceber:t-30': settled,
        }),
        updateInContext: async (...args) => { blocked.push(args); },
        user,
        groupId: 'g1',
        empresaId: 'e1',
      }),
      /já baixado/,
    );
    assert.deepEqual(blocked, []);
  }

  const missingLoader = [];
  await assert.rejects(
    () => executeCaixaOrdemCancelamento({
      ordem,
      updateInContext: async (...args) => { missingLoader.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
    }),
    /fora do contexto/,
  );
  assert.deepEqual(missingLoader, []);

  const foreign = [];
  await assert.rejects(
    () => executeCaixaOrdemCancelamento({
      ordem,
      filterInContext: filterFrom({
        'CaixaOrdemLiquidacao:ord-30': ordem,
        'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e2', status: 'Pendente' },
      }),
      updateInContext: async (...args) => { foreign.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
    }),
    /fora do contexto/,
  );
  assert.deepEqual(foreign, []);
});

test('Caixa Pendentes: Liquidar recarrega títulos vivos e recusa snapshot vazio ou stale', async () => {
  const { executeOrdensPendentesLiquidacao } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const ordem = {
    id: 'ord-30',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 30 }],
  };
  const user = { id: 'u1', full_name: 'Synthetic' };
  const dados = { forma_pagamento: 'PIX', observacoes: '', usuario_id: 'u1' };
  const live = {
    'CaixaOrdemLiquidacao:ord-30': ordem,
    'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
  };
  const filterFrom = (rows) => async (entity, criterios = {}) => {
    const row = rows[`${entity}:${criterios.id}`];
    return row ? [row] : [];
  };

  const writes = [];
  await executeOrdensPendentesLiquidacao({
    ordem,
    filterInContext: filterFrom(live),
    updateInContext: async (...args) => { writes.push(args); },
    user,
    groupId: 'g1',
    empresaId: 'e1',
    dados,
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  assert.equal(writes.length, 2);
  assert.equal(writes[0][0], 'ContaReceber');
  assert.equal(writes[0][2].status, 'Recebido');
  assert.equal(writes[0][2].valor_recebido, 30);
  assert.equal(writes[1][0], 'CaixaOrdemLiquidacao');
  assert.equal(writes[1][2].status, 'Liquidado');

  const liveAmount = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem: {
        ...ordem,
        valor_total: 10,
        titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 10 }],
      },
      filterInContext: filterFrom({
        'CaixaOrdemLiquidacao:ord-30': {
          ...ordem,
          valor_total: 10,
          titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 10 }],
        },
        'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
      }),
      updateInContext: async (...args) => { liveAmount.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados,
      nowIso: '2026-12-19T00:00:00.000Z',
    }),
    /Confirme novamente/,
  );
  assert.deepEqual(liveAmount, []);

  const closedWrites = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem: { ...ordem, status: 'Cancelado', status_ordem: 'Pendente' },
      filterInContext: filterFrom({
        ...live,
        'CaixaOrdemLiquidacao:ord-30': { ...ordem, status: 'Cancelado', status_ordem: 'Pendente' },
      }),
      updateInContext: async (...args) => { closedWrites.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados,
    }),
    /lista pendente visível|não está pendente/,
  );
  assert.deepEqual(closedWrites, []);

  for (const listed of [
    { ...ordem, titulos_vinculados: [] },
    { ...ordem, titulos_vinculados: [{ titulo_id: 't-stale', tipo_titulo: 'ContaReceber', valor_titulo: 30 }] },
    {
      ...ordem,
      titulos_vinculados: [
        { titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 15 },
        { titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 15 },
      ],
    },
  ]) {
    const blocked = [];
    await assert.rejects(
      () => executeOrdensPendentesLiquidacao({
        ordem: listed,
        filterInContext: filterFrom(live),
        updateInContext: async (...args) => { blocked.push(args); },
        user,
        groupId: 'g1',
        empresaId: 'e1',
        dados,
      }),
      /sem títulos vinculados/,
    );
    assert.deepEqual(blocked, []);
  }

  const extraLive = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem,
      filterInContext: filterFrom({
        ...live,
        'CaixaOrdemLiquidacao:ord-30': {
          ...ordem,
          titulos_vinculados: [
            { titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 15 },
            { titulo_id: 't-extra', tipo_titulo: 'ContaReceber', valor_titulo: 15 },
          ],
        },
      }),
      updateInContext: async (...args) => { extraLive.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados,
    }),
    /sem títulos vinculados/,
  );
  assert.deepEqual(extraLive, []);

  const settled = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem,
      filterInContext: filterFrom({
        ...live,
        'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Recebido', valor_recebido: 30 },
      }),
      updateInContext: async (...args) => { settled.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados,
    }),
    /já baixado/,
  );
  assert.deepEqual(settled, []);

  const foreign = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem,
      filterInContext: filterFrom({
        ...live,
        'ContaReceber:t-30': { id: 't-30', group_id: 'g1', empresa_id: 'e2', status: 'Pendente' },
      }),
      updateInContext: async (...args) => { foreign.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados,
    }),
    /fora do contexto/,
  );
  assert.deepEqual(foreign, []);
});

test('Caixa: valor vivo por título e pagamento rejeitado ou cancelado = zero escritas', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    executeOrdensPendentesLiquidacao,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');

  const ordem30 = {
    id: 'ord-30',
    status: 'Pendente',
    tipo_operacao: 'Pagamento',
    origem: 'Contas a Pagar',
    valor_total: 30,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-30', tipo_titulo: 'ContaPagar', valor_titulo: 30 }],
  };
  const ordem70 = {
    id: 'ord-70',
    status: 'Pendente',
    tipo_operacao: 'Pagamento',
    origem: 'Contas a Pagar',
    valor_total: 70,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-70', tipo_titulo: 'ContaPagar', valor_titulo: 70 }],
  };
  const user = { id: 'u1', full_name: 'Synthetic' };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 };
  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-30', 'ord-70'],
    visibleOrders: [ordem30, ordem70],
    dados,
  });

  const shiftedWrites = [];
  const shiftedAudits = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { shiftedWrites.push(args); },
      createAudit: async (row) => { shiftedAudits.push(row); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          return [criterios.id === 'ord-30' ? { ...ordem30, valor_total: 60 } : { ...ordem70, valor_total: 40 }];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
          valor: criterios.id === 't-30' ? 60 : 40,
        }];
      },
      user,
      dados,
    }),
    /Confirme novamente/,
  );
  assert.deepEqual(shiftedWrites, []);
  assert.deepEqual(shiftedAudits, []);

  const individualShiftWrites = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem: {
        id: 'ord-100',
        status: 'Pendente',
        tipo_operacao: 'Pagamento',
        origem: 'Contas a Pagar',
        valor_total: 100,
        group_id: 'g1',
        empresa_id: 'e1',
        titulos_vinculados: [
          { titulo_id: 't-30', tipo_titulo: 'ContaPagar', valor_titulo: 30 },
          { titulo_id: 't-70', tipo_titulo: 'ContaPagar', valor_titulo: 70 },
        ],
      },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          return [{
            id: 'ord-100',
            status: 'Pendente',
            tipo_operacao: 'Pagamento',
            origem: 'Contas a Pagar',
            valor_total: 100,
            group_id: 'g1',
            empresa_id: 'e1',
            titulos_vinculados: [
              { titulo_id: 't-30', tipo_titulo: 'ContaPagar', valor_titulo: 60 },
              { titulo_id: 't-70', tipo_titulo: 'ContaPagar', valor_titulo: 40 },
            ],
          }];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
          valor: criterios.id === 't-30' ? 60 : 40,
        }];
      },
      updateInContext: async (...args) => { individualShiftWrites.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados: { forma_pagamento: 'PIX' },
    }),
    /Confirme novamente/,
  );
  assert.deepEqual(individualShiftWrites, []);

  for (const statusPagamento of ['Cancelado', 'Rejeitado']) {
    const blockedWrites = [];
    const blockedAudits = [];
    await assert.rejects(
      () => executeCaixaCentralLiquidacaoPlan({
        plan,
        updateInContext: async (...args) => { blockedWrites.push(args); },
        createAudit: async (row) => { blockedAudits.push(row); },
        filterInContext: async (entity, criterios = {}) => {
          if (entity === 'CaixaOrdemLiquidacao') {
            return [criterios.id === 'ord-30' ? ordem30 : ordem70];
          }
          return [{
            id: criterios.id,
            group_id: 'g1',
            empresa_id: 'e1',
            status: 'Pendente',
            status_pagamento: criterios.id === 't-30' ? statusPagamento : 'Pendente',
            valor: criterios.id === 't-30' ? 30 : 70,
          }];
        },
        user,
        dados,
      }),
      /rejeitado ou cancelado/,
    );
    assert.deepEqual(blockedWrites, []);
    assert.deepEqual(blockedAudits, []);

    const individualWrites = [];
    await assert.rejects(
      () => executeOrdensPendentesLiquidacao({
        ordem: ordem30,
        filterInContext: async (entity, criterios = {}) => {
          if (entity === 'CaixaOrdemLiquidacao') return [ordem30];
          return [{
            id: criterios.id,
            group_id: 'g1',
            empresa_id: 'e1',
            status: 'Pendente',
            status_pagamento: statusPagamento,
            valor: 30,
          }];
        },
        updateInContext: async (...args) => { individualWrites.push(args); },
        user,
        groupId: 'g1',
        empresaId: 'e1',
        dados: { forma_pagamento: 'PIX' },
      }),
      /rejeitado ou cancelado/,
    );
    assert.deepEqual(individualWrites, []);
  }

  const ordemReceber = {
    id: 'ord-100',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 100,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-100', tipo_titulo: 'ContaReceber', valor_titulo: 100 }],
  };
  const planReceber = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-100'],
    visibleOrders: [ordemReceber],
    dados: { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 },
  });
  const cancelledWrites = [];
  const cancelledAudits = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan: planReceber,
      updateInContext: async (...args) => { cancelledWrites.push(args); },
      createAudit: async (row) => { cancelledAudits.push(row); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') return [ordemReceber];
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Cancelado',
          valor: 100,
        }];
      },
      user,
      dados: { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 },
    }),
    /rejeitado ou cancelado/,
  );
  assert.deepEqual(cancelledWrites, []);
  assert.deepEqual(cancelledAudits, []);

  const cancelledIndividualWrites = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem: ordemReceber,
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') return [ordemReceber];
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Cancelado',
          valor: 100,
        }];
      },
      updateInContext: async (...args) => { cancelledIndividualWrites.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados: { forma_pagamento: 'PIX' },
    }),
    /rejeitado ou cancelado/,
  );
  assert.deepEqual(cancelledIndividualWrites, []);

  const pendingReceberWrites = [];
  await executeCaixaCentralLiquidacaoPlan({
    plan: planReceber,
    updateInContext: async (...args) => { pendingReceberWrites.push(args); },
    createAudit: async () => {},
    filterInContext: async (entity, criterios = {}) => {
      if (entity === 'CaixaOrdemLiquidacao') return [ordemReceber];
      return [{
        id: criterios.id,
        group_id: 'g1',
        empresa_id: 'e1',
        status: 'Pendente',
        valor: 100,
      }];
    },
    user,
    dados: { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 },
    nowIso: '2026-12-20T00:00:00.000Z',
  });
  assert.equal(pendingReceberWrites.filter((row) => row[0] === 'ContaReceber').length, 1);
  assert.equal(pendingReceberWrites.find((row) => row[0] === 'ContaReceber')[2].status, 'Recebido');
  assert.equal(pendingReceberWrites.find((row) => row[0] === 'CaixaOrdemLiquidacao')[2].status, 'Liquidado');

  const approvedWrites = [];
  await executeCaixaCentralLiquidacaoPlan({
    plan,
    updateInContext: async (...args) => { approvedWrites.push(args); },
    createAudit: async () => {},
    filterInContext: async (entity, criterios = {}) => {
      if (entity === 'CaixaOrdemLiquidacao') {
        return [criterios.id === 'ord-30' ? ordem30 : ordem70];
      }
      return [{
        id: criterios.id,
        group_id: 'g1',
        empresa_id: 'e1',
        status: 'Pendente',
        status_pagamento: 'Aprovado',
        valor: criterios.id === 't-30' ? 30 : 70,
      }];
    },
    user,
    dados,
    nowIso: '2026-12-20T00:00:00.000Z',
  });
  assert.deepEqual(
    approvedWrites.filter((row) => row[0] === 'ContaPagar').map((row) => row[2].valor_pago),
    [30, 70],
  );
  assert.deepEqual(
    approvedWrites.filter((row) => row[0] === 'CaixaOrdemLiquidacao').map((row) => row[2].valor_total),
    [30, 70],
  );
  assert.equal(approvedWrites.filter((row) => row[0] === 'ContaPagar').length, 2);

  const individualApproved = [];
  await executeOrdensPendentesLiquidacao({
    ordem: {
      id: 'ord-100',
      status: 'Pendente',
      tipo_operacao: 'Pagamento',
      origem: 'Contas a Pagar',
      valor_total: 100,
      group_id: 'g1',
      empresa_id: 'e1',
      titulos_vinculados: [
        { titulo_id: 't-30', tipo_titulo: 'ContaPagar', valor_titulo: 30 },
        { titulo_id: 't-70', tipo_titulo: 'ContaPagar', valor_titulo: 70 },
      ],
    },
    filterInContext: async (entity, criterios = {}) => {
      if (entity === 'CaixaOrdemLiquidacao') {
        return [{
          id: 'ord-100',
          status: 'Pendente',
          tipo_operacao: 'Pagamento',
          origem: 'Contas a Pagar',
          valor_total: 100,
          group_id: 'g1',
          empresa_id: 'e1',
          titulos_vinculados: [
            { titulo_id: 't-30', tipo_titulo: 'ContaPagar', valor_titulo: 30 },
            { titulo_id: 't-70', tipo_titulo: 'ContaPagar', valor_titulo: 70 },
          ],
        }];
      }
      return [{
        id: criterios.id,
        group_id: 'g1',
        empresa_id: 'e1',
        status: 'Pendente',
        status_pagamento: 'Aprovado',
        valor: criterios.id === 't-30' ? 30 : 70,
      }];
    },
    updateInContext: async (...args) => { individualApproved.push(args); },
    user,
    groupId: 'g1',
    empresaId: 'e1',
    dados: { forma_pagamento: 'PIX' },
    nowIso: '2026-12-20T00:00:00.000Z',
  });
  assert.deepEqual(
    individualApproved.filter((row) => row[0] === 'ContaPagar').map((row) => row[2].valor_pago),
    [30, 70],
  );
  assert.equal(individualApproved.filter((row) => row[0] === 'ContaPagar').length, 2);
  assert.equal(individualApproved.at(-1)[2].status, 'Liquidado');
  assert.equal(individualApproved.at(-1)[2].valor_total, 100);
});

test('Caixa Central: rejeita o mesmo título em duas ordens antes de gravar ou auditar', async () => {
  const { executeCaixaCentralLiquidacaoPlan, planCaixaCentralLiquidacao } =
    await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const tenant = { group_id: 'g1', empresa_id: 'e1' };
  const title = { id: 'titulo-compartilhado', ...tenant, status: 'Pendente', valor: 100 };
  const orders = ['ordem-1', 'ordem-2'].map((id) => ({
    id, ...tenant, status: 'Pendente', tipo_operacao: 'Recebimento', valor_total: 100,
    titulos_vinculados: [{ titulo_id: title.id, tipo_titulo: 'ContaReceber', valor_titulo: 100 }],
  }));
  const dados = { forma_pagamento: 'PIX', valor_recebido: 200 };
  assert.throws(
    () => planCaixaCentralLiquidacao({
      listState: 'ready', contextoValido: true, podeLiquidar: true,
      selectedIds: orders.map((order) => order.id), visibleOrders: orders, dados,
    }),
    /Título repetido no lote/,
  );
  const writes = [];
  const audits = [];
  await assert.rejects(executeCaixaCentralLiquidacaoPlan({
    plan: {
      items: orders.map((ordem) => ({
        ordem,
        titulos: [{ entity: 'ContaReceber', titulo_id: title.id, valor_pago: 100 }],
        valor_liquido: 100,
      })),
    },
    dados,
    user: { id: 'u1' },
    filterInContext: async (entity, { id }) => entity === 'CaixaOrdemLiquidacao'
      ? orders.filter((order) => order.id === id)
      : id === title.id ? [title] : [],
    updateInContext: async (...args) => { writes.push(args); },
    createAudit: async (event) => { audits.push(event); },
  }), /Título repetido no lote/);
  assert.deepEqual(writes, []);
  assert.deepEqual(audits, []);
});

test('Caixa: título cancelado durante a leitura do seguinte não baixa nem audita', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    executeOrdensPendentesLiquidacao,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const ordem = {
    id: 'ord-100',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 100,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [
      { titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 30 },
      { titulo_id: 't-70', tipo_titulo: 'ContaReceber', valor_titulo: 70 },
    ],
  };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 };
  const titles = {
    't-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
    't-70': { id: 't-70', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 70 },
  };
  const filterThatCancelsFirst = async (entity, criterios = {}) => {
    if (entity === 'CaixaOrdemLiquidacao') return [ordem];
    if (criterios.id === 't-70') titles['t-30'] = { ...titles['t-30'], status: 'Cancelado' };
    return titles[criterios.id] ? [titles[criterios.id]] : [];
  };

  const batchWrites = [];
  const batchAudits = [];
  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-100'],
    visibleOrders: [ordem],
    dados,
  });
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { batchWrites.push(args); },
      createAudit: async (row) => { batchAudits.push(row); },
      filterInContext: filterThatCancelsFirst,
      user: { id: 'u1', full_name: 'Synthetic' },
      dados,
    }),
    /rejeitado ou cancelado/,
  );
  assert.deepEqual(batchWrites, []);
  assert.deepEqual(batchAudits, []);

  titles['t-30'] = { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 };
  titles['t-70'] = { id: 't-70', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 70 };
  const individualWrites = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem,
      filterInContext: filterThatCancelsFirst,
      updateInContext: async (...args) => { individualWrites.push(args); },
      user: { id: 'u1', full_name: 'Synthetic' },
      groupId: 'g1',
      empresaId: 'e1',
      dados: { forma_pagamento: 'PIX' },
    }),
    /rejeitado ou cancelado/,
  );
  assert.deepEqual(individualWrites, []);
});

test('Caixa: ordem ou título posterior alterado antes da primeira escrita = zero baixas', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    executeOrdensPendentesLiquidacao,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const ordem = {
    id: 'ord-100',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 100,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [
      { titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 30 },
      { titulo_id: 't-70', tipo_titulo: 'ContaReceber', valor_titulo: 70 },
    ],
  };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 };
  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-100'],
    visibleOrders: [ordem],
    dados,
  });

  const run = async (mutate, execute) => {
    const state = {
      ordem: { ...ordem },
      titles: {
        't-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
        't-70': { id: 't-70', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 70 },
      },
      titleReads: 0,
    };
    const writes = [];
    const audits = [];
    await assert.rejects(
      () => execute({
        filterInContext: async (entity, criterios = {}) => {
          if (entity === 'CaixaOrdemLiquidacao') return [state.ordem];
          state.titleReads += 1;
          if (state.titleReads === 2) mutate(state);
          return state.titles[criterios.id] ? [state.titles[criterios.id]] : [];
        },
        updateInContext: async (...args) => { writes.push(args); },
        createAudit: async (row) => { audits.push(row); },
      }),
    );
    assert.deepEqual(writes, []);
    assert.deepEqual(audits, []);
  };

  await run(
    (state) => { state.ordem = { ...state.ordem, status: 'Cancelado' }; },
    (hooks) => executeCaixaCentralLiquidacaoPlan({
      plan, dados, user: { id: 'u1', full_name: 'Synthetic' }, ...hooks,
    }),
  );
  await run(
    (state) => { state.titles['t-70'] = { ...state.titles['t-70'], status: 'Cancelado' }; },
    (hooks) => executeCaixaCentralLiquidacaoPlan({
      plan, dados, user: { id: 'u1', full_name: 'Synthetic' }, ...hooks,
    }),
  );
  await run(
    (state) => { state.titles['t-70'] = { ...state.titles['t-70'], valor: 60 }; },
    (hooks) => executeOrdensPendentesLiquidacao({
      ordem,
      user: { id: 'u1', full_name: 'Synthetic' },
      groupId: 'g1',
      empresaId: 'e1',
      dados: { forma_pagamento: 'PIX' },
      ...hooks,
    }),
  );
});

test('Caixa: total, tipo, vínculos ou título da vez mudam antes da escrita = zero baixas', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    executeOrdensPendentesLiquidacao,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const ordem = {
    id: 'ord-100',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 100,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [
      { titulo_id: 't-30', tipo_titulo: 'ContaReceber', valor_titulo: 30 },
      { titulo_id: 't-70', tipo_titulo: 'ContaReceber', valor_titulo: 70 },
    ],
  };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 };
  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-100'],
    visibleOrders: [ordem],
    dados,
  });

  const run = async (when, mutate, execute) => {
    const state = {
      ordem: { ...ordem, titulos_vinculados: ordem.titulos_vinculados.map((row) => ({ ...row })) },
      titles: {
        't-30': { id: 't-30', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
        't-70': { id: 't-70', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 70 },
      },
      laterReads: 0,
    };
    const writes = [];
    const audits = [];
    await assert.rejects(
      () => execute({
        filterInContext: async (entity, criterios = {}) => {
          if (entity === 'CaixaOrdemLiquidacao') return [state.ordem];
          if (criterios.id === 't-70') {
            state.laterReads += 1;
            if (state.laterReads === when) mutate(state);
          }
          return state.titles[criterios.id] ? [state.titles[criterios.id]] : [];
        },
        updateInContext: async (...args) => { writes.push(args); },
        createAudit: async (row) => { audits.push(row); },
      }),
    );
    assert.deepEqual(writes, []);
    assert.deepEqual(audits, []);
  };

  const batch = (hooks) => executeCaixaCentralLiquidacaoPlan({
    plan, dados, user: { id: 'u1', full_name: 'Synthetic' }, ...hooks,
  });
  const individual = (hooks) => executeOrdensPendentesLiquidacao({
    ordem,
    user: { id: 'u1', full_name: 'Synthetic' },
    groupId: 'g1',
    empresaId: 'e1',
    dados: { forma_pagamento: 'PIX' },
    ...hooks,
  });

  await run(1, (state) => { state.ordem = { ...state.ordem, valor_total: 90 }; }, batch);
  await run(1, (state) => { state.ordem = { ...state.ordem, tipo_operacao: 'Pagamento' }; }, individual);
  await run(1, (state) => {
    state.ordem = {
      ...state.ordem,
      titulos_vinculados: [...state.ordem.titulos_vinculados, { titulo_id: 't-extra', tipo_titulo: 'ContaReceber', valor_titulo: 10 }],
    };
  }, batch);
  await run(2, (state) => { state.titles['t-30'] = { ...state.titles['t-30'], valor: 10 }; }, batch);
  await run(2, (state) => { state.ordem = { ...state.ordem, status: 'Cancelado' }; }, individual);
});

test('Caixa: troca do título vinculado antes da escrita não baixa o título antigo', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    executeOrdensPendentesLiquidacao,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const ordem = {
    id: 'ord-a',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    valor_total: 30,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-a', tipo_titulo: 'ContaReceber', valor_titulo: 30 }],
  };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 30, acrescimo: 0, desconto: 0 };
  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-a'],
    visibleOrders: [ordem],
    dados,
  });
  const titles = {
    't-a': { id: 't-a', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
    't-b': { id: 't-b', group_id: 'g1', empresa_id: 'e1', status: 'Pendente', valor: 30 },
  };

  const settle = async (swap, execute) => {
    const state = {
      orderReads: 0,
      ordem: { ...ordem, titulos_vinculados: ordem.titulos_vinculados.map((row) => ({ ...row })) },
    };
    const writes = [];
    const audits = [];
    const hooks = {
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          state.orderReads += 1;
          if (swap && state.orderReads === 2) {
            state.ordem = {
              ...state.ordem,
              titulos_vinculados: [{ titulo_id: 't-b', tipo_titulo: 'ContaReceber', valor_titulo: 30 }],
            };
          }
          return [state.ordem];
        }
        return titles[criterios.id] ? [titles[criterios.id]] : [];
      },
      updateInContext: async (...args) => { writes.push(args); },
      createAudit: async (row) => { audits.push(row); },
    };
    if (swap) {
      await assert.rejects(() => execute(hooks), /títulos vinculados/);
      assert.deepEqual(writes, []);
      assert.deepEqual(audits, []);
      return;
    }
    await execute(hooks);
    assert.equal(writes.filter((row) => row[0] === 'ContaReceber' && row[1] === 't-a').length, 1);
    assert.equal(writes.some((row) => row[1] === 't-b'), false);
    assert.equal(writes.at(-1)[2].status, 'Liquidado');
  };

  const batch = (hooks) => executeCaixaCentralLiquidacaoPlan({
    plan, dados, user: { id: 'u1', full_name: 'Synthetic' }, ...hooks,
  });
  const individual = (hooks) => executeOrdensPendentesLiquidacao({
    ordem,
    user: { id: 'u1', full_name: 'Synthetic' },
    groupId: 'g1',
    empresaId: 'e1',
    dados: { forma_pagamento: 'PIX' },
    ...hooks,
  });

  await settle(true, batch);
  await settle(true, individual);
  await settle(false, batch);
  await settle(false, individual);
});

test('Caixa: centavo por título com soma do lote igual recusa a baixa antes de gravar', async () => {
  const {
    executeCaixaCentralLiquidacaoPlan,
    executeOrdensPendentesLiquidacao,
    planCaixaCentralLiquidacao,
  } = await import('../src/components/financeiro/caixaCentralQueryPolicy.js');
  const { assertTituloOnUpdate } = await import('../src/components/lib/financeiroTituloPolicy.js');

  const ordemA = {
    id: 'ord-a',
    status: 'Pendente',
    tipo_operacao: 'Pagamento',
    origem: 'Contas a Pagar',
    valor_total: 30.10,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-a', tipo_titulo: 'ContaPagar', valor_titulo: 30.10 }],
  };
  const ordemB = {
    id: 'ord-b',
    status: 'Pendente',
    tipo_operacao: 'Pagamento',
    origem: 'Contas a Pagar',
    valor_total: 69.90,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [{ titulo_id: 't-b', tipo_titulo: 'ContaPagar', valor_titulo: 69.90 }],
  };
  const dados = { forma_pagamento: 'PIX', valor_recebido: 100, acrescimo: 0, desconto: 0 };
  const user = { id: 'u1', full_name: 'Synthetic' };
  const plan = planCaixaCentralLiquidacao({
    listState: 'ready',
    contextoValido: true,
    podeLiquidar: true,
    selectedIds: ['ord-a', 'ord-b'],
    visibleOrders: [ordemA, ordemB],
    dados,
  });
  assert.equal(
    Math.round((plan.items[0].titulos[0].valor_pago + plan.items[1].titulos[0].valor_pago) * 100),
    10000,
  );

  const batchWrites = [];
  const batchAudits = [];
  await assert.rejects(
    () => executeCaixaCentralLiquidacaoPlan({
      plan,
      updateInContext: async (...args) => { batchWrites.push(args); },
      createAudit: async (row) => { batchAudits.push(row); },
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') {
          return [criterios.id === 'ord-a' ? ordemA : ordemB];
        }
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
          valor: criterios.id === 't-a' ? 30.11 : 69.89,
        }];
      },
      user,
      dados,
    }),
    /Confirme novamente/,
  );
  assert.deepEqual(batchWrites, []);
  assert.deepEqual(batchAudits, []);
  assert.equal(Math.round((30.11 + 69.89) * 100), 10000);

  const ordemIndividual = {
    id: 'ord-100',
    status: 'Pendente',
    tipo_operacao: 'Recebimento',
    origem: 'Contas a Receber',
    valor_total: 100,
    group_id: 'g1',
    empresa_id: 'e1',
    titulos_vinculados: [
      { titulo_id: 't-a', tipo_titulo: 'ContaReceber', valor_titulo: 30.10 },
      { titulo_id: 't-b', tipo_titulo: 'ContaReceber', valor_titulo: 69.90 },
    ],
  };
  const individualWrites = [];
  await assert.rejects(
    () => executeOrdensPendentesLiquidacao({
      ordem: ordemIndividual,
      filterInContext: async (entity, criterios = {}) => {
        if (entity === 'CaixaOrdemLiquidacao') return [ordemIndividual];
        return [{
          id: criterios.id,
          group_id: 'g1',
          empresa_id: 'e1',
          status: 'Pendente',
          valor: criterios.id === 't-a' ? 30.11 : 69.89,
        }];
      },
      updateInContext: async (...args) => { individualWrites.push(args); },
      user,
      groupId: 'g1',
      empresaId: 'e1',
      dados: { forma_pagamento: 'PIX' },
    }),
    /Confirme novamente/,
  );
  assert.deepEqual(individualWrites, []);

  const settled = {
    id: 't-a',
    empresa_id: 'e1',
    pedido_id: 'ped-1',
    valor: 30.10,
    valor_recebido: 30.10,
    status: 'Recebido',
    historico_eventos: [{ acao: 'baixa', valor: 30.10 }],
  };
  const estorno = assertTituloOnUpdate({
    before: settled,
    patch: { status: 'Estornado' },
  });
  assert.equal(estorno.estorno, true);
  assert.equal(estorno.record.valor, 30.10);
  assert.equal(estorno.record.valor_recebido, 30.10);
  assert.equal(estorno.record.historico_eventos.at(-1).acao, 'estorno');
  assert.equal(estorno.record.historico_eventos.at(-1).valor, 30.10);
  assert.equal(estorno.record.historico_eventos[0].acao, 'baixa');
});
