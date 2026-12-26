import React from "react";
import { MessageCircle } from "lucide-react";
import FaseStatusCardBase from "./FaseStatusCardBase";

const ITEM_META = {
  chatbot_crm_linked: { label: "Chatbot + CRM — conversas vinculadas", group: "CRM" },
  portal_chat_integrado: { label: "Portal do Cliente + Chat integrado", group: "Portal" },
  app_motorista_rastreamento: { label: "App Motorista — rastreamento realtime", group: "Logística" },
  whatsapp_linking: { label: "WhatsApp linking automático clientes/pedidos", group: "WhatsApp" },
  painel_unificado_comunicacao: { label: "Painel único de comunicação — HubAtendimento", group: "Hub" },
  notificacoes_automaticas: { label: "Notificações push automáticas multicanal", group: "Hub" },
  rastreamento_publico: { label: "Rastreamento público de entregas", group: "Logística" },
  chatbot_multicanal: { label: "Chatbot multicanal — intent engine", group: "CRM" },
  sla_fila_espera: { label: "SLA + fila de espera (MonitorSLA)", group: "Hub" },
  rbac_auditoria_comunicacao: { label: "RBAC + auditoria de comunicação multiempresa", group: "Segurança" },
};

const GROUP_ORDER = ["CRM", "Portal", "Logística", "WhatsApp", "Hub", "Segurança"];
const GROUP_COLORS = {
  CRM: "bg-blue-100 text-blue-700",
  Portal: "bg-purple-100 text-purple-700",
  Logística: "bg-orange-100 text-orange-700",
  WhatsApp: "bg-green-100 text-green-700",
  Hub: "bg-cyan-100 text-cyan-700",
  Segurança: "bg-red-100 text-red-700",
};

export default function Fase4StatusCard(props) {
  return (
    <FaseStatusCardBase
      title="Fase 4 — Omnicanal Integrado"
      fnName="fase4Check"
      icon={MessageCircle}
      iconColorClass="text-cyan-600"
      loadingText="Verificando omnicanal integrado…"
      successTitle="Fase 4 concluída com 100%!"
      successSubtitle="Chatbot+CRM, Portal, App Motorista, WhatsApp e Hub de Atendimento unificados."
      itemMeta={ITEM_META}
      groupOrder={GROUP_ORDER}
      groupColors={GROUP_COLORS}
      defaultGroup="Hub"
      {...props}
    />
  );
}
