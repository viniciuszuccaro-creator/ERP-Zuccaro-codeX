import React, { Suspense, useState, useMemo } from "react";
import { base44, getHttpProdutoApi, isHttpProdutoEnabled } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Box, TrendingUp, PackageCheck, PackageMinus, PackageOpen, Clock, BarChart3, Sparkles, ArrowLeftRight, Download } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useWindow } from "@/components/lib/useWindow";
import { useUser } from "@/components/lib/UserContext";
import ErrorBoundary from "@/components/lib/ErrorBoundary";
import ProtectedSection from "@/components/security/ProtectedSection";
import { Button } from "@/components/ui/button";
import HeaderEstoqueCompacto from "@/components/estoque/estoque-launchpad/HeaderEstoqueCompacto";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleKPIs from "@/components/layout/ModuleKPIs";
import ModuleContent from "@/components/layout/ModuleContent";
import ModuleTabs from "@/components/layout/ModuleTabs";
import KPIsEstoque from "@/components/estoque/estoque-launchpad/KPIsEstoque";
import ModulosGridEstoque from "@/components/estoque/estoque-launchpad/ModulosGridEstoque";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import useEstoqueDerivedData from "@/components/estoque/hooks/useEstoqueDerivedData";
import TransferenciaEntreEmpresasForm from "../components/estoque/TransferenciaEntreEmpresasForm";
import { isProdutoMateriaPrima, isProdutoRevenda } from "@/components/cadastros/produto/produtoTipoPolicy";
import { extractHttpMetaTotal, isKpiPermissionDeniedError, resolveKpiCardState } from "@/components/lib/kpiCardState";

const ProdutosTab = React.lazy(() => import("../components/estoque/ProdutosTab"));
const MovimentacoesTab = React.lazy(() => import("../components/estoque/MovimentacoesTab"));
const SolicitacoesTab = React.lazy(() => import("../components/estoque/SolicitacoesTab"));
const RecebimentoTab = React.lazy(() => import("../components/estoque/RecebimentoTab"));
const RequisicoesAlmoxarifadoTab = React.lazy(() => import("../components/estoque/RequisicoesAlmoxarifadoTab"));
const ControleLotesValidade = React.lazy(() => import("../components/estoque/ControleLotesValidade"));
const RelatoriosEstoque = React.lazy(() => import("../components/estoque/RelatoriosEstoque"));
const IAReposicao = React.lazy(() => import("../components/estoque/IAReposicao"));

