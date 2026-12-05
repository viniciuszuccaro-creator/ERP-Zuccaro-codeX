import React, { Suspense, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useWindow } from "@/components/lib/useWindow";
import { useUser } from "@/components/lib/UserContext";
import ErrorBoundary from "@/components/lib/ErrorBoundary";
import ProtectedSection from "@/components/security/ProtectedSection";
import HeaderFinanceiroCompacto from "@/components/financeiro/HeaderFinanceiroCompacto";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleKPIs from "@/components/layout/ModuleKPIs";
import ModuleContent from "@/components/layout/ModuleContent";
import ModuleTabs from "@/components/layout/ModuleTabs";
import KPIsFinanceiroLaunchpad from "@/components/financeiro/KPIsFinanceiroLaunchpad";
import MetricasSecundariasLaunchpad from "@/components/financeiro/MetricasSecundariasLaunchpad";

import ModulosGridFinanceiro from "@/components/financeiro/ModulosGridFinanceiro";
import {
  canViewFinanceLaunchpadModule,
  buildFinanceiroQueryScopeKey,
  cancelFinanceiroQueriesOnScopeSwitch,
  parseFinanceiroComercialDeepLink,
  resolveFinanceiroDeepLinkModuleTitle,
  buildFinanceiroDeepLinkSearchTerm,
  evaluateFinanceiroDeepLinkGate,
} from "@/components/financeiro/financeiroLaunchpadAccess";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import useFinanceiroDerivedData from "@/components/financeiro/hooks/useFinanceiroDerivedData";
import { Alert, AlertDescription } from "@/components/ui/alert";

const CaixaCentralLiquidacao = React.lazy(() => import("../components/financeiro/CaixaCentralLiquidacao"));
const ContasReceberTab = React.lazy(() => import("../components/financeiro/ContasReceberTab"));
const ContasPagarTab = React.lazy(() => import("../components/financeiro/ContasPagarTab"));
const ConciliacaoBancaria = React.lazy(() => import("../components/financeiro/ConciliacaoBancaria"));
/** Canônico: CentralAprovacoesManager (Comercial). Card Financeiro redireciona — sem shell paralelo. */
const AprovacaoDescontosManager = React.lazy(() => import("../components/comercial/CentralAprovacoesManager"));
const CaixaPDVCompleto = React.lazy(() => import("../components/financeiro/CaixaPDVCompleto"));
const GestaoRemessaRetorno = React.lazy(() => import("../components/financeiro/GestaoRemessaRetorno"));
const VendasMulticanal = React.lazy(() => import("../components/financeiro/VendasMulticanal"));
const RateioMultiempresa = React.lazy(() => import("../components/financeiro/RateioMultiempresa"));
const AlertasFinanceirosEmpresa = React.lazy(() => import("../components/financeiro/AlertasFinanceirosEmpresa"));
const IADetectorAnomalias = React.lazy(() => import("../components/financeiro/IADetectorAnomalias"));
const ReguaCobrancaIA = React.lazy(() => import("../components/financeiro/ReguaCobrancaIA"));
const RelatorioFinanceiro = React.lazy(() => import("../components/financeiro/RelatorioFinanceiro"));
const DashboardFormasPagamento = React.lazy(() => import("../components/financeiro/DashboardFormasPagamento"));
const LogisticaFinanceiroPanel = React.lazy(() => import("../components/expedicao/financeiro/LogisticaFinanceiroPanel"));

