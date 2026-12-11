import React, { Suspense, useEffect } from "react";
import { base44, isHttpClienteListMode, listHttpClientePage } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, ShoppingCart, FileText, TrendingUp, ShieldCheck, Truck, Package, AlertCircle, LayoutDashboard } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useWindow } from "@/components/lib/useWindow";
import { useUser } from "@/components/lib/UserContext";
import ErrorBoundary from "@/components/lib/ErrorBoundary";
import ProtectedSection from "@/components/security/ProtectedSection";
import { toast } from "sonner";
import PedidoFormCompleto from "../components/comercial/PedidoFormCompleto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ValidarPedidosExternos from "@/components/comercial/ValidarPedidosExternos";
import HeaderComercialCompacto from "@/components/comercial/comercial-launchpad/HeaderComercialCompacto";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleKPIs from "@/components/layout/ModuleKPIs";
import ModuleContent from "@/components/layout/ModuleContent";
import ModuleTabs from "@/components/layout/ModuleTabs";
import KPIsComercial from "@/components/comercial/comercial-launchpad/KPIsComercial";
import ModulosGridComercial from "@/components/comercial/comercial-launchpad/ModulosGridComercial";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import useComercialDerivedData from "@/components/comercial/hooks/useComercialDerivedData";
import { extractHttpMetaTotal, isKpiPermissionDeniedError, resolveKpiCardState } from "@/components/lib/kpiCardState";

const ClientesTab = React.lazy(() => import("../components/comercial/ClientesTab"));
// PedidosTab permanece para deep-link (CentralCliente360 → PedidoCanonicoPanel); launchpad usa o shell v6.
const CentralVendas360Shell = React.lazy(() => import("../components/comercial/CentralVendas360Shell"));
const ComissoesTab = React.lazy(() => import("../components/comercial/ComissoesTab"));
const NotasFiscaisTab = React.lazy(() => import("../components/comercial/NotasFiscaisTab"));
const TabelasPrecoTab = React.lazy(() => import("../components/comercial/TabelasPrecoTab"));
const CentralAprovacoesManager = React.lazy(() => import("../components/comercial/CentralAprovacoesManager"));
const PedidosEntregaTab = React.lazy(() => import("../components/comercial/PedidosEntregaTab"));
const PedidosRetiradaTab = React.lazy(() => import("../components/comercial/PedidosRetiradaTab"));
const MonitoramentoCanaisRealtime = React.lazy(() => import("@/components/comercial/MonitoramentoCanaisRealtime"));
const DashboardFechamentoPedidos = React.lazy(() => import("@/components/comercial/DashboardFechamentoPedidos"));

const reportComercialRealtimeFailure = (operation, error, context = {}) => {
  console.error('[Comercial] ' + operation, {
    error: error?.message || String(error),
    ...context,
  });
};

export default function Comercial() {
  if (new URLSearchParams(window.location.search).get('conferencia_legado') === '1') {
    return <Suspense fallback={<p>Carregando conferência…</p>}><ClientesTab /></Suspense>;
  }
  return <ComercialContent />;
}

