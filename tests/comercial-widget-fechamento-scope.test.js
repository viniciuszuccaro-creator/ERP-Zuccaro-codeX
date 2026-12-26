import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  WIDGET_FECHAMENTO_LIST_LIMIT,
  deriveFechamentoPedidos7dKpis,
  resolveWidgetFechamentoKpiLabel,
} from '../src/components/comercial/fechamentoCacheScope.js';
import { buildMultiempresaReadFilter } from '../src/components/lib/contextoMultiempresaPolicy.js';

const src = readFileSync('src/components/comercial/WidgetFechamentoPedidos.jsx', 'utf8');
const NOW = new Date('2026-12-12T15:00:00.000Z');

function pedido(i, status, daysAgo = 0, auto = false) {
  const created = new Date(NOW);
  created.setDate(created.getDate() - daysAgo);
  created.setMinutes(created.getMinutes() - i);
  return {
    id: `p-${i}`,
    status,
    created_date: created.toISOString(),
    observacoes_internas: auto ? '[AUTOMAÇÃO] fechado' : undefined,
  };
}

test('WidgetFechamentoPedidos lista Pedido via filterInContext', () => {
  assert.match(src, /filterInContext\(\s*'Pedido'/);
  assert.doesNotMatch(src, /entities\.Pedido\.list\(/);
  assert.match(src, /enabled: escopoPronto/);
  assert.match(src, /empresasGrupoProntas/);
  assert.match(src, /contextoCarregando/);
  assert.match(src, /erro de carga ≠ zero/);
});

test('#545: widget não exibe 0 em KPI pendente e cancela stats stale', () => {
  assert.match(src, /kpiLabel\(fechadosExibidos/);
  assert.match(src, /kpiLabel\(prontosExibidos/);
  assert.match(src, /kpiState === 'ready' && Array\.isArray\(pedidos\)/);
  assert.match(src, /cancelled = true/);
  assert.match(src, /scopeLiveRef/);
  assert.match(src, /buildFechamentoQueryKey\('pedidos'/);
  assert.doesNotMatch(src, /pedidos-widget-fechamento/);
});

test('widget: Fechados = status canônico; amostra ≠ universo (limit 50)', () => {
  assert.match(src, /WIDGET_FECHAMENTO_LIST_LIMIT/);
  assert.match(src, /deriveFechamentoPedidos7dKpis/);
  assert.match(src, /countEntities/);
  assert.match(src, /buildMultiempresaReadFilter/);
  assert.match(src, /empresaIdsDoGrupo/);
  assert.match(src, /empresasDoGrupo/);
  assert.match(src, /extra: `widget-fechamento:\$\{empresaIdsKey\}`/);
  assert.match(src, /widget-fechamento-count:\$\{pedidosListUpdatedAt \|\| 0\}:\$\{empresaIdsKey\}/);
  const groupCount = buildMultiempresaReadFilter({
    groupId: 'grupo-1',
    empresaId: null,
    ctxField: 'empresa_id',
    empresaIdsDoGrupo: ['emp-a', 'emp-b'],
  });
  assert.deepEqual(groupCount.$or?.find((part) => part.empresa_id?.$in), { empresa_id: { $in: ['emp-a', 'emp-b'] } });
  assert.match(src, /isPedidoFechadoStatus/);
  assert.match(src, /coverageConfirmed/);
  assert.match(src, /universeMatched/);
  assert.match(src, /windowSealedByAge/);
  assert.match(src, /publishProntos/);
  assert.match(src, /amostraLimitada/);
  assert.doesNotMatch(src, /group_id: groupId \}/);
  assert.doesNotMatch(src, /kpiLabel\(contagemIndisponivel \? null : pedidosComAutomacao\.length\)/);
  assert.equal(WIDGET_FECHAMENTO_LIST_LIMIT, 50);
});

test('Prontos: selagem 7d no teto não confirma zero do universo', () => {
  // 51 faturados, 49 recentes + 2 antigos na página de 50 → janela 7d selada.
  const sample = Array.from({ length: 50 }, (_, i) => pedido(i, 'Faturado', i < 48 ? 0 : 10, false));
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 51,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: WIDGET_FECHAMENTO_LIST_LIMIT,
    now: NOW,
    days: 7,
  });
  assert.equal(kpis.windowSealedByAge, true);
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.universeMatched, false);
  assert.equal(kpis.amostraLimitada, false);
});

test('widget: Prontos usa cobertura própria (— + amostra, não …)', () => {
  assert.match(src, /prontosCoveragePartial/);
  assert.match(src, /dependProntos:\s*true/);
  assert.match(src, /resolveWidgetFechamentoKpiLabel/);
  assert.match(src, /prontosAmostra = Boolean\(prontosCoveragePartial\)/);
});

test('rótulos: lista vazia + count off/erro → — (não …); vazio confirmado → 0', () => {
  // HTTP sem piloto / count desligado: unavailable settled ≠ loading.
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: null,
    dependPedidos7d: true,
    pedidos7dUnavailable: true,
  }), '—');
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: null,
    dependProntos: true,
    prontosAmostra: false,
  }), '—');
  // Erro definitivo da lista.
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'error',
    value: null,
    dependPedidos7d: true,
  }), 'Erro');
  // Loading real.
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'loading',
    value: null,
  }), '…');
  // Lista ok + count ainda pendente: … mesmo com valor positivo na amostra.
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: null,
    dependPedidos7d: true,
    pedidos7dUnavailable: true,
    countPending: true,
  }), '…');
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: 25,
    dependPedidos7d: true,
    countPending: true,
  }), '…');
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: 25,
    dependProntos: true,
    countPending: true,
  }), '…');
  // Após settled com amostra: número positivo ok.
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: 25,
    dependPedidos7d: true,
    pedidos7dAmostra: true,
    countPending: false,
  }), 25);
  assert.match(src, /!isSuccessPedidosCount\s*\n\s*&& !isErrorPedidosCount/);
  assert.match(src, /countPending\s*\n\s*\? 'carregando contagem…'/);
  assert.match(src, /coberturaSettled && pedidos7d\.amostraLimitada/);
  // Vazio confirmado.
  assert.equal(resolveWidgetFechamentoKpiLabel({
    kpiState: 'ready',
    value: 0,
    dependPedidos7d: true,
  }), 0);

  const emptyKpis = deriveFechamentoPedidos7dKpis({
    pedidos: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: WIDGET_FECHAMENTO_LIST_LIMIT,
    now: NOW,
  });
  assert.equal(emptyKpis.coverageConfirmed, true);
  assert.equal(emptyKpis.fechados, 0);
  assert.equal(emptyKpis.percentual, 0);

  const noCountKpis = deriveFechamentoPedidos7dKpis({
    pedidos: [],
    totalCount: null,
    listStatus: 'ok',
    countStatus: 'unknown',
    countAuthoritative: false,
    listLimit: WIDGET_FECHAMENTO_LIST_LIMIT,
    now: NOW,
  });
  assert.equal(noCountKpis.unavailable, true);
  assert.equal(noCountKpis.coverageConfirmed, false);
});

