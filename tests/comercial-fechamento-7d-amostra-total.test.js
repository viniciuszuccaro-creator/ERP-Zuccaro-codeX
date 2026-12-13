import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FECHAMENTO_PEDIDOS_LIST_LIMIT,
  deriveFechamentoPedidos7dKpis,
  filterPedidosRecentesJanela,
  isPedidoFechadoStatus,
} from '../src/components/comercial/fechamentoCacheScope.js';

const NOW = new Date('2026-12-12T15:00:00.000Z');

function pedido(i, status, daysAgo = 0) {
  const created = new Date(NOW);
  created.setDate(created.getDate() - daysAgo);
  // Ordem: índice maior = mais antigo (created_date menor) quando daysAgo = i.
  created.setMinutes(created.getMinutes() - i);
  return {
    id: `p-${i}`,
    status,
    created_date: created.toISOString(),
  };
}

test('isPedidoFechadoStatus reconhece fechados canônicos', () => {
  assert.equal(isPedidoFechadoStatus('Faturado'), true);
  assert.equal(isPedidoFechadoStatus('Pronto para Faturar'), true);
  assert.equal(isPedidoFechadoStatus('Em Expedição'), true);
  assert.equal(isPedidoFechadoStatus('Rascunho'), false);
});

test('filterPedidosRecentesJanela: só últimos 7 dias', () => {
  const rows = [
    pedido(1, 'Rascunho', 1),
    pedido(2, 'Faturado', 8),
  ];
  const recent = filterPedidosRecentesJanela(rows, { now: NOW, days: 7 });
  assert.equal(recent.length, 1);
  assert.equal(recent[0].id, 'p-1');
});

test('101 no período, só o 101º faturado: não afirma 0% (amostra)', () => {
  // Página = 100 mais novos (i=0..99); o 101º (i=100) é o mais antigo e Faturado.
  const sample = Array.from({ length: 100 }, (_, i) => pedido(i, 'Rascunho', 0));
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 101,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: FECHAMENTO_PEDIDOS_LIST_LIMIT,
    now: NOW,
    days: 7,
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.fechados, null);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechadosNaAmostra, 0);
  assert.equal(kpis.recentesNaAmostra, 100);
});

test('página no teto sem count settled: cobertura parcial', () => {
  const sample = Array.from({ length: 100 }, (_, i) => pedido(i, 'Rascunho', 0));
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: null,
    listStatus: 'ok',
    countStatus: 'unknown',
    now: NOW,
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.fechados, null);
  assert.equal(kpis.percentual, null);
});

test('vazio confirmado: 0/0 e 0% oficiais com count settled', () => {
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.fechados, 0);
  assert.equal(kpis.recentes, 0);
  assert.equal(kpis.percentual, 0);
});

test('lista vazia + falha ao recontar: não confirma 0%', () => {
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: [],
    totalCount: 1,
    listStatus: 'ok',
    countStatus: 'error',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.fechados, null);
  assert.equal(kpis.percentual, null);
});

test('1 faturado na amostra + auto no 101º: taxa/percentual não oficiais', () => {
  const sample = Array.from({ length: 100 }, (_, i) => {
    if (i === 0) {
      return {
        ...pedido(i, 'Faturado', 0),
        observacoes_internas: 'manual',
      };
    }
    return pedido(i, 'Rascunho', 0);
  });
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 101,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.fechados, 1);
  assert.equal(kpis.percentual, null);
});

test('página cheia com sentinela >7d: semana selada (count all-time não bloqueia)', () => {
  // 100 mais novos: 40 na janela + 60 mais antigos → janela 7d completa na amostra.
  const sample = [
    ...Array.from({ length: 40 }, (_, i) => pedido(i, i === 0 ? 'Faturado' : 'Rascunho', 1)),
    ...Array.from({ length: 60 }, (_, i) => pedido(100 + i, 'Rascunho', 10)),
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 500,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.fechados, 1);
  assert.equal(kpis.recentes, 40);
  assert.ok(Math.abs(kpis.percentual - 2.5) < 0.01);
});

test('created_date inválido não sela a semana', () => {
  const sample = [
    ...Array.from({ length: 99 }, (_, i) => pedido(i, 'Rascunho', 1)),
    { id: 'bad', status: 'Rascunho', created_date: 'not-a-date' },
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 200,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.percentual, null);
});

