import React from "react";
import { Building2 } from "lucide-react";
import FaseStatusCardBase from "./FaseStatusCardBase";

const ITEM_META = {
  isolamento_group_empresa_id: { label: "Isolamento: group_id + empresa_id nas entidades", group: "Estrutura" },
  grupo_empresarial_cadastrado: { label: "GrupoEmpresarial cadastrado e ativo", group: "Estrutura" },
  sync_bidirecional_ativo: { label: "syncBidirectional — anti-loop + anti-race", group: "Sync" },
  filter_in_context_escopo: { label: "filterInContext — escopo multiempresa em queries", group: "Sync" },
  heranca_configs_fallback: { label: "Herança de configs com fallback grupo→empresa", group: "Configs" },
  dashboard_consolidado_grupo: { label: "Dashboard consolidado por grupo", group: "Dashboard" },
  propagacao_down_grupo_empresas: { label: "Propagação DOWN: Grupo → Empresas (38 entidades)", group: "Propagação" },
  propagacao_up_empresa_grupo: { label: "Propagação UP: Empresa → Grupo (consolidação)", group: "Propagação" },
  rbac_granular_multiempresa: { label: "RBAC granular com group_id em PerfilAcesso", group: "Segurança" },
  auditoria_multiempresa_completa: { label: "Auditoria com group_id + empresa_id em todos os logs", group: "Segurança" },
};

const GROUP_ORDER = ["Estrutura", "Sync", "Configs", "Dashboard", "Propagação", "Segurança"];
const GROUP_COLORS = {
  Estrutura: "bg-blue-100 text-blue-700",
  Sync: "bg-indigo-100 text-indigo-700",
  Configs: "bg-slate-100 text-slate-700",
  Dashboard: "bg-purple-100 text-purple-700",
  Propagação: "bg-amber-100 text-amber-700",
  Segurança: "bg-green-100 text-green-700",
};

export default function Fase2StatusCard(props) {
  return (
    <FaseStatusCardBase
      title="Fase 2 — Multi-empresa (Estrutural)"
      fnName="fase2Check"
      icon={Building2}
      iconColorClass="text-indigo-600"
      loadingText="Verificando estrutura multiempresa…"
      successTitle="Fase 2 concluída com 100%!"
      successSubtitle="Isolamento, propagação bidirecional e dashboard consolidado ativos."
      itemMeta={ITEM_META}
      groupOrder={GROUP_ORDER}
      groupColors={GROUP_COLORS}
      defaultGroup="Estrutura"
      {...props}
    />
  );
}
