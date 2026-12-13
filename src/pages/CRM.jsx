import React, { Suspense, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { TrendingUp, Target, MessageSquare, Mail, Sparkles, AlertTriangle, BarChart3, Users } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import ErrorBoundary from "@/components/lib/ErrorBoundary";
import ProtectedSection from "@/components/security/ProtectedSection";
import { useWindow } from "@/components/lib/useWindow";
import usePermissions from "@/components/lib/usePermissions";
import HeaderCRMCompacto from "@/components/crm/crm-launchpad/HeaderCRMCompacto";
import KPIsCRM from "@/components/crm/crm-launchpad/KPIsCRM";
import ModulosGridCRM from "@/components/crm/crm-launchpad/ModulosGridCRM";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleKPIs from "@/components/layout/ModuleKPIs";
import ModuleContent from "@/components/layout/ModuleContent";
import ModuleTabs from "@/components/layout/ModuleTabs";
import { Button } from "@/components/ui/button";
import useCRMDerivedData from "@/components/crm/hooks/useCRMDerivedData";
import { useUser } from "@/components/lib/UserContext";
import { buildMultiempresaReadFilter } from "@/components/lib/contextoMultiempresaPolicy";

const FunilVisual = React.lazy(() => import("../components/crm/FunilVisual"));
const FunilComercialInteligente = React.lazy(() => import("@/components/crm/FunilComercialInteligente"));
const FunilVendasAvancado = React.lazy(() => import("@/components/crm/FunilVendasAvancado"));
const IALeadsPriorizacao = React.lazy(() => import("../components/crm/IALeadsPriorizacao"));
const IAChurnDetection = React.lazy(() => import("../components/crm/IAChurnDetection"));
const OportunidadesLista = React.lazy(() => import("@/components/crm/OportunidadesLista"));
const InteracoesLista = React.lazy(() => import("@/components/crm/InteracoesLista"));
const CampanhasLista = React.lazy(() => import("@/components/crm/CampanhasLista"));

export default function CRMPage() {
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();
  const {
    filtrarPorContexto,
    getFiltroContexto,
    empresaAtual,
    grupoAtual,
    estaNoGrupo,
    updateInContext,
    empresasDoGrupo,
  } = useContextoVisual();
  const bloqueadoSemEmpresa = !estaNoGrupo && !empresaAtual;
  const { openWindow } = useWindow();
  const { user } = useUser();
  const queryClient = useQueryClient();

  const invalidateOportunidadesCrm = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['oportunidades'] }),
      queryClient.invalidateQueries({ queryKey: ['oportunidades-count-crm'] }),
    ]);
  };

  const moverEtapaOportunidade = async (oportunidadeId, novaEtapa) => {
    try {
      await updateInContext('Oportunidade', oportunidadeId, { etapa: novaEtapa, etapa_funil: novaEtapa });
      await invalidateOportunidadesCrm();
    } catch (error) {
      toast.error(error?.message || 'Falha ao mover oportunidade no funil.');
      throw error;
    }
  };

  // Em Grupo, empresaAtual é nula — group_id vem de grupoAtual (não omitir).
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const userId = user?.id || null;
  const scopeKey = [userId, groupId, empresaAtual?.id, estaNoGrupo ? 'grupo' : 'empresa'];
  const escopoCrmPronto = Boolean(groupId) && !bloqueadoSemEmpresa;

  const {
    data: oportunidades,
    dataUpdatedAt: oportunidadesListUpdatedAt,
    isError: oportunidadesListError,
    isSuccess: oportunidadesListSuccess,
    isFetching: oportunidadesListFetching,
  } = useQuery({
    queryKey: ['oportunidades', ...scopeKey],
    queryFn: async () => filtrarPorContexto('Oportunidade', {}, '-created_date', 100),
    staleTime: 30000,
    refetchOnMount: 'always',
    retry: 2,
    enabled: escopoCrmPronto,
  });

  const {
    data: totalOportunidadesCount,
    isError: oportunidadesCountError,
    isSuccess: oportunidadesCountSuccess,
    isFetching: oportunidadesCountFetching,
  } = useQuery({
    queryKey: ['oportunidades-count-crm', ...scopeKey],
    queryFn: async () => {
      // Mesmo escopo multiempresa da listagem (filterInContext → getFiltroContexto(..., true) + buildMultiempresaReadFilter).
      const scope = getFiltroContexto('empresa_id', true) || {};
      const countGroupId = scope.group_id;
      const countEmpresaId = scope.empresa_id;
      if (!countGroupId && !countEmpresaId) {
        throw new Error('READ_COUNT_UNAVAILABLE');
      }
      const filter = buildMultiempresaReadFilter({
        groupId: countGroupId,
        empresaId: countEmpresaId,
        ctxField: 'empresa_id',
        shared: false,
        rest: {},
        empresaIdsDoGrupo: (!countEmpresaId && Array.isArray(empresasDoGrupo))
          ? empresasDoGrupo.map((empresa) => empresa.id).filter(Boolean)
          : [],
      });
      const response = await base44.functions.invoke('countEntities', {
        entityName: 'Oportunidade',
        filter,
      });
      const n = response?.data?.count;
      if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) {
        throw new Error('READ_COUNT_UNAVAILABLE');
      }
      return n;
    },
    // Mesmo staleTime da lista — evita lista a 30s com count stale a 60s (0% falso no teto).
    staleTime: 30000,
    refetchOnMount: 'always',
    retry: 1,
    enabled: escopoCrmPronto,
  });

  // Reabertura / troca de escopo: lista e contagem juntas (não só o count).
  useEffect(() => {
    if (!escopoCrmPronto) return;
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['oportunidades', ...scopeKey] }),
      queryClient.invalidateQueries({ queryKey: ['oportunidades-count-crm', ...scopeKey] }),
    ]);
  }, [escopoCrmPronto, userId, groupId, empresaAtual?.id, estaNoGrupo, queryClient]);

  // Toda atualização estável da lista revalida a contagem (refetch aos 30s / focus).
  useEffect(() => {
    if (!oportunidadesListSuccess || oportunidadesListFetching || !oportunidadesListUpdatedAt) return;
    void queryClient.invalidateQueries({ queryKey: ['oportunidades-count-crm', ...scopeKey] });
  }, [
    oportunidadesListUpdatedAt,
    oportunidadesListSuccess,
    oportunidadesListFetching,
    userId,
    groupId,
    empresaAtual?.id,
    estaNoGrupo,
    queryClient,
  ]);

  const { data: interacoes = [] } = useQuery({
    queryKey: ['interacoes', ...scopeKey],
    queryFn: async () => filtrarPorContexto('Interacao', {}, '-created_date', 100),
    staleTime: 30000,
    retry: 1,
    enabled: escopoCrmPronto,
  });

  const { data: campanhas = [] } = useQuery({
    queryKey: ['campanhas', ...scopeKey],
    queryFn: async () => filtrarPorContexto('Campanha', {}, '-created_date', 50, 'empresa_dona_id'),
    staleTime: 30000,
    retry: 1,
    enabled: escopoCrmPronto,
  });

  const { data: clientes = [] } = useQuery({
    queryKey: ['clientes', ...scopeKey],
    queryFn: async () => filtrarPorContexto('Cliente', {}, '-created_date', 100),
    staleTime: 30000,
    retry: 1,
    enabled: escopoCrmPronto,
  });

  const { data: totalClientes = 0 } = useQuery({
    queryKey: ['clientes-count-crm', ...scopeKey],
    queryFn: async () => {
      const response = await base44.functions.invoke('countEntities', {
        entityName: 'Cliente',
        filter: getFiltroContexto('empresa_id')
      });
      return response.data?.count ?? 0;
    },
    staleTime: 60000,
    retry: 1,
    enabled: escopoCrmPronto,
  });

  // Dados já vêm filtrados do servidor
  const oportunidadesFiltradas = Array.isArray(oportunidades) ? oportunidades : [];
  const interacoesFiltradas = interacoes;
  const campanhasFiltradas = campanhas;

  // loading = 1ª carga; refreshing = refetch com cache (preserva zeros, suspende conversão).
  const oportunidadesListStatus = oportunidadesListSuccess
    ? (oportunidadesListFetching ? 'refreshing' : 'ok')
    : oportunidadesListFetching
      ? 'loading'
      : oportunidadesListError
        ? 'error'
        : 'unknown';

  const oportunidadesCountStatus = oportunidadesCountSuccess && !oportunidadesCountFetching
    ? 'ok'
    : oportunidadesCountFetching
      ? 'loading'
      : oportunidadesCountError
        ? 'error'
        : 'unknown';

  const {
    totalOportunidades,
    oportunidadesAbertas,
    valorPipeline,
    valorPonderado,
    taxaConversao,
    amostraLimitada,
    kpisParciais,
  } = useCRMDerivedData({
    oportunidades: oportunidadesFiltradas,
    totalCount: oportunidadesCountSuccess && !oportunidadesCountFetching
      ? totalOportunidadesCount
      : null,
    countStatus: oportunidadesCountStatus,
    listStatus: oportunidadesListStatus,
  });

  if (loadingPermissions) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (bloqueadoSemEmpresa) {
    return (
      <ProtectedSection module="CRM" action="visualizar">
        <div className="w-full h-full flex items-center justify-center p-6">
          <div className="max-w-xl w-full bg-white border rounded-xl p-6 text-center">
            <p className="text-lg font-semibold">Selecione uma empresa para continuar</p>
            <p className="text-slate-500 mt-1">Use o seletor de empresa no topo para habilitar os dados do módulo.</p>
          </div>
        </div>
      </ProtectedSection>
    );
  }

  const modules = [
    {
      title: 'Funil Visual',
      description: 'Canônico · drag-drop (fonte Oportunidade)',
      icon: TrendingUp,
      color: 'blue',
      sectionKey: 'oportunidades',
      component: FunilVisual,
      windowTitle: 'Funil Visual',
      width: 1600,
      height: 900,
      props: {
        oportunidades: oportunidadesFiltradas,
        windowMode: true,
        onMoverEtapa: moverEtapaOportunidade,
      }
    },
    {
      title: 'Funil IA',
      description: 'Especializado IA · mesma fonte (não HTTP paralelo)',
      icon: Sparkles,
      color: 'blue',
      sectionKey: 'oportunidades',
      component: FunilComercialInteligente,
      windowTitle: 'Funil IA',
      width: 1500,
      height: 850,
      props: { windowMode: true }
    },
    {
      title: 'Funil Avançado',
      description: 'Scoring · mesma fonte Oportunidade',
      icon: Target,
      color: 'blue',
      sectionKey: 'oportunidades',
      component: FunilVendasAvancado,
      windowTitle: 'Funil Avançado',
      width: 1500,
      height: 850,
      props: { windowMode: true }
    },
    {
      title: 'Oportunidades',
      description: 'Lista canônica CRM',
      icon: Target,
      color: 'blue',
      sectionKey: 'oportunidades',
      component: OportunidadesLista,
      windowTitle: 'Oportunidades',
      width: 1500,
      height: 850,
      props: { oportunidades: oportunidadesFiltradas, windowMode: true }
    },
    {
      title: 'Interações',
      description: 'Histórico contatos',
      icon: MessageSquare,
      color: 'blue',
      component: InteracoesLista,
      windowTitle: '💬 Interações',
      width: 1400,
      height: 800,
      props: { interacoes: interacoesFiltradas, windowMode: true }
    },
    {
      title: 'Campanhas',
      description: 'Marketing ativo',
      icon: Mail,
      color: 'blue',
      component: CampanhasLista,
      windowTitle: '📧 Campanhas',
      width: 1400,
      height: 800,
      props: { campanhas: campanhasFiltradas, windowMode: true }
    },
    {
      title: 'IA Leads',
      description: 'Priorização automática',
      icon: Sparkles,
      color: 'blue',
      component: IALeadsPriorizacao,
      windowTitle: '🤖 IA Leads',
      width: 1400,
      height: 800,
      props: { oportunidades: oportunidadesFiltradas, windowMode: true }
    },
    {
      title: 'IA Churn',
      description: 'Detecção perda',
      icon: AlertTriangle,
      color: 'blue',
      component: IAChurnDetection,
      windowTitle: '⚠️ IA Churn',
      width: 1400,
      height: 800,
      props: { clientes, windowMode: true }
    },
  ];

  /** Fail-closed por seção (Funil×3 / Oportunidades → CRM.oportunidades). */
  const canViewCrmModule = (module) => {
    const key = module.sectionKey;
    if (key) {
      return hasPermission('CRM', key, 'ver') || hasPermission('CRM', key, 'visualizar');
    }
    return hasPermission('CRM', null, 'ver') || hasPermission('CRM', null, 'visualizar');
  };
  const allowedModules = modules.filter(canViewCrmModule);

  const handleModuleClick = (module) => {
    if (!canViewCrmModule(module)) {
      toast.error('Sem permissão para abrir este módulo do CRM.');
      try {
        base44.entities.AuditLog.create({
          usuario: user?.full_name || user?.email || 'Usuário',
          acao: 'Bloqueio',
          modulo: 'CRM',
          tipo_auditoria: 'seguranca',
          entidade: 'Seção',
          descricao: `Acesso bloqueado: ${module.title}`,
          data_hora: new Date().toISOString(),
        });
      } catch { /* auditoria best-effort */ }
      return;
    }
    React.startTransition(() => {
      // Auditoria de abertura de seção
      base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuário',
        acao: 'Visualização',
        modulo: 'CRM',
        tipo_auditoria: 'acesso',
        entidade: 'Seção',
        descricao: `Abrir seção: ${module.title}`,
        data_hora: new Date().toISOString(),
      });
      openWindow(
        module.component,
        { 
          ...(module.props || {}),
          windowMode: true 
        },
        {
          title: module.windowTitle,
          width: module.width,
          height: module.height,
          uniqueKey: `crm-${module.title.toLowerCase().replace(/\s/g, '-')}`
        }
      );
    });
  };

  return (
    <ProtectedSection module="CRM" action="visualizar">
    <ErrorBoundary>
      <ModuleLayout title="CRM - Relacionamento" subtitle="Relacionamento, funil e campanhas" actions={<div className="flex items-center gap-2"><Button size="sm" onClick={() => openWindow(OportunidadesLista, { oportunidades: oportunidadesFiltradas, windowMode: true }, { title: '📊 Oportunidades', width: 1500, height: 850, uniqueKey: 'crm-oportunidades-nova' })}>Novo</Button></div>}>
        <ModuleKPIs>
          <KPIsCRM
            oportunidadesAbertas={oportunidadesAbertas}
            totalOportunidades={totalOportunidades}
            valorPipeline={valorPipeline}
            valorPonderado={valorPonderado}
            taxaConversao={taxaConversao}
            amostraLimitada={amostraLimitada}
            kpisParciais={kpisParciais}
          />
        </ModuleKPIs>
        <ModuleContent>
          <ModuleTabs
            listagem={<ModulosGridCRM modules={allowedModules} onModuleClick={handleModuleClick} />}
          />
        </ModuleContent>
      </ModuleLayout>
    </ErrorBoundary>
    </ProtectedSection>
  );
}