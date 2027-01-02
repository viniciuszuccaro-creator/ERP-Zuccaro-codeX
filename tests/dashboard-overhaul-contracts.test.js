import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CANONICAL_API_LIST_CAP,
  isCappedListUnreliable,
  isDateInCalendarRange,
  computeDashboardDerivedKpis,
  isDashboardReceivableOverdue,
  filterFinancialReportItems,
  filtrarPorPeriodoDashboard,
  resolveDashboardPeriodRange,
  resolveDashboardReportFiltersFromSearch,
  resolveIndicatorState,
  normalizeDashboardAggregateContract,
  normalizePedidoResumoContract,
  buildIsoPeriodBoundsWithOffset,
  buildKpiDrillDownParams,
  buildKpiDrillDownUrl,
} from "../src/components/lib/dashboardKpiPolicy.js";
import { buildDashboardViewModel } from "../src/components/dashboard/dashboardViewModel.js";
import {
  buildErpSessionFingerprint,
  fetchOfficialPedidoResumo,
  isErpSessionAlignedWithDashboardContext,
} from "../src/components/dashboard/dashboardPedidoResumoClient.js";
import { httpApiClient } from "../src/api/httpApiClient.js";
import {
  clearErpHttpSession,
  persistErpHttpSession,
  switchErpHttpSessionEmpresa,
} from "../src/api/erpHttpSession.js";
import {
  matchesCentralPeriodFilter,
  matchesCentralResponsavelFilter,
  resolvePedidoFluxoSummary,
} from "../src/components/comercial/centralVendas360Flow.js";

test("computeDashboardDerivedKpis calcula ticketMedio apenas sobre pedidos válidos (exclui cancelados)", () => {
  const hoje = new Date();
  const hojeIso = hoje.toISOString();
  const vencimento = (dias) => {
    const data = new Date(hoje);
    data.setDate(data.getDate() + dias);
    return data.toISOString().slice(0, 10);
  };
  const result = computeDashboardDerivedKpis({
    periodo: "mes",
    pedidos: [
      { id: "p1", status: "Aprovado", valor_total: 1000, data_pedido: hojeIso },
      { id: "p2", status: "Faturado", valor_total: 2000, data_pedido: hojeIso },
      { id: "p3", status: "Cancelado", valor_total: 9000, data_pedido: hojeIso },
      { id: "p4", status: "Aguardando Aprovação", valor_total: 3000, data_pedido: hojeIso },
    ],
    contasReceber: [
      { id: "cr1", status: "Pendente", valor: 500, data_vencimento: vencimento(-2) },
      { id: "cr2", status: "Pendente", valor: 1500, data_vencimento: vencimento(2) },
    ],
    contasPagar: [{ id: "cp1", status: "Pendente", valor: 400 }],
    produtos: [{ id: "pr1", status: "Ativo", estoque_atual: 2, estoque_minimo: 10 }],
    entregas: [],
    ordensProducao: [],
    oportunidades: [],
  });

  assert.equal(result.totalVendas, 6000);
  assert.equal(result.pedidosValidosPeriodo.length, 3);
  assert.equal(result.pedidosAguardandoAprovacao, 1);
  assert.equal(result.ticketMedio, 2000);
  assert.equal(result.produtosBaixoEstoque, 1);
  assert.equal(result.valorVencido, 500);
});

test("resolveDashboardPeriodRange gera intervalo ISO consistente para todos os períodos", () => {
  const ref = new Date(2026, 10, 28, 12, 0, 0);
  const dia = resolveDashboardPeriodRange("dia", ref);
  assert.equal(dia.data_inicio, "2026-11-28");
  assert.equal(dia.data_fim, "2026-11-28");

  const mes = resolveDashboardPeriodRange("mes", ref);
  assert.equal(mes.data_inicio, "2026-11-01");
  assert.equal(mes.data_fim, "2026-11-28");
  assert.equal(mes.label, "Este Mês");

  const ano = resolveDashboardPeriodRange("ano", ref);
  assert.equal(ano.data_inicio, "2026-01-01");
  assert.equal(ano.data_fim, "2026-11-28");
});

test("buildKpiDrillDownParams e resolveDashboardReportFiltersFromSearch preservam filtros idênticos", () => {
  const params = buildKpiDrillDownParams({
    kpi: "inadimplencia",
    tab: "financeiro",
    periodo: "mes",
    status: "Atrasado",
    groupId: "grp-cpa",
    empresaId: "emp-3z",
    scopeType: "empresa",
    referenceDate: new Date(2026, 10, 28, 12, 0, 0),
  });
  const url = buildKpiDrillDownUrl("/Relatorios", params);
  const parsed = resolveDashboardReportFiltersFromSearch(url.slice(url.indexOf("?")));

  assert.equal(parsed.fromDashboard, true);
  assert.equal(parsed.kpi, "inadimplencia");
  assert.equal(parsed.tab, "financeiro");
  assert.equal(parsed.periodo, "mes");
  assert.equal(parsed.data_inicio, "2026-11-01");
  assert.equal(parsed.data_fim, "2026-11-28");
  assert.equal(parsed.status, "Atrasado");
  assert.equal(parsed.group_id, "grp-cpa");
  assert.equal(parsed.empresa_id, "emp-3z");
  assert.equal(parsed.scopeType, "empresa");
});

test("resolveIndicatorState diferencia fail-closed: sem_contexto, sem_acesso, carregando, erro, zero_confirmado e ok", () => {
  assert.equal(resolveIndicatorState({ hasContext: false, hasPermission: true, value: 0 }).state, "sem_contexto");
  assert.equal(resolveIndicatorState({ hasContext: true, hasPermission: false, value: 10 }).state, "sem_acesso");
  assert.equal(resolveIndicatorState({ hasContext: true, hasPermission: true, isLoading: true, value: null }).state, "carregando");
  assert.equal(resolveIndicatorState({ hasContext: true, hasPermission: true, isError: true, value: 0 }).state, "erro");
  assert.equal(resolveIndicatorState({ hasContext: true, hasPermission: true, isError: false, value: null }).state, "erro");

  const zero = resolveIndicatorState({ hasContext: true, hasPermission: true, isError: false, value: 0 });
  assert.equal(zero.state, "zero_confirmado");
  assert.equal(zero.isZeroConfirmed, true);

  const okOfficial = resolveIndicatorState({ hasContext: true, hasPermission: true, value: 42, isAggregateOfficial: true });
  assert.equal(okOfficial.state, "ok");
  assert.equal(okOfficial.isAggregateOfficial, true);
});

test("normalizeDashboardAggregateContract normaliza payload sintético do contrato agregado oficial", () => {
  assert.equal(normalizeDashboardAggregateContract(null), null);
  assert.equal(normalizeDashboardAggregateContract({}), null);

  const normalized = normalizeDashboardAggregateContract({
    contractVersion: "v1",
    generated_at: "2026-11-28T11:00:00Z",
    counts: { Cliente: 120, Produto: 480, Colaborador: 32 },
    operational: {
      total_vendas: 250000,
      pedidos_validos_count: 50,
      ticket_medio: 5000,
      taxa_inadimplencia: 3.4,
      otd: 96.2,
    },
  });

  assert.ok(normalized);
  assert.equal(normalized.source, "backend_aggregate");
  assert.equal(normalized.counts.Cliente, 120);
  assert.equal(normalized.operational.totalVendas, 250000);
  assert.equal(normalized.operational.ticketMedio, 5000);
});

