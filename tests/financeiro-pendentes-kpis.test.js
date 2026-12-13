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
  assert.doesNotMatch(central, /pedidos\.filter\(p => p\.status_aprovacao === "pendente"\)/);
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
