import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PRODUCAO_OPS_LIST_LIMIT,
  classifyOrdemProducaoStatusBucket,
  isOrdemProducaoAtiva,
  deriveProducaoStatusCounts,
  resolveProducaoKpiDisplayState,
  resolveProducaoKpiLabel,
} from '../src/components/producao/producao-launchpad/producaoLaunchpadKpis.js';

function op(i, status) {
  return { id: `op-${i}`, status, created_date: new Date(Date.UTC(2026, 5, 1, 12, 0, i)).toISOString() };
}

test('classifyOrdemProducaoStatusBucket: Liberada, chão e Finalizada', () => {
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Liberada' }), 'liberadas');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Em Corte' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Em Dobra' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Em Armação' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Em Montagem' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Inspeção' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Em Conferência' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Pronto para Expedição' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Finalizada' }), 'finalizadas');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Concluída' }), 'finalizadas');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Planejada' }), null);
});

test('Kanban OPs Ativas: Finalizada e Concluída não contam como ativa', () => {
  assert.equal(isOrdemProducaoAtiva({ status: 'Em Corte' }), true);
  assert.equal(isOrdemProducaoAtiva({ status: 'Finalizada' }), false);
  assert.equal(isOrdemProducaoAtiva({ status: 'Concluída' }), false);
  assert.equal(isOrdemProducaoAtiva({ status: 'Cancelada' }), false);
  const rows = [
    { status: 'Finalizada' },
    { status: 'Concluída' },
    { status: 'Em Montagem' },
  ];
  assert.equal(rows.filter(isOrdemProducaoAtiva).length, 1);

  const kanban = readFileSync('src/components/producao/KanbanProducaoInteligente.jsx', 'utf8');
  assert.match(kanban, /isOrdemProducaoAtiva/);
  assert.doesNotMatch(
    kanban,
    /op\.status !== "Concluída" && op\.status !== "Cancelada"/,
  );
});

test('Kanban Em Montagem e formulário Concluída: Produção/Finalizadas não caem a 0 falso', () => {
  const emMontagem = deriveProducaoStatusCounts({
    ordens: [op(1, 'Em Montagem')],
    totalCount: 1,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(emMontagem.coverageConfirmed, true);
  assert.equal(emMontagem.total, 1);
  assert.equal(emMontagem.emProducao, 1);
  assert.equal(emMontagem.finalizadas, 0);

  const concluida = deriveProducaoStatusCounts({
    ordens: [op(1, 'Concluída')],
    totalCount: 1,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(concluida.coverageConfirmed, true);
  assert.equal(concluida.total, 1);
  assert.equal(concluida.emProducao, 0);
  assert.equal(concluida.finalizadas, 1);

  // Legado preservado.
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Em Armação' }), 'emProducao');
  assert.equal(classifyOrdemProducaoStatusBucket({ status: 'Finalizada' }), 'finalizadas');
});

test('101 OPs, única Finalizada fora da página: não afirma Finalizadas 0', () => {
  const sample = Array.from({ length: 100 }, (_, i) => op(i, 'Liberada'));
  const kpis = deriveProducaoStatusCounts({
    ordens: sample,
    totalCount: 101,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.finalizadas, null);
  assert.notEqual(kpis.finalizadas, 0);
  assert.equal(kpis.total, 101);
  assert.equal(kpis.totalFromOfficialCount, true);
  assert.equal(kpis.totalIsSample, false);
  assert.equal(kpis.liberadas, 100);
});

test('Total oficial 101 ≠ selo amostra; página 100 sem count oficial = amostra no Total', () => {
  const sample = Array.from({ length: 100 }, (_, i) => op(i, 'Liberada'));
  const withCount = deriveProducaoStatusCounts({
    ordens: sample,
    totalCount: 101,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(withCount.total, 101);
  assert.equal(withCount.totalIsSample, false);
  assert.equal(withCount.amostraLimitada, true);

  const noOfficialCount = deriveProducaoStatusCounts({
    ordens: sample,
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'ok',
    countAuthoritative: false,
  });
  assert.equal(noOfficialCount.total, 100);
  assert.equal(noOfficialCount.totalFromOfficialCount, false);
  assert.equal(noOfficialCount.totalIsSample, true);
  assert.equal(noOfficialCount.amostraLimitada, true);
});

test('página no teto 100/100 settled: cobertura parcial (não confirma zeros)', () => {
  const sample = Array.from({ length: 100 }, (_, i) => op(i, 'Liberada'));
  const kpis = deriveProducaoStatusCounts({
    ordens: sample,
    totalCount: 100,
    listStatus: 'ok',
    countStatus: 'ok',
    listLimit: PRODUCAO_OPS_LIST_LIMIT,
  });
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.finalizadas, null);
  assert.equal(kpis.liberadas, 100);
});

test('vazio confirmado: zeros oficiais', () => {
  const kpis = deriveProducaoStatusCounts({
    ordens: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.total, 0);
  assert.equal(kpis.finalizadas, 0);
  assert.equal(kpis.liberadas, 0);
  assert.equal(kpis.emProducao, 0);
});

test('HTTP fora do piloto: count não autoritativo → vazio local é — ≠ 0', () => {
  const kpis = deriveProducaoStatusCounts({
    ordens: [],
    totalCount: 0,
    listStatus: 'ok',
    countStatus: 'ok',
    countAuthoritative: false,
  });
  assert.equal(kpis.coverageConfirmed, false);
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.finalizadas, null);
  assert.equal(kpis.total, null);
  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'ok',
    countAuthoritative: false,
    unavailable: true,
    coverageConfirmed: false,
  }), 'unavailable');
  assert.equal(resolveProducaoKpiLabel({ displayState: 'unavailable', value: 0 }), '—');
});

test('falha de lista: indisponível ≠ zero', () => {
  const kpis = deriveProducaoStatusCounts({
    ordens: [],
    totalCount: 12,
    listStatus: 'error',
    countStatus: 'ok',
  });
  assert.equal(kpis.unavailable, true);
  assert.equal(kpis.finalizadas, null);
  assert.equal(kpis.total, null);
});

test('cobertura sob o teto: Finalizada 1 confirmada', () => {
  const sample = [op(1, 'Liberada'), op(2, 'Finalizada'), op(3, 'Em Corte')];
  const kpis = deriveProducaoStatusCounts({
    ordens: sample,
    totalCount: 3,
    listStatus: 'ok',
    countStatus: 'ok',
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.amostraLimitada, false);
  assert.equal(kpis.finalizadas, 1);
  assert.equal(kpis.emProducao, 1);
  assert.equal(kpis.liberadas, 1);
});

test('count refreshing sob o teto: mantém cobertura (não vira —)', () => {
  const sample = [op(1, 'Liberada'), op(2, 'Finalizada')];
  const kpis = deriveProducaoStatusCounts({
    ordens: sample,
    totalCount: 2,
    listStatus: 'ok',
    countStatus: 'refreshing',
  });
  assert.equal(kpis.coverageConfirmed, true);
  assert.equal(kpis.unavailable, false);
  assert.equal(kpis.finalizadas, 1);
  assert.equal(kpis.total, 2);
  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'refreshing',
    coverageConfirmed: true,
    amostraLimitada: false,
  }), 'ready');
});

test('rótulos: loading / erro / indisponível / zero confirmado distintos', () => {
  // Escopo grupo aguardando empresas: listStatus loading + queriesEnabled → … ≠ —
  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'loading',
    countStatus: 'loading',
    queriesEnabled: true,
  }), 'loading');
  assert.equal(resolveProducaoKpiLabel({ displayState: 'loading', value: null }), '…');
  assert.notEqual(resolveProducaoKpiLabel({ displayState: 'loading', value: null }), '—');

  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'loading',
    unavailable: true,
  }), 'loading');
  assert.equal(resolveProducaoKpiLabel({ displayState: 'loading', value: null }), '…');

  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'error',
    unavailable: true,
  }), 'error');
  assert.equal(resolveProducaoKpiLabel({ displayState: 'error', value: null }), 'Erro');

  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'unknown',
    countStatus: 'unknown',
    queriesEnabled: false,
  }), 'unavailable');
  assert.equal(resolveProducaoKpiLabel({ displayState: 'unavailable', value: 5 }), '—');

  assert.equal(resolveProducaoKpiDisplayState({
    listStatus: 'ok',
    countStatus: 'ok',
    coverageConfirmed: true,
  }), 'ready');
  assert.equal(resolveProducaoKpiLabel({ displayState: 'ready', value: 0 }), 0);
  assert.equal(resolveProducaoKpiLabel({ displayState: 'amostra', value: 2 }), 2);
});

