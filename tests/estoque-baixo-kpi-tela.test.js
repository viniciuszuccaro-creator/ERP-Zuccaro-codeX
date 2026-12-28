import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import {
  buildKpiDrillDownParams,
  computeDashboardDerivedKpis,
  filterFinancialReportItems,
  isCappedListUnreliable,
  resolveDashboardReportFiltersFromSearch,
  resolveIndicatorState,
} from '../src/components/lib/dashboardKpiPolicy.js';

const estoqueSrc = readFileSync(new URL('../src/pages/Estoque.jsx', import.meta.url), 'utf8');
const dashboardSrc = readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
const relatorioFinanceiroSrc = readFileSync(new URL('../src/components/relatorios/RelatorioFinanceiro.jsx', import.meta.url), 'utf8');
const relatorioEstoqueSrc = readFileSync(new URL('../src/components/relatorios/RelatorioEstoque.jsx', import.meta.url), 'utf8');
const relatoriosSrc = readFileSync(new URL('../src/pages/Relatorios.jsx', import.meta.url), 'utf8');
const estoqueDerivedSrc = readFileSync(new URL('../src/components/estoque/hooks/useEstoqueDerivedData.jsx', import.meta.url), 'utf8');
const kpisEstoqueSrc = readFileSync(new URL('../src/components/estoque/estoque-launchpad/KPIsEstoque.jsx', import.meta.url), 'utf8');
const widgetEstoqueSrc = readFileSync(new URL('../src/components/estoque/WidgetEstoqueCritico.jsx', import.meta.url), 'utf8');
const dashboardViewSrc = readFileSync(new URL('../src/components/dashboard/dashboardViewModel.js', import.meta.url), 'utf8');

