import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  TrendingDown,
  Truck,
  AlertCircle,
  Users,
  Package,
} from "lucide-react";
import {
  buildKpiDrillDownParams,
  buildKpiDrillDownUrl,
  normalizeDashboardAggregateContract,
  resolveDashboardPeriodRange,
  resolveIndicatorState,
} from "../lib/dashboardKpiPolicy.js";

const formatBRL = (value) => {
  if (value === null || value === undefined || value === "") return "Indisponível";
  const num = Number(value);
  if (!Number.isFinite(num)) return "Indisponível";
  return `R$ ${num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatInt = (value) => {
  if (value === null || value === undefined || value === "") return "Indisponível";
  const num = Number(value);
  if (!Number.isFinite(num)) return "Indisponível";
  return num.toLocaleString("pt-BR");
};

const formatDisplayByState = (indicatorState, formatter, rawValue) => {
  const st = indicatorState?.state;
  if (st === "sem_contexto") return "Sem contexto";
  if (st === "sem_acesso") return "Sem acesso";
  if (st === "carregando") return "Carregando...";
  if (st === "erro") return "Indisponível";
  if (st === "parcial") return "Parcial";
  return formatter(rawValue);
};

/**
 * Monta o view-model completo do Dashboard Executivo combinando:
 * - contagens canônicas (countEntities: Cliente, Produto, Colaborador)
 * - agregados oficiais de período (GET /api/v1/pedidos?incluir_resumo=true ou contrato completo) ou derivados com transparência
 * - estados fail-closed (sem_contexto | sem_acesso | carregando | erro | parcial | zero_confirmado | ok)
 * - URLs de drill-down para Relatórios preservando período, data_inicio, data_fim e escopo multiempresa
 */
export function buildDashboardViewModel(/** @type {any} */ {
  hasContextoAtivo = false,
  groupId = null,
  empresaId = null,
  scopeType = "empresa",
  periodo = "mes",
  permissions = {},
  queryStates = {},
  counts = {},
  derived = {},
  aggregatePayload = null,
  referenceDate = new Date(),
} = {}) {
  const official = normalizeDashboardAggregateContract(aggregatePayload, {
    scopeType,
    empresaId: scopeType === "grupo" ? null : empresaId,
  });
  const officialAggregateActive = Boolean(official?.operational);
  const officialPedidosActive = officialAggregateActive || Boolean(official?.operationalPedidos);
  const officialPedidosEmpresas = Array.isArray(official?.operationalPedidos?.empresas)
    ? official.operationalPedidos.empresas
    : [];
  const officialPedidosModo = official?.operationalPedidos?.modo || null;
  const periodoRange = resolveDashboardPeriodRange(periodo, referenceDate);

  const reportUrl = (tab, kpi, status = "") =>
    buildKpiDrillDownUrl(
      "/Relatorios",
      buildKpiDrillDownParams({
        tab,
        kpi,
        periodo: periodoRange.periodo,
        status,
        groupId,
        empresaId: scopeType === "grupo" ? null : empresaId,
        scopeType,
        referenceDate,
      }),
    );

  const expedicaoUrl = (kpi, status = "") =>
    buildKpiDrillDownUrl(
      "/Expedicao",
      buildKpiDrillDownParams({
        kpi,
        periodo: periodoRange.periodo,
        status,
        groupId,
        empresaId: scopeType === "grupo" ? null : empresaId,
        scopeType,
        referenceDate,
      }),
    );

  /** Atalhos de módulo preservando período + escopo multiempresa (mesma origem dos drill-downs). */
  const moduleShortcutUrl = (path, kpi) =>
    buildKpiDrillDownUrl(
      path,
      buildKpiDrillDownParams({
        kpi,
        periodo: periodoRange.periodo,
        groupId,
        empresaId: scopeType === "grupo" ? null : empresaId,
        scopeType,
        referenceDate,
      }),
    );

  const p = {
    comercial: Boolean(permissions.canSeeComercial),
    financeiro: Boolean(permissions.canSeeFinanceiro),
    estoque: Boolean(permissions.canSeeEstoque),
    expedicao: Boolean(permissions.canSeeExpedicao),
    producao: Boolean(permissions.canSeeProducao),
    crm: Boolean(permissions.canSeeCRM),
    rh: Boolean(permissions.canSeeRH),
    fiscal: Boolean(permissions.canSeeFiscal),
  };

  const q = queryStates || {};

  // Valores efetivos: quando contrato oficial está presente, preserva null (Indisponível) em vez de cair para 0
  const hasOfficialOp = Boolean(official?.operational);
  const totalVendas = hasOfficialOp
    ? official.operational.totalVendas
    : (official?.operationalPedidos ? official.operationalPedidos.totalVendas : derived.totalVendas);
  const pedidosPeriodoCount = hasOfficialOp
    ? official.operational.pedidosPeriodoCount
    : (official?.operationalPedidos
      ? official.operationalPedidos.pedidosPeriodoCount
      : (Array.isArray(derived.pedidosPeriodo) ? derived.pedidosPeriodo.length : null));
  const pedidosAguardando = hasOfficialOp
    ? official.operational.pedidosAguardandoAprovacao
    : (derived.pedidosAguardandoAprovacao ?? null);
  const ticketMedio = hasOfficialOp
    ? official.operational.ticketMedio
    : (official?.operationalPedidos ? official.operationalPedidos.ticketMedio : derived.ticketMedio);
  const receitasPendentes = hasOfficialOp ? official.operational.receitasPendentes : derived.receitasPendentes;
  const despesasPendentes = hasOfficialOp ? official.operational.despesasPendentes : derived.despesasPendentes;
  const fluxoCaixa = hasOfficialOp ? official.operational.fluxoCaixa : derived.fluxoCaixa;
  const produtosBaixoEstoque = hasOfficialOp ? official.operational.produtosBaixoEstoque : derived.produtosBaixoEstoque;
  const entregasPendentes = hasOfficialOp ? official.operational.entregasPendentes : derived.entregasPendentes;
  const otd = hasOfficialOp ? official.operational.otd : derived.otd;
  const pesoProduzido = hasOfficialOp ? official.operational.pesoProduzido : derived.pesoProduzido;
  const aproveitamentoBarra = hasOfficialOp ? official.operational.aproveitamentoBarra : derived.aproveitamentoBarra;
  const taxaInadimplencia = hasOfficialOp ? official.operational.taxaInadimplencia : derived.taxaInadimplencia;
  const valorVencido = hasOfficialOp ? official.operational.valorVencido : derived.valorVencido;

  const totalClientes = official?.counts?.Cliente ?? counts.totalClientes ?? null;
  const totalProdutos = official?.counts?.Produto ?? counts.totalProdutos ?? null;
  const totalColaboradores = official?.counts?.Colaborador ?? counts.totalColaboradores ?? null;

  const amostrasLimitadas =
    derived.amostrasLimitadas && typeof derived.amostrasLimitadas === "object"
      ? derived.amostrasLimitadas
      : null;
  const isPartialDomain = (domainKey, isOfficialForDomain) =>
    !isOfficialForDomain && Boolean(amostrasLimitadas ? amostrasLimitadas[domainKey] : derived.amostraLimitada);

  const pedidoResumoDenied = Boolean(q.pedidoResumoDenied);
  const pedidoResumoFailed = Boolean(q.pedidoResumoError || q.pedidoResumoAuthLost);
  const pedidoResumoLoading = Boolean(q.pedidoResumoPending);
  const pedidosHasPermission = Boolean(p.comercial) && !pedidoResumoDenied;
  const pedidosIsLoading = !officialPedidosActive && !pedidoResumoFailed && Boolean(
    pedidoResumoLoading || (!q.pedidoResumoActive && q.pedidosPending),
  );
  const pedidosIsError = !officialPedidosActive && Boolean(
    pedidoResumoFailed || (!q.pedidoResumoActive && q.pedidosError),
  );

  const states = {
    vendas: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: pedidosHasPermission,
      isLoading: pedidosIsLoading,
      isError: pedidosIsError,
      value: pedidoResumoFailed ? null : totalVendas,
      isPartial: isPartialDomain("pedidos", officialPedidosActive),
      isAggregateOfficial: officialPedidosActive,
    }),
    pedidosPeriodo: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: pedidosHasPermission,
      isLoading: pedidosIsLoading,
      isError: pedidosIsError,
      value: pedidoResumoFailed ? null : pedidosPeriodoCount,
      isPartial: isPartialDomain("pedidos", officialPedidosActive),
      isAggregateOfficial: officialPedidosActive,
    }),
    ticketMedio: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: pedidosHasPermission,
      isLoading: pedidosIsLoading,
      isError: pedidosIsError,
      value: pedidoResumoFailed ? null : ticketMedio,
      isPartial: isPartialDomain("pedidos", officialPedidosActive),
      isAggregateOfficial: officialPedidosActive,
    }),
    receber: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.financeiro,
      isLoading: !officialAggregateActive && Boolean(q.contasReceberPending),
      isError: !officialAggregateActive && Boolean(q.contasReceberError),
      value: receitasPendentes,
      isPartial: isPartialDomain("contasReceber", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    pagar: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.financeiro,
      isLoading: !officialAggregateActive && Boolean(q.contasPagarPending),
      isError: !officialAggregateActive && Boolean(q.contasPagarError),
      value: despesasPendentes,
      isPartial: isPartialDomain("contasPagar", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    fluxoCaixa: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.financeiro,
      isLoading: !officialAggregateActive && Boolean(q.contasReceberPending || q.contasPagarPending),
      isError: !officialAggregateActive && Boolean(q.contasReceberError || q.contasPagarError),
      value: fluxoCaixa,
      isPartial:
        isPartialDomain("contasReceber", officialAggregateActive) ||
        isPartialDomain("contasPagar", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    entregas: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.expedicao,
      isLoading: !officialAggregateActive && Boolean(q.entregasPending),
      isError: !officialAggregateActive && Boolean(q.entregasError),
      value: entregasPendentes,
      isPartial: isPartialDomain("entregas", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    otd: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.expedicao,
      isLoading: !officialAggregateActive && Boolean(q.entregasPending),
      isError: !officialAggregateActive && Boolean(q.entregasError),
      value: otd,
      isPartial: isPartialDomain("entregas", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    producao: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.producao,
      isLoading: !officialAggregateActive && Boolean(q.producaoPending),
      isError: !officialAggregateActive && Boolean(q.producaoError),
      value: pesoProduzido,
      isPartial: isPartialDomain("ordensProducao", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    aproveitamento: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.producao,
      isLoading: !officialAggregateActive && Boolean(q.producaoPending),
      isError: !officialAggregateActive && Boolean(q.producaoError),
      value: aproveitamentoBarra,
      isPartial: isPartialDomain("ordensProducao", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    inadimplencia: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.financeiro,
      isLoading: !officialAggregateActive && Boolean(q.contasReceberPending),
      isError: !officialAggregateActive && Boolean(q.contasReceberError),
      value: taxaInadimplencia,
      isPartial: isPartialDomain("contasReceber", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    estoqueBaixo: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.estoque,
      isLoading: !officialAggregateActive && Boolean(q.produtosListPending),
      isError: !officialAggregateActive && Boolean(q.produtosListError),
      value: produtosBaixoEstoque,
      isPartial: isPartialDomain("produtos", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    clientesCount: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.crm,
      isLoading: Boolean(q.clientesCountPending),
      isError: Boolean(q.clientesCountError),
      value: totalClientes,
      isAggregateOfficial: true,
    }),
    produtosCount: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.estoque,
      isLoading: Boolean(q.produtosCountPending),
      isError: Boolean(q.produtosCountError),
      value: totalProdutos,
      isAggregateOfficial: true,
    }),
    colaboradoresCount: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.rh,
      isLoading: Boolean(q.colaboradoresCountPending),
      isError: Boolean(q.colaboradoresCountError),
      value: totalColaboradores,
      isAggregateOfficial: true,
    }),
    conversao: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.comercial && p.crm,
      isLoading: Boolean(q.pedidosPending || q.clientesListPending),
      isError: Boolean(q.pedidosError || q.clientesListError),
      value: derived.taxaConversao,
      isPartial:
        isPartialDomain("pedidos", officialAggregateActive) ||
        isPartialDomain("clientes", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    nfAutorizadas: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.fiscal || p.financeiro || p.comercial,
      isLoading: Boolean(q.notasFiscaisPending),
      isError: Boolean(q.notasFiscaisError),
      value: derived.nfAutorizadas,
      isPartial: isPartialDomain("notasFiscais", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
    cobrancasPagas: resolveIndicatorState({
      hasContext: hasContextoAtivo,
      hasPermission: p.financeiro,
      isLoading: Boolean(q.cobrancasPending),
      isError: Boolean(q.cobrancasError),
      value: derived.cobrancasPagas,
      isPartial: isPartialDomain("cobrancas", officialAggregateActive),
      isAggregateOfficial: officialAggregateActive,
    }),
  };

  const hasPartialOperational = Object.values(states).some((s) => s?.state === "parcial");
  const aggregateBadgeMode = officialAggregateActive
    ? "official"
    : officialPedidosActive
      ? "pedidos_official"
      : "derived";

  const failedSources = [
    p.comercial && !officialPedidosActive && q.pedidosError && "Pedidos",
    p.financeiro && (q.contasReceberError || q.contasPagarError) && "Financeiro",
    p.expedicao && q.entregasError && "Entregas",
    p.producao && q.producaoError && "Produção",
    p.estoque && (q.produtosCountError || q.produtosListError) && "Produtos/Estoque",
    p.crm && q.clientesCountError && "Clientes",
    p.rh && q.colaboradoresCountError && "Colaboradores",
  ].filter(Boolean);

  const drillDownUrls = {
    vendas: reportUrl("vendas", "vendas_periodo"),
    pedidos: reportUrl("vendas", "pedidos_periodo"),
    pedidosAprovacao: reportUrl("vendas", "pedidos_aprovacao", "Aguardando Aprovação"),
    ticketMedio: reportUrl("vendas", "ticket_medio"),
    conversao: reportUrl("vendas", "taxa_conversao"),
    receber: reportUrl("financeiro", "contas_receber", "Pendente"),
    pagar: reportUrl("financeiro", "contas_pagar", "Pendente"),
    fluxoCaixa: reportUrl("financeiro", "fluxo_caixa"),
    inadimplencia: reportUrl("financeiro", "inadimplencia"),
    anomalia: reportUrl("financeiro", "anomalias_financeiras"),
    cobrancas: reportUrl("financeiro", "cobrancas_pagas", "Recebido"),
    estoque: reportUrl("estoque", "estoque_baixo"),
    produtos: reportUrl("estoque", "produtos_cadastrados"),
    producao: reportUrl("producao", "peso_produzido"),
    aproveitamento: reportUrl("producao", "aproveitamento_barra"),
    entregas: expedicaoUrl("entregas_pendentes"),
    otd: expedicaoUrl("otd_entregas"),
    clientes: reportUrl("vendas", "clientes_cadastrados"),
    relatoriosGeral: reportUrl("vendas", "resumo_periodo"),
  };

  const shortcutUrls = {
    comercial: moduleShortcutUrl("/Comercial", "atalho_comercial"),
    financeiro: moduleShortcutUrl("/Financeiro", "atalho_financeiro"),
    estoque: moduleShortcutUrl("/Estoque", "atalho_estoque"),
    expedicao: moduleShortcutUrl("/Expedicao", "atalho_expedicao"),
    producao: moduleShortcutUrl("/Producao", "atalho_producao"),
    cadastros: moduleShortcutUrl("/Cadastros", "atalho_cadastros"),
    relatorios: drillDownUrls.relatoriosGeral,
  };

  const stripItems = [
    {
      key: "vendas_periodo",
      metricDomain: "valor_de_pedidos",
      label: `Valor de Pedidos (${periodoRange.label})`,
      icon: DollarSign,
      color: "text-emerald-700",
      bgColor: "bg-emerald-50",
      formattedValue: formatDisplayByState(states.vendas, formatBRL, totalVendas),
      sublabel: states.vendas.state === "parcial"
        ? "Indisponível p/ total"
        : states.pedidosPeriodo.state === "ok" || states.pedidosPeriodo.state === "zero_confirmado"
          ? `${formatInt(pedidosPeriodoCount)} pedido(s) • ≠ NF-e`
          : `${periodoRange.label} • ≠ NF-e`,
      indicatorState: states.vendas,
      source: officialPedidosActive ? "official" : "derived",
      permission: "Comercial.visualizar",
      drillDownUrl: drillDownUrls.vendas,
    },
    {
      key: "pedidos_periodo",
      metricDomain: "pedidos_periodo",
      label: "Pedidos no Período",
      icon: ShoppingCart,
      color: "text-blue-700",
      bgColor: "bg-blue-50",
      formattedValue: formatDisplayByState(states.pedidosPeriodo, formatInt, pedidosPeriodoCount),
      sublabel: states.pedidosPeriodo.state === "parcial"
        ? "Indisponível p/ total"
        : Number(pedidosAguardando) > 0 && !isPartialDomain("pedidos", false)
          ? `${pedidosAguardando} em aprovação`
          : periodoRange.label,
      indicatorState: states.pedidosPeriodo,
      source: officialPedidosActive ? "official" : "derived",
      permission: "Comercial.visualizar",
      drillDownUrl: drillDownUrls.pedidos,
    },
    {
      key: "contas_receber",
      metricDomain: "titulos_receber",
      label: "Títulos a Receber",
      icon: TrendingUp,
      color: "text-teal-700",
      bgColor: "bg-teal-50",
      formattedValue: formatDisplayByState(states.receber, formatBRL, receitasPendentes),
      sublabel: states.receber.state === "parcial" ? "Indisponível p/ total" : "Títulos pendentes (≠ recebido)",
      indicatorState: states.receber,
      source: officialAggregateActive ? "official" : "derived",
      permission: "Financeiro.visualizar",
      drillDownUrl: drillDownUrls.receber,
    },
    {
      key: "contas_pagar",
      metricDomain: "titulos_pagar",
      label: "Títulos a Pagar",
      icon: TrendingDown,
      color: "text-orange-700",
      bgColor: "bg-orange-50",
      formattedValue: formatDisplayByState(states.pagar, formatBRL, despesasPendentes),
      sublabel: states.pagar.state === "parcial" ? "Indisponível p/ total" : "Despesas pendentes",
      indicatorState: states.pagar,
      source: officialAggregateActive ? "official" : "derived",
      permission: "Financeiro.visualizar",
      drillDownUrl: drillDownUrls.pagar,
    },
    {
      key: "entregas_pendentes",
      label: "Entregas Pendentes",
      icon: Truck,
      color: "text-sky-700",
      bgColor: "bg-sky-50",
      formattedValue: formatDisplayByState(states.entregas, formatInt, entregasPendentes),
      sublabel: states.entregas.state === "parcial" ? "Indisponível p/ total" : "Expedição ativa",
      indicatorState: states.entregas,
      source: officialAggregateActive ? "official" : "derived",
      permission: "Expedicao.visualizar",
      drillDownUrl: drillDownUrls.entregas,
    },
    {
      key: "estoque_baixo",
      label: "Estoque Crítico",
      icon: AlertCircle,
      color: "text-red-700",
      bgColor: "bg-red-50",
      formattedValue: formatDisplayByState(states.estoqueBaixo, formatInt, produtosBaixoEstoque),
      sublabel: states.estoqueBaixo.state === "parcial" ? "Indisponível p/ total" : "Abaixo do mínimo",
      indicatorState: states.estoqueBaixo,
      alert: states.estoqueBaixo.state !== "parcial" && Number(produtosBaixoEstoque) > 0,
      source: officialAggregateActive ? "official" : "derived",
      permission: "Estoque.visualizar",
      drillDownUrl: drillDownUrls.estoque,
    },
    {
      key: "clientes_canonico",
      label: "Clientes",
      icon: Users,
      color: "text-indigo-700",
      bgColor: "bg-indigo-50",
      formattedValue: formatDisplayByState(states.clientesCount, formatInt, totalClientes),
      sublabel: "Total no escopo",
      indicatorState: states.clientesCount,
      source: "canonical",
      permission: "CRM.visualizar",
      drillDownUrl: drillDownUrls.clientes,
    },
    {
      key: "produtos_canonico",
      label: "Produtos",
      icon: Package,
      color: "text-violet-700",
      bgColor: "bg-violet-50",
      formattedValue: formatDisplayByState(states.produtosCount, formatInt, totalProdutos),
      sublabel: "Catálogo no escopo",
      indicatorState: states.produtosCount,
      source: "canonical",
      permission: "Estoque.visualizar",
      drillDownUrl: drillDownUrls.produtos,
    },
  ];

  const financialSeparation = [
    {
      key: "valor_pedidos",
      metricDomain: "valor_de_pedidos",
      label: "Valor de Pedidos",
      description: "Soma comercial de pedidos válidos no período (não equivale a NF-e emitida)",
      formattedValue: formatDisplayByState(states.vendas, formatBRL, totalVendas),
      indicatorState: states.vendas,
      source: officialPedidosActive ? "official" : "derived",
      drillDownUrl: drillDownUrls.vendas,
    },
    {
      key: "faturamento_nfe",
      metricDomain: "faturamento_nfe",
      label: "Faturamento (NF-e)",
      description: "Notas fiscais autorizadas no período (valor fiscal consolidado aguarda agregado oficial)",
      formattedValue: formatDisplayByState(
        states.nfAutorizadas,
        (v) => `${formatInt(v)} NF-e(s)`,
        derived.nfAutorizadas,
      ),
      indicatorState: states.nfAutorizadas,
      source: officialAggregateActive ? "official" : "derived",
      drillDownUrl: reportUrl("fiscal", "nfe_autorizadas", "Autorizada"),
    },
    {
      key: "titulos_receber",
      metricDomain: "titulos_receber",
      label: "Títulos a Receber",
      description: "Títulos financeiros em aberto (distinto de recebimentos efetivados)",
      formattedValue: formatDisplayByState(states.receber, formatBRL, receitasPendentes),
      indicatorState: states.receber,
      source: officialAggregateActive ? "official" : "derived",
      drillDownUrl: drillDownUrls.receber,
    },
    {
      key: "titulos_pagar",
      metricDomain: "titulos_pagar",
      label: "Títulos a Pagar",
      description: "Compromissos financeiros pendentes no escopo",
      formattedValue: formatDisplayByState(states.pagar, formatBRL, despesasPendentes),
      indicatorState: states.pagar,
      source: officialAggregateActive ? "official" : "derived",
      drillDownUrl: drillDownUrls.pagar,
    },
    {
      key: "recebimentos",
      metricDomain: "recebimentos",
      label: "Recebimentos",
      description: "Cobranças baixadas/recebidas no período (valor efetivo aguarda agregado oficial)",
      formattedValue: formatDisplayByState(
        states.cobrancasPagas,
        (v) => `${formatInt(v)} baixa(s)`,
        derived.cobrancasPagas,
      ),
      indicatorState: states.cobrancasPagas,
      source: officialAggregateActive ? "official" : "derived",
      drillDownUrl: drillDownUrls.cobrancas,
    },
  ];

  return {
    officialAggregateActive,
    officialPedidosActive,
    officialPedidosEmpresas,
    officialPedidosModo,
    aggregateBadgeMode,
    hasPartialOperational,
    periodoRange,
    states,
    failedSources,
    drillDownUrls,
    shortcutUrls,
    stripItems,
    financialSeparation,
    effectiveValues: {
      totalVendas,
      pedidosPeriodoCount,
      pedidosAguardando,
      ticketMedio,
      receitasPendentes,
      despesasPendentes,
      fluxoCaixa,
      produtosBaixoEstoque,
      entregasPendentes,
      otd,
      pesoProduzido,
      aproveitamentoBarra,
      taxaInadimplencia,
      valorVencido,
      totalClientes,
      totalProdutos,
      totalColaboradores,
    },
    formatDisplayByState,
    formatBRL,
    formatInt,
  };
}