export default function Financeiro() {
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();
  const canSeeFinanceiro = hasPermission('Financeiro', null, 'ver') || hasPermission('Financeiro', null, 'visualizar');
  const { openWindow } = useWindow();
  const { user } = useUser();
  const queryClient = useQueryClient();

  const {
    contexto,
    estaNoGrupo,
    grupoAtual,
    empresaAtual,
    empresasDoGrupo,
    filtrarPorContexto,
    adicionarColunasContexto,
    getFiltroContexto
  } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || empresasDoGrupo?.[0]?.group_id || null;
  const contextKey = buildFinanceiroQueryScopeKey({
    groupId,
    empresaId: empresaAtual?.id || null,
  });
  const contextoValido = contextKey !== 'sem-contexto';
  const previousScopeRef = useRef(contextKey);
  const deepLinkConsumedRef = useRef(null);
  const [deepLinkNotice, setDeepLinkNotice] = useState(null);
  useEffect(() => {
    if (previousScopeRef.current === contextKey) return;
    const previousScopeKey = previousScopeRef.current;
    previousScopeRef.current = contextKey;
    cancelFinanceiroQueriesOnScopeSwitch(queryClient, previousScopeKey);
    deepLinkConsumedRef.current = null;
    setDeepLinkNotice(null);
  }, [contextKey, queryClient]);

  const { data: contasReceber = [] } = useQuery({
    queryKey: ['contasReceber', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('ContaReceber', {}, 'data_vencimento', 100);
      } catch (err) {
        console.error('Erro ao buscar contas a receber:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 2,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: totalContasReceber = 0 } = useQuery({
    queryKey: ['contas-receber-count', contextKey],
    queryFn: async () => {
      try {
        const response = await base44.functions.invoke('countEntities', {
          entityName: 'ContaReceber',
          filter: getFiltroContexto('empresa_id', true)
        });
        return response.data?.count || contasReceber.length;
      } catch {
        return contasReceber.length;
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: contasPagar = [] } = useQuery({
    queryKey: ['contasPagar', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('ContaPagar', {}, 'data_vencimento', 100);
      } catch (err) {
        console.error('Erro ao buscar contas a pagar:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 2,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: totalContasPagar = 0 } = useQuery({
    queryKey: ['contas-pagar-count', contextKey],
    queryFn: async () => {
      try {
        const response = await base44.functions.invoke('countEntities', {
          entityName: 'ContaPagar',
          filter: getFiltroContexto('empresa_id', true)
        });
        return response.data?.count || contasPagar.length;
      } catch {
        return contasPagar.length;
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: rateios = [] } = useQuery({
    queryKey: ['rateios', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('RateioFinanceiro', {}, '-created_date', 50);
      } catch (err) {
        console.error('Erro ao buscar rateios:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: extratosBancarios = [] } = useQuery({
    queryKey: ['extratos', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('ExtratoBancario', {}, '-data_movimento', 100);
      } catch (err) {
        console.error('Erro ao buscar extratos:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: configsGateway = [] } = useQuery({
    queryKey: ['configs-gateway', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('ConfiguracaoGatewayPagamento', {}, '-created_date', 9999);
      } catch (err) {
        console.error('Erro ao buscar configs gateway:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: ordensLiquidacao = [] } = useQuery({
    queryKey: ['caixa-ordens-liquidacao', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('CaixaOrdemLiquidacao', {}, '-created_date', 50);
      } catch (err) {
        console.error('Erro ao buscar ordens de liquidação:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  const { data: pedidosPendentesAprovacao = [] } = useQuery({
    queryKey: ['pedidos-pendentes-aprovacao', contextKey],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('Pedido', { status_aprovacao: 'pendente' }, '-created_date', 50);
      } catch (err) {
        console.error('Erro ao buscar pedidos pendentes:', err);
        return [];
      }
    },
    staleTime: 120000,
    retry: 1,
    enabled: canSeeFinanceiro && contextoValido
  });

  // Dados já vêm filtrados do servidor
  const contasReceberFiltradas = contasReceber;
  const contasPagarFiltradas = contasPagar;

  const contasReceberComContexto = adicionarColunasContexto(contasReceberFiltradas);
  const contasPagarComContexto = adicionarColunasContexto(contasPagarFiltradas);

  const {
    receberPendente,
    pagarPendente,
    saldo,
    contasReceberVencidas,
    contasPagarVencidas,
    titulosComBoleto,
    titulosComPix,
    empresasComGateway,
    extratosNaoConciliados,
    valorNaoConciliado,
    ordensLiquidacaoPendentes,
    totalPendentesAprovacao,
  } = useFinanceiroDerivedData({
    contasReceber: contasReceberFiltradas,
    contasPagar: contasPagarFiltradas,
    extratosBancarios,
    configsGateway,
    ordensLiquidacao,
    pedidosPendentesAprovacao,
  });

  useEffect(() => {
    if (loadingPermissions || !canSeeFinanceiro) return;
    if (typeof window === 'undefined') return;
    const link = parseFinanceiroComercialDeepLink(window.location.search);
    if (!link) return;
    const consumeKey = [
      contextKey,
      link.pedidoId || '',
      link.contaReceberId || '',
      link.aba || '',
      link.empresaId || '',
      link.groupId || '',
    ].join('|');
    if (deepLinkConsumedRef.current === consumeKey) return;

    const moduleTitle = resolveFinanceiroDeepLinkModuleTitle(link.aba);
    const probeModule = {
      title: moduleTitle,
      sectionKey: moduleTitle === 'Contas a Pagar' ? 'contas_pagar' : 'contas_receber',
    };
    const canOpenModule = canViewFinanceLaunchpadModule(hasPermission, probeModule);
    const gate = evaluateFinanceiroDeepLinkGate({
      link,
      contextoValido,
      activeGroupId: groupId,
      activeEmpresaId: empresaAtual?.id || null,
      activeScopeType: estaNoGrupo ? 'grupo' : 'empresa',
      canOpenModule,
    });
    deepLinkConsumedRef.current = consumeKey;
    if (!gate.ok) {
      setDeepLinkNotice(gate.message ? { kind: gate.kind, message: gate.message } : null);
      return;
    }

    setDeepLinkNotice({ kind: 'foco', message: gate.message });
    const initialSearchTerm = buildFinanceiroDeepLinkSearchTerm(link);
    const contasComContexto = adicionarColunasContexto(contasReceberFiltradas);
    React.startTransition(() => {
      base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuário',
        acao: 'Visualização',
        modulo: 'Financeiro',
        tipo_auditoria: 'acesso',
        entidade: 'DeepLink',
        descricao: `Abrir ${moduleTitle} via Comercial 360`,
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaAtual?.id || null,
        dados_novos: {
          pedido_id: link.pedidoId,
          conta_receber_id: link.contaReceberId,
          parcela: link.parcela,
          numero: link.numero,
        },
        data_hora: new Date().toISOString(),
      }).catch(() => {});
      openWindow(
        ContasReceberTab,
        {
          contas: contasComContexto,
          empresaAtual,
          windowMode: true,
          initialSearchTerm,
          deepLinkFocus: link,
        },
        {
          title: '📈 Contas a Receber',
          width: 1500,
          height: 850,
          uniqueKey: `financeiro-contas-a-receber-${contextKey}-deeplink`,
        },
      );
    });
  }, [
    loadingPermissions,
    canSeeFinanceiro,
    contextoValido,
    contextKey,
    groupId,
    empresaAtual,
    estaNoGrupo,
    hasPermission,
    contasReceberFiltradas,
    adicionarColunasContexto,
    openWindow,
    user,
  ]);

  const modules = [
    {
      title: 'Caixa Central',
      sectionKey: 'caixa',
      description: 'Hub unificado de liquidações',
      icon: Wallet,
      color: 'green',
      component: CaixaCentralLiquidacao,
      windowTitle: '💰 Caixa Central V22.0',
      width: 1600,
      height: 900,
      badge: ordensLiquidacaoPendentes > 0 ? `${ordensLiquidacaoPendentes} pendentes` : null,
    },

    {
      title: 'Formas de Pagamento',
      sectionKey: 'caixa',
      description: 'Gestão centralizada de meios',
      icon: Wallet,
      color: 'indigo',
      component: DashboardFormasPagamento,
      windowTitle: '🏦 Formas de Pagamento',
      width: 1500,
      height: 850,
    },
    {
      title: 'Caixa PDV Completo',
      sectionKey: 'caixa',
      description: 'Vendas e liquidações multi-operador',
      icon: Wallet,
      color: 'emerald',
      component: CaixaPDVCompleto,
      windowTitle: '💵 Caixa PDV Completo',
      width: 1500,
      height: 850,
    },

    {
      title: 'Vendas Multicanal',
      sectionKey: 'caixa',
      description: 'E-commerce e marketplaces',
      icon: Wallet,
      color: 'blue',
      component: VendasMulticanal,
      windowTitle: '🌐 Vendas Multicanal',
      width: 1400,
      height: 800,
    },
    {
      title: 'Remessa/Retorno CNAB',
      sectionKey: 'caixa',
      description: 'Arquivos bancários automatizados',
      icon: Wallet,
      color: 'purple',
      component: GestaoRemessaRetorno,
      windowTitle: '🏦 Gestão CNAB',
      width: 1400,
      height: 800,
    },
    {
      title: 'Contas a Receber',
      sectionKey: 'contas_receber',
      description: 'Títulos e cobranças completas',
      icon: Wallet,
      color: 'green',
      component: ContasReceberTab,
      windowTitle: '📈 Contas a Receber',
      width: 1500,
      height: 850,
      props: { contas: contasReceberComContexto }
    },
    {
      title: 'Contas a Pagar',
      sectionKey: 'contas_pagar',
      description: 'Fornecedores e obrigações',
      icon: Wallet,
      color: 'red',
      component: ContasPagarTab,
      windowTitle: '📉 Contas a Pagar',
      width: 1500,
      height: 850,
      props: { contas: contasPagarComContexto }
    },
    {
      title: 'Aprovações Descontos',
      sectionKey: 'contas_pagar',
      description: 'Hierarquia de aprovações',
      icon: Wallet,
      color: 'orange',
      component: AprovacaoDescontosManager,
      windowTitle: '⚠️ Aprovações de Descontos',
      width: 1400,
      height: 800,
      badge: totalPendentesAprovacao > 0 ? `${totalPendentesAprovacao} pendentes` : null,
    },
    {
      title: 'Conciliação Bancária',
      sectionKey: 'conciliacao',
      description: 'Matching automático de extratos',
      icon: Wallet,
      color: 'cyan',
      component: ConciliacaoBancaria,
      windowTitle: '💳 Conciliação Bancária',
      width: 1500,
      height: 850,
    },
    {
      title: 'Custos Logísticos',
      sectionKey: 'conciliacao',
      description: 'Conciliação e relatórios (LOG)',
      icon: Wallet,
      color: 'teal',
      component: LogisticaFinanceiroPanel,
      windowTitle: '\ud83d\udee3\ufe0f Custos Logísticos (LOG)',
      width: 1500,
      height: 850,
      props: { empresaId: empresaAtual?.id }
    },
    {
      title: 'Relatórios Financeiros',
      sectionKey: 'relatorios',
      description: 'DRE, fluxo e análises',
      icon: Wallet,
      color: 'indigo',
      component: RelatorioFinanceiro,
      windowTitle: '📊 Relatórios Financeiros',
      width: 1500,
      height: 850,
      props: { empresaId: empresaAtual?.id }
    },
    {
      title: 'Alertas por Empresa',
      sectionKey: 'relatorios',
      description: 'Notificações e riscos',
      icon: Wallet,
      color: 'orange',
      component: AlertasFinanceirosEmpresa,
      windowTitle: '⚠️ Alertas Financeiros',
      width: 1400,
      height: 800,
      props: { empresaId: empresaAtual?.id, groupId: empresasDoGrupo[0]?.group_id }
    },
    {
      title: 'IA Anomalias',
      sectionKey: 'relatorios',
      description: 'Sugestões de risco financeiro (sem baixa automática)',
      icon: Wallet,
      color: 'rose',
      component: IADetectorAnomalias,
      windowTitle: '🛡️ IA Detector de Anomalias',
      width: 1400,
      height: 850,
    },
    {
      title: 'Régua de Cobrança IA',
      sectionKey: 'contas_receber',
      description: 'Sugestões por faixa de atraso (com confirmação)',
      icon: Wallet,
      color: 'violet',
      component: ReguaCobrancaIA,
      windowTitle: 'Régua de Cobrança IA',
      width: 1200,
      height: 800,
      props: { empresaId: empresaAtual?.id },
    },
  ];

  const grupoModules = estaNoGrupo ? [
    {
      title: 'Rateio Multi-Empresa',
      sectionKey: 'relatorios',
      description: 'Distribuição consolidada de custos',
      icon: Wallet,
      color: 'purple',
      component: RateioMultiempresa,
      windowTitle: '🔀 Rateio Multi-Empresa',
      width: 1400,
      height: 800,
      props: { empresas: empresasDoGrupo, grupoId: empresasDoGrupo[0]?.group_id }
    },
  ] : [];

  const allModules = [...modules, ...grupoModules];

  const canViewFinanceModule = (module) => canViewFinanceLaunchpadModule(hasPermission, module);

  const allowedAllModules = allModules.filter(canViewFinanceModule);

   const handleModuleClick = (module, extraProps = {}) => {
    if (!contextoValido || !canViewFinanceModule(module)) {
      base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuário',
        acao: 'Acesso bloqueado',
        modulo: 'Financeiro',
        tipo_auditoria: 'seguranca',
        entidade: 'Seção',
        descricao: `Bloqueio ao abrir seção financeira: ${module.title}`,
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaAtual?.id || null,
        data_hora: new Date().toISOString(),
      }).catch(() => {});
      return;
    }
    React.startTransition(() => {
      // Auditoria de abertura de seção
      base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuário',
        acao: 'Visualização',
        modulo: 'Financeiro',
        tipo_auditoria: 'acesso',
        entidade: 'Seção',
        descricao: `Abrir seção: ${module.title}`,
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaAtual?.id || null,
        data_hora: new Date().toISOString(),
      }).catch(() => {});
      openWindow(
        module.component,
        { 
          ...(module.props || {}),
          ...extraProps,
          empresaAtual,
          windowMode: true 
        },
        {
          title: module.windowTitle,
          width: module.width,
          height: module.height,
          uniqueKey: `financeiro-${module.title.toLowerCase().replace(/\s/g, '-').replace(/•/g, '')}-${contextKey}`
        }
      );
    });
  };

  if (loadingPermissions) {
    return (
      <div className="flex items-center justify-center min-h-screen" role="status" aria-live="polite" aria-busy="true">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600" aria-hidden="true" />
        <span className="sr-only" role="status" aria-live="polite" aria-busy="true">Carregando permissões do Financeiro…</span>
      </div>
    );
  }

  return (
    <ProtectedSection module="Financeiro" action="visualizar">
    <ErrorBoundary>
      <div className="w-full h-full" data-permission="Financeiro.visualizar">
      <ModuleLayout title="Financeiro e Contábil" subtitle="Pagamentos, recebimentos e conciliação">
        <ModuleKPIs>
          <KPIsFinanceiroLaunchpad
            receberPendente={receberPendente}
            pagarPendente={pagarPendente}
            saldo={saldo}
            contasReceberVencidas={contasReceberVencidas}
            contasPagarVencidas={contasPagarVencidas}
          />
        </ModuleKPIs>
        <ModuleContent>
          {deepLinkNotice?.message ? (
            <Alert
              className={
                deepLinkNotice.kind === 'foco'
                  ? 'mb-3 border-sky-200 bg-sky-50 text-sky-950'
                  : 'mb-3 border-amber-200 bg-amber-50 text-amber-950'
              }
              role={deepLinkNotice.kind === 'foco' ? 'status' : 'alert'}
              aria-live="polite"
              data-testid="financeiro-launchpad-deeplink-notice"
              data-deeplink-kind={deepLinkNotice.kind}
            >
              <AlertDescription className="text-sm">{deepLinkNotice.message}</AlertDescription>
            </Alert>
          ) : null}
          <MetricasSecundariasLaunchpad
            titulosComBoleto={titulosComBoleto}
            titulosComPix={titulosComPix}
            empresasComGateway={empresasComGateway}
            rateiosCount={rateios.length}
            extratosNaoConciliados={extratosNaoConciliados}
            valorNaoConciliado={valorNaoConciliado}
            ordensLiquidacaoPendentes={ordensLiquidacaoPendentes}
            totalPendentesAprovacao={totalPendentesAprovacao}
          />
          <ModuleTabs
            moduleName="Financeiro"
            listagem={
              !contextoValido ? (
                <div
                  role="alert"
                  className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                  data-permission="Financeiro.visualizar"
                >
                  Selecione um grupo ou empresa no seletor multiempresa antes de operar o Financeiro.
                  Consultas e abertura de seções ficam bloqueadas sem contexto.
                </div>
              ) : allowedAllModules.length === 0 ? (
                <div
                  role="alert"
                  className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                  data-permission="Financeiro.visualizar"
                >
                  Nenhum submódulo financeiro liberado para este perfil neste contexto.
                  Confira permissões de Financeiro (módulo ou seção) e a empresa selecionada.
                </div>
              ) : (
                <ModulosGridFinanceiro modules={allowedAllModules} onModuleClick={handleModuleClick} />
              )
            }
          />
        </ModuleContent>
      </ModuleLayout>
      </div>
    </ErrorBoundary>
    </ProtectedSection>
  );
}
