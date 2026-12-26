import React, { Suspense } from "react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { resolveHttpPilotEntities } from "@/api/runtimeBackend";
import { useQuery } from "@tanstack/react-query";
import { FileText, Settings, Book, BarChart3, Upload, Sparkles } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { buildMultiempresaReadFilter } from "@/components/lib/contextoMultiempresaPolicy";
import ErrorBoundary from "@/components/lib/ErrorBoundary";
import ProtectedSection from "@/components/security/ProtectedSection";
import { useWindow } from "@/components/lib/useWindow";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import HeaderFiscalCompacto from "@/components/fiscal/fiscal-launchpad/HeaderFiscalCompacto";
import KPIsFiscal from "@/components/fiscal/fiscal-launchpad/KPIsFiscal";
import ModulosGridFiscal from "@/components/fiscal/fiscal-launchpad/ModulosGridFiscal";
import {
  FISCAL_NOTAS_LIST_LIMIT,
  deriveFiscalStatusCounts,
  resolveFiscalKpiDisplayState,
} from "@/components/fiscal/fiscal-launchpad/fiscalLaunchpadKpis";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleKPIs from "@/components/layout/ModuleKPIs";
import ModuleContent from "@/components/layout/ModuleContent";
import ModuleTabs from "@/components/layout/ModuleTabs";
import { Button } from "@/components/ui/button";

const ConfigFiscalAutomatica = React.lazy(() => import("../components/fiscal/ConfigFiscalAutomatica"));
const PlanoDeContasTree = React.lazy(() => import("../components/fiscal/PlanoDeContasTree"));
const RelatorioDRE = React.lazy(() => import("../components/fiscal/RelatorioDRE"));
const MotorFiscalInteligente = React.lazy(() => import("@/components/fiscal/MotorFiscalInteligente"));
const ExportacaoSPED = React.lazy(() => import("../components/fiscal/ExportacaoSPED"));
const ImportarXMLNFe = React.lazy(() => import('../components/fiscal/ImportarXMLNFe'));
const NotasFiscaisTab = React.lazy(() => import("../components/comercial/NotasFiscaisTab"));

