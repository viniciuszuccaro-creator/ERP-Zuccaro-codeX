import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FISCAL_NOTAS_LIST_LIMIT,
  deriveFiscalStatusCounts,
  resolveFiscalKpiDisplayState,
  resolveFiscalKpiLabel,
} from '../src/components/fiscal/fiscal-launchpad/fiscalLaunchpadKpis.js';

function nota(i, status) {
  return { id: `n-${i}`, status, created_date: new Date(Date.UTC(2026, 11, 12, 12, 0, i)).toISOString() };
}

test('101 notas, só a 101ª rejeitada: não afirma Rejeitadas 0', () => {
  const sample = Array.from({ length: 100 }, (_, i) => nota(i, 'Autorizada'));
  const kpis = deriveFiscalStatusCounts({
    notas: sample,
    totalCount: 101,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.rejeitadas, null);
  assert.equal(kpis.total, 101);
  assert.equal(kpis.autorizadas, 100);
});

test('página no teto sem count settled: cobertura parcial', () => {
  const sample = Array.from({ length: 100 }, (_, i) => nota(i, 'Autorizada'));
  const kpis = deriveFiscalStatusCounts({
    notas: sample,
    totalCount: null,
    listStatus: 'ok',
    countStatus: 'unknown',
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.rejeitadas, null);
  assert.equal(kpis.percentual, undefined);
});

test('vazio confirmado: zeros oficiais', () => {
  const kpis = deriveFiscalStatusCounts({
    notas: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.total, 0);
  assert.equal(kpis.rejeitadas, 0);
  assert.equal(kpis.autorizadas, 0);
});

test('falha de lista: indisponível ≠ zero', () => {
  const kpis = deriveFiscalStatusCounts({
    notas: [],
    totalCount: 12,
    listStatus: 'error',
    countStatus: 'ok',
  });
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.rejeitadas, null);
  assert.equal(kpis.total, null);
});

test('count não autoritativo + teto: amostra (HTTP sem piloto)', () => {
  const sample = Array.from({ length: 100 }, (_, i) => nota(i, 'Autorizada'));
  const kpis = deriveFiscalStatusCounts({
    notas: sample,
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'ok',
    countAuthoritative: false,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.rejeitadas, null);
});

test('count refreshing sob o limite: preserva zeros confirmados', () => {
  const sample = [
    nota(1, 'Autorizada'),
    nota(2, 'Autorizada'),
  ];
  const kpis = deriveFiscalStatusCounts({
    notas: sample,
    totalCount: 2,
    listStatus: 'ok',
    countStatus: 'refreshing',
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.rejeitadas, 0);
  assert.equal(kpis.autorizadas, 2);
});

test('teto 100/100: cobertura parcial (lista stale + count fresco ≠ 0 rejeitadas)', () => {
  // Reprodução #601 7664804805: cache com 100 autorizadas; após remover 1,
  // count volta 100 enquanto a página ainda não revalidou — não afirmar Rejeitadas 0.
  const sample = Array.from({ length: 100 }, (_, i) => nota(i, 'Autorizada'));
  const kpis = deriveFiscalStatusCounts({
    notas: sample,
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.rejeitadas, null);
  assert.equal(kpis.autorizadas, 100);
});

test('rótulos fiscais: loading / erro / indisponível / vazio 0 distintos', () => {
  assert.equal(resolveFiscalKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'loading',
    countAuthoritative: true,
    unavailable: true,
  }), 'loading');
  assert.equal(resolveFiscalKpiLabel({ displayState: 'loading', value: null }), '…');

  assert.equal(resolveFiscalKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'error',
    countAuthoritative: true,
    unavailable: true,
  }), 'error');
  assert.equal(resolveFiscalKpiLabel({ displayState: 'error', value: null }), 'Erro');

  assert.equal(resolveFiscalKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'unknown',
    countAuthoritative: false,
    unavailable: true,
  }), 'unavailable');
  assert.equal(resolveFiscalKpiLabel({ displayState: 'unavailable', value: null }), '—');

  // Query desabilitada (sem contexto): unknown ≠ loading.
  assert.equal(resolveFiscalKpiDisplayState({
    listStatus: 'unknown',
    countStatus: 'unknown',
    queriesEnabled: false,
  }), 'unavailable');
  // Cache com números + unavailable → — nos cinco cartões.
  assert.equal(resolveFiscalKpiLabel({ displayState: 'unavailable', value: 1 }), '—');
  assert.equal(resolveFiscalKpiLabel({ displayState: 'unavailable', value: 0 }), '—');

  assert.equal(resolveFiscalKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'ok',
    countAuthoritative: true,
    coverageConfirmed: true,
  }), 'ready');
  assert.equal(resolveFiscalKpiLabel({ displayState: 'ready', value: 0 }), 0);
  // Amostra preserva positivos.
  assert.equal(resolveFiscalKpiLabel({ displayState: 'amostra', value: 1 }), 1);
});

test('Fiscal.jsx e KPIsFiscal consomem derive + amostra', () => {
  const page = readFileSync('src/pages/Fiscal.jsx', 'utf8');
  const kpisUi = readFileSync('src/components/fiscal/fiscal-launchpad/KPIsFiscal.jsx', 'utf8');
  assert.match(page, /deriveFiscalStatusCounts/);
  assert.match(page, /resolveFiscalKpiDisplayState/);
  assert.match(page, /FISCAL_NOTAS_LIST_LIMIT/);
  assert.match(page, /countEntities/);
  assert.match(page, /notaCountAuthoritative/);
  assert.match(page, /buildMultiempresaReadFilter/);
  assert.match(page, /notasCountFilter/);
  assert.match(page, /empresa_faturamento_id/);
  assert.match(page, /refetchOnMount:\s*'always'/);
  assert.match(page, /displayState=\{kpiDisplayState\}/);
  assert.doesNotMatch(page, /getFiltroContexto\(/);
  assert.doesNotMatch(page, /data: notasFiscais = \[\]/);
  assert.match(kpisUi, /amostraLimitada/);
  assert.match(kpisUi, /resolveFiscalKpiLabel/);
  assert.match(kpisUi, /displayState/);
  assert.equal(FISCAL_NOTAS_LIST_LIMIT, 100);
});
