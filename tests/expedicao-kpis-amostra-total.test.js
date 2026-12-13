import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  EXPEDICAO_ENTREGAS_LIST_LIMIT,
  classifyEntregaStatusBucket,
  deriveExpedicaoStatusCounts,
} from '../src/components/expedicao/expedicao-launchpad/expedicaoLaunchpadKpis.js';

function makeEntregas(size, { entregueAt } = {}) {
  return Array.from({ length: size }, (_, i) => ({
    id: `e${i + 1}`,
    status: entregueAt === i + 1 ? 'Entregue' : 'Aguardando Separação',
  }));
}

test('status_code HTTP tem prioridade; romaneio/parcial fora de Trânsito/Entregue', () => {
  assert.equal(classifyEntregaStatusBucket({ status_code: 'ENTREGUE', status: 'Aguardando Separação' }), 'entregue');
  assert.equal(classifyEntregaStatusBucket({ status_code: 'AGUARDANDO_SEPARACAO' }), 'aguardando');
  assert.equal(classifyEntregaStatusBucket({ status_code: 'EM_ROMANEIO' }), null);
  assert.equal(classifyEntregaStatusBucket({ status_code: 'ENTREGUE_PARCIAL' }), null);
  assert.equal(classifyEntregaStatusBucket({ status: 'Em Romaneio' }), null);
  assert.equal(classifyEntregaStatusBucket({ status: 'Entrega Parcial' }), null);
  assert.equal(classifyEntregaStatusBucket({ status: 'Aguardando Separacao' }), 'aguardando');
  assert.equal(classifyEntregaStatusBucket({ status: 'Aguardando Separação' }), 'aguardando');
});

test('uma entrega por status_code HTTP: cartões 1; romaneio/parcial → 0 nos cartões', () => {
  const rows = [
    { id: '1', status_code: 'AGUARDANDO_SEPARACAO', status: 'Aguardando Separacao' },
    { id: '2', status_code: 'EM_SEPARACAO', status: 'Em Separacao' },
    { id: '3', status_code: 'PRONTO_EXPEDIR', status: 'Pronto para Expedir' },
    { id: '4', status_code: 'SAIU_ENTREGA', status: 'Saiu para Entrega' },
    { id: '5', status_code: 'ENTREGUE', status: 'Entregue' },
    { id: '6', status_code: 'EM_ROMANEIO', status: 'Em Romaneio' },
    { id: '7', status_code: 'ENTREGUE_PARCIAL', status: 'Entrega Parcial' },
  ];
  const kpis = deriveExpedicaoStatusCounts({
    entregas: rows,
    totalCount: 7,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.aguardando, 1);
  assert.equal(kpis.separacao, 1);
  assert.equal(kpis.pronto, 1);
  assert.equal(kpis.transito, 1);
  assert.equal(kpis.entregue, 1);
});

test('lista vazia + count refreshing total 12: não confirma zero', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: [],
    totalCount: 12,
    listStatus: 'ok',
    countStatus: 'refreshing',
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.entregue, null);
  assert.notEqual(kpis.entregue, 0);
  assert.equal(kpis.coverageConfirmed, false);
});

test('101 entregas, única Entregue fora da página: Entregue indisponível (não 0)', () => {
  const page = makeEntregas(100);
  const kpis = deriveExpedicaoStatusCounts({
    entregas: page,
    totalCount: 101,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: EXPEDICAO_ENTREGAS_LIST_LIMIT,
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.entregue, null);
  assert.notEqual(kpis.entregue, 0);
  assert.equal(kpis.total, 101);
  assert.equal(kpis.coverageConfirmed, false);
});

test('vazio confirmado (count 0 + lista ok []): zeros oficiais', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.entregue, 0);
  assert.equal(kpis.aguardando, 0);
  assert.equal(kpis.total, 0);
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.unavailable, false);
});

test('falha de lista: Entregue indisponível; total do count se ok', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: makeEntregas(3, { entregueAt: 1 }),
    totalCount: 12,
    listStatus: 'error',
    countStatus: 'ok',
  });
  assert.equal(kpis.entregue, null);
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.total, 12);
});

test('cobertura sob o teto: Entregue 1 confirmado', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: makeEntregas(10, { entregueAt: 3 }),
    totalCount: 10,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.entregue, 1);
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.amostraLimitada, false);
});

test('página cheia com count=100 settled: zeros oficiais (universo confirmado)', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: makeEntregas(100),
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.entregue, 0);
  assert.equal(kpis.total, 100);
});

test('página cheia + count refreshing stale=100: não confirma Entregue 0', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: makeEntregas(100),
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'refreshing',
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.entregue, null);
  assert.notEqual(kpis.entregue, 0);
});

test('refetch: count refreshing + lista refreshing sob o teto preserva zeros', () => {
  const kpis = deriveExpedicaoStatusCounts({
    entregas: makeEntregas(3),
    totalCount: 3,
    listStatus: 'refreshing',
    countStatus: 'refreshing',
  });
  assert.equal(kpis.entregue, 0);
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.unavailable, false);
});

test('Expedicao.jsx consome count e deriveExpedicaoStatusCounts; Entrega HTTP tem count', async () => {
  const src = await readFile(new URL('../src/pages/Expedicao.jsx', import.meta.url), 'utf8');
  assert.match(src, /deriveExpedicaoStatusCounts/);
  assert.match(src, /entregas-count/);
  assert.match(src, /entregasCount/);
  assert.match(src, /entregasCountFetching \? 'refreshing'/);
  assert.match(src, /const kpisUnavailable = Boolean\(statusCounts\?\.unavailable\)/);
  const kpisUi = await readFile(
    new URL('../src/components/expedicao/expedicao-launchpad/KPIsExpedicao.jsx', import.meta.url),
    'utf8',
  );
  assert.match(kpisUi, /amostraLimitada/);
  const http = await readFile(new URL('../src/api/httpApiClient.js', import.meta.url), 'utf8');
  assert.match(http, /Entrega:\s*\{[\s\S]*?async count\(/);
});

test('FormularioEntrega invalida lista e count dos cartões (empresa e grupo)', async () => {
  const form = await readFile(new URL('../src/components/expedicao/FormularioEntrega.jsx', import.meta.url), 'utf8');
  assert.match(form, /invalidateQueries\(\{\s*queryKey:\s*\['entregas',\s*`empresa:\$\{empresaId\}`\]/);
  assert.match(form, /invalidateQueries\(\{\s*queryKey:\s*\['entregas',\s*`grupo:\$\{groupId\}`\]/);
  assert.match(form, /invalidateQueries\(\{\s*queryKey:\s*\['entregas-count',\s*`empresa:\$\{empresaId\}`\]/);
  assert.match(form, /invalidateQueries\(\{\s*queryKey:\s*\['entregas-count',\s*`grupo:\$\{groupId\}`\]/);
});