test('count refreshing preserva cobertura sob o teto (universo casado)', () => {
  const sample = [
    pedido(1, 'Faturado', 1),
    pedido(2, 'Rascunho', 1),
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 2,
    listStatus: 'ok',
    countStatus: 'refreshing',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.fechados, 1);
  assert.equal(kpis.percentual != null, true);
});

test('teto 100 + count stale 100 refreshing: não confirma 0% (exige settled)', () => {
  const sample = Array.from({ length: 100 }, (_, i) => pedido(i, 'Rascunho', 0));
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'refreshing',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechados, null);
});

test('1 faturado sem data válida + total 1: não confirma 0%', () => {
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: [{ id: 'p1', status: 'Faturado', created_date: '???' }],
    totalCount: 1,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechados, null);
});

test('HTTP sem fonte oficial + linha antiga local: não confirma 0%', () => {
  const sample = [
    pedido(1, 'Rascunho', 1),
    pedido(2, 'Rascunho', 10),
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: null,
    listStatus: 'ok',
    countStatus: 'unknown',
    countAuthoritative: false,
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechados, null);
});

test('lista refreshing com sentinela antiga + count 101: não confirma 0/99', () => {
  // Página stale: 99 recentes rascunho + 1 antigo; count novo 101 chega antes da lista.
  const sample = [
    ...Array.from({ length: 99 }, (_, i) => pedido(i, 'Rascunho', 1)),
    pedido(200, 'Rascunho', 10),
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 101,
    listStatus: 'refreshing',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechados, null);
  assert.equal(kpis.amostraLimitada || kpis.unavailable, true);
});

test('lista refreshing + count casa 100: não confirma 0% até lista settled', () => {
  const sample = Array.from({ length: 100 }, (_, i) => pedido(i, 'Rascunho', 0));
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 100,
    listStatus: 'refreshing',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.amostraLimitada, true);
});

test('página curta 2/3 com sentinela antiga: parcial (não 0%)', () => {
  const sample = [
    pedido(1, 'Rascunho', 1),
    pedido(2, 'Rascunho', 10),
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 3,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.percentual, null);
  assert.equal(kpis.fechados, null);
});


test('count não autoritativo (Pedido fora do piloto HTTP): indisponível no vazio', () => {
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
    countAuthoritative: false,
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.percentual, null);
});

test('amostra sob o teto com fechados: percentual oficial', () => {
  const sample = [
    pedido(1, 'Faturado', 1),
    pedido(2, 'Rascunho', 1),
    pedido(3, 'Rascunho', 1),
  ];
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: sample,
    totalCount: 3,
    listStatus: 'ok',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.fechados, 1);
  assert.equal(kpis.recentes, 3);
  assert.ok(Math.abs(kpis.percentual - (100 / 3)) < 0.01);
});

test('falha de lista: indisponível (≠ zero)', () => {
  const kpis = deriveFechamentoPedidos7dKpis({
    pedidos: [],
    totalCount: 12,
    listStatus: 'error',
    countStatus: 'ok',
    now: NOW,
  });
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.fechados, null);
  assert.equal(kpis.percentual, null);
});

test('DashboardFechamentoPedidos consome derive + count oficial', () => {
  const src = readFileSync('src/components/comercial/DashboardFechamentoPedidos.jsx', 'utf8');
  assert.match(src, /deriveFechamentoPedidos7dKpis/);
  assert.match(src, /FECHAMENTO_PEDIDOS_LIST_LIMIT/);
  assert.match(src, /countEntities/);
  assert.match(src, /fechamento-count:\$\{pedidosListUpdatedAt/);
  assert.match(src, /pedidosListUpdatedAt/);
  assert.match(src, /isSuccessPedidos/);
  assert.match(src, /staleTime:\s*0/);
  assert.match(src, /pedidoCountAuthoritative/);
  assert.match(src, /resolveHttpPilotEntities/);
  assert.match(src, /pedidosCountFilter/);
  assert.match(src, /scopeCriteria/);
  assert.doesNotMatch(src, /getFiltroContexto\('empresa_id',\s*true\)/);
  assert.match(src, /dependPedidos7d/);
  assert.match(src, /amostraLimitada/);
  assert.match(src, /Cobertura parcial/);
  assert.match(src, /coverageConfirmed/);
  assert.doesNotMatch(src, /filterInContext\(entity, scopeCriteria, '-created_date', 100\)/);
  // kpiLabel não bloqueia auxiliares só porque pedidos7d.unavailable
  assert.doesNotMatch(src, /kpiState === 'loading' \|\| pedidos7d\.unavailable/);
});