test("buildDashboardViewModel monta estados corretos para Grupo, CPA, 3Z, perfil restrito, erro e agregado sintético", () => {
  const baseDerived = {
    totalVendas: 45000,
    pedidosPeriodo: [{ id: "p1" }, { id: "p2" }],
    pedidosAguardandoAprovacao: 1,
    ticketMedio: 22500,
    receitasPendentes: 12000,
    despesasPendentes: 8000,
    fluxoCaixa: 4000,
    produtosBaixoEstoque: 3,
    entregasPendentes: 2,
    otd: 92.5,
    pesoProduzido: 1200,
    aproveitamentoBarra: 95,
    taxaInadimplencia: 4.5,
    valorVencido: 1500,
    amostraLimitada: false,
  };

  const fullPerms = {
    canSeeComercial: true,
    canSeeFinanceiro: true,
    canSeeEstoque: true,
    canSeeExpedicao: true,
    canSeeProducao: true,
    canSeeCRM: true,
    canSeeRH: true,
    canSeeFiscal: true,
  };

  const vmGrupo = buildDashboardViewModel({
    hasContextoAtivo: true,
    groupId: "grp-cpa",
    empresaId: null,
    scopeType: "grupo",
    periodo: "mes",
    permissions: fullPerms,
    queryStates: {},
    counts: { totalClientes: 85, totalProdutos: 340, totalColaboradores: 24 },
    derived: baseDerived,
    referenceDate: new Date(2026, 10, 28, 12, 0, 0),
  });

  assert.equal(vmGrupo.states.vendas.state, "ok");
  assert.equal(vmGrupo.states.clientesCount.state, "ok");
  assert.match(vmGrupo.drillDownUrls.vendas, /^\/Relatorios\?/);
  assert.match(vmGrupo.drillDownUrls.vendas, /tab=vendas/);
  assert.match(vmGrupo.drillDownUrls.vendas, /scopeType=grupo/);
  assert.match(vmGrupo.drillDownUrls.vendas, /group_id=grp-cpa/);
  assert.match(vmGrupo.drillDownUrls.entregas, /^\/Expedicao\?/);
  assert.match(vmGrupo.drillDownUrls.entregas, /kpi=entregas_pendentes/);
  assert.match(vmGrupo.drillDownUrls.otd, /^\/Expedicao\?/);
  assert.match(vmGrupo.drillDownUrls.otd, /kpi=otd_entregas/);
  assert.doesNotMatch(vmGrupo.drillDownUrls.entregas, /tab=producao/);
  assert.doesNotMatch(vmGrupo.drillDownUrls.otd, /tab=producao/);
  assert.match(vmGrupo.drillDownUrls.inadimplencia, /^\/Relatorios\?/);
  assert.match(vmGrupo.drillDownUrls.inadimplencia, /tab=financeiro/);
  assert.match(vmGrupo.drillDownUrls.inadimplencia, /kpi=inadimplencia/);
  assert.doesNotMatch(vmGrupo.drillDownUrls.inadimplencia, /status=Atrasado/);
  assert.match(vmGrupo.shortcutUrls.comercial, /^\/Comercial\?/);
  assert.match(vmGrupo.shortcutUrls.comercial, /periodo=mes/);
  assert.match(vmGrupo.shortcutUrls.comercial, /scopeType=grupo/);
  assert.match(vmGrupo.shortcutUrls.comercial, /group_id=grp-cpa/);
  assert.match(vmGrupo.shortcutUrls.comercial, /origem=dashboard/);
  assert.doesNotMatch(vmGrupo.shortcutUrls.comercial, /empresa_id=/);
  assert.match(vmGrupo.shortcutUrls.relatorios, /^\/Relatorios\?/);
  assert.equal(vmGrupo.shortcutUrls.relatorios, vmGrupo.drillDownUrls.relatoriosGeral);

  const vmRestrito = buildDashboardViewModel({
    hasContextoAtivo: true,
    groupId: "grp-cpa",
    empresaId: "emp-3z",
    scopeType: "empresa",
    periodo: "mes",
    permissions: { ...fullPerms, canSeeComercial: false, canSeeFinanceiro: false },
    queryStates: {},
    counts: { totalClientes: 10, totalProdutos: 0, totalColaboradores: 5 },
    derived: baseDerived,
  });

  assert.equal(vmRestrito.states.vendas.state, "sem_acesso");
  assert.equal(vmRestrito.states.fluxoCaixa.state, "sem_acesso");
  assert.equal(vmRestrito.states.produtosCount.state, "zero_confirmado");
  assert.match(vmRestrito.drillDownUrls.estoque, /empresa_id=emp-3z/);
  assert.match(vmRestrito.shortcutUrls.financeiro, /^\/Financeiro\?/);
  assert.match(vmRestrito.shortcutUrls.financeiro, /empresa_id=emp-3z/);
  assert.match(vmRestrito.shortcutUrls.financeiro, /periodo=mes/);
  assert.match(vmRestrito.shortcutUrls.cadastros, /empresa_id=emp-3z/);

  const vmErro = buildDashboardViewModel({
    hasContextoAtivo: true,
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    periodo: "semana",
    permissions: fullPerms,
    queryStates: { pedidosError: true, clientesCountError: true },
    counts: { totalClientes: null, totalProdutos: 12, totalColaboradores: 0 },
    derived: { ...baseDerived, totalVendas: 0 },
  });

  assert.equal(vmErro.states.vendas.state, "erro");
  assert.equal(vmErro.states.clientesCount.state, "erro");
  assert.equal(vmErro.states.colaboradoresCount.state, "zero_confirmado");
  assert.ok(vmErro.failedSources.includes("Pedidos"));
  assert.ok(vmErro.failedSources.includes("Clientes"));
});

test("filterFinancialReportItems e isDashboardReceivableOverdue reproduzem exatamente a inadimplência do Dashboard", (t) => {
  const ref = new Date("2026-11-28T12:00:00Z");
  t.mock.timers.enable({ apis: ["Date"], now: ref });
  const contasReceber = [
    { id: "r1", status: "Pendente", valor: 500, data_vencimento: "2026-09-15" }, // vencido antes do mês atual
    { id: "r2", status: "Pendente", valor: 300, data_vencimento: "2026-11-10" }, // vencido dentro do mês
    { id: "r3", status: "Atrasado", valor: 200, data_vencimento: "2026-08-01" }, // status Atrasado antigo
    { id: "r4", status: "Pendente", valor: 1500, data_vencimento: "2026-12-20" }, // a vencer
    { id: "r5", status: "Recebido", valor: 700, data_vencimento: "2026-10-01" }, // já recebido
  ];

  assert.equal(isDashboardReceivableOverdue(contasReceber[0], ref), true);
  assert.equal(isDashboardReceivableOverdue(contasReceber[1], ref), true);
  assert.equal(isDashboardReceivableOverdue(contasReceber[2], ref), true);
  assert.equal(isDashboardReceivableOverdue(contasReceber[3], ref), false);
  assert.equal(isDashboardReceivableOverdue(contasReceber[4], ref), false);

  const filtradosInadimplencia = filterFinancialReportItems(contasReceber, {
    data_inicio: "2026-11-01",
    data_fim: "2026-11-28",
    status: null,
    kpi: "inadimplencia",
    kind: "receber",
    referenceDate: ref,
  });
  assert.deepEqual(
    filtradosInadimplencia.map((c) => c.id),
    ["r1", "r2", "r3"],
  );
  const totalDrillDown = filtradosInadimplencia.reduce((s, c) => s + c.valor, 0);
  const derived = computeDashboardDerivedKpis({ periodo: "mes", contasReceber });
  assert.equal(totalDrillDown, derived.valorVencido);
});

