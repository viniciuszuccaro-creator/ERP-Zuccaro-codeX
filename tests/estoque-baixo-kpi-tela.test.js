import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildKpiDrillDownParams,
  computeDashboardDerivedKpis,
  filterFinancialReportItems,
  resolveDashboardReportFiltersFromSearch,
} from '../src/components/lib/dashboardKpiPolicy.js';

const estoqueSrc = readFileSync(new URL('../src/pages/Estoque.jsx', import.meta.url), 'utf8');
const dashboardSrc = readFileSync(new URL('../src/pages/Dashboard.jsx', import.meta.url), 'utf8');
const relatorioFinanceiroSrc = readFileSync(new URL('../src/components/relatorios/RelatorioFinanceiro.jsx', import.meta.url), 'utf8');
const relatorioEstoqueSrc = readFileSync(new URL('../src/components/relatorios/RelatorioEstoque.jsx', import.meta.url), 'utf8');
const relatoriosSrc = readFileSync(new URL('../src/pages/Relatorios.jsx', import.meta.url), 'utf8');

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
  assert.match(dashboardSrc, /tab: 'financeiro', kpi: 'inadimplencia'/);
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
});
