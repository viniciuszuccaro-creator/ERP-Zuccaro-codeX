/**
 * Financeiro launchpad — Aprovações/Liquidações: amostra ≠ total; HTTP local ≠ oficial.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FINANCEIRO_PENDENTES_LIST_LIMIT,
  isFinanceiroPendentesSourceAuthoritative,
  deriveFinanceiroPendentesCount,
  formatFinanceiroPendentesBadge,
} from '../src/components/financeiro/financeiroLaunchpadAccess.js';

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

  const metricas = readFileSync('src/components/financeiro/MetricasSecundariasLaunchpad.jsx', 'utf8');
  assert.match(metricas, /ordensLiquidacaoPendentesLabel/);
  assert.match(metricas, /totalPendentesAprovacaoLabel/);
  assert.match(metricas, /data-kpi="liquidacoes-pendentes"/);
  assert.match(metricas, /data-kpi="aprovacoes-pendentes"/);

  const ordens = readFileSync('src/components/financeiro/caixa-central/OrdensLiquidacaoPendentes.jsx', 'utf8');
  assert.match(ordens, /filterInContext\('CaixaOrdemLiquidacao',\s*\{\s*status:\s*'Pendente'\s*\}/);

  const central = readFileSync('src/components/comercial/CentralAprovacoesManager.jsx', 'utf8');
  assert.match(central, /status_aprovacao:\s*"pendente"/);
  assert.match(central, /status_aprovacao:\s*"aprovado"/);
  assert.doesNotMatch(central, /pedidos\.filter\(p => p\.status_aprovacao === "pendente"\)/);
});