test("filtrarPorPeriodoDashboard('semana') usa o mesmo intervalo de calendário do drill-down", (t) => {
  const hoje = new Date("2026-11-28T12:00:00Z");
  t.mock.timers.enable({ apis: ["Date"], now: hoje });
  const seteDiasAtras = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 7, 10, 0, 0);
  const oitoDiasAtras = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 8, 23, 0, 0);
  assert.equal(filtrarPorPeriodoDashboard(seteDiasAtras.toISOString(), 'semana'), true);
  assert.equal(filtrarPorPeriodoDashboard(oitoDiasAtras.toISOString(), 'semana'), false);
  assert.equal(filtrarPorPeriodoDashboard(hoje.toISOString(), 'semana'), true);
});

test("filterFinancialReportItems não aplica status de receber às contas a pagar", () => {
  const ref = new Date("2026-11-28T12:00:00Z");
  const pagar = [
    { id: "p1", status: "Pendente", valor: 100, data_vencimento: "2026-11-10" },
    { id: "p2", status: "Pago", valor: 50, data_vencimento: "2026-11-12" },
  ];
  const cobrancasPagas = filterFinancialReportItems(pagar, {
    data_inicio: "2026-11-01", data_fim: "2026-11-28", status: "Recebido",
    kpi: "cobrancas_pagas", kind: "pagar", referenceDate: ref,
  });
  assert.deepEqual(cobrancasPagas.map((c) => c.id), ["p1", "p2"]);

  const contasPagar = filterFinancialReportItems(pagar, {
    data_inicio: "2026-11-01", data_fim: "2026-11-28", status: "Pendente",
    kpi: "contas_pagar", kind: "pagar", referenceDate: ref,
  });
  assert.deepEqual(contasPagar.map((c) => c.id), ["p1"]);
});

test("KPI de aguardando aprovação conta além de 8 e só o status do drill-down", () => {
  const hoje = new Date().toISOString();
  const pedidos = Array.from({ length: 10 }, (_, i) => ({
    id: `a${i}`, status: "Aguardando Aprovação", valor_total: 10, data_pedido: hoje,
  }));
  pedidos.push({ id: "sp", status: "Aprovado", status_aprovacao: "pendente", valor_total: 10, data_pedido: hoje });
  const derived = computeDashboardDerivedKpis({ periodo: "mes", pedidos });
  assert.equal(derived.pedidosAguardandoAprovacao, 10);
});

test("isDashboardReceivableOverdue compara data YYYY-MM-DD em calendário local (não meia-noite UTC)", () => {
  const localDay27Late = new Date(2026, 10, 27, 23, 30, 0);
  const localDay28Noon = new Date(2026, 10, 28, 12, 0, 0);
  const tituloDia28 = { id: "t28", status: "Pendente", valor: 100, data_vencimento: "2026-11-28" };
  const tituloDia27 = { id: "t27", status: "Pendente", valor: 100, data_vencimento: "2026-11-27" };
  const tituloInvalido = { id: "tinv", status: "Pendente", valor: 100, data_vencimento: "2026-02-31" };

  assert.equal(isDashboardReceivableOverdue(tituloDia28, localDay27Late), false);
  assert.equal(isDashboardReceivableOverdue(tituloDia28, localDay28Noon), false);
  assert.equal(isDashboardReceivableOverdue(tituloDia27, localDay28Noon), true);
  assert.equal(isDashboardReceivableOverdue(tituloInvalido, localDay28Noon), false);
});

test("filterFinancialReportItems mantém escopo coerente entre receber e pagar nos KPIs do Dashboard", () => {
  const ref = new Date(2026, 10, 28, 12, 0, 0);
  const receber = [
    { id: "r-old", status: "Pendente", valor: 500, data_vencimento: "2026-08-10" },
    { id: "r-cur", status: "Pendente", valor: 300, data_vencimento: "2026-11-15" },
    { id: "r-rec", status: "Recebido", valor: 200, data_vencimento: "2026-11-10" },
  ];
  const pagar = [
    { id: "p-old", status: "Pendente", valor: 400, data_vencimento: "2026-09-05" },
    { id: "p-cur", status: "Pendente", valor: 100, data_vencimento: "2026-11-20" },
    { id: "p-pag", status: "Pago", valor: 50, data_vencimento: "2026-11-18" },
  ];
  const opts = { data_inicio: "2026-11-01", data_fim: "2026-11-28", referenceDate: ref };

  // Inadimplência não mistura contas a pagar do período no saldo
  assert.deepEqual(
    filterFinancialReportItems(pagar, { ...opts, kpi: "inadimplencia", kind: "pagar" }),
    [],
  );

  // KPIs de carteira pendente aplicam o mesmo escopo em ambos os lados
  for (const kpi of ["fluxo_caixa", "contas_receber", "contas_pagar"]) {
    const rec = filterFinancialReportItems(receber, { ...opts, kpi, kind: "receber" });
    const pag = filterFinancialReportItems(pagar, { ...opts, kpi, kind: "pagar" });
    assert.deepEqual(rec.map((i) => i.id), ["r-old", "r-cur"]);
    assert.deepEqual(pag.map((i) => i.id), ["p-old", "p-cur"]);
  }
});

test("Dashboard alinha drill-down de entregas_pendentes e otd_entregas para Expedicao", () => {
  const src = readFileSync("src/pages/Dashboard.jsx", "utf8");
  assert.match(src, /handleDrillDown\(createPageUrl\("Expedicao"\),\s*\{\s*kpi:\s*'entregas_pendentes'\s*\}\)/);
  assert.match(src, /handleDrillDown\(createPageUrl\("Expedicao"\),\s*\{\s*kpi:\s*'otd_entregas'\s*\}\)/);
  assert.doesNotMatch(src, /tab:\s*'producao',\s*kpi:\s*'entregas_pendentes'/);
  assert.doesNotMatch(src, /tab:\s*'producao',\s*kpi:\s*'otd_entregas'/);
});