const loadEstoqueDerivedData = async () => {
  const emitted = ts.transpileModule(estoqueDerivedSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const loaded = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(emitted)}`);
  return loaded.default;
};

const saoPauloToday = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());

const shiftCivilDate = (isoDate, days) => {
  const [year, month, day] = isoDate.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
};

test('clique de inadimplência abre o RelatorioFinanceiro com o mesmo filtro e o mesmo total', () => {
  const hoje = saoPauloToday();
  const ontem = shiftCivilDate(hoje, -1);
  const amanha = shiftCivilDate(hoje, 1);
  const referenceDate = new Date(`${hoje}T15:00:00-03:00`);
  const contasReceber = [
    { id: 'vencido', status: 'Pendente', valor: 10.1, data_vencimento: ontem },
    { id: 'hoje', status: 'Pendente', valor: 20, data_vencimento: hoje },
    { id: 'futuro', status: 'Pendente', valor: 15, data_vencimento: amanha },
    { id: 'atrasado', status: 'atrasado', valor: 30.55, data_vencimento: amanha },
    { id: 'recebido', status: 'Recebido', valor: 40, data_vencimento: ontem },
    { id: 'cancelado', status: 'Cancelado', valor: 99, data_vencimento: ontem },
    { id: 'centavos', status: 'Pendente', valor: 0.1, data_vencimento: `${ontem}T00:00:00.000Z` },
  ];

  const params = buildKpiDrillDownParams({
    tab: 'financeiro',
    kpi: 'inadimplencia',
    periodo: 'mes',
    groupId: 'grupo-cpa',
    empresaId: 'empresa-cpa',
    scopeType: 'empresa',
    referenceDate,
  });
  const search = new URLSearchParams(params).toString();
  const filtros = resolveDashboardReportFiltersFromSearch(`?${search}`);

  assert.equal(filtros.tab, 'financeiro');
  assert.equal(filtros.kpi, 'inadimplencia');
  assert.equal(filtros.group_id, 'grupo-cpa');
  assert.equal(filtros.empresa_id, 'empresa-cpa');
  const executiveTopSrc = readFileSync(new URL('../src/components/dashboard/DashboardExecutiveTopSection.jsx', import.meta.url), 'utf8');
  assert.match(dashboardViewSrc, /inadimplencia: reportUrl\("financeiro", "inadimplencia"\)/);
  assert.match(executiveTopSrc, /states\.inadimplencia\?\.state/);
  assert.match(executiveTopSrc, /inadimplência: viewModel\?\.drillDownUrls\?\.inadimplencia/);
  assert.match(relatoriosSrc, /value="financeiro"/);
  assert.match(relatorioFinanceiroSrc, /kpi: synced\.kpi \|\| null/);
  assert.match(relatorioFinanceiroSrc, /filterFinancialReportItems\(receber/);

  const relatorio = filterFinancialReportItems(contasReceber, {
    data_inicio: filtros.data_inicio,
    data_fim: filtros.data_fim,
    kpi: filtros.kpi,
    kind: 'receber',
    referenceDate,
  });
  const RealDate = Date;
  const frozen = referenceDate.getTime();
  global.Date = class extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(frozen);
      else super(...args);
    }

    static now() {
      return frozen;
    }
  };
  let dashboard;
  try {
    dashboard = computeDashboardDerivedKpis({ contasReceber });
  } finally {
    global.Date = RealDate;
  }
  const idsRelatorio = relatorio.map((item) => item.id);
  const somaRelatorio = Number(relatorio.reduce((sum, item) => sum + item.valor, 0).toFixed(2));

  assert.deepEqual(idsRelatorio, ['vencido', 'atrasado', 'centavos']);
  assert.equal(relatorio.length, 3);
  assert.equal(somaRelatorio, Number(dashboard.valorVencido.toFixed(2)));
  assert.equal(somaRelatorio, 40.75);
  assert.equal(relatorio.length, contasReceber.filter((item) => (
    filterFinancialReportItems([item], { kpi: 'inadimplencia', kind: 'receber', referenceDate }).length === 1
  )).length);
});

test('Estoque Baixo da tela Estoque reproduz a contagem do Dashboard', () => {
  const produtos = [
    { id: 'no-minimo', status: 'Ativo', estoque_atual: 5, estoque_minimo: 5, estoque_disponivel: 9 },
    { id: 'abaixo', status: 'Ativo', estoque_atual: 2, estoque_minimo: 4, estoque_disponivel: 2 },
    { id: 'disponivel-baixo', status: 'Ativo', estoque_atual: 8, estoque_minimo: 3, estoque_disponivel: 1 },
    { id: 'inativo', status: 'Inativo', estoque_atual: 0, estoque_minimo: 4, estoque_disponivel: 0 },
    { id: 'acima', status: 'Ativo', estoque_atual: 10, estoque_minimo: 2, estoque_disponivel: 10 },
  ];
  const regraAntiga = produtos.filter((p) => (
    p.status === 'Ativo' && (p.estoque_disponivel || 0) <= (p.estoque_minimo || 0)
  )).map((p) => p.id);
  const regraDashboard = produtos.filter((p) => (
    p.status === 'Ativo' && p.estoque_atual <= p.estoque_minimo
  )).map((p) => p.id);
  const dashboard = computeDashboardDerivedKpis({ produtos });

  assert.deepEqual(regraAntiga, ['abaixo', 'disponivel-baixo']);
  assert.deepEqual(regraDashboard, ['no-minimo', 'abaixo']);
  assert.equal(dashboard.produtosBaixoEstoque, regraDashboard.length);
  assert.match(estoqueSrc, /computeDashboardDerivedKpis\(\{ produtos: todosProdutos \}\)\.produtosBaixoEstoque/);
  assert.doesNotMatch(estoqueSrc, /estoque_disponivel \|\| 0\) <= \(p\.estoque_minimo/);
  assert.match(dashboardSrc, /kpi: 'estoque_baixo'/);
});

test('RelatorioEstoque vigente ainda diverge do Dashboard e ignora o kpi do clique', () => {
  assert.match(relatorioEstoqueSrc, /estoque_atual \|\| 0\) < \(p\.estoque_minimo \|\| 0\)/);
  assert.match(relatorioEstoqueSrc, /filterInContext\('Produto', \{\}, '-estoque_atual', 200\)/);
  assert.doesNotMatch(relatorioEstoqueSrc, /kpi === 'estoque_baixo'|filtros\.kpi === 'estoque_baixo'/);
  assert.match(relatorioEstoqueSrc, /exportarRelatorio/);
});

test('contagem de Estoque isola cache por usuário, revoga o total e não inventa zero', () => {
  assert.match(
    estoqueSrc,
    /queryKey: \['produtos-contagens-dashboard', contextKey, user\?\.id \|\| 'anon', groupId \|\| 'sem-grupo'\]/,
  );
  assert.match(estoqueSrc, /enabled: !isHttpBackendMode && canSeeEstoque && contextoValido/);
  assert.match(estoqueSrc, /!canSeeEstoque \|\| !contextoValido \? "Indisponível"/);
  assert.match(estoqueSrc, /contagensError \|\| !contagensTotais \? "Indisponível"/);
  assert.doesNotMatch(estoqueSrc, /contagensTotais = \{ total: 0, revenda: 0, producao: 0, estoqueBaixo: 0 \}/);
  assert.match(estoqueSrc, /batchSize = 500/);
  assert.match(estoqueSrc, /const contextKey = empresaAtual\?\.id \|\| groupId \|\| 'sem-contexto'/);
  assert.match(estoqueSrc, /getFiltroContexto\('empresa_id', true\)/);
  assert.match(estoqueSrc, /Produto\.filter\(filtroBase, undefined, batchSize, skip\)/);
});

test('custo médio zero continua no estoque baixo e não altera a contagem', () => {
  const produtos = [
    { id: 'zero', status: 'Ativo', estoque_atual: 5, estoque_minimo: 5, custo_medio: 0, custo_aquisicao: 12 },
    { id: 'acima', status: 'Ativo', estoque_atual: 6, estoque_minimo: 5, custo_medio: 0 },
  ];
  assert.equal(computeDashboardDerivedKpis({ produtos }).produtosBaixoEstoque, 1);
  assert.match(estoqueSrc, /computeDashboardDerivedKpis\(\{ produtos: todosProdutos \}\)\.produtosBaixoEstoque/);
});

test('paginação acima do teto 500 separa a tela Estoque do Dashboard e do relatório', async () => {
  const { createLocalEntityReadApi, runLocalEntityReadFunction } = await import('../src/api/localEntityReadApi.js');
  const produtos = Array.from({ length: 501 }, (_, index) => ({
    id: `p-${index}`,
    status: 'Ativo',
    estoque_atual: index === 500 ? 2 : 9,
    estoque_minimo: index === 500 ? 2 : 1,
    custo_medio: index === 500 ? 0 : 4,
    created_date: index === 500 ? '2020-01-01T00:00:00.000Z' : '2026-06-01T12:00:00.000Z',
    group_id: 'grupo-cpa',
    empresa_id: 'empresa-cpa',
  }));
  const api = createLocalEntityReadApi('Produto', {
    loadDb: () => ({ Produto: produtos }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, rows) => rows,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (rows, order) => {
      const sorted = [...rows];
      if (order === '-created_date') {
        sorted.sort((left, right) => String(right.created_date).localeCompare(String(left.created_date)) || String(right.id).localeCompare(String(left.id)));
      }
      return sorted;
    },
    listeners: new Map(),
  });
  const dashboardPage = await runLocalEntityReadFunction('entityListSorted', {
    entityName: 'Produto',
    filter: { group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' },
    sortField: 'created_date',
    sortDirection: 'desc',
    limit: 9999,
  }, {
    expandFilter: (_entity, filter) => filter,
    listEntity: (_entity, filter, order, limit, skip) => api.filter(filter, order, limit, skip),
  });

  const todos = [];
  let skip = 0;
  const batchSize = 500;
  for (;;) {
    const batch = await api.filter({ group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' }, undefined, batchSize, skip);
    if (!batch.length) break;
    todos.push(...batch);
    if (batch.length < batchSize) break;
    skip += batchSize;
  }

  assert.equal(dashboardPage.data.length, 500);
  assert.equal(todos.length, 501);
  assert.equal(dashboardPage.data.some((row) => row.id === 'p-500'), false);
  assert.equal(todos.some((row) => row.id === 'p-500'), true);
  assert.equal(computeDashboardDerivedKpis({ produtos: dashboardPage.data }).produtosBaixoEstoque, 0);
  assert.equal(computeDashboardDerivedKpis({ produtos: todos }).produtosBaixoEstoque, 1);
  assert.match(dashboardSrc, /filterInContext\('Produto', \{\}, '-created_date', 9999\)/);
  assert.match(relatorioFinanceiroSrc, /filterInContext\('ContaReceber', \{\}, '-data_vencimento', 9999\)/);
  assert.match(estoqueSrc, /skip \+= batchSize/);
});

test('inadimplência do Dashboard e do relatório omitem o título além do teto 500', async () => {
  const { createLocalEntityReadApi, runLocalEntityReadFunction } = await import('../src/api/localEntityReadApi.js');
  const hoje = saoPauloToday();
  const ontem = shiftCivilDate(hoje, -1);
  const titulos = Array.from({ length: 501 }, (_, index) => ({
    id: `cr-${index}`,
    status: 'Pendente',
    valor: index === 500 ? 10.25 : 1,
    data_vencimento: index === 500 ? ontem : shiftCivilDate(hoje, 10),
    group_id: 'grupo-cpa',
    empresa_id: 'empresa-cpa',
  }));
  const api = createLocalEntityReadApi('ContaReceber', {
    loadDb: () => ({ ContaReceber: titulos }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, rows) => rows,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (rows, order) => {
      const sorted = [...rows];
      if (order === '-data_vencimento') {
        sorted.sort((left, right) => String(right.data_vencimento).localeCompare(String(left.data_vencimento)));
      }
      return sorted;
    },
    listeners: new Map(),
  });
  const page = await runLocalEntityReadFunction('entityListSorted', {
    entityName: 'ContaReceber',
    filter: { group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' },
    sortField: 'data_vencimento',
    sortDirection: 'desc',
    limit: 9999,
  }, {
    expandFilter: (_entity, filter) => filter,
    listEntity: (_entity, filter, order, limit, skip) => api.filter(filter, order, limit, skip),
  });
  const referenceDate = new Date(`${hoje}T15:00:00-03:00`);
  const clipped = filterFinancialReportItems(page.data, { kpi: 'inadimplencia', kind: 'receber', referenceDate });
  const complete = filterFinancialReportItems(titulos, { kpi: 'inadimplencia', kind: 'receber', referenceDate });
  assert.equal(page.data.length, 500);
  assert.equal(clipped.length, 0);
  assert.equal(complete.length, 1);
  assert.equal(complete[0].valor, 10.25);
  assert.match(dashboardSrc, /filterInContext\('ContaReceber', \{\}, '-data_vencimento', 9999\)/);
});

test('troca CPA para 3Z e de volta não mistura a contagem de estoque baixo', async () => {
  const { createLocalEntityReadApi } = await import('../src/api/localEntityReadApi.js');
  const produtos = [
    { id: 'cpa-baixo', status: 'Ativo', estoque_atual: 1, estoque_minimo: 1, empresa_id: 'empresa-cpa', group_id: 'grupo-cpa' },
    { id: 'cpa-ok', status: 'Ativo', estoque_atual: 8, estoque_minimo: 2, empresa_id: 'empresa-cpa', group_id: 'grupo-cpa' },
    { id: '3z-baixo-a', status: 'Ativo', estoque_atual: 0, estoque_minimo: 3, empresa_id: 'empresa-3z', group_id: 'grupo-cpa' },
    { id: '3z-baixo-b', status: 'Ativo', estoque_atual: 3, estoque_minimo: 3, custo_medio: 0, empresa_id: 'empresa-3z', group_id: 'grupo-cpa' },
    { id: '3z-inativo', status: 'Inativo', estoque_atual: 0, estoque_minimo: 1, empresa_id: 'empresa-3z', group_id: 'grupo-cpa' },
  ];
  const api = createLocalEntityReadApi('Produto', {
    loadDb: () => ({ Produto: produtos }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, rows) => rows,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (rows) => [...rows],
    listeners: new Map(),
  });
  const countFor = async (empresaId) => {
    const rows = await api.filter({ group_id: 'grupo-cpa', empresa_id: empresaId }, undefined, 500, 0);
    return computeDashboardDerivedKpis({ produtos: rows }).produtosBaixoEstoque;
  };
  const cpa = await countFor('empresa-cpa');
  const tresZ = await countFor('empresa-3z');
  const cpaDeNovo = await countFor('empresa-cpa');
  assert.equal(cpa, 1);
  assert.equal(tresZ, 2);
  assert.equal(cpaDeNovo, 1);
  assert.notEqual(tresZ, cpaDeNovo);
});

test('Reservado e Disponível usam custo médio em centavos e preservam custo médio zero', async () => {
  const useEstoqueDerivedData = await loadEstoqueDerivedData();
  const produtos = [
    { id: 'medio', estoque_atual: 2, estoque_reservado: 1, custo_medio: 10.25, custo_aquisicao: 3 },
    { id: 'zero', estoque_atual: 1, estoque_reservado: 0, custo_medio: 0, custo_aquisicao: 12 },
    { id: 'centavo', estoque_atual: 3, estoque_reservado: 1, custo_medio: 0.1, custo_aquisicao: 9 },
  ];
  const atual = useEstoqueDerivedData({ produtos });
  const aquisicao = produtos.reduce((acc, p) => {
    acc.reservado += (p.estoque_reservado || 0) * (p.custo_aquisicao || 0);
    acc.disponivel += ((p.estoque_atual || 0) - (p.estoque_reservado || 0)) * (p.custo_aquisicao || 0);
    return acc;
  }, { reservado: 0, disponivel: 0 });

  assert.equal(aquisicao.reservado, 12);
  assert.equal(aquisicao.disponivel, 33);
  assert.equal(atual.totalReservado, 10.35);
  assert.equal(atual.estoqueDisponivel, 10.45);
  assert.equal(useEstoqueDerivedData({ produtos: [produtos[1]] }).estoqueDisponivel, 0);
  assert.match(estoqueDerivedSrc, /custo_medio/);
  assert.doesNotMatch(estoqueDerivedSrc, /custo_aquisicao \|\| 0/);
  assert.match(relatorioEstoqueSrc, /custo_medio \|\| p\.custo_aquisicao/);
});

test('custo médio com mais de duas casas é multiplicado pela quantidade antes do arredondamento', async () => {
  const useEstoqueDerivedData = await loadEstoqueDerivedData();
  const produto = { estoque_atual: 100, estoque_reservado: 10, custo_medio: 10.255, custo_aquisicao: 3 };
  const arredondarUnidadeAntes = Math.round(10.255 * 100);
  const antigoDisponivel = Math.round(90 * arredondarUnidadeAntes) / 100;
  const antigoReservado = Math.round(10 * arredondarUnidadeAntes) / 100;
  const atual = useEstoqueDerivedData({ produtos: [produto] });

  assert.equal(antigoDisponivel, 923.4);
  assert.equal(antigoReservado, 102.6);
  assert.equal(atual.estoqueDisponivel, 922.95);
  assert.equal(atual.totalReservado, 102.55);
  assert.equal(Math.round(90 * 10.255 * 100) / 100, 922.95);
  assert.equal(Math.round(10 * 10.255 * 100) / 100, 102.55);
  assert.equal(Math.round(1 * 1.005 * 100) / 100, 1);
  const fronteira = useEstoqueDerivedData({
    produtos: [{ estoque_atual: 2, estoque_reservado: 1, custo_medio: 1.005, custo_aquisicao: 9 }],
  });
  assert.equal(fronteira.totalReservado, 1.01);
  assert.equal(fronteira.estoqueDisponivel, 1.01);
  assert.equal(useEstoqueDerivedData({
    produtos: [{ estoque_atual: 2, estoque_reservado: 1, custo_medio: '1.005', custo_aquisicao: 9 }],
  }).totalReservado, 1.01);
  assert.equal(useEstoqueDerivedData({
    produtos: [{ estoque_atual: 1, estoque_reservado: 0, custo_medio: 0, custo_aquisicao: 12 }],
  }).estoqueDisponivel, 0);
  assert.doesNotMatch(estoqueDerivedSrc, /Math\.round\(numero \* 100\)/);
  assert.doesNotMatch(estoqueDerivedSrc, /Math\.round\(quantidadeLinha \* custo \* 100\)/);
  assert.match(estoqueDerivedSrc, /resto \* 2n >= divisor/);
});

test('valor de estoque da tela passa do teto 500 e não trata falha como lista vazia', async () => {
  const useEstoqueDerivedData = await loadEstoqueDerivedData();
  const { createLocalEntityReadApi, runLocalEntityReadFunction } = await import('../src/api/localEntityReadApi.js');
  const produtos = Array.from({ length: 501 }, (_, index) => ({
    id: `p-${index}`,
    estoque_atual: index === 500 ? 4 : 1,
    estoque_reservado: index === 500 ? 1 : 0,
    custo_medio: index === 500 ? 10.25 : 0,
    custo_aquisicao: 3,
    created_date: index === 500 ? '2020-01-01T00:00:00.000Z' : '2026-06-01T12:00:00.000Z',
    group_id: 'grupo-cpa',
    empresa_id: 'empresa-cpa',
  }));
  const api = createLocalEntityReadApi('Produto', {
    loadDb: () => ({ Produto: produtos }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, rows) => rows,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (rows, order) => {
      const sorted = [...rows];
      if (order === '-created_date') {
        sorted.sort((left, right) => String(right.created_date).localeCompare(String(left.created_date)) || String(right.id).localeCompare(String(left.id)));
      }
      return sorted;
    },
    listeners: new Map(),
  });
  const clipped = await runLocalEntityReadFunction('entityListSorted', {
    entityName: 'Produto',
    filter: { group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' },
    sortField: 'created_date',
    sortDirection: 'desc',
    limit: 5000,
  }, {
    expandFilter: (_entity, filter) => filter,
    listEntity: (_entity, filter, order, limit, skip) => api.filter(filter, order, limit, skip),
  });
  const todos = [];
  let skip = 0;
  for (;;) {
    const batch = await api.filter({ group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' }, undefined, 500, skip);
    if (!batch.length) break;
    todos.push(...batch);
    if (batch.length < 500) break;
    skip += 500;
  }

  assert.equal(clipped.data.length, 500);
  assert.equal(clipped.data.some((row) => row.id === 'p-500'), false);
  assert.equal(todos.length, 501);
  assert.equal(useEstoqueDerivedData({ produtos: clipped.data }).estoqueDisponivel, 0);
  assert.equal(useEstoqueDerivedData({ produtos: todos }).estoqueDisponivel, 30.75);
  assert.equal(useEstoqueDerivedData({ produtos: todos }).totalReservado, 10.25);
  assert.match(estoqueSrc, /queryKey: \['produtos-kpis', contextKey, user\?\.id \|\| 'anon', groupId \|\| 'sem-grupo'\]/);
  assert.match(estoqueSrc, /Produto\.filter\(filtroBase, undefined, batchSize, skip\)/);
  assert.doesNotMatch(estoqueSrc, /filtrarPorContexto\('Produto', \{\}, undefined, 5000\)[\s\S]*return \[\]/);
  assert.match(estoqueSrc, /if \(isHttpBackendMode\) \{\s*return await filtrarPorContexto\('Produto', \{\}, undefined, 5000\);/);
  assert.match(kpisEstoqueSrc, /totalReservado\.toLocaleString/);
});

test('troca CPA para 3Z e de volta não mistura o valor disponível', async () => {
  const useEstoqueDerivedData = await loadEstoqueDerivedData();
  const { createLocalEntityReadApi } = await import('../src/api/localEntityReadApi.js');
  const produtos = [
    { id: 'cpa', estoque_atual: 2, estoque_reservado: 0, custo_medio: 10.25, custo_aquisicao: 3, empresa_id: 'empresa-cpa', group_id: 'grupo-cpa' },
    { id: '3z', estoque_atual: 1, estoque_reservado: 0, custo_medio: 0, custo_aquisicao: 12, empresa_id: 'empresa-3z', group_id: 'grupo-cpa' },
  ];
  const api = createLocalEntityReadApi('Produto', {
    loadDb: () => ({ Produto: produtos }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, rows) => rows,
    getStore: (db, entityName) => db[entityName] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (rows) => [...rows],
    listeners: new Map(),
  });
  const valor = async (empresaId) => {
    const rows = await api.filter({ group_id: 'grupo-cpa', empresa_id: empresaId }, undefined, 500, 0);
    return useEstoqueDerivedData({ produtos: rows }).estoqueDisponivel;
  };
  assert.equal(await valor('empresa-cpa'), 20.5);
  assert.equal(await valor('empresa-3z'), 0);
  assert.equal(await valor('empresa-cpa'), 20.5);
});

test('produto crítico e título vencido da segunda página não entram na leitura limitada do Dashboard e do relatório', async () => {
  const { createLocalEntityReadApi, runLocalEntityReadFunction } = await import('../src/api/localEntityReadApi.js');
  const hoje = saoPauloToday();
  const ontem = shiftCivilDate(hoje, -1);
  const futuro = shiftCivilDate(hoje, 10);
  const referenceDate = new Date(`${hoje}T15:00:00-03:00`);
  const produtos = Array.from({ length: 501 }, (_, index) => ({
    id: `p-${index}`,
    status: 'Ativo',
    estoque_atual: index === 500 ? 2 : 9,
    estoque_minimo: index === 500 ? 2 : 1,
    custo_medio: index === 500 ? 0 : 4,
    created_date: index === 500 ? '2020-01-01T00:00:00.000Z' : '2026-06-01T12:00:00.000Z',
    group_id: 'grupo-cpa',
    empresa_id: 'empresa-cpa',
  }));
  const titulos = Array.from({ length: 501 }, (_, index) => ({
    id: `cr-${index}`,
    status: 'Pendente',
    valor: index === 500 ? 10.25 : 1,
    data_vencimento: index === 500 ? ontem : futuro,
    group_id: 'grupo-cpa',
    empresa_id: 'empresa-cpa',
  }));
  const makeApi = (entityName, rows, sortKey) => createLocalEntityReadApi(entityName, {
    loadDb: () => ({ [entityName]: rows }),
    expandFilter: (_entity, filter) => filter || {},
    applyReadScope: (_db, _entity, list) => list,
    getStore: (db, name) => db[name] || [],
    matchesFilter: (record, filter) => Object.entries(filter || {}).every(([key, value]) => record[key] === value),
    sortRecords: (list, order) => {
      const sorted = [...list];
      if (order === `-${sortKey}`) {
        sorted.sort((left, right) => String(right[sortKey]).localeCompare(String(left[sortKey])) || String(right.id).localeCompare(String(left.id)));
      }
      return sorted;
    },
    listeners: new Map(),
  });
  const readPage = (api, entityName, sortField, limit, skip = 0) => runLocalEntityReadFunction('entityListSorted', {
    entityName,
    filter: { group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' },
    sortField,
    sortDirection: 'desc',
    limit,
    skip,
  }, {
    expandFilter: (_entity, filter) => filter,
    listEntity: (_entity, filter, order, pageLimit, pageSkip) => api.filter(filter, order, pageLimit, pageSkip),
  });

  const produtoApi = makeApi('Produto', produtos, 'created_date');
  const tituloApi = makeApi('ContaReceber', titulos, 'data_vencimento');
  const produtosPagina1 = await readPage(produtoApi, 'Produto', 'created_date', 9999);
  const produtosPagina2 = await readPage(produtoApi, 'Produto', 'created_date', 500, 500);
  const titulosPagina1 = await readPage(tituloApi, 'ContaReceber', 'data_vencimento', 9999);
  const titulosPagina2 = await readPage(tituloApi, 'ContaReceber', 'data_vencimento', 500, 500);
  const produtosTela = [];
  let skip = 0;
  for (;;) {
    const batch = await produtoApi.filter({ group_id: 'grupo-cpa', empresa_id: 'empresa-cpa' }, undefined, 500, skip);
    if (!batch.length) break;
    produtosTela.push(...batch);
    if (batch.length < 500) break;
    skip += 500;
  }

  const dashboardPagina = computeDashboardDerivedKpis({
    produtos: produtosPagina1.data,
    contasReceber: titulosPagina1.data,
  });
  const relatorioPagina = filterFinancialReportItems(titulosPagina1.data, {
    kpi: 'inadimplencia',
    kind: 'receber',
    referenceDate,
  });
  const estadoEstoque = resolveIndicatorState({
    value: dashboardPagina.produtosBaixoEstoque,
    isPartial: isCappedListUnreliable(produtosPagina1.data),
  });
  const estadoInadimplencia = resolveIndicatorState({
    value: dashboardPagina.taxaInadimplencia,
    isPartial: isCappedListUnreliable(titulosPagina1.data),
  });

  assert.deepEqual(produtosPagina2.data.map((row) => row.id), ['p-500']);
  assert.equal(produtosPagina1.data.some((row) => row.id === 'p-500'), false);
  assert.deepEqual(titulosPagina2.data.map((row) => row.id), ['cr-500']);
  assert.equal(titulosPagina2.data[0].valor, 10.25);
  assert.equal(titulosPagina1.data.some((row) => row.id === 'cr-500'), false);
  assert.equal(dashboardPagina.produtosBaixoEstoque, 0);
  assert.equal(dashboardPagina.valorVencido, 0);
  assert.equal(estadoEstoque.state, 'parcial');
  assert.equal(estadoInadimplencia.state, 'parcial');
  assert.equal(relatorioPagina.length, 0);
  assert.equal(relatorioPagina.reduce((sum, item) => sum + item.valor, 0), 0);
  assert.equal(computeDashboardDerivedKpis({ produtos: produtosTela }).produtosBaixoEstoque, 1);
  assert.equal(filterFinancialReportItems(titulos, { kpi: 'inadimplencia', kind: 'receber', referenceDate })[0].valor, 10.25);
  assert.match(dashboardSrc, /filterInContext\('Produto', \{\}, '-created_date', 9999\)/);
  assert.match(dashboardSrc, /filterInContext\('ContaReceber', \{\}, '-data_vencimento', 9999\)/);
  assert.match(dashboardSrc, /count=\{produtosBaixoEstoque\}/);
  assert.match(dashboardViewSrc, /if \(st === "parcial"\) return "Parcial"/);
  assert.match(widgetEstoqueSrc, /\{count\}/);
  assert.match(relatorioFinanceiroSrc, /filterInContext\('ContaReceber', \{\}, '-data_vencimento', 9999\)/);
  assert.doesNotMatch(relatorioFinanceiroSrc, /amostraTruncada|amostraLimitada|FINANCEIRO_ENTITY_LIST_CAP/);
  assert.match(relatorioEstoqueSrc, /filterInContext\('Produto', \{\}, '-estoque_atual', 200\)/);
  assert.match(estoqueSrc, /computeDashboardDerivedKpis\(\{ produtos: todosProdutos \}\)\.produtosBaixoEstoque/);
});

test('Disponível subtrai o saldo em escala decimal antes de multiplicar o custo', async () => {
  const useEstoqueDerivedData = await loadEstoqueDerivedData();
  assert.equal(0.3 - 0.2, 0.09999999999999998);
  const casos = [
    { estoque_atual: 0.3, estoque_reservado: 0.2, custo_medio: 10.05 },
    { estoque_atual: 0.1, estoque_reservado: 0, custo_medio: 10.05 },
    { estoque_atual: '0.3', estoque_reservado: '0.2', custo_medio: '10.05' },
    { estoque_atual: '0.1', estoque_reservado: '0', custo_medio: '10.05' },
  ];
  for (const produto of casos) {
    assert.equal(useEstoqueDerivedData({ produtos: [produto] }).estoqueDisponivel, 1.01);
  }
  assert.equal(useEstoqueDerivedData({ produtos: [casos[0]] }).totalReservado, 2.01);
  assert.doesNotMatch(estoqueDerivedSrc, /atual - reservado/);
});