export default function Estoque() {
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();
  const canSeeEstoque = !loadingPermissions && (hasPermission('Estoque', null, 'ver') || hasPermission('Estoque', null, 'visualizar'));
  const canSeeProdutosKpi = !loadingPermissions && (
    canSeeEstoque
    || hasPermission('Cadastros', 'Produto', 'visualizar')
    || hasPermission('Cadastros', 'Produto', 'ver')
    || hasPermission('Cadastros', 'Produtos', 'visualizar')
  );
  const canExportEstoque = hasPermission('Estoque', null, 'exportar') || hasPermission('Estoque', 'Relatórios', 'exportar') || hasPermission('Estoque', 'Relatorios', 'exportar');
  const canTransferirEstoque = hasPermission('Estoque', 'movimentacoes', 'criar')
    || hasPermission('Estoque', 'Transferências', 'criar')
    || hasPermission('Estoque', 'Transferencias', 'criar')
    || hasPermission('Estoque', 'Movimentações', 'criar')
    || hasPermission('Estoque', 'Movimentacoes', 'criar');
  const { openWindow } = useWindow();
  const { user } = useUser();
  const { estaNoGrupo, empresaAtual, grupoAtual, empresasDoGrupo, filtrarPorContexto, getFiltroContexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const scopeType = estaNoGrupo ? 'grupo' : 'empresa';
  const contextKey = empresaId || groupId || 'sem-contexto';
  const contextoValido = contextKey !== 'sem-contexto';
  const userKey = user?.id || 'anon';

  const auditEstoqueAction = async (acao, detalhes = {}, tipoAuditoria = 'acesso', sucesso = true) => {
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuario local',
        usuario_id: user?.id || null,
        acao,
        modulo: 'Estoque',
        tipo_auditoria: tipoAuditoria,
        entidade: 'Estoque',
        descricao: `Estoque: ${acao}`,
        detalhes,
        empresa_id: empresaId,
        group_id: groupId || null,
        grupo_id: groupId || null,
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[Estoque] Falha ao auditar acao', error);
    }
  };

  // Em modo HTTP oficial, usa contagem server-side leve (limit=1 -> meta.total) sem varrer milhares de produtos.
  const contagensQuery = useQuery({
    queryKey: ['produtos-contagens-dashboard', userKey, scopeType, groupId, empresaId, isHttpProdutoEnabled],
    queryFn: async ({ signal }) => {
      if (isHttpProdutoEnabled) {
        const page = await getHttpProdutoApi().filterPage({ ativo: true }, undefined, 1, 0, signal);
        const total = extractHttpMetaTotal(page);
        if (total === null) {
          throw new Error('HTTP_PRODUTO_COUNT_UNAVAILABLE');
        }
        return {
          total,
          revenda: null,
          producao: null,
          estoqueBaixo: null,
          serverAggregatesSupported: false,
        };
      }

      const filtroBase = getFiltroContexto('empresa_id', true);
      let todosProdutos = [];
      let skip = 0;
      const batchSize = 500;
      let hasMore = true;

      while (hasMore) {
        const batch = await base44.entities.Produto.filter(filtroBase, undefined, batchSize, skip);
        if (!batch || batch.length === 0) {
          hasMore = false;
        } else {
          todosProdutos = [...todosProdutos, ...batch];
          if (batch.length < batchSize) {
            hasMore = false;
          } else {
            skip += batchSize;
          }
        }
      }

      const ativos = todosProdutos.filter((p) => p?.ativo === true || p?.status === 'Ativo');
      const total = ativos.length;
      const revenda = todosProdutos.filter((p) => isProdutoRevenda(p.tipo_item)).length;
      const producao = todosProdutos.filter((p) => isProdutoMateriaPrima(p.tipo_item)).length;
      const estoqueBaixo = ativos.filter((p) =>
        (p.estoque_disponivel || 0) <= (p.estoque_minimo || 0)
      ).length;

      return { total, revenda, producao, estoqueBaixo, serverAggregatesSupported: true };
    },
    staleTime: 30000,
    placeholderData: undefined,
    refetchOnWindowFocus: false,
    refetchInterval: false,
    retry: (failureCount, err) => !isKpiPermissionDeniedError(err) && failureCount < 1,
    enabled: canSeeProdutosKpi && contextoValido
  });

  const contagensTotais = contagensQuery.data;
  const refetchContagens = contagensQuery.refetch;

  // Real-time update via subscription (HTTP ou legado)
  React.useEffect(() => {
    if (!contextoValido || !canSeeProdutosKpi) return;
    const unsubs = [];
    if (isHttpProdutoEnabled) {
      try {
        const httpApi = getHttpProdutoApi();
        if (typeof httpApi?.subscribe === 'function') {
          unsubs.push(httpApi.subscribe(() => { refetchContagens(); }));
        }
      } catch (err) {
        console.error('[Estoque] Falha ao assinar atualizacoes HTTP de Produto', err);
      }
    }
    if (typeof base44.entities?.Produto?.subscribe === 'function') {
      unsubs.push(base44.entities.Produto.subscribe(() => {
        if (contextoValido) refetchContagens();
      }));
    }
    return () => {
      for (const unsub of unsubs) {
        if (typeof unsub === 'function') unsub();
      }
    };
  }, [refetchContagens, contextoValido, canSeeProdutosKpi]);

  const { data: movimentacoes = [] } = useQuery({
    queryKey: ['movimentacoes', userKey, scopeType, groupId, empresaId],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('MovimentacaoEstoque', {}, '-data_movimentacao', 50);
      } catch (err) {
        console.error('Erro ao buscar movimentações:', err);
        return [];
      }
    },
    staleTime: 30000,
    gcTime: 60000,
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: canSeeEstoque && contextoValido
  });

  const { data: solicitacoes = [] } = useQuery({
    queryKey: ['solicitacoes', userKey, scopeType, groupId, empresaId],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('SolicitacaoCompra', {}, '-data_solicitacao', 50);
      } catch (err) {
        console.error('Erro ao buscar solicitações:', err);
        return [];
      }
    },
    staleTime: 30000,
    gcTime: 60000,
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: canSeeEstoque && contextoValido
  });

  const { data: ordensCompra = [] } = useQuery({
    queryKey: ['ordensCompra', userKey, scopeType, groupId, empresaId],
    queryFn: async () => {
      try {
        return await filtrarPorContexto('OrdemCompra', {}, '-data_solicitacao', 50);
      } catch (err) {
        console.error('Erro ao buscar ordens:', err);
        return [];
      }
    },
    staleTime: 30000,
    gcTime: 60000,
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: canSeeEstoque && contextoValido
  });

  // Em modo HTTP oficial, evita varredura pesada de 5.000 produtos no navegador apenas para KPIs de valor.
  const produtosKpisQuery = useQuery({
    queryKey: ['produtos-kpis', userKey, scopeType, groupId, empresaId],
    queryFn: async () => {
      return await filtrarPorContexto('Produto', {}, undefined, 5000);
    },
    staleTime: 60000,
    gcTime: 120000,
    placeholderData: undefined,
    refetchOnWindowFocus: false,
    retry: (failureCount, err) => !isKpiPermissionDeniedError(err) && failureCount < 1,
    enabled: canSeeEstoque && contextoValido && !isHttpProdutoEnabled
  });
  const produtosParaKPIs = produtosKpisQuery.data || [];

  const movimentacoesFiltradas = movimentacoes;

  const { totalReservado, estoqueDisponivel, recebimentos, requisicoesAlmoxarifado } = useEstoqueDerivedData({
    movimentacoes: movimentacoesFiltradas,
    produtos: produtosParaKPIs,
  });

  // Exportação PDF do estoque de aço (bitolas)
  const handleExportAco = async () => {
    if (!contextoValido || !canExportEstoque) {
      await auditEstoqueAction('exportacao_aco_bloqueada', {
        motivo: !contextoValido ? 'sem_contexto_grupo_empresa' : 'sem_permissao',
        permissao: 'Estoque.Relatorios.exportar',
      }, 'seguranca', false);
      return;
    }
    try {
      const { data } = await base44.functions.invoke('exportEstoqueAco', {
        filtros: { empresa_id: empresaAtual?.id || null, group_id: groupId || null }
      });
      const blob = new Blob([data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'estoque_aco.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      try {
        await base44.entities.AuditLog.create({
          usuario: user?.full_name || user?.email || 'Usuario local',
          usuario_id: user?.id || null,
          acao: 'Exportacao',
          modulo: 'Estoque',
          tipo_auditoria: 'sensivel',
          entidade: 'RelatorioEstoqueAco',
          empresa_id: empresaAtual?.id || null,
          group_id: groupId || null,
          grupo_id: groupId || null,
          descricao: 'Exportacao de estoque de aco em PDF',
          sucesso: true,
          data_hora: new Date().toISOString(),
        });
      } catch (auditError) {
        console.error('[Estoque] Falha ao auditar exportacao', auditError);
      }
    } catch (e) {
      console.error('Falha ao exportar estoque de aço:', e);
    }
  };

  if (loadingPermissions) {
    return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  }

  const modules = [
    {
      title: 'Inventário',
      sectionKey: 'inventario',
      description: 'Contagem e ajustes',
      icon: Box,
      color: 'blue',
      component: React.lazy(() => import('../components/estoque/InventarioForm')),
      windowTitle: '📋 Inventário',
      width: 1200,
      height: 800,
      props: {}
    },
    {
      title: 'Produtos',
      sectionKey: 'produtos',
      description: 'Cadastro e estoque',
      icon: Box,
      color: 'blue',
      component: ProdutosTab,
      windowTitle: '📦 Produtos',
      width: 1500,
      height: 850,
      props: {}
    },
    {
      title: 'Movimentações',
      sectionKey: 'movimentacoes',
      description: 'Entradas e saídas',
      icon: TrendingUp,
      color: 'blue',
      component: MovimentacoesTab,
      windowTitle: '📊 Movimentações',
      width: 1500,
      height: 850,
      props: { movimentacoes: movimentacoesFiltradas, produtos: produtosParaKPIs }
    },
    {
      title: 'Recebimento',
      sectionKey: 'movimentacoes',
      description: 'Entrada de mercadorias',
      icon: PackageCheck,
      color: 'blue',
      component: RecebimentoTab,
      windowTitle: '📥 Recebimento',
      width: 1400,
      height: 800,
      props: { recebimentos, ordensCompra, produtos: produtosParaKPIs }
    },
    {
      title: 'Requisições Almox.',
      sectionKey: 'requisicoes',
      description: 'Saídas almoxarifado',
      icon: PackageMinus,
      color: 'blue',
      component: RequisicoesAlmoxarifadoTab,
      windowTitle: '📤 Requisições Almoxarifado',
      width: 1400,
      height: 800,
      props: { requisicoes: requisicoesAlmoxarifado, produtos: produtosParaKPIs }
    },
    {
      title: 'Solicitações Compra',
      sectionKey: 'requisicoes',
      description: 'Requisições internas',
      icon: PackageOpen,
      color: 'blue',
      component: SolicitacoesTab,
      windowTitle: '📋 Solicitações Compra',
      width: 1400,
      height: 800,
      props: { solicitacoes, produtos: produtosParaKPIs }
    },
    {
      title: 'Lotes e Validade',
      sectionKey: 'produtos',
      description: 'Controle de lotes',
      icon: Clock,
      color: 'blue',
      component: ControleLotesValidade,
      windowTitle: '⏰ Lotes e Validade',
      width: 1400,
      height: 800,
      props: { empresaId: empresaAtual?.id }
    },
    {
      title: 'Relatórios',
      sectionKey: 'inventario',
      description: 'Analytics de estoque',
      icon: BarChart3,
      color: 'blue',
      component: RelatoriosEstoque,
      windowTitle: '📈 Relatórios Estoque',
      width: 1400,
      height: 800,
      props: { produtos: produtosParaKPIs, movimentacoes: movimentacoesFiltradas }
    },
    {
      title: 'IA Reposição',
      sectionKey: 'produtos',
      description: 'Sugestões inteligentes',
      icon: Sparkles,
      color: 'blue',
      component: IAReposicao,
      windowTitle: '🤖 IA Reposição',
      width: 1300,
      height: 750,
      props: { empresaId: empresaAtual?.id }
    },
  ];

  const canViewEstoqueModule = (module) => {
    const section = module.sectionKey || module.title;
    return hasPermission('Estoque', section, 'ver') || hasPermission('Estoque', section, 'visualizar');
  };

  const allowedModules = modules.filter(canViewEstoqueModule);

   const handleModuleClick = (module) => {
    if (!contextoValido || !canViewEstoqueModule(module)) {
      auditEstoqueAction('abertura_secao_bloqueada', {
        secao: module.title,
        motivo: !contextoValido ? 'sem_contexto_grupo_empresa' : 'sem_permissao',
      }, 'seguranca', false);
      return;
    }
    React.startTransition(() => {
      auditEstoqueAction('abrir_secao', { secao: module.title }, 'acesso');
      openWindow(
        module.component,
        { ...(module.props || {}), windowMode: true },
        {
          title: module.windowTitle,
          width: module.width,
          height: module.height,
          uniqueKey: `estoque-${module.title.toLowerCase().replace(/\s/g, '-')}`
        }
      );
    });
  };

  return (
    <ProtectedSection module="Estoque" action="visualizar">
    <ErrorBoundary>
      <div className="w-full h-full" data-permission="Estoque.visualizar" data-context-required="true">
      <ModuleLayout
        title="Estoque e Almoxarifado"
        subtitle="Produtos, níveis e movimentações"
        actions={<div className="flex items-center gap-2">
          <Button
            onClick={handleExportAco}
            disabled={!contextoValido || !canExportEstoque}
            variant="outline"
            className="gap-2"
            data-permission="Estoque.Relatorios.exportar"
            data-action="Estoque.exportar_aco_pdf"
          >
            <Download className="w-3 h-3" /> Exportar Aço (PDF)
          </Button>
        </div>}
      >
        <ModuleKPIs>
          <KPIsEstoque
            produtosAtivos={contagensTotais?.total ?? null}
            produtosBaixoEstoque={contagensTotais?.estoqueBaixo ?? null}
            totalReservado={isHttpProdutoEnabled ? null : totalReservado}
            estoqueDisponivel={isHttpProdutoEnabled ? null : estoqueDisponivel}
            produtosRevenda={contagensTotais?.revenda ?? null}
            produtosProducao={contagensTotais?.producao ?? null}
            produtosAtivosState={resolveKpiCardState({
              hasContext: contextoValido,
              hasPermission: canSeeProdutosKpi,
              isLoading: contagensQuery.isLoading || (contagensQuery.isFetching && !contagensTotais && !contagensQuery.error),
              error: contagensQuery.error,
              value: contagensTotais?.total ?? null,
              readySubtitle: 'ativos',
              zeroSubtitle: '0 ativos (confirmado)',
              unavailableSubtitle: 'Total indisponível',
            })}
            revendaState={resolveKpiCardState({
              hasContext: contextoValido,
              hasPermission: canSeeProdutosKpi,
              isLoading: !isHttpProdutoEnabled && (contagensQuery.isLoading || (contagensQuery.isFetching && !contagensTotais && !contagensQuery.error)),
              error: contagensQuery.error,
              value: contagensTotais?.revenda ?? null,
              readySubtitle: 'produtos',
              zeroSubtitle: '0 produtos (confirmado)',
              unavailableSubtitle: isHttpProdutoEnabled ? 'Agregação pendente na API' : 'Total indisponível',
            })}
            producaoState={resolveKpiCardState({
              hasContext: contextoValido,
              hasPermission: canSeeProdutosKpi,
              isLoading: !isHttpProdutoEnabled && (contagensQuery.isLoading || (contagensQuery.isFetching && !contagensTotais && !contagensQuery.error)),
              error: contagensQuery.error,
              value: contagensTotais?.producao ?? null,
              readySubtitle: 'itens',
              zeroSubtitle: '0 itens (confirmado)',
              unavailableSubtitle: isHttpProdutoEnabled ? 'Agregação pendente na API' : 'Total indisponível',
            })}
            estoqueBaixoState={resolveKpiCardState({
              hasContext: contextoValido,
              hasPermission: canSeeProdutosKpi,
              isLoading: !isHttpProdutoEnabled && (contagensQuery.isLoading || (contagensQuery.isFetching && !contagensTotais && !contagensQuery.error)),
              error: contagensQuery.error,
              value: contagensTotais?.estoqueBaixo ?? null,
              readySubtitle: 'críticos',
              zeroSubtitle: '0 críticos (confirmado)',
              unavailableSubtitle: isHttpProdutoEnabled ? 'Agregação pendente na API' : 'Total indisponível',
            })}
            reservadoState={resolveKpiCardState({
              hasContext: contextoValido,
              hasPermission: canSeeEstoque,
              isLoading: !isHttpProdutoEnabled && (produtosKpisQuery.isLoading || (produtosKpisQuery.isFetching && !produtosKpisQuery.data && !produtosKpisQuery.error)),
              error: produtosKpisQuery.error,
              value: isHttpProdutoEnabled ? null : (produtosKpisQuery.data ? totalReservado : null),
              format: 'currency',
              readySubtitle: '',
              zeroSubtitle: 'Sem reserva',
              unavailableSubtitle: isHttpProdutoEnabled ? 'Agregação pendente na API' : 'Valor indisponível',
            })}
            disponivelState={resolveKpiCardState({
              hasContext: contextoValido,
              hasPermission: canSeeEstoque,
              isLoading: !isHttpProdutoEnabled && (produtosKpisQuery.isLoading || (produtosKpisQuery.isFetching && !produtosKpisQuery.data && !produtosKpisQuery.error)),
              error: produtosKpisQuery.error,
              value: isHttpProdutoEnabled ? null : (produtosKpisQuery.data ? estoqueDisponivel : null),
              format: 'currency',
              readySubtitle: '',
              zeroSubtitle: 'Sem saldo',
              unavailableSubtitle: isHttpProdutoEnabled ? 'Agregação pendente na API' : 'Valor indisponível',
            })}
          />
        </ModuleKPIs>
        <ModuleContent>
          {estaNoGrupo && (
            <Button
              onClick={() => {
                if (!contextoValido || !canTransferirEstoque) {
                  auditEstoqueAction('transferencia_entre_empresas_bloqueada', {
                    motivo: !contextoValido ? 'sem_contexto_grupo_empresa' : 'sem_permissao',
                    permissao: 'Estoque.Transferencias.criar',
                  }, 'seguranca', false);
                  return;
                }
                auditEstoqueAction('abrir_transferencia_entre_empresas', {
                  total_empresas_contexto: empresasDoGrupo?.length || 0,
                }, 'sensivel');
                openWindow(TransferenciaEntreEmpresasForm, {
                  empresasDoGrupo,
                  produtos: produtosParaKPIs,
                  windowMode: true
                }, {
                  title: '↔️ Transferência Entre Empresas',
                  width: 900,
                  height: 600
                });
              }}
              className="bg-blue-600 hover:bg-blue-700 mb-2"
              disabled={!contextoValido || !canTransferirEstoque}
              data-permission="Estoque.Transferencias.criar"
              data-action="Estoque.transferir_entre_empresas"
              size="sm"
            >
              <ArrowLeftRight className="w-3 h-3 mr-2" />
              Transferir entre Empresas
            </Button>
          )}
          <ModuleTabs
            listagem={<ModulosGridEstoque modules={allowedModules} onModuleClick={handleModuleClick} />}
          />
        </ModuleContent>
      </ModuleLayout>
      </div>
    </ErrorBoundary>
    </ProtectedSection>
  );
}
