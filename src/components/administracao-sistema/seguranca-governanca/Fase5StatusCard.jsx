import React from "react";
import { Globe } from "lucide-react";
import FaseStatusCardBase from "./FaseStatusCardBase";

const ITEM_META = {
  gestor_centralizado_marketplaces: { label: "Gestor centralizado de marketplaces", group: "Marketplace" },
  sync_realtime_marketplace: { label: "Sync realtime — estoque/preços/pedidos", group: "Sync" },
  webhook_handler_retry: { label: "Webhook handler robusto com retry", group: "Webhooks" },
  rate_limiting: { label: "Rate limiting — proteção anti-burst", group: "Segurança" },
  circuit_breaker: { label: "Circuit breaker — resiliência de integrações", group: "Segurança" },
  dashboard_integracoes: { label: "Dashboard de integrações — CentralIntegracoes", group: "Dashboard" },
  pedido_externo_sync: { label: "PedidoExterno — sync de pedidos externos", group: "Sync" },
  catalogo_ecommerce: { label: "Catálogo web + e-commerce integrado", group: "Marketplace" },
  seguranca_integracoes: { label: "Segurança — API keys + RBAC + sanitização", group: "Segurança" },
  auditoria_integracoes: { label: "Auditoria completa de integrações multiempresa", group: "Auditoria" },
};

const GROUP_ORDER = ["Marketplace", "Sync", "Webhooks", "Segurança", "Dashboard", "Auditoria"];
const GROUP_COLORS = {
  Marketplace: "bg-emerald-100 text-emerald-700",
  Sync: "bg-blue-100 text-blue-700",
  Webhooks: "bg-orange-100 text-orange-700",
  Segurança: "bg-red-100 text-red-700",
  Dashboard: "bg-violet-100 text-violet-700",
  Auditoria: "bg-green-100 text-green-700",
};

export default function Fase5StatusCard(props) {
  return (
    <FaseStatusCardBase
      title="Fase 5 — Marketplace & Integrações"
      fnName="fase5Check"
      icon={Globe}
      iconColorClass="text-emerald-600"
      loadingText="Verificando marketplace & integrações…"
      successTitle="Fase 5 concluída com 100%!"
      successSubtitle="Marketplace, sync realtime, webhooks, circuit breaker e dashboard de integrações ativos."
      itemMeta={ITEM_META}
      groupOrder={GROUP_ORDER}
      groupColors={GROUP_COLORS}
      defaultGroup="Marketplace"
      {...props}
    />
  );
}
