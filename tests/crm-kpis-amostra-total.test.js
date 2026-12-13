import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  CRM_OPORTUNIDADES_LIST_LIMIT,
  deriveCrmLaunchpadKpis,
} from '../src/components/crm/crmLaunchpadKpis.js';

function makeSample(size, { ganhoAt, allGanho = false } = {}) {
  return Array.from({ length: size }, (_, i) => ({
    id: `o${i + 1}`,
    status: allGanho || ganhoAt === i + 1 ? 'Ganho' : 'Aberto',
    valor_estimado: 1000,
    probabilidade: 50,
  }));
}

test('amostra 100 com universo 101 e Ganho fora da página: total canônico, conversão indisponível (não 0%)', () => {
  const sample = makeSample(100);
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: 101,
    countStatus: 'ok',
    listStatus: 'ok',
    listLimit: 100,
  });
  assert.equal(kpis.totalOportunidades, 101);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.taxaConversao, null);
  assert.notEqual(kpis.taxaConversao, 0);
  assert.equal(kpis.oportunidadesAbertas, 100);
  assert.equal(kpis.kpisParciais, true);
});

test('página completa sob o limite: conversão usa universo local', () => {
  const sample = makeSample(10, { ganhoAt: 3 });
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: 10,
    countStatus: 'ok',
    listStatus: 'ok',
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
    listStatus: 'ok',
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
    listStatus: 'ok',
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
    listStatus: 'ok',
  });
  assert.equal(kpis.totalOportunidades, 0);
  assert.equal(kpis.taxaConversao, 0);
  assert.equal(kpis.amostraLimitada, false);
});

test('count menor que a amostra: incoerente — total/conversão indisponíveis', () => {
  const sample = makeSample(2, { allGanho: true });
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: 1,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(kpis.incoerente, true);
  assert.equal(kpis.totalOportunidades, null);
  assert.equal(kpis.taxaConversao, null);
  assert.notEqual(kpis.taxaConversao, 200);
});

test('lista atualiza antes do count (2 ganhos + count stale 1): conversão indisponível, depois 100%', () => {
  const mid = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(2, { allGanho: true }),
    totalCount: null,
    countStatus: 'loading',
    listStatus: 'ok',
  });
  assert.equal(mid.taxaConversao, null);

  const stale = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(2, { allGanho: true }),
    totalCount: 1,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(stale.taxaConversao, null);
  assert.equal(stale.incoerente, true);

  const final = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(2, { allGanho: true }),
    totalCount: 2,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(final.taxaConversao, 100);
});

test('count erro com página curta: total = sampleSize (não esconde universo local)', () => {
  const sample = makeSample(5, { ganhoAt: 2 });
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: sample,
    totalCount: null,
    countStatus: 'error',
    listStatus: 'ok',
  });
  assert.equal(kpis.totalOportunidades, 5);
  assert.equal(kpis.taxaConversao, 20);
  assert.equal(kpis.amostraLimitada, false);
});

test('lista em erro: não fabrica amostra vazia com abertas=0', () => {
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: [],
    totalCount: 12,
    countStatus: 'ok',
    listStatus: 'error',
  });
  assert.equal(kpis.oportunidadesAbertas, null);
  assert.equal(kpis.valorPipeline, null);
  assert.equal(kpis.taxaConversao, null);
  assert.equal(kpis.totalOportunidades, 12);
});