test('Producao.jsx e KPIsProducao consomem derive + count canônico', () => {
  const page = readFileSync('src/pages/Producao.jsx', 'utf8');
  const kpisUi = readFileSync('src/components/producao/producao-launchpad/KPIsProducao.jsx', 'utf8');
  assert.match(page, /deriveProducaoStatusCounts/);
  assert.match(page, /resolveProducaoKpiDisplayState/);
  assert.match(page, /PRODUCAO_OPS_LIST_LIMIT/);
  assert.match(page, /countEntities/);
  assert.match(page, /buildMultiempresaReadFilter/);
  assert.match(page, /opsCountFilter/);
  assert.match(page, /opCountAuthoritative/);
  assert.match(page, /countAuthoritative: opCountAuthoritative/);
  assert.match(page, /resolveHttpPilotEntities\(\)\.includes\('OrdemProducao'\)/);
  assert.match(page, /empresaAtual\?\.grupo_id/);
  assert.match(page, /empresasScopeKey/);
  assert.match(page, /groupEmpresasReady/);
  assert.match(page, /empresa:\$\{empresaId\}\|grupo:/);
  assert.match(page, /queriesAllowed/);
  assert.match(page, /queriesEnabled: queriesAllowed/);
  assert.match(page, /\['ordens-producao', contextKey, empresasScopeKey\]/);
  assert.match(page, /refetchOnMount:\s*'always'/);
  assert.match(page, /displayState=\{kpiDisplayState\}/);
  assert.doesNotMatch(page, /getFiltroContexto\(/);
  assert.doesNotMatch(page, /data: ordensProducao = \[\]/);
  assert.doesNotMatch(page, /catch \(err\)[\s\S]*return \[\]/);
  assert.match(kpisUi, /amostraLimitada/);
  assert.match(kpisUi, /totalIsSample/);
  assert.match(kpisUi, /totalSample && displayState === 'amostra' && key === 'total'/);
  assert.match(page, /totalIsSample=\{Boolean\(statusCounts\.totalIsSample\)\}/);
  assert.match(kpisUi, /resolveProducaoKpiLabel/);
  assert.match(kpisUi, /displayState/);
  assert.equal(PRODUCAO_OPS_LIST_LIMIT, 100);
});