export default function FiscalPage() {
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();
  const {
    filtrarPorContexto,
    empresaAtual,
    grupoAtual,
    estaNoGrupo,
    empresasDoGrupo,
  } = useContextoVisual();
  const { openWindow } = useWindow();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(empresaId || groupId || estaNoGrupo);
  const podeVerFiscal = hasPermission('Fiscal', null, 'ver') || hasPermission('Fiscal', null, 'visualizar');
  // HTTP: NotaFiscal fora do piloto → count local ≠ fonte oficial.
  const notaCountAuthoritative = !isHttpBackendMode
    || resolveHttpPilotEntities().includes('NotaFiscal');
  // Mesmo predicado da listagem (grupo_id/grupo_empresarial_id/empresa_faturamento_id).
  const notasCountFilter = buildMultiempresaReadFilter({
    groupId,
    empresaId,
    ctxField: 'empresa_faturamento_id',
    shared: false,
    rest: {},
    empresaIdsDoGrupo: (!empresaId && Array.isArray(empresasDoGrupo))
      ? empresasDoGrupo.map((empresa) => empresa.id)
      : [],
  });
  // Árvore canônica owner: Fiscal.nfe.*; aliases UI (NotaFiscal / Notas Fiscais) via usePermissions.
  const podeEmitirNFe =
    hasPermission('Fiscal', 'nfe', 'emitir') ||
    hasPermission('Fiscal', 'nfe', 'criar') ||
    hasPermission('Fiscal', 'NotaFiscal', 'emitir') ||
    hasPermission('Fiscal', 'NotaFiscal', 'criar') ||
    hasPermission('Fiscal', 'Notas Fiscais', 'emitir') ||
    hasPermission('Fiscal', 'Notas Fiscais', 'criar') ||
    hasPermission('Fiscal', null, 'emitir') ||
    hasPermission('Fiscal', null, 'criar');
  const empresaObrigatoriaParaNFe = Boolean(empresaAtual?.id);

  const auditFiscalAction = async (acao, detalhes = {}, tipo = 'acesso') => {
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuário',
        usuario_id: user?.id || null,
        acao,
        modulo: 'Fiscal',
        tipo_auditoria: tipo,
        entidade: 'Fiscal',
        descricao: `Fiscal: ${acao}`,
        detalhes,
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaAtual?.id || null,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[Fiscal] Falha ao auditar acao', error);
    }
  };

  const {
    data: notasFiscais,
    isError: isErrorNotas,
    isSuccess: isSuccessNotas,
    isFetching: isFetchingNotas,
    dataUpdatedAt: notasListUpdatedAt,
  } = useQuery({
    queryKey: ['notasFiscais', empresaId, groupId, estaNoGrupo],
    queryFn: async () => filtrarPorContexto(
      'NotaFiscal',
      {},
      '-created_date',
      FISCAL_NOTAS_LIST_LIMIT,
      'empresa_faturamento_id',
    ),
    staleTime: 30000,
    // Reabrir <30s: revalida a página; count sozinho não pode confirmar zeros no teto.
    refetchOnMount: 'always',
    retry: 2,
    enabled: Boolean(contextoValido && podeVerFiscal),
  });

  const {
    data: notasCount,
    isError: isErrorNotasCount,
    isSuccess: isSuccessNotasCount,
    isFetching: isFetchingNotasCount,
  } = useQuery({
    queryKey: ['notasFiscais-count', empresaId, groupId, estaNoGrupo, notasListUpdatedAt || 0],
    queryFn: async () => {
      const response = await base44.functions.invoke('countEntities', {
        entityName: 'NotaFiscal',
        filter: notasCountFilter,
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
    enabled: Boolean(contextoValido && podeVerFiscal && notaCountAuthoritative && isSuccessNotas),
  });

  // Sem default []: loading/erro ≠ zero.
  const notasFiltradasContexto = Array.isArray(notasFiscais) ? notasFiscais : [];

  const notasListStatus = isSuccessNotas
    ? (isFetchingNotas ? 'refreshing' : 'ok')
    : isFetchingNotas
      ? 'loading'
      : isErrorNotas
        ? 'error'
        : 'unknown';
  const notasCountStatus = isSuccessNotasCount
    ? (isFetchingNotasCount ? 'refreshing' : 'ok')
    : isFetchingNotasCount
      ? 'loading'
      : isErrorNotasCount
        ? 'error'
        : 'unknown';

  const statusCounts = deriveFiscalStatusCounts({
    notas: notasFiltradasContexto,
    totalCount: typeof notasCount === 'number' ? notasCount : null,
    listStatus: notasListStatus,
    countStatus: notaCountAuthoritative ? notasCountStatus : 'unknown',
    countAuthoritative: notaCountAuthoritative,
    listLimit: FISCAL_NOTAS_LIST_LIMIT,
  });

  const fiscalQueriesEnabled = Boolean(contextoValido && podeVerFiscal);
  const kpiDisplayState = resolveFiscalKpiDisplayState({
    listStatus: notasListStatus,
    countStatus: notaCountAuthoritative ? notasCountStatus : 'unknown',
    countAuthoritative: notaCountAuthoritative,
    amostraLimitada: Boolean(statusCounts.amostraLimitada),
    unavailable: Boolean(statusCounts.unavailable),
    coverageConfirmed: Boolean(statusCounts.coverageConfirmed),
    queriesEnabled: fiscalQueriesEnabled,
  });

  if (loadingPermissions) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const modules = [
    {
      title: 'Notas Fiscais',
      sectionKey: 'nfe',
      description: 'NF-e emitidas',
      icon: FileText,
      color: 'blue',
      component: NotasFiscaisTab,
      windowTitle: '📄 Notas Fiscais',
      width: 1500,
      height: 850,
      props: { notasFiscais: notasFiltradasContexto, windowMode: true },
    },
    {
      title: 'Motor Fiscal IA',
      sectionKey: 'nfe',
      description: 'Validação inteligente',
      icon: Sparkles,
      color: 'blue',
      component: MotorFiscalInteligente,
      windowTitle: '🤖 Motor Fiscal IA',
      width: 1400,
      height: 800,
      props: { windowMode: true }
    },
    {
      title: 'Configuração',
      sectionKey: 'tabelas_fiscais',
      description: 'Config fiscal automática',
      icon: Settings,
      color: 'blue',
      component: ConfigFiscalAutomatica,
      windowTitle: '⚙️ Configuração Fiscal',
      width: 1200,
      height: 700,
      props: { empresaId: empresaAtual?.id, windowMode: true }
    },
    {
      title: 'Plano de Contas',
      sectionKey: 'tabelas_fiscais',
      description: 'Estrutura contábil',
      icon: Book,
      color: 'blue',
      component: PlanoDeContasTree,
      windowTitle: '📚 Plano de Contas',
      width: 1200,
      height: 800,
      props: { empresaId: empresaAtual?.id, windowMode: true }
    },
    {
      title: 'DRE Gerencial',
      sectionKey: 'obrigacoes',
      description: 'Demonstração resultado',
      icon: BarChart3,
      color: 'blue',
      component: RelatorioDRE,
      windowTitle: '📊 DRE Gerencial',
      width: 1400,
      height: 800,
      props: { empresaId: empresaAtual?.id, windowMode: true }
    },
    {
      title: 'SPED Fiscal',
      sectionKey: 'sped',
      description: 'Exportação SPED',
      icon: FileText,
      color: 'blue',
      component: ExportacaoSPED,
      windowTitle: '📁 SPED Fiscal',
      width: 1200,
      height: 700,
      props: { empresaId: empresaAtual?.id, windowMode: true }
    },
    {
      title: 'Importar XML',
      sectionKey: 'nfe',
      description: 'Upload NF-e',
      icon: Upload,
      color: 'blue',
      component: ImportarXMLNFe,
      windowTitle: '📤 Importar XML NF-e',
      width: 1200,
      height: 700,
      props: { empresaId: empresaAtual?.id, windowMode: true }
    },
  ];

  const canViewFiscalModule = (module) => {
    const key = module.sectionKey || module.title;
    // Fail-closed por seção canônica (aliases UI→nfe/tabelas_fiscais/sped/obrigacoes no hook).
    return (
      hasPermission('Fiscal', key, 'ver') ||
      hasPermission('Fiscal', key, 'visualizar')
    );
  };

  const allowedModules = modules.filter(canViewFiscalModule);

   const handleModuleClick = (module) => {
    if (!contextoValido || !canViewFiscalModule(module)) {
      auditFiscalAction('acesso_bloqueado', { secao: module.title }, 'seguranca');
      return;
    }
    React.startTransition(() => {
      // Auditoria de abertura de seção
      auditFiscalAction('abrir_secao', { secao: module.title });
      /*
      base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuário',
        acao: 'Visualização',
        modulo: 'Fiscal',
        tipo_auditoria: 'acesso',
        entidade: 'Seção',
        descricao: `Abrir seção: ${module.title}`,
        data_hora: new Date().toISOString(),
      });
      */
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
          uniqueKey: `fiscal-${module.title.toLowerCase().replace(/\s/g, '-')}`
        }
      );
    });
  };

  return (
    <ProtectedSection module="Fiscal" action="visualizar">
    <ErrorBoundary>
      <div className="w-full h-full" data-permission="Fiscal.visualizar">
      <ModuleLayout title="Fiscal e Tributário" subtitle="NF-e, tributos e relatórios" actions={<div className="flex items-center gap-2"><Button size="sm" data-permission="Fiscal.nfe.emitir" data-action="Fiscal.emitir_nfe" disabled={!podeEmitirNFe || !empresaObrigatoriaParaNFe} onClick={() => {
        if (!empresaObrigatoriaParaNFe) {
          auditFiscalAction('emissao_nfe_bloqueada_sem_empresa', { motivo: 'NF-e exige empresa faturadora' }, 'seguranca');
          return;
        }
        if (!podeEmitirNFe) {
          auditFiscalAction('emissao_nfe_bloqueada_sem_permissao', {}, 'seguranca');
          return;
        }
        auditFiscalAction('iniciar_nova_nfe', { empresa_faturamento_id: empresaAtual?.id }, 'sensivel');
        base44.analytics.track({ eventName: 'fiscal_primary_action' });
        // Abre a listagem/canônico existente (sem stub paralelo).
        handleModuleClick(modules.find((m) => m.sectionKey === 'nfe' && m.title === 'Notas Fiscais') || modules[0]);
      }}>Nova NF-e</Button></div>}>
        <ModuleKPIs>
          <KPIsFiscal
            total={statusCounts.total}
            autorizadas={statusCounts.autorizadas}
            rascunho={statusCounts.rascunho}
            rejeitadas={statusCounts.rejeitadas}
            canceladas={statusCounts.canceladas}
            amostraLimitada={Boolean(statusCounts.amostraLimitada)}
            unavailable={Boolean(statusCounts.unavailable)}
            displayState={kpiDisplayState}
          />
        </ModuleKPIs>
        <ModuleContent>
          <ModuleTabs
            listagem={<ModulosGridFiscal modules={allowedModules} onModuleClick={handleModuleClick} />}
          />
        </ModuleContent>
      </ModuleLayout>
      </div>
    </ErrorBoundary>
    </ProtectedSection>
  );
}
