import React from "react";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LayoutDashboard, Package, Truck, FileText, Send, Target, CheckCircle2, Upload, MessageCircle, MessageSquare, TrendingUp, Calendar, Settings, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const TABS = [
  { value: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { value: "meus-pedidos", label: "Meus Pedidos", Icon: Package },
  { value: "rastreamento", label: "Rastreamento", Icon: Truck },
  { value: "documentos-novos", label: "Docs & Boletos", Icon: FileText },
  { value: "solicitar-orcamento", label: "Solicitar Orçamento", Icon: Send },
  { value: "minhas-oportunidades", label: "Oportunidades", Icon: Target },
  { value: "orcamentos", label: "Aprovar Orçamentos", Icon: CheckCircle2, badgeKey: "orcamentos" },
  { value: "projetos", label: "Enviar Projeto", Icon: Upload },
  { value: "chat", label: "Chat Vendedor", Icon: MessageCircle, liveDot: true },
  { value: "chamados", label: "Suporte", Icon: MessageSquare, badgeKey: "chamados" },
  { value: "analytics", label: "Analytics", Icon: TrendingUp },
  { value: "historico", label: "Histórico", Icon: Calendar },
  { value: "configuracoes", label: "Configurações", Icon: Settings },
  { value: "ajuda", label: "Ajuda", Icon: HelpCircle },
];

export default function PortalTabsNav({ orcamentosCount = 0, chamadosCount = 0 }) {
  const badges = {
    orcamentos: orcamentosCount,
    chamados: chamadosCount,
  };

  return (
    <TabsList
      className="inline-flex w-auto min-w-full bg-white shadow-sm p-1"
      aria-label="Navegação do portal do cliente"
    >
      {TABS.map(({ value, label, Icon, badgeKey, liveDot }) => {
        const count = badgeKey ? badges[badgeKey] : 0;
        return (
          <TabsTrigger
            key={value}
            value={value}
            className="flex items-center gap-2 whitespace-nowrap"
            aria-label={label}
          >
            <Icon className="w-4 h-4" aria-hidden />
            <span className="hidden sm:inline">{label}</span>
            {badgeKey && count > 0 && (
              <Badge
                className={`ml-1 sm:ml-2 text-white text-xs ${
                  badgeKey === "orcamentos" ? "bg-orange-600 animate-pulse" : "bg-blue-600"
                }`}
              >
                {count}
              </Badge>
            )}
            {liveDot && (
              <div
                className="ml-1 w-2 h-2 bg-green-500 rounded-full animate-pulse"
                aria-hidden
              />
            )}
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
}
