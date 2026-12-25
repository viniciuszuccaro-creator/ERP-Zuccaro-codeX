import React from 'react';
import {
  MessageCircle,
  User,
  BarChart3,
  FileText,
  Settings,
  Timer,
  Users,
  Brain,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';

export const HUB_TABS = [
  { id: 'atendimento', label: 'Atendimento', icon: MessageCircle, permission: 'HubAtendimento.Atendimento.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'meupainel', label: 'Meu Painel', icon: User, permission: 'HubAtendimento.Painel.visualizar', activeColor: 'bg-purple-600 text-white' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, permission: 'HubAtendimento.Analytics.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'templates', label: 'Templates', icon: FileText, permission: 'HubAtendimento.Templates.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'config', label: 'Canais', icon: Settings, permission: 'HubAtendimento.Canais.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'sla', label: 'SLA', icon: Timer, permission: 'HubAtendimento.SLA.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'fila', label: 'Fila', icon: Users, permission: 'HubAtendimento.Fila.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'relatorios', label: 'Relatórios', icon: BarChart3, permission: 'HubAtendimento.Relatorios.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'multicanal', label: 'Multi', icon: MessageCircle, permission: 'HubAtendimento.Multicanal.visualizar', activeColor: 'bg-blue-600 text-white' },
  { id: 'base', label: 'Base IA', icon: Brain, permission: 'HubAtendimento.BaseConhecimento.visualizar', activeColor: 'bg-blue-600 text-white' },
];

/**
 * Navegação entre abas do Hub de Atendimento com RBAC fail-closed e botões nativos.
 */
export default function HubAtendimentoTabs({
  abaAtiva,
  setAbaAtiva,
  layoutExpandido = false,
  setLayoutExpandido,
  permissoesPorAba,
}) {
  const { hasPermissionKey, isLoading } = usePermissions();

  return (
    <div className="flex flex-wrap gap-2">
      {HUB_TABS.map((tab) => {
        const ativa = abaAtiva === tab.id;
        const permitida =
          permissoesPorAba !== undefined
            ? Boolean(permissoesPorAba[tab.id])
            : !isLoading && Boolean(hasPermissionKey(tab.permission, 'visualizar'));

        return (
          <button
            key={tab.id}
            type="button"
            data-testid={`hub-tab-${tab.id}`}
            disabled={!permitida}
            onClick={permitida ? () => setAbaAtiva?.(tab.id) : undefined}
            title={permitida ? tab.label : 'Sem permissão para acessar esta aba'}
            className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium border disabled:opacity-40 disabled:cursor-not-allowed ${
              ativa
                ? `${tab.activeColor} border-transparent`
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <tab.icon className="w-4 h-4 lg:mr-2" />
            <span className="hidden lg:inline">{tab.label}</span>
          </button>
        );
      })}
      <button
        type="button"
        data-testid="hub-btn-layout-expandido"
        onClick={() => setLayoutExpandido?.(!layoutExpandido)}
        title={layoutExpandido ? 'Reduzir' : 'Expandir'}
        className="inline-flex items-center rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm hover:bg-slate-50"
      >
        {layoutExpandido ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