test('simulação 51 faturados / AUTO só no 51º: widget não afirma 0/0%', () => {
  // Página = 50 mais novos; o 51º (mais antigo) tem AUTO e fica fora.
  const sample = Array.from({ length: 50 }, (_, i) => pedido(i, 'Faturado', 0, false));
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 51,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: WIDGET_FECHAMENTO_LIST_LIMIT,
    now: NOW,
    days: 7,
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  // Amostra parcial com fechados >0 pode exibir a contagem da página; 0% nunca.
  assert.equal(kpis.fechados, 50);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechadosNaAmostra, 50);

  // Caso do bug: amostra só Rascunho (AUTO fora) — não afirma Fechados=0 nem 0%.
  const sampleSemFechados = Array.from({ length: 50 }, (_, i) => pedido(i, 'Rascunho', 0, false));
  const kpisZero = deriveFechamentoPedidos7dKpis({
    pedidos: sampleSemFechados,
    totalCount: 51,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: WIDGET_FECHAMENTO_LIST_LIMIT,
    now: NOW,
    days: 7,
  });
  assert.equal(kpisZero.amostraLimitada, true);
  assert.equal(kpisZero.coverageConfirmed, false);
  assert.equal(kpisZero.fechados, null);
  assert.equal(kpisZero.percentual, null);
});
