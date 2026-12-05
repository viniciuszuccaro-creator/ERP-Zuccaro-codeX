import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
  assert.equal(
    pendencias.some((p) => p.id === "proximo_passo"),
    false,
    "não inventar próximo status enquanto parametrização está pendente",
  );

  const summaryPendente = resolvePedidoFluxoSummary({
    document: {
      id: "ped-1",
      status: "EM_PRODUCAO",
      tipo_operacao: "ENTREGA",
      condicao_pagamento_id: null,
      cliente_local_id: null,
      itens: [{ requer_producao: true }],
    },
    kind: "pedido",
    groupId: "grp-cpa",
    empresaId: "emp-cpa",
    scopeType: "empresa",
    hasPermission: () => true,
  });
  assert.equal(summaryPendente.estadoOperacional, "pendencia_parametrizacao");
  assert.equal(summaryPendente.etapaAtual.key, "producao");
  assert.equal(summaryPendente.proximaAcao.stageKey, "pedido");
  assert.equal(summaryPendente.proximaAcao.mode, "revisar_documento");
  assert.match(summaryPendente.proximaAcao.label, /Revisar Pedido/);

  const pendenciasOk = buildCentralPendencias({
    selectedDocument: {
      id: "ped-2",
      status: "EM_PRODUCAO",
      tipo_operacao: "ENTREGA",
      condicao_pagamento_id: "cp-1",
      cliente_local_id: "loc-1",
    },
    kind: "pedido",
    hasPermission: () => true,
  });
  assert.ok(pendenciasOk.some((p) => p.id === "proximo_passo"), "com params ok, chip de próximo status permanece");

  // Timeline: revisar_documento não usa location.assign; chama onReviewDocument.
  const timelineSrc = readFileSync(new URL("../src/components/comercial/PedidoTimelineFluxo.jsx", import.meta.url), "utf8");
  assert.match(timelineSrc, /onReviewDocument/);
  assert.match(timelineSrc, /stage\.mode === 'revisar_documento'/);
  assert.match(timelineSrc, /Comercial\.jsx ignora pedido_id/);
  const shellSrc = readFileSync(new URL("../src/components/comercial/CentralVendas360Shell.jsx", import.meta.url), "utf8");
  assert.match(shellSrc, /onReviewDocument=\{requestReviewDocument\}/);
  assert.match(shellSrc, /reopenRequestId=\{reviewRequestId\}/);
  assert.match(shellSrc, /initialSelectedId=\{reviewDocumentId\}/);
  assert.match(shellSrc, /initialReviewEdit=\{reviewOpenEdit\}/);
  assert.match(shellSrc, /groupId=\{liveGroupId\}/);
  assert.match(shellSrc, /empresaId=\{liveEmpresaId\}/);
  // Revisar: edita só se canEdit (EM_ABERTO); senão detalhe — update backend rejeita outros status.
  const pedidoSrc = readFileSync(new URL("../src/components/comercial/PedidoCanonicoPanel.jsx", import.meta.url), "utf8");
  assert.match(pedidoSrc, /Persistência de Pedido só aceita EM_ABERTO/);
  assert.match(pedidoSrc, /if\(canEdit\(detail\)\)openEdit\(detail\)/);
  assert.match(pedidoSrc, /setHistory\(\[\]\)/);
  assert.doesNotMatch(pedidoSrc, /forReview:\s*true/);
  const orcSrc = readFileSync(new URL("../src/components/comercial/OrcamentosTab.jsx", import.meta.url), "utf8");
  assert.match(orcSrc, /if \(proposalMode\) return;/);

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