test("relatórios de Vendas, Estoque, DRE e Produção filtram por intervalo de calendário compartilhado com o Dashboard", () => {
  for (const file of ["RelatorioVendas", "RelatorioEstoque", "RelatorioDRE", "RelatorioProducao"]) {
    const src = readFileSync(`src/components/relatorios/${file}.jsx`, "utf8");
    assert.match(src, /import \{[^}]*isDateInCalendarRange[^}]*\} from "@\/components\/lib\/dashboardKpiPolicy"/, file);
    assert.match(src, /isDateInCalendarRange\(/, file);
    assert.doesNotMatch(src, /new Date\(filtros\.data_inicio/, file);
  }
});

test("data SQL em meia-noite UTC conta no dia de calendário, inclusive no primeiro dia do intervalo", () => {
  const ref = new Date(2026, 10, 28, 12, 0, 0);
  assert.equal(isDateInCalendarRange("2026-11-01T00:00:00.000Z", "2026-11-01", "2026-11-07"), true);
  assert.equal(isDateInCalendarRange("2026-11-01T00:00:00Z", "2026-11-01", "2026-11-01"), true);
  assert.equal(isDateInCalendarRange("2026-10-31T00:00:00.000Z", "2026-11-01", "2026-11-07"), false);
  assert.equal(isDateInCalendarRange("2026-11-08T00:00:00.000Z", "2026-11-01", "2026-11-07"), false);
  assert.equal(
    isDashboardReceivableOverdue({ status: "Pendente", data_vencimento: "2026-11-28T00:00:00.000Z" }, ref),
    false,
  );
  assert.equal(
    isDashboardReceivableOverdue({ status: "Pendente", data_vencimento: "2026-11-27T00:00:00.000Z" }, ref),
    true,
  );
});

test("timestamp de instante real continua no dia local, não no dia UTC", () => {
  const instanteLocal = new Date(2026, 10, 1, 0, 30, 0).toISOString();
  assert.equal(isDateInCalendarRange(instanteLocal, "2026-11-01", "2026-11-07"), true);
  const diaAnteriorLocal = new Date(2026, 9, 31, 23, 30, 0).toISOString();
  assert.equal(isDateInCalendarRange(diaAnteriorLocal, "2026-11-01", "2026-11-07"), false);
});

test("semana do Dashboard aceita data SQL em meia-noite UTC do primeiro dia da janela", () => {
  const hoje = new Date();
  const tresDiasAtras = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 3);
  const chave = `${tresDiasAtras.getFullYear()}-${String(tresDiasAtras.getMonth() + 1).padStart(2, "0")}-${String(tresDiasAtras.getDate()).padStart(2, "0")}`;
  assert.equal(filtrarPorPeriodoDashboard(`${chave}T00:00:00.000Z`, "semana"), true);
});

