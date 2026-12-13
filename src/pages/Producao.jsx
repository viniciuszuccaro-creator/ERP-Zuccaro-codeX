import React, { Suspense } from "react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { resolveHttpPilotEntities } from "@/api/runtimeBackend";
import { useQuery } from "@tanstack/react-query";
import { Factory, LayoutGrid, Clock, CheckCircle, AlertTriangle, Settings, BarChart3, Activity, Zap, FileText, Sparkles } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { buildMultiempresaReadFilter } from "@/components/lib/contextoMultiempresaPolicy";
import {
  PRODUCAO_OPS_LIST_LIMIT,
  deriveProducaoStatusCounts,
  resolveProducaoKpiDisplayState,
} from "@/components/producao/producao-launchpad/producaoLaunchpadKpis";
import ErrorBoundary from "@/components/lib/ErrorBoundary";
import ProtectedSection from "@/components/security/ProtectedSection";
import { useWindow } from "@/components/lib/useWindow";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import HeaderProducaoCompacto from "@/components/producao/producao-launchpad/HeaderProducaoCompacto";
import KPIsProducao from "@/components/producao/producao-launchpad/KPIsProducao";
import ModulosGridProducao from "@/components/producao/producao-launchpad/ModulosGridProducao";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleKPIs from "@/components/layout/ModuleKPIs";
import ModuleContent from "@/components/layout/ModuleContent";
import ModuleTabs from "@/components/layout/ModuleTabs";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

const KanbanProducaoInteligente = React.lazy(() => import("@/components/producao/KanbanProducaoInteligente"));
const ApontamentoProducao = React.lazy(() => import("@/components/producao/ApontamentoProducao"));
const FormularioOrdemProducao = React.lazy(() => import("@/components/producao/FormularioOrdemProducao"));
const ControleRefugo = React.lazy(() => import("@/components/producao/ControleRefugo"));
const RelatoriosProducao = React.lazy(() => import("@/components/producao/RelatoriosProducao"));
const ConfiguracaoProducao = React.lazy(() => import("../components/producao/ConfiguracaoProducao"));
const DashboardRefugoIA = React.lazy(() => import("../components/producao/DashboardRefugoIA"));
const DashboardProducaoRealtime = React.lazy(() => import("../components/producao/DashboardProducaoRealtime"));
const IADiagnosticoEquipamentos = React.lazy(() => import("../components/producao/IADiagnosticoEquipamentos"));
const DocumentosProducao = React.lazy(() => import("../components/producao/DocumentosProducao"));

