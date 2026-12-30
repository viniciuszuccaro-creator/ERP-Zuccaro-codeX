/**
 * Etapas do SistemaIntegridadeCheck.
 */
export const ETAPAS_META = [
  { id: 1, fn: 'fase1Check', label: "E1 · Propagação & Segurança", desc: "Sincronização histórica + RLS multiempresa + RBAC", icon: 'GitMerge', color: "text-blue-600", badgeColor: "bg-blue-100 text-blue-800" },
  { id: 2, fn: 'fase2Check', label: "E2 · Toggles Dual-context", desc: "ConfiguracaoSistema em Grupo + Empresa", icon: 'ToggleLeft', color: "text-amber-600", badgeColor: "bg-amber-100 text-amber-800" },
  { id: 3, fn: 'fase3Check', label: "E3 · RBAC por Módulo", desc: "Controle de acesso granular + orquestração", icon: 'Lock', color: "text-purple-600", badgeColor: "bg-purple-100 text-purple-800" },
  { id: 4, fn: 'fase4Check', label: "E4 · Rate Limit & Canais", desc: "Circuit breaker 429 + Atendimento omnicanal", icon: 'Activity', color: "text-red-600", badgeColor: "bg-red-100 text-red-800" },
  { id: 5, fn: 'fase5Check', label: "E5 · Herança Grupo→Empresa", desc: "Políticas de herança + Integrações externas", icon: 'BookOpen', color: "text-green-600", badgeColor: "bg-green-100 text-green-800" },
];
