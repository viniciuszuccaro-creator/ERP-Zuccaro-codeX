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
  resolvePedidoFluxoSummary,
  writeCentralListState,
} from "../src/components/comercial/centralVendas360Flow.js";

test("centralVendas360Flow: buildPedidoFluxoTimeline liga 7 etapas oficiais e respeita RBAC e regra NF-e no Grupo", () => {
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
  assert.equal(full.length, 7);
  assert.deepEqual(
    full.map((s) => s.key),
    ["orcamento", "pedido", "estoque", "producao", "expedicao", "faturamento", "financeiro"],
  );
  assert.equal(full.every((s) => s.allowed), true);
  assert.match(full[0].href, /^\/Comercial\?.*orcamento_id=orc-55.*empresa_id=emp-cpa.*situacao=ORCAMENTOS_ABERTOS/);
  assert.match(full[2].href, /^\/Estoque\?.*pedido_id=ped-101.*empresa_id=emp-cpa/);
  assert.match(full[3].href, /^\/Producao\?.*pedido_id=ped-101/);
  assert.match(full[4].href, /^\/Expedicao\?.*pedido_id=ped-101/);
  assert.match(full[5].href, /^\/Fiscal\?.*pedido_id=ped-101.*empresa_id=emp-cpa/);
  assert.match(full[6].href, /^\/Financeiro\?.*pedido_id=ped-101.*empresa_id=emp-cpa/);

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

  const comNfeSemTitulo = { ...finalizadoSemNfe, nota_fiscal_id: "nf-88", numero_nfe: "8801" };
  const resumoFinanceiro = resolvePedidoFluxoSummary({
    document: comNfeSemTitulo,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(resumoFinanceiro.stages.find((s) => s.key === "faturamento").status, "concluido");
  assert.equal(resumoFinanceiro.stages.find((s) => s.key === "financeiro").status, "atual");
  assert.equal(resumoFinanceiro.proximaAcao.stageKey, "financeiro");

  const completo = { ...comNfeSemTitulo, conta_receber_id: "cr-99" };
  const resumoConcluido = resolvePedidoFluxoSummary({
    document: completo,
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(resumoConcluido.estadoOperacional, "concluido");
  assert.equal(resumoConcluido.proximaAcao, null);
});