test("filtrarPorPeriodoDashboard preserva primeiro dia de dia/mes/trimestre/ano para YYYY-MM-DD e meia-noite UTC", () => {
  const ref = new Date(2026, 10, 28, 12, 0, 0);
  assert.equal(filtrarPorPeriodoDashboard("2026-11-28", "dia", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-11-28T00:00:00.000Z", "dia", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-11-01", "mes", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-11-01T00:00:00.000Z", "mes", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-10-31", "mes", ref), false);
  assert.equal(filtrarPorPeriodoDashboard("2026-10-01", "trimestre", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-10-01T00:00:00.000Z", "trimestre", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-09-30", "trimestre", ref), false);
  assert.equal(filtrarPorPeriodoDashboard("2026-01-01", "ano", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2026-01-01T00:00:00.000Z", "ano", ref), true);
  assert.equal(filtrarPorPeriodoDashboard("2025-12-31", "ano", ref), false);
});

test("Dashboard usa um único predicado de aguardando aprovação para chip, lista e drill-down", () => {
  const src = readFileSync("src/pages/Dashboard.jsx", "utf8");
  assert.match(src, /const pedidosAguardandoAprovacaoPeriodo = pedidosPeriodo\.filter\(p => p\?\.status === 'Aguardando Aprovação'\);/);
  assert.match(src, /const totalAguardandoAprovacaoPeriodo = pedidosAguardandoAprovacaoPeriodo\.length;/);
  assert.match(src, /const pedidosAguardandoAprovacao = pedidosAguardandoAprovacaoPeriodo\.slice\(0, 8\);/);
  assert.match(src, /<Badge className="bg-red-100 text-red-700">\{totalAguardandoAprovacaoPeriodo\}<\/Badge>/);
  assert.match(src, /Exibindo \{pedidosAguardandoAprovacao\.length\} de \{totalAguardandoAprovacaoPeriodo\} no período\./);
});

test("resolveIndicatorState e buildDashboardViewModel propagam amostraLimitada como 'parcial' e aceitam resumo oficial de Pedidos do Codex", () => {
  const partialZero = resolveIndicatorState({
    hasContext: true,
    hasPermission: true,
    isLoading: false,
    isError: false,
    value: 0,
    isPartial: true,
    isAggregateOfficial: false,
  });
  assert.equal(partialZero.state, "parcial");
  assert.equal(partialZero.isPartial, true);
  assert.equal(partialZero.isZeroConfirmed, false);

  const bounds = buildIsoPeriodBoundsWithOffset("mes", new Date(2026, 10, 29, 12, 0, 0));
  assert.match(bounds.periodo_inicio, /^2026-11-01T00:00:00[+-]\d{2}:\d{2}$/);
  assert.match(bounds.periodo_fim, /^2026-11-30T00:00:00[+-]\d{2}:\d{2}$/);
  assert.equal(bounds.data_inicio, "2026-11-01");
  assert.equal(bounds.data_fim, "2026-11-29");

  const codexPayload = {
    data: [],
    meta: {
      total: 14,
      resumo: {
        estado: "confirmado",
        fonte: "Pedido",
        natureza: "valor_de_pedidos",
        escopo: "empresa",
        quantidade: 14,
        valor_total: "35000.000000",
        ticket_medio: "2500.000000",
        periodo: {
          inicio: bounds.periodo_inicio,
          fim: bounds.periodo_fim,
          fim_exclusivo: true,
        },
        excluir_cancelados: true,
      },
    },
  };
  assert.ok(normalizePedidoResumoContract(codexPayload, { scopeType: "empresa" }));
  assert.equal(normalizePedidoResumoContract(codexPayload, { scopeType: "grupo" }), null);

  // Contraprova Codex: null/vazio/ausência NUNCA pode ser promovido a zero confirmado
  assert.equal(
    normalizePedidoResumoContract(
      {
        data: [],
        meta: {
          total: 0,
          resumo: {
            estado: "confirmado",
            fonte: "Pedido",
            natureza: "valor_de_pedidos",
            escopo: "empresa",
            quantidade: null,
            valor_total: null,
            ticket_medio: null,
            periodo: { inicio: bounds.periodo_inicio, fim: bounds.periodo_fim, fim_exclusivo: true },
            excluir_cancelados: true,
          },
        },
      },
      { scopeType: "empresa" },
    ),
    null,
  );
  // Contraprova Codex: ausência de fonte/natureza/periodo/excluir_cancelados ou número solto falha fechado
  assert.equal(
    normalizePedidoResumoContract(
      {
        data: [],
        meta: {
          total: 0,
          resumo: {
            estado: "confirmado",
            escopo: "empresa",
            quantidade: 0,
            valor_total: "0.000000",
            ticket_medio: "0.000000",
          },
        },
      },
      { scopeType: "empresa" },
    ),
    null,
  );

  // Contrato operational incompleto com campo null exibe 'Indisponível', nunca 'R$ 0,00'
  const vmIncompleteNull = buildDashboardViewModel({
    hasContextoAtivo: true,
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    periodo: "mes",
    permissions: { canSeeComercial: true, canSeeFinanceiro: true },
    queryStates: {},
    counts: {},
    derived: { totalVendas: 0, pedidosPeriodo: [], ticketMedio: 0 },
    aggregatePayload: {
      operational: {
        totalVendas: null,
        pedidosPeriodoCount: null,
        ticketMedio: null,
      },
    },
  });
  assert.equal(vmIncompleteNull.states.vendas.state, "erro");
  assert.equal(vmIncompleteNull.states.pedidosPeriodo.state, "erro");
  assert.equal(vmIncompleteNull.states.ticketMedio.state, "erro");
  assert.equal(vmIncompleteNull.effectiveValues.ticketMedio, null);
  assert.equal(vmIncompleteNull.stripItems.find((i) => i.key === "vendas_periodo").formattedValue, "Indisponível");
  assert.equal(vmIncompleteNull.stripItems.find((i) => i.key === "pedidos_periodo").formattedValue, "Indisponível");

  const vmPartial = buildDashboardViewModel({
    hasContextoAtivo: true,
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    periodo: "mes",
    permissions: {
      canSeeComercial: true,
      canSeeFinanceiro: true,
      canSeeEstoque: true,
      canSeeExpedicao: true,
      canSeeProducao: true,
      canSeeCRM: true,
      canSeeRH: true,
      canSeeFiscal: true,
    },
    queryStates: {},
    counts: { totalClientes: 10, totalProdutos: 20, totalColaboradores: 5 },
    derived: {
      totalVendas: 999900,
      pedidosPeriodoCount: 9999,
      ticketMedio: 100,
      receitasPendentes: 2000,
      despesasPendentes: 500,
      fluxoCaixa: 1500,
      estoqueBaixo: 2,
      opsAtivas: 1,
      entregasPendentes: 1,
      otd: 100,
      pesoProduzido: 100,
      aproveitamentoBarra: 95,
      taxaInadimplencia: 0,
      valorVencido: 0,
      amostraLimitada: true,
      amostrasLimitadas: { pedidos: true, contasReceber: false, contasPagar: false, entregas: false, ordensProducao: false, produtos: false },
    },
    aggregatePayload: null,
  });
  assert.equal(vmPartial.states.vendas.state, "parcial");
  assert.equal(vmPartial.hasPartialOperational, true);
  assert.equal(vmPartial.stripItems.find((i) => i.key === "vendas_periodo").formattedValue, "Parcial");
  assert.equal(vmPartial.states.fluxoCaixa.state, "ok");

  const vmWithCodexResumo = buildDashboardViewModel({
    hasContextoAtivo: true,
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    periodo: "mes",
    permissions: {
      canSeeComercial: true,
      canSeeFinanceiro: true,
      canSeeEstoque: true,
      canSeeExpedicao: true,
      canSeeProducao: true,
      canSeeCRM: true,
      canSeeRH: true,
      canSeeFiscal: true,
    },
    queryStates: {},
    counts: { totalClientes: 10, totalProdutos: 20, totalColaboradores: 5 },
    derived: {
      totalVendas: 999900,
      pedidosPeriodoCount: 9999,
      ticketMedio: 100,
      receitasPendentes: 2000,
      despesasPendentes: 500,
      fluxoCaixa: 1500,
      estoqueBaixo: 2,
      opsAtivas: 1,
      entregasPendentes: 1,
      otd: 100,
      pesoProduzido: 100,
      aproveitamentoBarra: 95,
      taxaInadimplencia: 0,
      valorVencido: 0,
      amostraLimitada: true,
      amostrasLimitadas: { pedidos: true, contasReceber: true, contasPagar: false, entregas: false, ordensProducao: false, produtos: false },
    },
    aggregatePayload: codexPayload,
  });
  assert.equal(vmWithCodexResumo.officialPedidosActive, true);
  assert.equal(vmWithCodexResumo.officialAggregateActive, false);
  assert.equal(vmWithCodexResumo.aggregateBadgeMode, "pedidos_official");
  assert.equal(vmWithCodexResumo.states.vendas.state, "ok");
  assert.equal(vmWithCodexResumo.effectiveValues.totalVendas, 35000);
  assert.equal(vmWithCodexResumo.states.receber.state, "parcial");
});

test("limite canônico de 200 registros (cenário 201 elegíveis / 200 retornados) marca amostraLimitada e Parcial", () => {
  assert.equal(CANONICAL_API_LIST_CAP, 200);
  const page199 = Array.from({ length: 199 }, (_, idx) => ({ id: `p-${idx}`, status: "Faturado", valor_total: 100 }));
  const page200 = Array.from({ length: 200 }, (_, idx) => ({ id: `p-${idx}`, status: "Faturado", valor_total: 100 }));
  assert.equal(isCappedListUnreliable(page199), false);
  assert.equal(isCappedListUnreliable(page200), true);
  assert.equal(isCappedListUnreliable({ data: page199, meta: { total: 201, hasMore: true } }), true);
  assert.equal(isCappedListUnreliable({ data: page199, meta: { total: 199, hasMore: false } }), false);
});

test("normalizePedidoResumoContract valida modo somente_resumo no Grupo com reconciliação exata por Empresa", () => {
  const validGrupo = normalizePedidoResumoContract(
    {
      data: [],
      meta: {
        modo: "somente_resumo",
        total: 201,
        limit: 0,
        offset: 0,
        resumo: {
          estado: "confirmado",
          fonte: "Pedido",
          natureza: "valor_de_pedidos",
          escopo: "grupo",
          consistencia: "snapshot_unico",
          quantidade: 201,
          valor_total: "250000.500000",
          ticket_medio: "1243.783582",
          periodo: {
            inicio: "2026-11-01T00:00:00-03:00",
            fim: "2026-11-30T00:00:00-03:00",
            fim_exclusivo: true,
          },
          excluir_cancelados: true,
          empresas: [
            { empresa_id: "emp-cpa", quantidade: 150, valor_total: "200000.250000", ticket_medio: "1333.335000" },
            { empresa_id: "emp-3z", quantidade: 51, valor_total: "50000.250000", ticket_medio: "980.397059" },
          ],
        },
      },
    },
    { scopeType: "grupo" },
  );
  assert.ok(validGrupo);
  assert.equal(validGrupo.quantidade, 201);
  assert.equal(validGrupo.totalVendas, 250000.5);
  assert.equal(validGrupo.totalVendasRaw, "250000.500000");
  assert.equal(validGrupo.empresas.length, 2);

  // Rejeita se data não vier vazio em somente_resumo
  assert.equal(
    normalizePedidoResumoContract(
      {
        data: [{ id: "vazamento" }],
        meta: {
          modo: "somente_resumo",
          total: 1,
          limit: 0,
          offset: 0,
          resumo: {
            estado: "confirmado",
            fonte: "Pedido",
            natureza: "valor_de_pedidos",
            escopo: "grupo",
            consistencia: "snapshot_unico",
            quantidade: 1,
            valor_total: "100.000000",
            ticket_medio: "100.000000",
            periodo: { inicio: "2026-11-01T00:00:00-03:00", fim: "2026-11-30T00:00:00-03:00", fim_exclusivo: true },
            excluir_cancelados: true,
            empresas: [{ empresa_id: "emp-cpa", quantidade: 1, valor_total: "100.000000", ticket_medio: "100.000000" }],
          },
        },
      },
      { scopeType: "grupo" },
    ),
    null,
  );

  // Rejeita se soma das empresas divergir em 1 microcentavo do total do grupo
  assert.equal(
    normalizePedidoResumoContract(
      {
        data: [],
        meta: {
          modo: "somente_resumo",
          total: 2,
          limit: 0,
          offset: 0,
          resumo: {
            estado: "confirmado",
            fonte: "Pedido",
            natureza: "valor_de_pedidos",
            escopo: "grupo",
            consistencia: "snapshot_unico",
            quantidade: 2,
            valor_total: "200.000001",
            ticket_medio: "100.000000",
            periodo: { inicio: "2026-11-01T00:00:00-03:00", fim: "2026-11-30T00:00:00-03:00", fim_exclusivo: true },
            excluir_cancelados: true,
            empresas: [
              { empresa_id: "emp-cpa", quantidade: 1, valor_total: "100.000000", ticket_medio: "100.000000" },
              { empresa_id: "emp-3z", quantidade: 1, valor_total: "100.000000", ticket_medio: "100.000000" },
            ],
          },
        },
      },
      { scopeType: "grupo" },
    ),
    null,
  );
});

test("fieldKind distingue DATE civil de TIMESTAMPTZ real na fronteira 00:00:00.000Z em fuso negativo", () => {
  // Em America/Sao_Paulo (UTC-3), 2026-11-01T00:00:00.000Z como TIMESTAMPTZ real cai em 2026-10-31 21:00
  const utcMidnight = "2026-11-01T00:00:00.000Z";
  assert.equal(isDateInCalendarRange(utcMidnight, "2026-11-01", "2026-11-07", { fieldKind: "date" }), true);
  const localMidnightCheck = new Date(utcMidnight);
  const isNegativeOffset = localMidnightCheck.getTimezoneOffset() > 0;
  if (isNegativeOffset) {
    assert.equal(isDateInCalendarRange(utcMidnight, "2026-11-01", "2026-11-07", { fieldKind: "timestamp" }), false);
    assert.equal(isDateInCalendarRange(utcMidnight, "2026-10-31", "2026-10-31", { fieldKind: "timestamp" }), true);
  }
});

test("Comercial 360 resolvePedidoFluxoSummary diferencia Revenda vs Produção, pendência de parametrização e RBAC", () => {
  const allowAll = () => true;
  const onlyComercial = (mod) => mod === "Comercial";

  const pedidoRevenda = {
    id: "ped-rev-1",
    numero: "PED-REV-1",
    status: "PRONTO_ENTREGA",
    tipo_operacao: "ENTREGA",
    condicao_pagamento_id: "cp-1",
    cliente_local_id: "loc-1",
    vendedor_nome: "Carla Comercial",
    itens: [{ id: "it-1", descricao: "Cimento CP-II", requer_producao: false }],
  };
  const revSummary = resolvePedidoFluxoSummary({
    document: pedidoRevenda,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  assert.equal(revSummary.fluxoTipo, "revenda");
  assert.equal(revSummary.stages.find((s) => s.key === "producao").status, "nao_aplicavel");
  assert.equal(revSummary.etapaAtual.key, "expedicao");
  assert.equal(revSummary.proximaAcao.stageKey, "expedicao");
  assert.equal(revSummary.proximaAcao.allowed, true);
  assert.equal(matchesCentralResponsavelFilter(pedidoRevenda, "carla"), true);
  assert.equal(matchesCentralResponsavelFilter(pedidoRevenda, "outro"), false);

  const pedidoProducaoPendente = {
    id: "ped-prod-1",
    numero: "PED-PROD-1",
    status: "EM_PRODUCAO",
    tipo_operacao: "ENTREGA",
    condicao_pagamento_id: null,
    cliente_local_id: null,
    itens: [{ id: "it-2", descricao: "Viga cortada", requer_producao: true }],
  };
  const prodSummary = resolvePedidoFluxoSummary({
    document: pedidoProducaoPendente,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: onlyComercial,
  });
  assert.equal(prodSummary.fluxoTipo, "producao");
  assert.equal(prodSummary.estadoOperacional, "pendencia_parametrizacao");
  assert.match(prodSummary.pendencia, /Condição de pagamento pendente/);
  assert.match(prodSummary.pendencia, /Local operacional de entrega pendente/);
  assert.equal(prodSummary.proximaAcao.stageKey, "producao");
  assert.equal(prodSummary.proximaAcao.allowed, false);
  assert.match(prodSummary.proximaAcao.blockedReason, /Produção/);
  assert.equal(matchesCentralPeriodFilter({ data_pedido: "2026-11-01" }, "todos"), true);
});

test("fetchOfficialPedidoResumo usa fábrica oficial vinculada à sessão canônica (sem alterar httpApiClient global) e bloqueia nulos/A->B->A", async () => {
  const GRP_UUID = "11111111-1111-4111-8111-111111111111";
  const EMP_CPA_UUID = "22222222-2222-4222-8222-222222222222";
  const EMP_3Z_UUID = "33333333-3333-4333-8333-333333333333";
  const ACTOR_UUID = "44444444-4444-4444-8444-444444444444";

  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
  const prevStorage = globalThis.localStorage;
  const prevWindow = globalThis.window;
  const prevFetch = globalThis.fetch;
  const eventTarget = new EventTarget();
  Object.defineProperty(globalThis, "localStorage", { value: mockStorage, configurable: true, writable: true });
  Object.defineProperty(globalThis, "window", {
    value: {
      localStorage: mockStorage,
      addEventListener: eventTarget.addEventListener.bind(eventTarget),
      removeEventListener: eventTarget.removeEventListener.bind(eventTarget),
      dispatchEvent: eventTarget.dispatchEvent.bind(eventTarget),
    },
    configurable: true,
    writable: true,
  });

  const sentCalls = [];
  let fetchResponder = null;
  globalThis.fetch = async (url, init = {}) => {
    sentCalls.push({ url: String(url), headers: { ...(init.headers || {}) }, signal: init.signal });
    return fetchResponder(String(url), init);
  };

  try {
    const expiresAt = new Date(Date.now() + 3600_000).toISOString();
    persistErpHttpSession({
      accessToken: "tok-synthetic-secret-value-never-in-key",
      groupId: GRP_UUID,
      empresaId: EMP_CPA_UUID,
      actorId: ACTOR_UUID,
      profileEmpresaId: null,
      scopeType: "empresa",
      expiresAt,
      empresas: [
        { id: EMP_CPA_UUID, group_id: GRP_UUID, razao_social: "CPA Matriz" },
        { id: EMP_3Z_UUID, group_id: GRP_UUID, razao_social: "3Z Filial" },
      ],
    });

    // Fingerprint nunca expõe o Bearer literal
    const fp = buildErpSessionFingerprint({
      token: "tok-synthetic-secret-value-never-in-key",
      actorId: ACTOR_UUID,
      groupId: GRP_UUID,
      empresaId: EMP_CPA_UUID,
      scopeType: "empresa",
      expiresAt,
    });
    assert.ok(fp && !fp.includes("tok-synthetic-secret-value-never-in-key"));

    // 1) httpApiClient global continua intocado (default getScope = () => ({}), 401 AUTH_REQUIRED sem fetch)
    const callsBeforeGlobal = sentCalls.length;
    await assert.rejects(
      () => httpApiClient.pedidos.list({
        limit: 1,
        offset: 0,
        incluirResumo: true,
        periodoInicio: "2026-11-01T00:00:00.000-03:00",
        periodoFim: "2026-12-01T00:00:00.000-03:00",
        excluirCancelados: true,
      }),
      (err) => err?.status === 401 && err?.code === "AUTH_REQUIRED",
    );
    assert.equal(sentCalls.length, callsBeforeGlobal, "httpApiClient global deve preservar comportamento padrão");

    // 2) Empresa CPA: chamada real enviada com Bearer + X-Group-Id + X-Empresa-Id e limit=1
    fetchResponder = async (url) => {
      const parsed = new URL(url, "http://same-origin.local");
      return new Response(JSON.stringify({
        data: [{ id: "ped-1" }],
        meta: {
          total: 201,
          limit: 1,
          offset: 0,
          resumo: {
            estado: "confirmado",
            fonte: "Pedido",
            escopo: "empresa",
            natureza: "valor_de_pedidos",
            quantidade: 201,
            valor_total: "251250.500000",
            ticket_medio: "1250.002488",
            excluir_cancelados: true,
            periodo: {
              inicio: parsed.searchParams.get("periodo_inicio"),
              fim: parsed.searchParams.get("periodo_fim"),
              fim_exclusivo: true,
            },
          },
        },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };

    const empRes = await fetchOfficialPedidoResumo({
      groupId: GRP_UUID,
      empresaId: EMP_CPA_UUID,
      scopeType: "empresa",
      range: { data_inicio: "2026-11-01", data_fim: "2026-11-30" },
    });
    assert.equal(sentCalls.length, 1);
    assert.equal(sentCalls[0].headers.Authorization, "Bearer tok-synthetic-secret-value-never-in-key");
    assert.equal(sentCalls[0].headers["X-Group-Id"], GRP_UUID);
    assert.equal(sentCalls[0].headers["X-Empresa-Id"], EMP_CPA_UUID);
    assert.match(sentCalls[0].url, /limit=1/);
    assert.match(sentCalls[0].url, /incluir_resumo=true/);
    const query = new URL(sentCalls[0].url, "https://erp.invalid").searchParams;
    assert.match(query.get("periodo_inicio"), /^2026-11-01T00:00:00[+-]/);
    assert.match(query.get("periodo_fim"), /^2026-12-01T00:00:00[+-]/);
    assert.equal(query.get("excluir_cancelados"), "true");
    assert.equal(await fetchOfficialPedidoResumo({
      groupId: GRP_UUID, empresaId: EMP_CPA_UUID, scopeType: "empresa",
      range: { data_inicio: "2026-02-30", data_fim: "2026-03-01" },
    }), null);
    assert.equal(sentCalls.length, 1);
    assert.equal(empRes.meta.resumo.quantidade, 201);
    assert.equal(empRes.meta.resumo.valor_total, "251250.500000");

    // 3) Grupo: modo somente_resumo com limit=0, offset=0, sem X-Empresa-Id e decomposição por empresa
    switchErpHttpSessionEmpresa({ empresaId: null });
    assert.equal(isErpSessionAlignedWithDashboardContext(
      { token: "x", actorId: ACTOR_UUID, groupId: GRP_UUID, empresaId: null, scopeType: "grupo" },
      { groupId: GRP_UUID, empresaId: null, scopeType: "grupo" },
    ), true);
    fetchResponder = async (url) => {
      const parsed = new URL(url, "http://same-origin.local");
      return new Response(JSON.stringify({
        data: [],
        meta: {
          modo: "somente_resumo",
          total: 201,
          limit: 0,
          offset: 0,
          resumo: {
            estado: "confirmado",
            fonte: "Pedido",
            escopo: "grupo",
            natureza: "valor_de_pedidos",
            consistencia: "snapshot_unico",
            quantidade: 201,
            valor_total: "251250.500000",
            ticket_medio: "1250.002488",
            excluir_cancelados: true,
            periodo: {
              inicio: parsed.searchParams.get("periodo_inicio"),
              fim: parsed.searchParams.get("periodo_fim"),
              fim_exclusivo: true,
            },
            empresas: [
              { empresa_id: EMP_CPA_UUID, quantidade: 120, valor_total: "170250.500000", ticket_medio: "1418.754167" },
              { empresa_id: EMP_3Z_UUID, quantidade: 81, valor_total: "81000.000000", ticket_medio: "1000.000000" },
            ],
          },
        },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const grpRes = await fetchOfficialPedidoResumo({
      groupId: GRP_UUID,
      empresaId: null,
      scopeType: "grupo",
      startDate: new Date("2026-11-01T12:00:00Z"),
      endDate: new Date("2026-11-30T12:00:00Z"),
    });
    assert.equal(sentCalls.length, 2);
    assert.equal(sentCalls[1].headers["X-Group-Id"], GRP_UUID);
    assert.equal(sentCalls[1].headers["X-Empresa-Id"], undefined);
    assert.match(sentCalls[1].url, /limit=0/);
    assert.match(sentCalls[1].url, /offset=0/);
    assert.equal(grpRes.meta.modo, "somente_resumo");
    assert.deepEqual(grpRes.data, []);
    assert.equal(grpRes.meta.resumo.empresas.length, 2);

    // 4) Campos nulos no contrato -> 503 PEDIDO_RESUMO_UNAVAILABLE
    switchErpHttpSessionEmpresa({ empresaId: EMP_CPA_UUID });
    fetchResponder = async () => new Response(JSON.stringify({
      data: [],
      meta: { total: 10, limit: 1, offset: 0, resumo: { estado: "confirmado", quantidade: null, valor_total: null, ticket_medio: null } },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
    await assert.rejects(
      () => fetchOfficialPedidoResumo({
        groupId: GRP_UUID,
        empresaId: EMP_CPA_UUID,
        scopeType: "empresa",
        startDate: new Date("2026-11-01T12:00:00Z"),
        endDate: new Date("2026-11-30T12:00:00Z"),
      }),
      (err) => err?.status === 503 && err?.code === "PEDIDO_RESUMO_UNAVAILABLE",
    );

    // 5) CPA -> 3Z -> CPA (A->B->A) com resposta tardia rejeitada com 409 CONTEXT_CHANGED
    let resolveLateCpa;
    fetchResponder = (url) => new Promise((resolve) => {
      const parsed = new URL(url, "http://same-origin.local");
      resolveLateCpa = () => resolve(new Response(JSON.stringify({
        data: [],
        meta: {
          total: 99,
          limit: 1,
          offset: 0,
          resumo: {
            estado: "confirmado",
            fonte: "Pedido",
            escopo: "empresa",
            natureza: "valor_de_pedidos",
            quantidade: 99,
            valor_total: "888888.000000",
            ticket_medio: "8978.666667",
            excluir_cancelados: true,
            periodo: {
              inicio: parsed.searchParams.get("periodo_inicio"),
              fim: parsed.searchParams.get("periodo_fim"),
              fim_exclusivo: true,
            },
          },
        },
      }), { status: 200, headers: { "Content-Type": "application/json" } }));
    });
    const latePromise = fetchOfficialPedidoResumo({
      groupId: GRP_UUID,
      empresaId: EMP_CPA_UUID,
      scopeType: "empresa",
      startDate: new Date("2026-11-01T12:00:00Z"),
      endDate: new Date("2026-11-30T12:00:00Z"),
    });
    // Troca A -> B -> A enquanto a primeira chamada está pendente
    switchErpHttpSessionEmpresa({ empresaId: EMP_3Z_UUID });
    switchErpHttpSessionEmpresa({ empresaId: EMP_CPA_UUID });
    resolveLateCpa();
    await assert.rejects(() => latePromise, (err) => err?.status === 409 && err?.code === "CONTEXT_CHANGED");

    clearErpHttpSession();
  } finally {
    Object.defineProperty(globalThis, "localStorage", { value: prevStorage, configurable: true, writable: true });
    Object.defineProperty(globalThis, "window", { value: prevWindow, configurable: true, writable: true });
    globalThis.fetch = prevFetch;
  }
});

test("buildDashboardViewModel separa Valor de Pedidos, Faturamento (NF-e), Títulos e Recebimentos sem mascarar parcial/erro", () => {
  const ref = new Date("2026-11-29T15:00:00Z");
  const vm = buildDashboardViewModel({
    periodo: "mes",
    referenceDate: ref,
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasContextoAtivo: true,
    permissions: {
      canSeeComercial: true,
      canSeeFinanceiro: true,
      canSeeEstoque: true,
      canSeeExpedicao: true,
      canSeeProducao: true,
      canSeeCRM: true,
      canSeeFiscal: true,
      canSeeRH: true,
    },
    derived: {
      totalVendas: 48200,
      pedidosPeriodo: [{ id: "p1" }, { id: "p2" }],
      pedidosAguardando: 1,
      ticketMedio: 24100,
      receitasPendentes: 15000,
      despesasPendentes: 4500,
      fluxoCaixa: 10500,
      taxaConversao: 40,
      otd: 95,
      pesoProduzido: 1200,
      aproveitamentoBarra: 93,
      taxaInadimplencia: 3.5,
      valorVencido: 500,
      entregasPendentes: 2,
      produtosBaixoEstoque: 1,
      nfAutorizadas: 4,
      cobrancasPagas: 7,
      totalColaboradores: 12,
      amostrasLimitadas: {
        pedidos: false,
        contasReceber: true,
        contasPagar: false,
        notasFiscais: false,
        cobrancas: false,
      },
    },
    counts: { totalClientes: 80, totalProdutos: 120, totalColaboradores: 12 },
    queryStates: {
      pedidosPending: false,
      pedidosError: false,
      contasReceberPending: false,
      contasReceberError: false,
      contasPagarPending: false,
      contasPagarError: true,
      notasFiscaisPending: false,
      notasFiscaisError: false,
      cobrancasPending: false,
      cobrancasError: false,
    },
    aggregate: null,
  });

  const keys = vm.financialSeparation.map((i) => i.key);
  assert.deepEqual(keys, ["valor_pedidos", "faturamento_nfe", "titulos_receber", "titulos_pagar", "recebimentos"]);
  assert.equal(vm.stripItems[0].label, "Valor de Pedidos (Este Mês)");
  assert.equal(vm.stripItems[2].label, "Títulos a Receber");
  assert.equal(vm.stripItems[3].label, "Títulos a Pagar");
  assert.equal(vm.financialSeparation.find((i) => i.key === "valor_pedidos").indicatorState.state, "ok");
  assert.equal(vm.financialSeparation.find((i) => i.key === "faturamento_nfe").formattedValue, "4 NF-e(s)");
  assert.match(vm.financialSeparation.find((i) => i.key === "faturamento_nfe").drillDownUrl, /^\/Relatorios\?.*kpi=nfe_autorizadas/);
  assert.equal(vm.financialSeparation.find((i) => i.key === "titulos_receber").indicatorState.state, "parcial");
  assert.equal(vm.financialSeparation.find((i) => i.key === "titulos_receber").formattedValue, "Parcial");
  assert.equal(vm.financialSeparation.find((i) => i.key === "titulos_pagar").indicatorState.state, "erro");
  assert.equal(vm.financialSeparation.find((i) => i.key === "titulos_pagar").formattedValue, "Indisponível");
  assert.equal(vm.financialSeparation.find((i) => i.key === "recebimentos").formattedValue, "7 baixa(s)");
});

test("Vendas usa o resumo oficial no período sem filtro de status e preserva zero confirmado", () => {
  const source = readFileSync("src/components/relatorios/RelatorioVendas.jsx", "utf8");
  assert.match(source, /const usaResumo = isHttpBackendMode && !filtros\.status/);
  assert.match(source, /range: \{ data_inicio: filtros\.data_inicio, data_fim: filtros\.data_fim \}, signal/);
  const code = source.slice(source.indexOf("  const resumo = resumoHabilitado"), source.indexOf("  const clientesUnicos"));
  const calculate = new Function("usaResumo", "resumoHabilitado", "resumoQuery", "scope", "canViewRelatorio",
    "totalFaturado", "qtdPedidos", "ticketMedio", "normalizePedidoResumoContract",
    code + "return { valorKpi, quantidadeKpi, ticketKpi, estadoResumo };");
  const run = (query, usaResumo = true) => calculate(usaResumo, usaResumo, query, {}, true, 120, 2, 60, data => data);
  const official = { data: { totalVendas: 160, quantidade: 2, ticketMedio: 80 } };
  assert.equal(run(official).valorKpi, 160);
  assert.equal(run(official, false).valorKpi, 120);
  const zero = run({ data: { totalVendas: 0, quantidade: 0, ticketMedio: 0 } });
  assert.deepEqual([zero.valorKpi, zero.quantidadeKpi, zero.ticketKpi], [0, 0, 0]);
  assert.equal(run({ isError: true, error: { status: 403 } }).estadoResumo, "Acesso restrito");
  assert.equal(run({ isError: true, error: { status: 503 } }).valorKpi, undefined);
});