function ComercialContent() {
  const propostaIntegrada = import.meta.env.DEV && new URLSearchParams(window.location.search).get('proposta') === 'comercial360';
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();
  const canViewComercial = (section = null) => (
    hasPermission('Comercial', section, 'visualizar')
    || hasPermission('Comercial', section, 'ver')
    || hasPermission('Comercial', null, 'visualizar')
    || hasPermission('Comercial', null, 'ver')
  );
  const canSeeComercial = canViewComercial();
  const { openWindow, closeWindow } = useWindow();
  const { filterInContext, createInContext, updateInContext, empresaAtual, grupoAtual, estaNoGrupo } = useContextoVisual();
  const { user } = useUser();
  const queryClient = useQueryClient();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const scopeType = estaNoGrupo ? 'grupo' : 'empresa';
  const contextoValido = Boolean(groupId && (scopeType === 'grupo' || empresaId));
  const contextQueryKey = [scopeType, groupId, empresaId];
  const bloqueadoSemEmpresa = !contextoValido;

  const auditComercial = async (acao, detalhes = {}, sucesso = true) => {
    if (!contextoValido) {
      reportComercialRealtimeFailure('Auditoria ignorada por contexto incompleto', new Error('Contexto multiempresa incompleto'), {
        acao,
        scopeType,
        groupId,
        empresaId,
      });
      return;
    }
    try {
      await createInContext('AuditLog', {
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || 'Sistema',
        acao,
        modulo: 'Comercial',
        tipo_auditoria: sucesso ? 'acesso' : 'seguranca',
        entidade: detalhes.entidade || 'Secao',
        descricao: detalhes.descricao || acao,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        sucesso,
        detalhes: { origem: 'Comercial.jsx', ...detalhes },
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('Falha ao auditar pagina Comercial:', error);
    }
  };

  const clientesScope = JSON.stringify([user?.id, ...contextQueryKey, canSeeComercial]);
  const clientesScopeVersion = React.useMemo(() => ({ key: clientesScope }), [clientesScope]);
  const clientesScopeRef = React.useRef(clientesScopeVersion);
  clientesScopeRef.current = clientesScopeVersion;
  React.useEffect(() => {
    clientesScopeRef.current = clientesScopeVersion;
    return () => { clientesScopeRef.current = null; };
  }, [clientesScopeVersion]);

  const loadClientes = async () => {
    if (!contextoValido || !canSeeComercial) return null;
    try {
      const rows = await queryClient.fetchQuery({
        queryKey: ['comercial-clientes-sob-demanda', clientesScope],
        queryFn: () => filterInContext('Cliente', {}, '-created_date', 100),
        staleTime: 30000,
      });
      return clientesScopeRef.current === clientesScopeVersion ? rows : null;
    } catch {
      if (clientesScopeRef.current === clientesScopeVersion) toast.error('Não foi possível consultar clientes.');
      return null;
    }
  };

  const pedidosQuery = useQuery({
    queryKey: ['pedidos', user?.id || 'anon', ...contextQueryKey],
    queryFn: async () => {
      if (!contextoValido) return [];
      return await filterInContext('Pedido', {}, '-created_date', 100);
    },
    staleTime: 30000,
    placeholderData: undefined,
    retry: (failureCount, err) => !isKpiPermissionDeniedError(err) && failureCount < 1,
    enabled: !bloqueadoSemEmpresa && canSeeComercial
  });

  const { data: pedidos = [] } = pedidosQuery;

  const canSeeClientesKpi = !loadingPermissions && (
    canViewComercial('Clientes')
    || hasPermission('Cadastros', 'Cliente', 'visualizar')
    || hasPermission('Cadastros', 'Cliente', 'ver')
    || hasPermission('Cadastros', 'Pessoas', 'visualizar')
    || hasPermission('Cadastros', 'Pessoas', 'ver')
  );

  const clientesKpiQuery = useQuery({
    queryKey: ['comercial-clientes-kpi', user?.id || 'anon', ...contextQueryKey, isHttpClienteListMode],
    queryFn: async ({ signal }) => {
      if (isHttpClienteListMode) {
        const [allPage, activePage] = await Promise.all([
          listHttpClientePage({ filter: {}, limit: 1, skip: 0 }, signal),
          listHttpClientePage({ filter: { ativo: true }, limit: 1, skip: 0 }, signal),
        ]);
        const total = extractHttpMetaTotal(allPage);
        const ativos = extractHttpMetaTotal(activePage);
        if (total === null) {
          throw new Error('HTTP_CLIENTE_COUNT_UNAVAILABLE');
        }
        return { total, ativos };
      }
      const limite = 200;
      const rows = await filterInContext('Cliente', {}, '-created_date', limite);
      const list = Array.isArray(rows) ? rows : [];
      if (list.length >= limite) {
        // Pagina truncada: nunca exibir o limite como total real.
        return { total: null, ativos: null };
      }
      return {
        total: list.length,
        ativos: list.filter((c) => c?.ativo === true || c?.status === 'Ativo').length,
      };
    },
    staleTime: 30000,
    placeholderData: undefined,
    refetchOnWindowFocus: false,
    retry: (failureCount, err) => !isKpiPermissionDeniedError(err) && failureCount < 1,
    enabled: !propostaIntegrada && contextoValido && canSeeClientesKpi,
  });

  useEffect(() => {
    if (!contextoValido || !canSeeClientesKpi) return;
    if (!base44.entities?.Cliente?.subscribe) return;
    const un = base44.entities.Cliente.subscribe(() => {
      try {
        queryClient.invalidateQueries({ queryKey: ['comercial-clientes-kpi'] });
      } catch (error) {
        reportComercialRealtimeFailure('Falha ao atualizar KPI de clientes', error, { scopeType, groupId, empresaId });
      }
    });
    return () => {
      try {
        if (un) un();
      } catch (error) {
        reportComercialRealtimeFailure('Falha ao encerrar assinatura de clientes', error, { scopeType, groupId, empresaId });
      }
    };
  }, [contextoValido, canSeeClientesKpi, scopeType, groupId, empresaId, queryClient]);

  // Realtime: atualiza pedidos em tempo real via subscribe (multiempresa + RBAC já aplicados no wrapper do Layout)
  useEffect(() => {
    if (!contextoValido || !canViewComercial('Pedidos')) return;
    if (!base44.entities?.Pedido?.subscribe) return;
    const un = base44.entities.Pedido.subscribe(() => {
      // Invalida apenas a lista de pedidos do contexto atual
      try {
        queryClient.invalidateQueries({ queryKey: ['pedidos', user?.id || 'anon', ...contextQueryKey] });
      } catch (error) {
        reportComercialRealtimeFailure('Falha ao atualizar cache de pedidos', error, { scopeType, groupId, empresaId });
      }
    });
    return () => {
      try {
        if (un) un();
      } catch (error) {
        reportComercialRealtimeFailure('Falha ao encerrar assinatura de pedidos', error, { scopeType, groupId, empresaId });
      }
    };
  }, [contextoValido, scopeType, groupId, empresaId, canSeeComercial, user?.id, queryClient]);

  // Realtime adicional: Comissões e NF-e
  useEffect(() => {
    if (!contextoValido) return;
    const unsubs = [];
    if (canViewComercial('Comissões') && base44.entities?.Comissao?.subscribe) {
      unsubs.push(base44.entities.Comissao.subscribe(() => {
        try {
          queryClient.invalidateQueries({ queryKey: ['comissoes', ...contextQueryKey] });
        } catch (error) {
          reportComercialRealtimeFailure('Falha ao atualizar cache de comissoes', error, { scopeType, groupId, empresaId });
        }
      }));
    }
    if (canViewComercial('Notas Fiscais') && base44.entities?.NotaFiscal?.subscribe) {
      unsubs.push(base44.entities.NotaFiscal.subscribe(() => {
        try {
          queryClient.invalidateQueries({ queryKey: ['notasFiscais', ...contextQueryKey] });
        } catch (error) {
          reportComercialRealtimeFailure('Falha ao atualizar cache de notas fiscais', error, { scopeType, groupId, empresaId });
        }
      }));
    }
    return () => {
      unsubs.forEach((unsubscribe) => {
        try {
          if (unsubscribe) unsubscribe();
        } catch (error) {
          reportComercialRealtimeFailure('Falha ao encerrar assinatura comercial', error, { scopeType, groupId, empresaId });
        }
      });
    };
  }, [contextoValido, scopeType, groupId, empresaId, canSeeComercial, queryClient]);

  const { data: comissoes = [] } = useQuery({
    queryKey: ['comissoes', ...contextQueryKey],
    queryFn: async () => {
      if (!contextoValido) return [];
      return await filterInContext('Comissao', {}, '-created_date', 50);
    },
    staleTime: 30000,
    retry: 1,
    enabled: !bloqueadoSemEmpresa && canSeeComercial
  });

  const { data: notasFiscais = [] } = useQuery({
    queryKey: ['notasFiscais', ...contextQueryKey],
    queryFn: async () => {
      if (!contextoValido) return [];
      return await filterInContext('NotaFiscal', {}, '-created_date', 50, 'empresa_faturamento_id');
    },
    staleTime: 30000,
    retry: 1,
    enabled: !bloqueadoSemEmpresa && canSeeComercial
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ['empresas', ...contextQueryKey],
    queryFn: async () => {
      if (!contextoValido) return [];
      return await filterInContext('Empresa', {}, '-created_date', 9999);
    },
    staleTime: 60000,
    retry: 1,
    enabled: Boolean(canSeeComercial && contextoValido)
  });

  const { data: pedidosExternos = [] } = useQuery({
    queryKey: ['pedidos-externos', ...contextQueryKey],
    queryFn: async () => {
      if (!contextoValido) return [];
      return await filterInContext('PedidoExterno', {}, '-created_date', 30);
    },
    staleTime: 30000,
    retry: 1,
    enabled: !bloqueadoSemEmpresa && canSeeComercial
  });

  // Dados já vêm filtrados do servidor
  const pedidosFiltrados = pedidos;
  const notasFiscaisFiltradas = notasFiscais;

  const {
    pedidosExternosPendentes,
    totalVendas,
    ticketMedio,
    pedidosPendentesAprovacao,
    pedidosEntrega,
    pedidosRetirada,
  } = useComercialDerivedData({ pedidos: pedidosFiltrados, pedidosExternos });

  const handleCreateNewPedido = async () => {
    const clientes = await loadClientes();
    if (!clientes) return;
    let pedidoCriado = false;
    openWindow(
      PedidoFormCompleto,
      {
        clientes,
        windowMode: true,
        pedido: { status: 'Rascunho' },
        onSubmit: async (formData) => {
          if (pedidoCriado) return;
          pedidoCriado = true;
          try {
            const created = await createInContext('Pedido', {
              ...formData,
              vendedor: formData.vendedor || user?.full_name,
              vendedor_id: formData.vendedor_id || user?.id
            });
            toast.success("Pedido criado!");
            await pedidosQuery.refetch();
          } catch (error) {
            pedidoCriado = false;
            toast.error("Erro: " + error.message);
          }
        }
      },
      { title: ' Novo Pedido', width: 1400, height: 800 }
    );
  };

  const handleEditPedido = async (pedido) => {
    const clientes = await loadClientes();
    if (!clientes) return;
    let atualizacaoEmAndamento = false;
    let windowIdRef = openWindow(
      PedidoFormCompleto,
      {
        pedido,
        clientes,
        windowMode: true,
        onSubmit: async (formData) => {
          if (atualizacaoEmAndamento) return;
          atualizacaoEmAndamento = true;
          try {
            await updateInContext('Pedido', formData.id, formData);
            toast.success("Pedido atualizado!");
            await pedidosQuery.refetch();
            if (windowIdRef) closeWindow(windowIdRef);
          } catch (error) {
            atualizacaoEmAndamento = false;
            toast.error("Erro: " + error.message);
          }
        }
      },
      { title: `Editar: ${pedido.numero_pedido}`, width: 1400, height: 800 }
    );
  };

  if (loadingPermissions) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  if (bloqueadoSemEmpresa) {
    return (
      <ProtectedSection module="Comercial" action="visualizar">
        <div className="w-full h-full flex items-center justify-center p-6">
          <div className="max-w-xl w-full bg-white border rounded-xl p-6 text-center">
            <p className="text-lg font-semibold">Selecione uma empresa para continuar</p>
            <p className="text-slate-500 mt-1">Use o seletor de empresa no topo para habilitar os dados do módulo.</p>
          </div>
        </div>
      </ProtectedSection>
    );
  }

  // Padrão azul aprovado (hub Comercial): tiles uniformes blue — não multi-cor.
  // Funcionalidades/módulos preservados; só a cor do LaunchpadCard.
  const modules = [
    {
      title: 'Clientes',
      sectionKey: 'Clientes',
      description: 'Cadastro e gestão',
      icon: Users,
      color: 'blue',
      component: ClientesTab,
      windowTitle: ' Clientes',
      width: 1500,
      height: 850,
      props: {}
    },
    {
      // Decisão 10/11: Pedidos → Central de Vendas360°; Orçamentos deixa de ser tile separado
      // (orçamentos/pedidos/histórico na Central). PedidosTab/PedidoCanonicoPanel intactos p/ deep-link.
      title: 'Central de Vendas360°',
      sectionKey: 'pedido',
      accessKeys: ['pedido', 'orcamento'],
      description: 'Orçamentos, pedidos e Cliente360',
      icon: ShoppingCart,
      color: 'blue',
      component: CentralVendas360Shell,
      windowTitle: 'Central de Vendas360°',
      width: 1600,
      height: 900,
      props: {
        canonicalHttp: true,
        groupId,
        empresaId,
        actorId: user?.id,
        actorEmail: user?.email,
        hasPermission,
        filterInContext,
        empresas,
        empresaAtual,
        proposalMode: propostaIntegrada,
      }
    },
    {
      title: 'Logística Entrega',
      description: 'CIF e FOB',
      icon: Truck,
      color: 'blue',
      component: PedidosEntregaTab,
      windowTitle: ' Logística de Entrega',
      width: 1400,
      height: 800,
      badge: pedidosEntrega > 0 ? `${pedidosEntrega}` : null
    },
    {
      title: 'Pedidos Retirada',
      sectionKey: 'Pedidos Retirada',
      description: 'Cliente retira',
      icon: Package,
      color: 'blue',
      component: PedidosRetiradaTab,
      windowTitle: ' Pedidos p/ Retirada',
      width: 1400,
      height: 800,
      badge: pedidosRetirada > 0 ? `${pedidosRetirada}` : null
    },
    {
      title: 'Comissões',
      description: 'Vendedores e indicadores',
      icon: TrendingUp,
      color: 'blue',
      component: ComissoesTab,
      windowTitle: 'Comissões',
      width: 1400,
      height: 800,
      props: { comissoes, pedidos, empresas }
    },
    {
      title: 'Notas Fiscais',
      sectionKey: 'Notas Fiscais',
      description: 'NF-e emitidas',
      icon: FileText,
      color: 'blue',
      component: NotasFiscaisTab,
      windowTitle: ' Notas Fiscais',
      width: 1500,
      height: 850,
      props: { notasFiscais: notasFiscaisFiltradas, pedidos: pedidosFiltrados }
    },
    {
      title: 'Aprovações',
      description: 'Descontos hierárquicos',
      icon: ShieldCheck,
      color: 'blue',
      component: CentralAprovacoesManager,
      windowTitle: 'Aviso: Central de Aprovações',
      width: 1400,
      height: 800,
      badge: pedidosPendentesAprovacao > 0 ? `${pedidosPendentesAprovacao} pendentes` : null
    },
    {
      title: 'Tabelas de Preço',
      description: 'Gestão de preços',
      icon: TrendingUp,
      color: 'blue',
      component: TabelasPrecoTab,
      windowTitle: ' Tabelas de Preço',
      width: 1400,
      height: 800
    },
    {
      title: 'Canais Realtime',
      sectionKey: 'Canais Realtime',
      description: 'Monitoramento de origem',
      icon: TrendingUp,
      color: 'blue',
      component: MonitoramentoCanaisRealtime,
      windowTitle: ' Canais em Tempo Real',
      width: 1300,
      height: 750,
      props: { autoRefresh: true }
    },
    {
      title: 'Fechamento',
      sectionKey: 'Fechamento',
      description: 'Dashboard de fechamento',
      icon: LayoutDashboard,
      color: 'blue',
      component: DashboardFechamentoPedidos,
      windowTitle: 'Dashboard de Fechamento',
      width: 1400,
      height: 850,
      props: { empresaId }
    }
  ];

  const allowedModules = modules
    .map((m) => ({ ...m, permissionKey: `Comercial.${m.sectionKey || m.title}.visualizar` }))
    .filter((m) => {
      if (Array.isArray(m.accessKeys) && m.accessKeys.length) {
        return m.accessKeys.some((key) => hasPermission('Comercial', key, 'visualizar') || canViewComercial(key));
      }
      const exact = Boolean(/** @type {{exactPermission?: boolean}} */ (m).exactPermission);
      return exact
        ? hasPermission('Comercial', m.sectionKey, 'visualizar')
        : canViewComercial(m.sectionKey || m.title);
    });

   const handleModuleClick = (module) => {
    // Proposta visual: só Central de Vendas360° (hospeda orçamentos sintéticos). Demais = operacional.
    if (propostaIntegrada) {
      const isCentral = /central\s*de\s*vendas|vendas360/i.test(String(module.title || ''))
        || /or[cç]amento/i.test(String(module.title || ''))
        || /or[cç]amento/i.test(String(module.sectionKey || ''));
      if (!isCentral) {
        toast.error('Proposta visual — abra apenas a Central de Vendas360° (orçamentos sintéticos).');
        return;
      }
    }
    const exact = Boolean(/** @type {{exactPermission?: boolean}} */ (module).exactPermission);
    const allowed = Array.isArray(module.accessKeys) && module.accessKeys.length
      ? module.accessKeys.some((key) => hasPermission('Comercial', key, 'visualizar') || canViewComercial(key))
      : (exact
        ? hasPermission('Comercial', module.sectionKey, 'visualizar')
        : canViewComercial(module.sectionKey || module.title));
    if (!allowed) {
      auditComercial('comercial_modulo_bloqueado', { modulo: module.title, sectionKey: module.sectionKey || module.title, motivo: 'permissao_negada' }, false);
      toast.error('Sem permissao para visualizar esta area do Comercial.');
      return;
    }
    React.startTransition(() => {
      auditComercial('comercial_modulo_aberto', { modulo: module.title, sectionKey: module.sectionKey || module.title, entidade: 'Secao', descricao: `Abrir secao: ${module.title}` }, true);
      openWindow(
        module.component,
        { ...(module.props || {}), windowMode: true, ...(propostaIntegrada ? { proposalMode: true } : {}) },
        {
          title: module.windowTitle,
          width: module.width,
          height: module.height,
          uniqueKey: `comercial-${module.title.toLowerCase().replace(/\s/g, '-')}`
        }
      );
    });
  };

  return (
    <ProtectedSection module="Comercial" action="visualizar">
    <ErrorBoundary>
      <div className="w-full h-full" data-proposta={propostaIntegrada ? 'comercial360' : undefined}>
      <ModuleLayout
              title="Comercial e Vendas"
              subtitle={propostaIntegrada ? "Proposta visual Comercial360: Central de Vendas360° · Orçamentos A lista → B edição → C acompanhamento (sintético, sem gravação)." : "Vendas, clientes e canais"}
              actions={<div className="flex items-center gap-2" data-block={propostaIntegrada ? 'proposta-acoes-topo' : undefined}>
                <ProtectedSection module="Comercial" section="Pedidos" action="criar">
                  <Button
                    data-permission="Comercial.Pedidos.criar"
                    data-sensitive
                    data-action={propostaIntegrada ? 'proposta-pedido-bloqueado' : undefined}
                    disabled={propostaIntegrada}
                    aria-disabled={propostaIntegrada || undefined}
                    title={propostaIntegrada ? 'Proposta visual — sem criar pedido operacional' : undefined}
                    onClick={handleCreateNewPedido}
                    className="bg-indigo-600 hover:bg-indigo-700"
                  >Novo Pedido</Button>
                </ProtectedSection>
                <ProtectedSection module="Comercial" section="Pedidos" action="visualizar">
                  <Button
                    data-permission="Comercial.Pedidos.visualizar"
                    variant="outline"
                    data-action={propostaIntegrada ? 'proposta-externo-bloqueado' : undefined}
                    disabled={propostaIntegrada}
                    aria-disabled={propostaIntegrada || undefined}
                    title={propostaIntegrada ? 'Proposta visual — validação externa desabilitada' : undefined}
                    onClick={() => openWindow(ValidarPedidosExternos, { windowMode: true }, { title: 'Validar Pedidos Externos', width: 1300, height: 800 })}
                  >Validar Pedido Externo</Button>
                </ProtectedSection>
              </div>}
            >
              <ModuleKPIs>
                {propostaIntegrada ? (
                  <div className="flex flex-wrap items-center gap-2" data-block="proposta-kpis-shell">
                  <Badge
                    className="bg-sky-100 text-sky-900 px-3 py-2 text-sm font-medium"
                    data-block="proposta-kpis-sinteticos"
                    role="status"
                  >
                    Proposta visual — KPIs operacionais ocultos (sem consulta de totais reais)
                  </Badge>
                  <p className="text-xs text-slate-600" data-block="proposta-fluxo-hint" role="note">
                    Entrada liberada: Central de Vendas360° (orçamentos) · A lista → B edição → C acompanhamento · <code>?proposta=comercial360</code>
                  </p>
                  </div>
                ) : (
                  <>
                    <KPIsComercial
                      totalClientes={clientesKpiQuery.data?.total ?? null}
                      clientesAtivos={clientesKpiQuery.data?.ativos ?? null}
                      totalPedidos={pedidosFiltrados.length}
                      totalVendas={totalVendas}
                      ticketMedio={ticketMedio}
                      clientesState={resolveKpiCardState({
                        hasContext: contextoValido,
                        hasPermission: canSeeClientesKpi,
                        isLoading: clientesKpiQuery.isLoading || (clientesKpiQuery.isFetching && !clientesKpiQuery.data && !clientesKpiQuery.error),
                        error: clientesKpiQuery.error,
                        value: clientesKpiQuery.data?.total ?? null,
                        readySubtitle: typeof clientesKpiQuery.data?.ativos === 'number'
                          ? `${clientesKpiQuery.data.ativos.toLocaleString('pt-BR')} ativos`
                          : 'Total confirmado',
                        zeroSubtitle: '0 clientes (confirmado)',
                        unavailableSubtitle: 'Total indisponível',
                      })}
                      pedidosState={resolveKpiCardState({
                        hasContext: contextoValido,
                        hasPermission: canSeeComercial,
                        isLoading: pedidosQuery.isLoading || (pedidosQuery.isFetching && !pedidosQuery.data && !pedidosQuery.error),
                        error: pedidosQuery.error,
                        value: pedidosQuery.data ? pedidosFiltrados.length : null,
                        readySubtitle: 'no contexto',
                        zeroSubtitle: '0 pedidos (confirmado)',
                        unavailableSubtitle: 'Total indisponível',
                      })}
                      vendasState={resolveKpiCardState({
                        hasContext: contextoValido,
                        hasPermission: canSeeComercial,
                        isLoading: pedidosQuery.isLoading || (pedidosQuery.isFetching && !pedidosQuery.data && !pedidosQuery.error),
                        error: pedidosQuery.error,
                        value: pedidosQuery.data ? totalVendas : null,
                        format: 'currency',
                        readySubtitle: '',
                        zeroSubtitle: 'Sem vendas no contexto',
                        unavailableSubtitle: 'Valor indisponível',
                      })}
                      ticketState={resolveKpiCardState({
                        hasContext: contextoValido,
                        hasPermission: canSeeComercial,
                        isLoading: pedidosQuery.isLoading || (pedidosQuery.isFetching && !pedidosQuery.data && !pedidosQuery.error),
                        error: pedidosQuery.error,
                        value: pedidosQuery.data ? ticketMedio : null,
                        format: 'currency',
                        readySubtitle: '',
                        zeroSubtitle: 'Sem vendas no contexto',
                        unavailableSubtitle: 'Valor indisponível',
                      })}
                    />
                    {pedidosExternosPendentes > 0 && (
                      <Badge className="bg-orange-100 text-orange-700 px-3 py-2 text-sm font-medium">
                        <AlertCircle className="w-3 h-3 mr-2" />
                        {pedidosExternosPendentes} pedido(s) externo(s) a validar
                      </Badge>
                    )}
                  </>
                )}
              </ModuleKPIs>
              <ModuleContent>
                <ModuleTabs
                  listagem={<ModulosGridComercial modules={allowedModules} onModuleClick={handleModuleClick} proposalMode={propostaIntegrada} />}
                />
              </ModuleContent>
            </ModuleLayout>
      </div>
    </ErrorBoundary>
    </ProtectedSection>
  );
}
