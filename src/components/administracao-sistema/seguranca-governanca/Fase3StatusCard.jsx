import React from "react";
import { GitMerge } from "lucide-react";
import FaseStatusCardBase from "./FaseStatusCardBase";

const ITEM_META = {
  module_event_bus: { label: "ModuleEventBus — pub/sub entre módulos", group: "EventBus" },
  order_flow_orchestrator: { label: "orderFlowAuditor — orquestrador de fluxo de pedido", group: "Fluxo" },
  fluxo_pedido_estoque: { label: "Fluxo: Pedido → Estoque (MovimentacaoEstoque)", group: "Fluxo" },
  fluxo_pedido_financeiro: { label: "Fluxo: Pedido → Financeiro (ContaReceber)", group: "Fluxo" },
  fluxo_pedido_expedicao: { label: "Fluxo: Pedido → Expedição (Entrega)", group: "Fluxo" },
  fluxo_pedido_nfe: { label: "Fluxo: Pedido → NF-e (NotaFiscal)", group: "Fluxo" },
  webhooks_internos: { label: "Webhooks internos — 8 handlers de automação", group: "Webhooks" },
  sync_realtime: { label: "Sincronização realtime — useInvalidationBus", group: "Realtime" },
  auditoria_eventos_bus: { label: "Auditoria de eventos do EventBus no AuditLog", group: "Auditoria" },
  rbac_por_modulo: { label: "RBAC por módulo — entityGuard valida seção/ação", group: "Segurança" },
};

const GROUP_ORDER = ["EventBus", "Fluxo", "Webhooks", "Realtime", "Auditoria", "Segurança"];
const GROUP_COLORS = {
  EventBus: "bg-violet-100 text-violet-700",
  Fluxo: "bg-blue-100 text-blue-700",
  Webhooks: "bg-orange-100 text-orange-700",
  Realtime: "bg-cyan-100 text-cyan-700",
  Auditoria: "bg-green-100 text-green-700",
  Segurança: "bg-red-100 text-red-700",
};

export default function Fase3StatusCard(props) {
  return (
    <FaseStatusCardBase
      title="Fase 3 — Orquestração de Módulos"
      fnName="fase3Check"
      icon={GitMerge}
      iconColorClass="text-violet-600"
      loadingText="Verificando orquestração de módulos…"
      successTitle="Fase 3 concluída com 100%!"
      successSubtitle="EventBus, fluxo automático e webhooks internos ativos."
      itemMeta={ITEM_META}
      groupOrder={GROUP_ORDER}
      groupColors={GROUP_COLORS}
      defaultGroup="Fluxo"
      {...props}
    />
  );
}
