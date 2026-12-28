import test from "node:test";
import assert from "node:assert/strict";
import {
  CENTRAL_PERIOD_OPTIONS,
  buildCentralPendencias,
  buildPedidoFluxoTimeline,
  centralListStateStorageKey,
  matchesCentralCodeOrNameSearch,
  matchesCentralPeriodFilter,
  readCentralListState,
  resolvePedidoEntregaParcial,
  resolvePedidoFluxoSummary,
  resolveTituloModalidade,
  resolveTituloRowSummary,
  writeCentralListState,
} from "../src/components/comercial/centralVendas360Flow.js";

test("centralVendas360Flow: buildPedidoFluxoTimeline liga 8 etapas oficiais (com Aprovacao) e respeita RBAC e regra NF-e no Grupo", () => {
  const pedido = {
    id: "ped-101",
    numero_pedido: "PED-2026-101",
    orcamento_id: "orc-55",
    status: "aprovado",
    group_id: "grp-cpa",
    empresa_id: "emp-cpa",
  };

  // Empresa com todas as permissoes
  const full = buildPedidoFluxoTimeline({
    document: pedido,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(full.length, 8);
  assert.deepEqual(
    full.map((s) => s.key),
    ["orcamento", "pedido", "aprovacao", "estoque", "producao", "expedicao", "faturamento", "financeiro"],
  );
  assert.equal(full.every((s) => s.allowed), true);
  assert.match(full[0].href, /^\/Comercial\?.*orcamento_id=orc-55.*empresa_id=emp-cpa.*situacao=ORCAMENTOS_ABERTOS/);
  assert.match(full[2].href, /^\/Comercial\?.*pedido_id=ped-101.*empresa_id=emp-cpa.*aba=aprovacoes/);
  assert.equal(full[2].status, "concluido");
  assert.match(full[3].href, /^\/Estoque\?.*pedido_id=ped-101.*empresa_id=emp-cpa/);
  assert.match(full[4].href, /^\/Producao\?.*pedido_id=ped-101/);
  assert.match(full[5].href, /^\/Expedicao\?.*pedido_id=ped-101/);
  assert.match(full[6].href, /^\/Fiscal\?.*pedido_id=ped-101.*empresa_id=emp-cpa/);
  assert.match(full[7].href, /^\/Financeiro\?.*pedido_id=ped-101.*empresa_id=emp-cpa/);

  // Pedido aguardando aprovacao marca etapa aprovacao como atual
  const aguardando = buildPedidoFluxoTimeline({
    document: { ...pedido, status: "AGUARDANDO_APROVACAO" },
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(aguardando.find((s) => s.key === "pedido").status, "concluido");
  assert.equal(aguardando.find((s) => s.key === "aprovacao").status, "atual");

  // Grupo bloqueia emissao de NF-e (regra multiempresa inviolavel)
  const grupo = buildPedidoFluxoTimeline({
    document: pedido,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: null,
    scopeType: "grupo",
    hasPermission: () => true,
  });
  const fatGrupo = grupo.find((s) => s.key === "faturamento");
  assert.equal(fatGrupo.allowed, false);
  assert.match(fatGrupo.hint, /exige escopo de Empresa/i);

  // Perfil restrito (apenas Comercial) bloqueia Estoque, Producao, Expedicao, Fiscal e Financeiro
  const restricted = buildPedidoFluxoTimeline({
    document: pedido,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: (mod) => mod === "Comercial",
  });
  assert.equal(restricted.find((s) => s.key === "orcamento").allowed, true);
  assert.equal(restricted.find((s) => s.key === "pedido").allowed, true);
  assert.equal(restricted.find((s) => s.key === "estoque").allowed, false);
  assert.equal(restricted.find((s) => s.key === "producao").allowed, false);
  assert.equal(restricted.find((s) => s.key === "expedicao").allowed, false);
  assert.equal(restricted.find((s) => s.key === "faturamento").allowed, false);
  assert.equal(restricted.find((s) => s.key === "financeiro").allowed, false);
});

test("centralVendas360Flow: filtro por periodo, busca por codigo/nome, pendencias e persistencia isolada por contexto", () => {
  assert.ok(CENTRAL_PERIOD_OPTIONS.some((o) => o.id === "mes"));
  const ref = new Date("2026-11-29T12:00:00-03:00");
  assert.equal(matchesCentralPeriodFilter({ created_at: "2026-11-20T10:00:00-03:00" }, "mes", ref), true);
  assert.equal(matchesCentralPeriodFilter({ created_at: "2026-09-10T10:00:00-03:00" }, "mes", ref), false);
  assert.equal(matchesCentralPeriodFilter({ created_at: "2025-01-01T10:00:00-03:00" }, "todos", ref), true);

  assert.equal(
    matchesCentralCodeOrNameSearch(
      { numero_pedido: "PED-2026-901", cliente_nome: "Metalúrgica São Paulo" },
      "metalurgica",
    ),
    true,
  );
  assert.equal(
    matchesCentralCodeOrNameSearch(
      { numero_pedido: "PED-2026-901", cliente_nome: "Metalúrgica São Paulo" },
      "901",
    ),
    true,
  );
  assert.equal(
    matchesCentralCodeOrNameSearch(
      { numero_pedido: "PED-2026-901", cliente_nome: "Metalúrgica São Paulo" },
      "inexistente",
    ),
    false,
  );

  const pendencias = buildCentralPendencias({
    selectedDocument: { id: "ped-1", status: "EM_PRODUCAO", tipo_operacao: "ENTREGA", condicao_pagamento_id: null, cliente_local_id: null },
    kind: "pedido",
    hasPermission: () => true,
  });
  assert.ok(pendencias.some((p) => p.id === "condicao_pagamento"));
  assert.ok(pendencias.some((p) => p.id === "local_entrega"));
  assert.ok(pendencias.some((p) => p.id === "proximo_passo"));

  const store = new Map();
  const fakeStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  const keyA = centralListStateStorageKey({ actorId: "u1", groupId: "grp-cpa", empresaId: "emp-cpa" });
  const keyB = centralListStateStorageKey({ actorId: "u1", groupId: "grp-cpa", empresaId: "emp-3z" });
  assert.notEqual(keyA, keyB);

  writeCentralListState({ actorId: "u1", groupId: "grp-cpa", empresaId: "emp-cpa" }, { page: 3, scrollTop: 240, applied: { search: "CPA" } }, fakeStorage);
  assert.deepEqual(readCentralListState({ actorId: "u1", groupId: "grp-cpa", empresaId: "emp-cpa" }, fakeStorage), {
    page: 3,
    scrollTop: 240,
    applied: { search: "CPA" },
  });
  assert.equal(readCentralListState({ actorId: "u1", groupId: "grp-cpa", empresaId: "emp-3z" }, fakeStorage), null);
});

test("centralVendas360Flow: FINALIZADO sem NF-e aponta Faturamento como etapa atual (jamais concluido falso) e bloqueia no Grupo", () => {
  const finalizadoSemNfe = {
    id: "ped-fin-1",
    numero_pedido: "PED-2026-701",
    status: "FINALIZADO",
    group_id: "grp-cpa",
    empresa_id: "emp-cpa",
    condicao_pagamento_id: "cp-1",
    cliente_local_id: "loc-1",
    itens: [{ id: "i1", requer_producao: false }],
  };
  const resumoEmpresa = resolvePedidoFluxoSummary({
    document: finalizadoSemNfe,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(resumoEmpresa.stages.find((s) => s.key === "faturamento").status, "atual");
  assert.equal(resumoEmpresa.stages.find((s) => s.key === "financeiro").status, "pendente");
  assert.equal(resumoEmpresa.proximaAcao.stageKey, "faturamento");
  assert.equal(resumoEmpresa.proximaAcao.allowed, true);

  const resumoGrupo = resolvePedidoFluxoSummary({
    document: finalizadoSemNfe,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: null,
    scopeType: "grupo",
    hasPermission: () => true,
  });
  assert.equal(resumoGrupo.proximaAcao.stageKey, "faturamento");
  assert.equal(resumoGrupo.proximaAcao.allowed, false);
  assert.match(resumoGrupo.proximaAcao.blockedReason, /NF-e bloqueada no Grupo/i);

  const comNfeSemDados = { ...finalizadoSemNfe, nota_fiscal_id: "nf-88", numero_nfe: "8801" };
  const resumoAusenciaDados = resolvePedidoFluxoSummary({
    document: comNfeSemDados,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(resumoAusenciaDados.stages.find((s) => s.key === "faturamento").status, "concluido");
  assert.equal(resumoAusenciaDados.stages.find((s) => s.key === "financeiro").status, "indisponivel");
  assert.equal(resumoAusenciaDados.financeiroEstado, "indisponivel");
  assert.equal(resumoAusenciaDados.estadoOperacional, "dados_indisponiveis");
  assert.equal(resumoAusenciaDados.proximaAcao.stageKey, "financeiro");

  // Reproducao exata do residuo P1 apontado pelo Codex em 7a108961:
  // FINALIZADO + NF-e + parcelas planejadas SEM titulo nem recebimento real JAMAIS pode ser concluido!
  const comParcelaPlanejada = {
    ...comNfeSemDados,
    parcelas: [{ numero_parcela: 1, valor: 100 }],
  };
  const resumoPlanejada = resolvePedidoFluxoSummary({
    document: comParcelaPlanejada,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  const finPlanejada = resumoPlanejada.stages.find((s) => s.key === "financeiro");
  assert.equal(finPlanejada.status, "atual");
  assert.equal(finPlanejada.financeiroEstado, "parcela_planejada");
  assert.equal(finPlanejada.badgeLabel, "Parcela planejada");
  assert.match(finPlanejada.hint, /parcela planejada.*sem título oficial/i);
  assert.equal(resumoPlanejada.estadoOperacional, "em_andamento");
  assert.equal(resumoPlanejada.proximaAcao.stageKey, "financeiro");
  assert.equal(resumoPlanejada.proximaAcao.allowed, true);

  // conta_receber_id isolado SEM valores/estado oficial tambem NAO comprova quitacao!
  const apenasContaReceberId = { ...comNfeSemDados, conta_receber_id: "cr-99" };
  const resumoApenasId = resolvePedidoFluxoSummary({
    document: apenasContaReceberId,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(resumoApenasId.stages.find((s) => s.key === "financeiro").status, "indisponivel");
  assert.equal(resumoApenasId.financeiroEstado, "indisponivel");
  assert.equal(resumoApenasId.estadoOperacional, "dados_indisponiveis");
  assert.match(resumoApenasId.stages.find((s) => s.key === "financeiro").href, /conta_receber_id=cr-99/);

  // Titulo oficial em aberto (saldo > 0, recebido = 0)
  const comTituloAberto = {
    ...comNfeSemDados,
    titulos: [{ id: "cr-101", pedido_id: "ped-fin-1", parcela: 1, valor: "100.00", valor_recebido: "0.00", saldo: "100.00" }],
  };
  const resumoAberto = resolvePedidoFluxoSummary({
    document: comTituloAberto,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  const finAberto = resumoAberto.stages.find((s) => s.key === "financeiro");
  assert.equal(finAberto.status, "atual");
  assert.equal(finAberto.financeiroEstado, "titulo_aberto");
  assert.equal(finAberto.badgeLabel, "Título aberto");
  assert.match(finAberto.href, /conta_receber_id=cr-101/);
  assert.match(finAberto.href, /parcela=1/);
  assert.equal(resumoAberto.estadoOperacional, "em_andamento");
  assert.equal(resumoAberto.proximaAcao.stageKey, "financeiro");

  // Baixa parcial (valor_recebido > 0, saldo > 0) com ID oficial do recebimento
  const comBaixaParcial = {
    ...comNfeSemDados,
    titulos: [{
      id: "cr-101",
      pedido_id: "ped-fin-1",
      parcela: 1,
      valor: "100.00",
      valor_recebido: "40.00",
      saldo: "60.00",
      recebimentos: [{ id: "rec-201", evento: "ev-201", valor: "40.00" }],
    }],
  };
  const resumoParcial = resolvePedidoFluxoSummary({
    document: comBaixaParcial,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  const finParcial = resumoParcial.stages.find((s) => s.key === "financeiro");
  assert.equal(finParcial.status, "atual");
  assert.equal(finParcial.financeiroEstado, "baixa_parcial");
  assert.equal(finParcial.badgeLabel, "Baixa parcial");
  assert.match(finParcial.href, /conta_receber_id=cr-101/);
  assert.match(finParcial.href, /recebimento_id=rec-201/);
  assert.match(finParcial.href, /aba=recebimentos/);
  assert.equal(resumoParcial.estadoOperacional, "em_andamento");
  assert.equal(resumoParcial.proximaAcao.stageKey, "financeiro");

  // Estorno oficial (nao concluido)
  const comEstorno = {
    ...comNfeSemDados,
    titulos: [{
      id: "cr-101",
      pedido_id: "ped-fin-1",
      parcela: 1,
      valor: "100.00",
      valor_recebido: "0.00",
      saldo: "100.00",
      estornado: true,
      recebimentos: [{ id: "rec-201", valor: "40.00", status: "ESTORNADO" }],
    }],
  };
  const resumoEstorno = resolvePedidoFluxoSummary({
    document: comEstorno,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  const finEstorno = resumoEstorno.stages.find((s) => s.key === "financeiro");
  assert.equal(finEstorno.status, "estornado");
  assert.equal(finEstorno.financeiroEstado, "estornado");
  assert.equal(finEstorno.badgeLabel, "Estornado");
  assert.equal(resumoEstorno.estadoOperacional, "estornado");
  assert.equal(resumoEstorno.proximaAcao.stageKey, "financeiro");

  // Quitacao integral confirmada (saldo = 0.00 e valor_recebido = valor)
  const quitado = {
    ...comNfeSemDados,
    titulos: [{
      id: "cr-101",
      pedido_id: "ped-fin-1",
      parcela: 1,
      valor: "100.00",
      valor_recebido: "100.00",
      saldo: "0.00",
      recebimentos: [{ id: "rec-201", valor: "40.00" }, { id: "rec-202", valor: "60.00" }],
    }],
  };
  const resumoConcluido = resolvePedidoFluxoSummary({
    document: quitado,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  const finQuitado = resumoConcluido.stages.find((s) => s.key === "financeiro");
  assert.equal(finQuitado.status, "concluido");
  assert.equal(finQuitado.financeiroEstado, "quitado");
  assert.equal(finQuitado.badgeLabel, "Quitado");
  assert.match(finQuitado.href, /conta_receber_id=cr-101/);
  assert.match(finQuitado.href, /recebimento_id=rec-201/);
  assert.match(finQuitado.href, /recebimento_ids=rec-201%2Crec-202/);
  assert.equal(resumoConcluido.estadoOperacional, "concluido");
  assert.equal(resumoConcluido.proximaAcao, null);

  // Erro de consulta oficial (dados indisponiveis via financeiroSnapshot)
  const resumoErroSnapshot = resolvePedidoFluxoSummary({
    document: comParcelaPlanejada,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
    financeiroSnapshot: { status: "error", titulos: null, errorMessage: "API financeira indisponível (503)" },
  });
  assert.equal(resumoErroSnapshot.stages.find((s) => s.key === "financeiro").status, "indisponivel");
  assert.equal(resumoErroSnapshot.financeiroEstado, "indisponivel");
  assert.equal(resumoErroSnapshot.estadoOperacional, "dados_indisponiveis");
});

test("Comercial 360: perfis Comercial, Produção, Expedição e Financeiro identificam pendência e abrem tela oficial em Revenda e Produção", () => {
  const pedidoProducao = {
    id: "ped-prod-1",
    numero: "PED-PROD-001",
    status: "EM_PRODUCAO",
    tipo_operacao: "ENTREGA",
    condicao_pagamento_id: "cond-1",
    cliente_local_id: "loc-1",
    empresa_id: "emp-cpa",
    vendedor_nome: "Carla Comercial",
    itens: [{ id: "i1", requer_producao: true, descricao: "Estribo sob medida" }],
  };
  const pedidoRevenda = {
    id: "ped-rev-1",
    numero: "PED-REV-001",
    status: "PRONTO_ENTREGA",
    tipo_operacao: "ENTREGA",
    condicao_pagamento_id: "cond-1",
    cliente_local_id: "loc-1",
    empresa_id: "emp-cpa",
    vendedor_nome: "Bruno Revenda",
    itens: [{ id: "i2", requer_producao: false, descricao: "Vergalhão CA-50" }],
  };
  const pedidoFinanceiro = {
    ...pedidoRevenda,
    id: "ped-fin-1",
    numero: "PED-FIN-001",
    status: "FINALIZADO",
    nota_fiscal_id: "nfe-88",
    numero_nfe: "000088",
  };

  // Perfil Produção vê pendência de Produção e abre /Producao
  const pendProd = buildCentralPendencias({
    selectedDocument: pedidoProducao,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: (mod) => mod === "Producao",
  });
  const paradaProd = pendProd.find((p) => p.id === "etapa_parada");
  assert.equal(paradaProd.etapa, "Produção");
  assert.equal(paradaProd.allowed, true);
  assert.match(paradaProd.targetHref, /^\/Producao\?.*pedido_id=ped-prod-1/);

  // Perfil Expedição vê pendência da Revenda parada em Expedição e abre /Expedicao
  const pendExp = buildCentralPendencias({
    selectedDocument: pedidoRevenda,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: (mod) => mod === "Expedicao",
  });
  const paradaExp = pendExp.find((p) => p.id === "etapa_parada");
  assert.equal(paradaExp.etapa, "Expedição");
  assert.equal(paradaExp.allowed, true);
  assert.match(paradaExp.targetHref, /^\/Expedicao\?.*pedido_id=ped-rev-1/);

  // Perfil Financeiro vê pendência pós-NF-e e abre /Financeiro; sem permissão de Produção fica bloqueado em pedidoProducao
  const pendFin = buildCentralPendencias({
    selectedDocument: pedidoFinanceiro,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: (mod) => mod === "Financeiro",
  });
  const paradaFin = pendFin.find((p) => p.id === "etapa_parada");
  assert.equal(paradaFin.etapa, "Títulos / Recebimentos");
  assert.equal(paradaFin.allowed, true);
  assert.match(paradaFin.targetHref, /^\/Financeiro\?.*pedido_id=ped-fin-1/);

  const pendFinEmProducao = buildCentralPendencias({
    selectedDocument: pedidoProducao,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: (mod) => mod === "Financeiro",
  });
  const paradaBloqueada = pendFinEmProducao.find((p) => p.id === "etapa_parada");
  assert.equal(paradaBloqueada.allowed, false);
  assert.equal(paradaBloqueada.targetHref, null);
  assert.match(paradaBloqueada.motivo, /Sem permissão/i);
  assert.equal(paradaBloqueada.area, "Produção");
  assert.equal(pendFinEmProducao.some((p) => p.id === "fila_financeiro" && p.area === "Financeiro"), true);
  assert.equal(pendProd.some((p) => p.id === "fila_financeiro"), false);

  // Visão de Grupo propaga empresaResponsavelNome nas pendências do documento selecionado
  const pendGrupo = buildCentralPendencias({
    selectedDocument: pedidoProducao,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: null,
    scopeType: "grupo",
    empresaResponsavelNome: "CPA Matriz",
    hasPermission: () => true,
  });
  const paradaGrupo = pendGrupo.find((p) => p.id === "etapa_parada");
  assert.equal(paradaGrupo.empresaResponsavelNome, "CPA Matriz");
  assert.equal(paradaGrupo.area, "Produção");
});

test("centralVendas360Flow: titulo estornado com saldo 0.00 permanece estornado (nunca cai em titulo_aberto nem quitado) e summary expoe responsavel + motivo", () => {
  const pedido = {
    id: "ped-est-zero",
    numero: "PED-EST-001",
    status: "FINALIZADO",
    group_id: "grp-cpa",
    empresa_id: "emp-cpa",
    nota_fiscal_id: "nfe-est-1",
    numero_nfe: "000501",
    condicao_pagamento_id: "cp-1",
    cliente_local_id: "loc-1",
    vendedor_nome: "Vendedor Sintético Estorno",
    itens: [{ id: "i1", requer_producao: false }],
  };

  const summary = resolvePedidoFluxoSummary({
    document: pedido,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
    financeiroSnapshot: {
      status: "ready",
      titulos: [
        { pedido_id: "ped-est-zero", parcela: 1, valor: "250.00", valor_recebido: "0.00", saldo: "0.00", status: "ESTORNADO" },
      ],
    },
  });

  assert.equal(summary.financeiroEstado, "estornado");
  assert.notEqual(summary.financeiroEstado, "titulo_aberto");
  assert.notEqual(summary.financeiroEstado, "quitado");
  assert.equal(summary.estadoOperacional, "estornado");
  assert.equal(summary.responsavel, "Vendedor Sintético Estorno");
  assert.match(summary.motivo || "", /Estorno registrado/i);

  const summaryComRecebidoEEstorno = resolvePedidoFluxoSummary({
    document: pedido,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
    financeiroSnapshot: {
      status: "ready",
      titulos: [
        { pedido_id: "ped-est-zero", parcela: 1, valor: "250.00", valor_recebido: "250.00", saldo: "0.00", estornado: true },
      ],
    },
  });
  assert.equal(summaryComRecebidoEEstorno.financeiroEstado, "estornado");
  assert.notEqual(summaryComRecebidoEEstorno.financeiroEstado, "titulo_aberto");
  assert.notEqual(summaryComRecebidoEEstorno.financeiroEstado, "quitado");
});

test("centralVendas360Flow (P1/P2 QA): campos nulos/ausentes NUNCA inferem quitacao; pedido_id divergente/ausente e parcela invalida/duplicada sao rejeitados", () => {
  const pedido = {
    id: "ped-qa-strict",
    numero_pedido: "PED-2026-QA",
    status: "FINALIZADO",
    group_id: "grp-cpa",
    empresa_id: "emp-cpa",
    condicao_pagamento_id: "cp-1",
    tipo_operacao: "RETIRADA",
    nota_fiscal_id: "nf-qa",
    numero_nfe: "000999",
    itens: [{ id: "i1", requer_producao: false }],
  };
  const run = (titulos) => resolvePedidoFluxoSummary({
    document: pedido,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
    financeiroSnapshot: { status: "ready", titulos },
  });

  // P1a) valor_recebido ausente com saldo 0.00 -> NUNCA quitado!
  const missingRecebido = run([
    { pedido_id: "ped-qa-strict", parcela: 1, data_vencimento: "2026-12-20", valor: "100.00", saldo: "0.00" },
  ]);
  assert.equal(missingRecebido.financeiroEstado, "indisponivel");
  assert.notEqual(missingRecebido.estadoOperacional, "concluido");
  assert.ok(missingRecebido.proximaAcao, "deve manter proxima acao");
  assert.match(missingRecebido.motivo || "", /valor_recebido/i);
  assert.match(missingRecebido.motivo || "", /100,00/);

  // P1b) valor_recebido explicitamente null -> NUNCA quitado!
  const nullRecebido = run([
    { pedido_id: "ped-qa-strict", parcela: 1, valor: "100.00", valor_recebido: null, saldo: "0.00" },
  ]);
  assert.equal(nullRecebido.financeiroEstado, "indisponivel");

  // P1c) saldo ausente/null com valor_recebido = valor -> NUNCA quitado!
  const missingSaldo = run([
    { pedido_id: "ped-qa-strict", parcela: 1, valor: "100.00", valor_recebido: "100.00" },
  ]);
  assert.equal(missingSaldo.financeiroEstado, "indisponivel");
  assert.match(missingSaldo.motivo || "", /saldo/i);

  // P2a) pedido_id de outro pedido -> rejeitado (NUNCA quita pedido selecionado!)
  const foreignPedido = run([
    { pedido_id: "ped-estrangeiro", parcela: 1, valor: "100.00", valor_recebido: "100.00", saldo: "0.00" },
  ]);
  assert.equal(foreignPedido.financeiroEstado, "indisponivel");
  assert.notEqual(foreignPedido.estadoOperacional, "concluido");
  assert.match(foreignPedido.motivo || "", /pedido_id/i);

  // P2b) pedido_id ausente -> rejeitado
  const missingPedidoId = run([
    { parcela: 1, valor: "100.00", valor_recebido: "100.00", saldo: "0.00" },
  ]);
  assert.equal(missingPedidoId.financeiroEstado, "indisponivel");

  // P2c) parcela invalida (0 / null / negativa / decimal) -> rejeitado
  for (const badParcela of [null, undefined, 0, -1, 1.5, "", "abc"]) {
    const res = run([
      { pedido_id: "ped-qa-strict", parcela: badParcela, valor: "100.00", valor_recebido: "100.00", saldo: "0.00" },
    ]);
    assert.equal(res.financeiroEstado, "indisponivel", `parcela=${String(badParcela)} deveria ser indisponivel`);
  }

  // P2d) chave composta (pedido_id + parcela) duplicada -> rejeitada
  const dupParcela = run([
    { pedido_id: "ped-qa-strict", parcela: 1, valor: "50.00", valor_recebido: "50.00", saldo: "0.00" },
    { pedido_id: "ped-qa-strict", parcela: 1, valor: "50.00", valor_recebido: "50.00", saldo: "0.00" },
  ]);
  assert.equal(dupParcela.financeiroEstado, "indisponivel");
  assert.match(dupParcela.motivo || "", /duplicada/i);

  // Controle positivo: pedido_id igual + parcelas 1 e 2 unicas + todos os 3 campos preenchidos -> quitado!
  const validMulti = run([
    { pedido_id: "ped-qa-strict", parcela: 1, valor: "50.00", valor_recebido: "50.00", saldo: "0.00" },
    { pedido_id: "ped-qa-strict", parcela: 2, valor: "50.00", valor_recebido: "50.00", saldo: "0.00" },
  ]);
  assert.equal(validMulti.financeiroEstado, "quitado");
  assert.equal(validMulti.estadoOperacional, "concluido");
});

test("Bugbot PR #601: CANCELADO marca Aprovação como cancelado, local_entrega pertence a Comercial e fila_financeiro não usa orçamento como pedido_id", () => {
  const allowAll = () => true;

  const cancelledStages = buildPedidoFluxoTimeline({
    document: { id: "ped-canc-01", numero: "PED-CANC-01", status: "CANCELADO" },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  const aprovStage = cancelledStages.find((s) => s.key === "aprovacao");
  assert.equal(aprovStage?.status, "cancelado", "pedido cancelado não pode manter Aprovação como pendente");

  const pendEntrega = buildCentralPendencias({
    selectedDocument: {
      id: "ped-sem-local",
      numero: "PED-NO-LOC",
      status: "RASCUNHO",
      tipo_operacao: "ENTREGA",
      cliente_local_id: null,
    },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  const localItem = pendEntrega.find((p) => p.id === "local_entrega");
  assert.equal(localItem?.area, "Comercial", "pendência local_entrega deve aparecer na fila Comercial");

  const pendOrc = buildCentralPendencias({
    selectedDocument: {
      id: "orc-uuid-999",
      numero: "ORC-999",
      status: "ABERTO",
    },
    kind: "orcamento",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  const finItem = pendOrc.find((p) => p.id === "fila_financeiro");
  assert.ok(finItem?.targetHref, "fila_financeiro deve continuar acessível");
  assert.doesNotMatch(finItem.targetHref, /pedido_id=orc-uuid-999/, "fila_financeiro não pode enviar UUID de orçamento como pedido_id");
});

test("Bugbot PR #601: linha da lista sem itens hidratados não fabrica Revenda, não bloqueia pedido concluído e respeita sinalização de produção", () => {
  const allowAll = () => true;

  // Pedido APROVADO (antes da Produção) sem itens carregados -> indefinido/pendente (jamais fabrica Revenda/N/A)
  const unhydratedEarly = resolvePedidoFluxoSummary({
    document: { id: "ped-no-items-early", numero: "PED-EARLY", status: "APROVADO", tipo_operacao: "ENTREGA", condicao_pagamento_id: "cp-1", cliente_local_id: "loc-1" },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  assert.equal(unhydratedEarly.fluxoTipo, "indefinido");
  const prodEarly = unhydratedEarly.stages.find((s) => s.key === "producao");
  assert.equal(prodEarly?.status, "pendente");
  assert.equal(prodEarly?.badgeLabel, "Itens pendentes");
  assert.equal(unhydratedEarly.etapaAtual?.key, "estoque");

  // Pedido PRONTO_ENTREGA sem itens carregados e sem flag explícita -> etapa Produção superada (não bloqueia Expedição)
  const unhydrated = resolvePedidoFluxoSummary({
    document: { id: "ped-no-items", numero: "PED-NO-ITEMS", status: "PRONTO_ENTREGA", tipo_operacao: "ENTREGA", condicao_pagamento_id: "cp-1", cliente_local_id: "loc-1" },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  assert.equal(unhydrated.fluxoTipo, "indefinido");
  const prodStageUnhydrated = unhydrated.stages.find((s) => s.key === "producao");
  assert.equal(prodStageUnhydrated?.status, "concluido");
  assert.equal(prodStageUnhydrated?.badgeLabel, "Itens não carregados");
  assert.equal(unhydrated.etapaAtual?.key, "expedicao");
  assert.equal(unhydrated.proximaAcao?.stageKey, "expedicao");

  // Pedido FINALIZADO com NF vinculada e título quitado, mas sem itens hidratados -> concluído (nunca travado em Produção)
  const unhydratedFinalizado = resolvePedidoFluxoSummary({
    document: {
      id: "ped-fin-no-items",
      numero: "PED-FIN-01",
      status: "FINALIZADO",
      tipo_operacao: "RETIRADA",
      condicao_pagamento_id: "cp-1",
      nota_fiscal_id: "nfe-1",
      numero_nfe: "1001",
    },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
    financeiroSnapshot: {
      status: "loaded",
      titulos: [{ id: "t1", pedido_id: "ped-fin-no-items", parcela: 1, status: "LIQUIDADO", valor: "100.00", valor_recebido: "100.00", saldo: "0.00" }],
    },
  });
  assert.equal(unhydratedFinalizado.fluxoTipo, "indefinido");
  assert.equal(unhydratedFinalizado.stages.find((s) => s.key === "producao")?.status, "concluido");
  assert.equal(unhydratedFinalizado.proximaAcao, null);
  assert.equal(unhydratedFinalizado.estadoOperacional, "concluido");

  // Pedido PRONTO_ENTREGA sem itens mas com flag requer_producao: true -> producao concluida
  const explicitProd = resolvePedidoFluxoSummary({
    document: { id: "ped-flag-prod", numero: "PED-FLAG-PROD", status: "PRONTO_ENTREGA", requer_producao: true },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  assert.equal(explicitProd.fluxoTipo, "producao");
  assert.equal(explicitProd.stages.find((s) => s.key === "producao")?.status, "concluido");

  // Pedido PRONTO_ENTREGA sem itens mas com flag requer_producao: false -> revenda (N/A)
  const explicitRev = resolvePedidoFluxoSummary({
    document: { id: "ped-flag-rev", numero: "PED-FLAG-REV", status: "PRONTO_ENTREGA", requer_producao: false },
    kind: "pedido",
    groupId: "grp-1",
    empresaId: "emp-1",
    scopeType: "empresa",
    hasPermission: allowAll,
  });
  assert.equal(explicitRev.fluxoTipo, "revenda");
  assert.equal(explicitRev.stages.find((s) => s.key === "producao")?.status, "nao_aplicavel");
});

test("Financeiro na Comercial 360: modalidade oficial e estados distintos (boleto/cartao em aberto, baixa parcial, quitacao, estorno, indisponivel)", () => {
  const allowAll = () => true;
  const pedidoBase = {
    id: "ped-mod-1",
    numero: "PED-MOD-001",
    status: "FINALIZADO",
    condicao_pagamento_id: "cp-1",
    nota_fiscal_id: "nf-mod-1",
    numero_nfe: "9001",
    itens: [{ id: "i1", requer_producao: false }],
  };

  assert.deepEqual(resolveTituloModalidade({ modalidade: "Boleto bancário" }), { kind: "boleto", label: "Boleto" });
  assert.deepEqual(resolveTituloModalidade({ forma_pagamento: "Cartão de Crédito" }), { kind: "cartao", label: "Cartão de crédito" });
  assert.deepEqual(resolveTituloModalidade({ forma_cobranca: "Cartão de Débito" }), { kind: "cartao", label: "Cartão de débito" });
  assert.deepEqual(resolveTituloModalidade({ modalidade: "PIX" }), { kind: "pix", label: "PIX" });
  assert.deepEqual(resolveTituloModalidade({ valor: "100.00" }), { kind: "indisponivel", label: null });

  assert.equal(resolveTituloRowSummary({ parcela: 1, modalidade: "Boleto", valor: "500.00", valor_recebido: "0.00", saldo: "500.00" }).estado, "boleto_aberto");
  assert.equal(resolveTituloRowSummary({ parcela: 1, forma_pagamento: "Cartão de crédito", valor: "500.00", valor_recebido: "0.00", saldo: "500.00" }).estado, "cartao_aberto");
  assert.equal(resolveTituloRowSummary({ parcela: 1, valor: "500.00", valor_recebido: "200.00", saldo: "300.00" }).estado, "baixa_parcial");
  assert.equal(resolveTituloRowSummary({ parcela: 1, valor: "500.000000", valor_recebido: "500.000000", saldo: "0.000000" }).estado, "quitado");
  assert.equal(resolveTituloRowSummary({ parcela: 1, estornado: true, valor: "500.00", valor_recebido: "0.00", saldo: "500.00" }).estado, "estornado");
  assert.equal(resolveTituloRowSummary({ parcela: 1, valor: "500.00", valor_recebido: null, saldo: "500.00" }).estado, "indisponivel");

  const boletoStage = resolvePedidoFluxoSummary({
    document: pedidoBase,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: allowAll,
    financeiroSnapshot: {
      status: "ready",
      titulos: [{ pedido_id: "ped-mod-1", parcela: 1, modalidade: "Boleto", valor: "800.00", valor_recebido: "0.00", saldo: "800.00" }],
    },
  }).stages.find((s) => s.key === "financeiro");
  assert.equal(boletoStage.financeiroEstado, "titulo_aberto");
  assert.equal(boletoStage.badgeLabel, "Boleto em aberto");

  const cartaoStage = resolvePedidoFluxoSummary({
    document: pedidoBase,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: allowAll,
    financeiroSnapshot: {
      status: "ready",
      titulos: [{ pedido_id: "ped-mod-1", parcela: 1, forma_pagamento: "Cartão de crédito", valor: "800.00", valor_recebido: "0.00", saldo: "800.00" }],
    },
  }).stages.find((s) => s.key === "financeiro");
  assert.equal(cartaoStage.financeiroEstado, "titulo_aberto");
  assert.equal(cartaoStage.badgeLabel, "Cartão em aberto");
});

test("centralVendas360Flow: entrega_parcial oficial marca Expedição parcial e próxima ação Continuar Entrega Parcial", () => {
  const semEvidencia = resolvePedidoEntregaParcial({
    id: "ped-plain",
    status: "PRONTO_ENTREGA",
  });
  assert.equal(semEvidencia, null);

  const parcial = resolvePedidoEntregaParcial({
    id: "ped-parcial",
    status: "PRONTO_ENTREGA",
    entrega_parcial: {
      ativada: true,
      quantidade_pedida: 10,
      quantidade_entregue: 4,
    },
  });
  assert.equal(parcial?.ativada, true);
  assert.equal(parcial?.concluida, false);
  assert.equal(parcial?.quantidade_pendente, 6);

  const resumo = resolvePedidoFluxoSummary({
    document: {
      id: "ped-parcial-3z",
      numero_pedido: "PED-3Z-PARCIAL",
      status: "PRONTO_ENTREGA",
      group_id: "grp-cpa",
      empresa_id: "emp-3z",
      tipo_operacao: "ENTREGA",
      condicao_pagamento_id: "cp-1",
      cliente_local_id: "loc-1",
      itens: [{ id: "i1", requer_producao: false }],
      entrega_parcial: {
        ativada: true,
        quantidade_pedida: 10,
        quantidade_entregue: 4,
      },
    },
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-3z",
    scopeType: "empresa",
    hasPermission: () => true,
  });

  const expedicao = resumo.stages.find((s) => s.key === "expedicao");
  assert.equal(expedicao.status, "parcial");
  assert.equal(expedicao.badgeLabel, "Entrega parcial");
  assert.match(expedicao.hint, /Entrega parcial em curso/i);
  assert.equal(resumo.estadoOperacional, "entrega_parcial");
  assert.equal(resumo.proximaAcao?.stageKey, "expedicao");
  assert.equal(resumo.proximaAcao?.label, "Continuar Entrega Parcial na Expedição");
  assert.match(resumo.proximaAcao?.href || "", /\/Expedicao\?.*pedido_id=ped-parcial-3z/);
});