export default function Producao() {
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();
  const {
    filtrarPorContexto,
    empresaAtual,
    grupoAtual,
    empresasDoGrupo,
    isLoading: loadingContexto,
  } = useContextoVisual();
  const { openWindow } = useWindow();
  const { user } = useUser();
  const { toast } = useToast();
  // Canonical group id: group_id e grupo_id (mesmo predicado de filtrarPorContexto).
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const isGroupScope = Boolean(groupId) && !empresaId;
  const empresaIdsDoGrupo = (!empresaId && Array.isArray(empresasDoGrupo))
    ? empresasDoGrupo.map((empresa) => empresa?.id).filter(Boolean)
    : [];
  const empresasScopeKey = empresaIdsDoGrupo.slice().sort().join('|');
  // Escopo grupo: não disparar lista/count com empresasDoGrupo ainda vazio (loading).
  const groupEmpresasReady = !isGroupScope || !loadingContexto;
  const contextoValido = Boolean(groupId || empresaId);
  // Empresa A→B no mesmo grupo: chave distinta (não reusar cache de OPs da outra empresa).
  const contextKey = empresaId
    ? `empresa:${empresaId}|grupo:${groupId || 'sem-grupo'}`
    : `grupo:${groupId || 'sem-grupo'}`;
  const canSeeProducao = hasPermission('Produção', null, 'visualizar') || hasPermission('Produção', null, 'ver') || hasPermission('Producao', null, 'visualizar') || hasPermission('Producao', null, 'ver');
  const canCreateOP = hasPermission('Produção', 'Ordens Produção', 'criar') || hasPermission('Produção', 'OrdemProducao', 'criar') || hasPermission('Producao', 'Ordens Produção', 'criar') || hasPermission('Producao', 'OrdemProducao', 'criar');

  const queriesAllowed = canSeeProducao && contextoValido;
  const producaoQueriesEnabled = queriesAllowed && groupEmpresasReady;
  // HTTP: OrdemProducao fora do piloto → store local ≠ fonte oficial (não afirmar zeros).
  const opCountAuthoritative = !isHttpBackendMode
    || resolveHttpPilotEntities().includes('OrdemProducao');
  const opsCountFilter = buildMultiempresaReadFilter({
    groupId,
    empresaId,
    ctxField: 'empresa_id',
    shared: false,
    rest: {},
    empresaIdsDoGrupo,
  });

  const {
    data: ordensProducao,
    isError: isErrorOrdens,
    isSuccess: ordensListSuccess,
    isFetching: ordensListFetching,
    dataUpdatedAt: ordensListUpdatedAt,
  } = useQuery({
    queryKey: ['ordens-producao', contextKey, empresasScopeKey],
    queryFn: () => filtrarPorContexto('OrdemProducao', {}, '-created_date', PRODUCAO_OPS_LIST_LIMIT),
    staleTime: 30000,
    refetchOnMount: 'always',
    retry: 2,
    enabled: producaoQueriesEnabled,
  });

  const {
    data: ordensCount,
    isError: isErrorOrdensCount,
    isSuccess: ordensCountSuccess,
    isFetching: ordensCountFetching,
  } = useQuery({
    queryKey: ['ordens-producao-count', contextKey, empresasScopeKey, ordensListUpdatedAt || 0],
    queryFn: async () => {
      const response = await base44.functions.invoke('countEntities', {
        entityName: 'OrdemProducao',
        filter: opsCountFilter,
      });
      const n = response.data?.count;
      if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) {
        throw new Error('READ_COUNT_UNAVAILABLE');
      }
      return n;
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: 1,
    enabled: producaoQueriesEnabled && ordensListSuccess,
  });

  const ordensFiltradas = Array.isArray(ordensProducao) ? ordensProducao : [];

  const ordensListStatus = ordensListSuccess
    ? (ordensListFetching ? 'refreshing' : 'ok')
    : ordensListFetching
      ? 'loading'
      : isErrorOrdens
        ? 'error'
        : 'unknown';
  const ordensCountStatus = ordensCountSuccess
    ? (ordensCountFetching ? 'refreshing' : 'ok')
    : ordensCountFetching
      ? 'loading'
      : isErrorOrdensCount
        ? 'error'
        : 'unknown';

  const statusCounts = deriveProducaoStatusCounts({
    ordens: ordensFiltradas,
    totalCount: typeof ordensCount === 'number' ? ordensCount : null,
    listStatus: ordensListStatus,
    countStatus: ordensCountStatus,
    countAuthoritative: opCountAuthoritative,
    listLimit: PRODUCAO_OPS_LIST_LIMIT,
  });

  // Grupo ainda carregando empresas: … (loading), não — (unavailable por queriesEnabled=false).
  const kpiDisplayState = resolveProducaoKpiDisplayState({
    listStatus: (queriesAllowed && !groupEmpresasReady) ? 'loading' : ordensListStatus,
    countStatus: (queriesAllowed && !groupEmpresasReady) ? 'loading' : ordensCountStatus,
    countAuthoritative: opCountAuthoritative,
    amostraLimitada: Boolean(statusCounts.amostraLimitada),
    unavailable: Boolean(statusCounts.unavailable),
    coverageConfirmed: Boolean(statusCounts.coverageConfirmed),
    queriesEnabled: queriesAllowed,
  });

  if (loadingPermissions) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  const modules = [
    {
      title: 'Kanban',
      description: 'Visão drag-drop',
      icon: LayoutGrid,
      color: 'blue',
      component: KanbanProducaoInteligente,
      windowTitle: '📋 Kanban Produção',
      width: 1600,
      height: 900,
      props: { windowMode: true },
      sectionKey: 'Kanban',
      permission: 'Producao.Kanban.visualizar',
      action: 'abrir-kanban-producao'
    },
    {
      title: 'Ordens Produção',
      description: 'Listagem OPs',
      icon: Factory,
      color: 'blue',
      component: KanbanProducaoInteligente,
      windowTitle: '🏭 Ordens de Produção',
      width: 1500,
      height: 850,
      props: { windowMode: true },
      sectionKey: 'Ordens Produção',
      permission: 'Producao.Ordens Produção.visualizar',
      action: 'abrir-ordens-producao'
    },
    {
      title: 'Apontamentos',
      description: 'Registro produção',
      icon: Clock,
      color: 'blue',
      component: ApontamentoProducao,
      windowTitle: '⏱️ Apontamentos',
      width: 1300,
      height: 800,
      props: { windowMode: true },
      sectionKey: 'Apontamentos',
      permission: 'Producao.Apontamentos.visualizar',
      action: 'abrir-apontamentos-producao'
    },
    {
      title: 'Controle Refugo',
      description: 'Perdas e análise',
      icon: AlertTriangle,
      color: 'blue',
      component: ControleRefugo,
      windowTitle: '⚠️ Controle de Refugo',
      width: 1400,
      height: 800,
      props: { ops: ordensFiltradas, windowMode: true },
      sectionKey: 'Controle Refugo',
      permission: 'Producao.Controle Refugo.visualizar',
      action: 'abrir-controle-refugo'
    },
    {
      title: 'Dashboard IA',
      description: 'Análise refugo',
      icon: Sparkles,
      color: 'blue',
      component: DashboardRefugoIA,
      windowTitle: '🤖 Dashboard Refugo IA',
      width: 1400,
      height: 800,
      props: { empresaId: empresaAtual?.id, windowMode: true },
      sectionKey: 'Dashboard IA',
      permission: 'Producao.Dashboard IA.visualizar',
      action: 'abrir-dashboard-ia-producao'
    },
    {
      title: 'Dashboard Realtime',
      description: 'Métricas ao vivo',
      icon: Activity,
      color: 'blue',
      component: DashboardProducaoRealtime,
      windowTitle: '📊 Dashboard Realtime',
      width: 1500,
      height: 850,
      props: { empresaId: empresaAtual?.id, windowMode: true },
      sectionKey: 'Dashboard Realtime',
      permission: 'Producao.Dashboard Realtime.visualizar',
      action: 'abrir-dashboard-realtime-producao'
    },
    {
      title: 'IoT Equipamentos',
      description: 'Diagnóstico IA',
      icon: Zap,
      color: 'blue',
      component: IADiagnosticoEquipamentos,
      windowTitle: '⚡ IoT & Equipamentos',
      width: 1400,
      height: 800,
      props: { windowMode: true },
      sectionKey: 'IoT Equipamentos',
      permission: 'Producao.IoT Equipamentos.visualizar',
      action: 'abrir-iot-equipamentos'
    },
    {
      title: 'Documentos',
      description: 'Etiquetas e docs',
      icon: FileText,
      color: 'blue',
      component: DocumentosProducao,
      windowTitle: '📄 Documentos Produção',
      width: 1200,
      height: 700,
      props: { windowMode: true },
      sectionKey: 'Documentos',
      permission: 'Producao.Documentos.visualizar',
      action: 'abrir-documentos-producao'
    },
    {
      title: 'Relatórios',
      description: 'Análises produção',
      icon: BarChart3,
      color: 'blue',
      component: RelatoriosProducao,
      windowTitle: '📈 Relatórios Produção',
      width: 1400,
      height: 800,
      props: { ops: ordensFiltradas, windowMode: true },
      sectionKey: 'Relatórios',
      permission: 'Producao.Relatórios.visualizar',
      action: 'abrir-relatorios-producao'
    },
    {
      title: 'Configurações',
      description: 'Setup produção',
      icon: Settings,
      color: 'blue',
      component: ConfiguracaoProducao,
      windowTitle: '⚙️ Configurações',
      width: 1200,
      height: 700,
      props: { windowMode: true },
      sectionKey: 'Configurações',
      permission: 'Producao.Configurações.visualizar',
      action: 'abrir-configuracoes-producao'
    },
  ];

  const canViewModule = (module) => {
    const section = module.sectionKey || module.title;
    return hasPermission('Produção', section, 'visualizar') ||
      hasPermission('Produção', section, 'ver') ||
      hasPermission('Produção', null, 'visualizar') ||
      hasPermission('Produção', null, 'ver') ||
      hasPermission('Producao', section, 'visualizar') ||
      hasPermission('Producao', section, 'ver') ||
      hasPermission('Producao', null, 'visualizar') ||
      hasPermission('Producao', null, 'ver');
  };

  const allowedModules = modules.filter(canViewModule);
  const auditProducaoAction = async (acao, detalhes = {}, tipoAuditoria = 'acesso', sucesso = true) => {
    try {
      await base44.entities.AuditLog.create({
        usuario_id: user?.id,
        usuario: user?.full_name || user?.email || 'Usuário',
        acao,
        modulo: 'Produção',
        tipo_auditoria: tipoAuditoria,
        entidade: detalhes.entidade || 'Seção',
        registro_id: detalhes.registro_id || null,
        descricao: detalhes.descricao || acao,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        sucesso,
        detalhes: {
          contexto: empresaId ? 'empresa' : 'grupo',
          empresaId,
          groupId,
          ...detalhes,
        },
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('Falha ao auditar ação de Produção:', error);
    }
  };
  const handleNovaOP = () => {
    if (!contextoValido || !empresaId) {
      auditProducaoAction('nova_op_bloqueada', {
        entidade: 'OrdemProducao',
        motivo: 'empresa_obrigatoria',
        descricao: 'Tentativa de criar OP sem empresa operacional selecionada.',
      }, 'seguranca', false);
      toast({
        title: 'Empresa obrigatória',
        description: 'Selecione uma empresa operacional antes de criar OP.',
        variant: 'destructive',
      });
      return;
    }
    if (!canCreateOP) {
      auditProducaoAction('nova_op_bloqueada', {
        entidade: 'OrdemProducao',
        motivo: 'permissao_negada',
        descricao: 'Tentativa de criar ordem de produção sem permissão.',
      }, 'seguranca', false);
      toast({
        title: 'Acesso negado',
        description: 'Seu perfil não pode criar ordem de produção.',
        variant: 'destructive',
      });
      return;
    }
    auditProducaoAction('nova_op', {
      entidade: 'OrdemProducao',
      descricao: 'Abertura do formulário de nova ordem de produção.',
    }, 'acesso', true);
    openWindow(FormularioOrdemProducao, { windowMode: true, empresaId, groupId }, {
      title: 'Nova Ordem de Produção',
      width: 1400,
      height: 900,
    });
  };
  const handleModuleClick = (module) => {
    if (!contextoValido) {
      auditProducaoAction('abrir_secao_bloqueado', {
        entidade: 'Seção',
        secao: module.title,
        motivo: 'contexto_obrigatorio',
        descricao: `Tentativa de abrir seção de Produção sem contexto: ${module.title}`,
      }, 'seguranca', false);
      toast({
        title: 'Contexto obrigatório',
        description: 'Selecione o Grupo CPA ou uma empresa antes de abrir Produção.',
        variant: 'destructive',
      });
      return;
    }

    if (!canViewModule(module)) {
      auditProducaoAction('abrir_secao_bloqueado', {
        entidade: 'Seção',
        secao: module.title,
        motivo: 'permissao_negada',
        descricao: `Tentativa de abrir seção de Produção sem permissão: ${module.title}`,
      }, 'seguranca', false);
      toast({
        title: 'Acesso negado',
        description: 'Seu perfil não possui permissão para esta seção de Produção.',
        variant: 'destructive',
      });
      return;
    }

    React.startTransition(() => {
      auditProducaoAction('abrir_secao', {
        entidade: 'Seção',
        secao: module.title,
        sectionKey: module.sectionKey || module.title,
        descricao: `Abrir seção: ${module.title}`,
      }, 'acesso', true);
      openWindow(
        module.component,
        {
          ...(module.props || {}),
          empresaId,
          groupId,
          windowMode: true
        },
        {
          title: module.windowTitle,
          width: module.width,
          height: module.height,
          uniqueKey: `producao-${module.title.toLowerCase().replace(/\s/g, '-')}`
        }
      );
    });
  };
  return (
    <ProtectedSection module="Produção" action="visualizar">
    <ErrorBoundary>
      <div className="w-full h-full" data-permission="Producao.visualizar" data-context-required="true">
      <ModuleLayout
        title="Produção"
        subtitle="Chão de fábrica, OPs e desempenho"
        actions={<div className="flex items-center gap-2"><Button size="sm" onClick={handleNovaOP} disabled={!contextoValido || !empresaId || !canCreateOP} data-permission="Producao.OrdensProducao.criar" data-action="Producao.criar_ordem_producao" data-context-required="true">Nova OP</Button></div>}
      >
        <ModuleKPIs>
          <KPIsProducao
            totalOPs={statusCounts.total}
            opsLiberadas={statusCounts.liberadas}
            opsEmProducao={statusCounts.emProducao}
            opsFinalizadas={statusCounts.finalizadas}
            amostraLimitada={Boolean(statusCounts.amostraLimitada)}
            totalIsSample={Boolean(statusCounts.totalIsSample)}
            unavailable={Boolean(statusCounts.unavailable)}
            displayState={kpiDisplayState}
          />
        </ModuleKPIs>
        <ModuleContent>
          <ModuleTabs
            listagem={<ModulosGridProducao modules={allowedModules} onModuleClick={handleModuleClick} />}
          />
        </ModuleContent>
      </ModuleLayout>
      </div>
    </ErrorBoundary>
    </ProtectedSection>
  );
}
