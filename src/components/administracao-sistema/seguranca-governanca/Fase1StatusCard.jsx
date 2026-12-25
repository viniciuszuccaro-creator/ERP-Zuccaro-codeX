import React from "react";
import { Shield } from "lucide-react";
import FaseStatusCardBase from "./FaseStatusCardBase";

const ITEM_META = {
  entity_guard_rls: { label: "EntityGuard — RLS Multiempresa", group: "Backend" },
  entity_guard_admin_only: { label: "EntityGuard — Admin-only (PerfilAcesso/User)", group: "Backend" },
  sod_10_rules: { label: "SoD Validator — 10 Regras Ativas", group: "Backend" },
  pii_encryptor_3_entities: { label: "PII Encryptor — AES-GCM (3 Entidades)", group: "Backend" },
  pii_auto_trigger: { label: "Auto-encrypt PII via LayoutRBACWrapper", group: "Frontend" },
  security_alerts_11_checks: { label: "Security Alerts — 11 Heurísticas", group: "Backend" },
  security_metrics_panel: { label: "SecurityMetricsPanel — KPIs + SoD + Histórico", group: "Frontend" },
  audit_perfilacesso: { label: "Auditoria PerfilAcesso CRUD (automação)", group: "Automação" },
  sod_automation_active: { label: "SoD Validator — Automação Ativa", group: "Automação" },
  security_alerts_30min: { label: "Security Alerts Scanner (30 min)", group: "Automação" },
};

const GROUP_ORDER = ["Backend", "Frontend", "Automação"];
const GROUP_COLORS = {
  Backend: "bg-blue-100 text-blue-700",
  Frontend: "bg-purple-100 text-purple-700",
  Automação: "bg-amber-100 text-amber-700",
};

export default function Fase1StatusCard(props) {
  return (
    <FaseStatusCardBase
      title="Fase 1 — Segurança & RBAC"
      fnName="fase1Check"
      icon={Shield}
      iconColorClass="text-blue-600"
      loadingText="Verificando módulos de segurança…"
      successTitle="Fase 1 concluída com 100%!"
      successSubtitle="Todos os controles de segurança estão ativos e auditáveis."
      itemMeta={ITEM_META}
      groupOrder={GROUP_ORDER}
      groupColors={GROUP_COLORS}
      defaultGroup="Backend"
      {...props}
    />
  );
}