test('CRM.jsx alinha count ao filtro multiempresa, invalida contagem e propaga status', async () => {
  const src = await readFile(new URL('../src/pages/CRM.jsx', import.meta.url), 'utf8');
  assert.match(src, /oportunidades-count-crm/);
  assert.match(src, /buildMultiempresaReadFilter/);
  assert.match(src, /getFiltroContexto\('empresa_id',\s*true\)/);
  assert.match(src, /invalidateQueries\(\{\s*queryKey:\s*\['oportunidades-count-crm'\]/);
  assert.match(src, /oportunidadesListFetching/);
  assert.match(src, /oportunidadesCountFetching/);
  assert.match(src, /listStatus:\s*oportunidadesListStatus/);
  assert.match(src, /READ_COUNT_UNAVAILABLE/);
});

test('criação na lista invalida contagem; 101ª aberta tira Ganho da página → total 101 e conversão indisponível', async () => {
  const lista = await readFile(new URL('../src/components/crm/OportunidadesLista.jsx', import.meta.url), 'utf8');
  assert.match(lista, /oportunidades-count-crm/);
  assert.match(lista, /invalidateQueries\(\{\s*queryKey:\s*\["oportunidades-count-crm"\]\s*\}\)/);

  // Após create + count atualizado: página 100 só Abertas, Ganho na 101ª fora da amostra.
  const kpis = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(100),
    totalCount: 101,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(kpis.totalOportunidades, 101);
  assert.equal(kpis.amostraLimitada, true);
  assert.equal(kpis.taxaConversao, null);
  assert.notEqual(kpis.taxaConversao, 0);
  assert.notEqual(kpis.taxaConversao, '0.0');
});

test('reabertura: lista no teto com count stale=100 → sem 0%; após count 101 → total 101 e conversão indisponível', async () => {
  const src = await readFile(new URL('../src/pages/CRM.jsx', import.meta.url), 'utf8');
  assert.match(src, /oportunidades-count-crm[\s\S]*?staleTime:\s*30000/);
  assert.match(src, /oportunidadesListUpdatedAt/);
  assert.match(src, /refetchOnMount:\s*'always'/);
  assert.match(src, /invalidateQueries\(\{\s*queryKey:\s*\['oportunidades'/);
  assert.match(src, /invalidateQueries\(\{\s*queryKey:\s*\['oportunidades-count-crm'/);

  // Gap clássico aos 45s: lista 100 sem Ganho + count stale 100 → não publicar 0%.
  const stale = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(100),
    totalCount: 100,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(stale.amostraLimitada, true);
  assert.equal(stale.taxaConversao, null);
  assert.notEqual(stale.taxaConversao, 0);

  // Durante revalidação da contagem.
  const loading = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(100),
    totalCount: null,
    countStatus: 'loading',
    listStatus: 'ok',
  });
  assert.equal(loading.taxaConversao, null);

  // Contagem alinhada: total 101, conversão indisponível.
  const aligned = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(100),
    totalCount: 101,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(aligned.totalOportunidades, 101);
  assert.equal(aligned.taxaConversao, null);
});

test('após o ciclo lista→count (count termina depois): 0 abertas e 100% com Ganho', () => {
  // Simula resposta em qualquer ordem: ambas ok, amostra já com Ganho.
  // Não exige dataUpdatedAt iguais — count costuma terminar depois da lista.
  const ganho = makeSample(1, { ganhoAt: 1 });
  const done = deriveCrmLaunchpadKpis({
    oportunidades: ganho,
    totalCount: 1,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(done.oportunidadesAbertas, 0);
  assert.equal(done.taxaConversao, 100);
  assert.equal(done.kpisParciais, false);

  // Enquanto o count ainda carrega após a lista, conversão fica indisponível.
  const waiting = deriveCrmLaunchpadKpis({
    oportunidades: ganho,
    totalCount: null,
    countStatus: 'loading',
    listStatus: 'ok',
  });
  assert.equal(waiting.taxaConversao, null);
  assert.equal(waiting.oportunidadesAbertas, 0);
});

test('primeira abertura: lista loading com [] ≠ zeros; vazio confirmado é 0 oficial', () => {
  const firstPaint = deriveCrmLaunchpadKpis({
    oportunidades: [],
    totalCount: 1,
    countStatus: 'ok',
    listStatus: 'loading',
  });
  assert.equal(firstPaint.oportunidadesAbertas, null);
  assert.equal(firstPaint.valorPipeline, null);
  assert.equal(firstPaint.taxaConversao, null);
  assert.equal(firstPaint.kpisParciais, true);

  const emptyConfirmed = deriveCrmLaunchpadKpis({
    oportunidades: [],
    totalCount: 0,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(emptyConfirmed.oportunidadesAbertas, 0);
  assert.equal(emptyConfirmed.valorPipeline, 0);
  assert.equal(emptyConfirmed.taxaConversao, 0);
  assert.equal(emptyConfirmed.kpisParciais, false);
});

test('refetch com [] confirmado preserva zeros; erro de lista não descarta count canônico', async () => {
  const refetchEmpty = deriveCrmLaunchpadKpis({
    oportunidades: [],
    totalCount: 0,
    countStatus: 'ok',
    listStatus: 'refreshing',
  });
  assert.equal(refetchEmpty.oportunidadesAbertas, 0);
  assert.equal(refetchEmpty.valorPipeline, 0);
  assert.equal(refetchEmpty.taxaConversao, null);

  const listError = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(5),
    totalCount: 3,
    countStatus: 'ok',
    listStatus: 'error',
  });
  assert.equal(listError.totalOportunidades, 3);
  assert.equal(listError.oportunidadesAbertas, null);
  assert.equal(listError.incoerente, false);

  const src = await readFile(new URL('../src/pages/CRM.jsx', import.meta.url), 'utf8');
  assert.match(src, /refreshing/);
});

test('lista refreshing atrasada + count já 2: suspende taxa (não 50%); depois 100%', () => {
  // Uma ganha antiga na cache; count já reflete 2; lista ainda refreshing.
  const mid = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(2, { ganhoAt: 1 }),
    totalCount: 2,
    countStatus: 'ok',
    listStatus: 'refreshing',
  });
  assert.equal(mid.taxaConversao, null);
  assert.notEqual(mid.taxaConversao, 50);
  assert.equal(mid.kpisParciais, true);

  const done = deriveCrmLaunchpadKpis({
    oportunidades: makeSample(2, { allGanho: true }),
    totalCount: 2,
    countStatus: 'ok',
    listStatus: 'ok',
  });
  assert.equal(done.taxaConversao, 100);
  assert.equal(done.oportunidadesAbertas, 0);
});

test('escopo CRM isola por usuário + grupo canônico; A→B com lista tardia não herda amostra de A', async () => {
  const src = await readFile(new URL('../src/pages/CRM.jsx', import.meta.url), 'utf8');
  assert.match(src, /grupoAtual/);
  assert.match(src, /grupoAtual\?\.id\s*\|\|\s*empresaAtual\?\.group_id/);
  assert.match(src, /userId\s*=\s*user\?\.id/);
  assert.match(src, /scopeKey\s*=\s*\[\s*userId\s*,\s*groupId/);
  assert.match(src, /escopoCrmPronto/);
  assert.doesNotMatch(src, /const groupId = empresaAtual\?\.group_id \|\| empresaAtual\?\.grupo_id/);

  // Troca A→B: chave nova → loading (não refreshing com cache de A).
  const grupoBLoading = deriveCrmLaunchpadKpis({
    oportunidades: [],
    totalCount: null,
    countStatus: 'loading',
    listStatus: 'loading',
  });
  assert.equal(grupoBLoading.oportunidadesAbertas, null);
  assert.equal(grupoBLoading.valorPipeline, null);
  assert.notEqual(grupoBLoading.oportunidadesAbertas, 1);
  assert.notEqual(grupoBLoading.valorPipeline, 500);

  // Se A vazar via refreshing (chave compartilhada), o KPI ainda suspende taxa —
  // mas zeros/amostra de A não devem ser o caminho: isolamento evita esse estado.
  const leakedRefreshing = deriveCrmLaunchpadKpis({
    oportunidades: [{ id: 'a1', status: 'Aberto', valor_estimado: 500, probabilidade: 50 }],
    totalCount: 1,
    countStatus: 'ok',
    listStatus: 'refreshing',
  });
  assert.equal(leakedRefreshing.taxaConversao, null);
});
