import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  CRM_OPORTUNIDADES_LIST_LIMIT,
  deriveCrmLaunchpadKpis,
} from '../src/components/crm/crmLaunchpadKpis.js';

function makeSample(size, { ganhoAt } = {}) {
  return Array.from({ length: size }, (_, i) => ({
    id: `o${i + 1}`,
    status: ganhoAt === i + 1 ? 'Ganho' : 'Aberto',
    valor_estimado: 1000,
    probabilidade: 50,
  }));
}

test('amostra 100 com universo 101 e Ganho fora da página: total canônico, conversão indisponível (não 0%)', () => {
  const sample = makeSample(100); // Ganho está na posição 101 — fora da amostra
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: 101,
    countStatus: 'ok',
    listLimit: 100,
  });
  assert.equal(kpis.totalOportunidades, 101);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.taxaConversao, null);
  assert.notEqual(kpis.taxaConversao, 0);
  assert.notEqual(kpis.taxaConversao, '0.0');
  assert.equal(kpis.oportunidadesAbertas, 100);
  assert.equal(kpis.kpisParciais, true);
});

test('página completa sob o limite: conversão usa universo local', () => {
  const sample = makeSample(10, { ganhoAt: 3 });
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: 10,
    countStatus: 'ok',
  });
  assert.equal(kpis.totalOportunidades, 10);
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.taxaConversao, 10);
  assert.equal(kpis.kpisParciais, false);
});

test('count com erro no teto da listagem: total e conversão indisponíveis (erro ≠ zero)', () => {
  const sample = makeSample(CRM_OPORTUNIDADES_LIST_LIMIT);
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: null,
    countStatus: 'error',
  });
  assert.equal(kpis.totalOportunidades, null);
  assert.equal(kpis.taxaConversao, null);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.kpisParciais, true);
});

test('count ausente com página abaixo do limite: total = sampleSize', () => {
  const sample = makeSample(7, { ganhoAt: 1 });
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: null,
    countStatus: 'unknown',
  });
  assert.equal(kpis.totalOportunidades, 7);
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.taxaConversao, Number(((1 / 7) * 100).toFixed(1)));
});

test('universo zero confirmado: conversão 0 oficial', () => {
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: [],
    totalCount: 0,
    countStatus: 'ok',
  });
  assert.equal(kpis.totalOportunidades, 0);
  assert.equal(kpis.taxaConversao, 0);
  assert.equal(kpis.amostraLimitada, false);
});

test('CRM.jsx usa countEntities de Oportunidade e propaga amostra/parcial ao KPIsCRM', async () => {
  const src = await readFile(new URL('../src/pages/CRM.jsx', import.meta.url), 'utf8');
  assert.match(src, /oportunidades-count-crm/);
  assert.match(src, /entityName:\s*'Oportunidade'/);
  assert.match(src, /READ_COUNT_UNAVAILABLE/);
  assert.match(src, /amostraLimitada=\{amostraLimitada\}/);
  assert.match(src, /kpisParciais=\{kpisParciais\}/);
  assert.doesNotMatch(src, /totalOportunidades\s*=\s*oportunidades\.length/);
});
