/// <reference path="../lib/browserRuntimeContracts.d.ts" />
import React, { useState } from "react";
import { formatPedidoDecisionDate, pedidoDecisionSortMs } from "@/api/localEntityReadApi";
import {
  CENTRAL_APROVACOES_LIST_LIMIT,
  formatCentralAprovacoesKpi,
  invalidateCentralAprovacoesQueries,
  resolveCentralAprovacoesCoverage,
  resolveCentralAprovacoesHistoryRows,
  resolveCentralAprovacoesHistoryState,
  resolveCentralAprovacoesListState,
} from "./centralAprovacoesQueryPolicy";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingDown,
  ShieldCheck,
  Zap
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useWindow } from "@/components/lib/useWindow";
import AnalisePedidoAprovacao from "./AnalisePedidoAprovacao";
import AutomacaoFluxoPedido from "./AutomacaoFluxoPedido";
import ConciliacaoFinanceiraAprovacoesTab from "./ConciliacaoFinanceiraAprovacoesTab";
import { AprovacoesPlaceholder, CentralAprovacoesShell } from "./CentralAprovacoesLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { validarLimiteCredito } from "@/components/lib/useFluxoPedido";
import { resolveConciliacaoCentralTabs } from "./conciliacaoFinanceiraUiPolicy";

/**
 * 🔐 CENTRAL DE APROVAÇÕES V21.5
 * Gerenciamento unificado de aprovações (descontos, crédito, duplicatas)
 */
function CentralAprovacoesManager({ windowMode = false, initialTab = "descontos", empresaId = null }) {
  // V21.6: Multi-empresa
  const [activeTab, setActiveTab] = useState(initialTab);
  const [aprovacaoDialogOpen, setAprovacaoDialogOpen] = useState(false);
  const [pedidoSelecionado, setPedidoSelecionado] = useState(null);
  const [comentariosAprovacao, setComentariosAprovacao] = useState("");

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { openWindow } = useWindow();
  const { user } = useUser();
  const { filterInContext, updateInContext, createInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaContextoId = empresaId || (contexto === "empresa" ? empresaAtual?.id : null);
  const contextoValido = contexto === "grupo" ? Boolean(groupId) : Boolean(groupId && empresaContextoId);
  const podeVisualizarAprovacoes =
    hasPermission("Comercial", "Pedido", "visualizar") ||
    hasPermission("Comercial", "Pedido", "aprovar") ||
    hasPermission("Comercial.Pedido.visualizar") ||
    hasPermission("Comercial.Pedido.aprovar");
  const podeEditarAprovacoes =
    hasPermission("Comercial", "Pedido", "aprovar") ||
    hasPermission("Comercial.Pedido.aprovar");
  const podeRevisarConciliacao =
    hasPermission("Financeiro", "Migracao", "conciliar") ||
    hasPermission("Financeiro.Migracao.conciliar");
  const podeAprovarConciliacao =
    hasPermission("Financeiro", "Migracao", "aprovar") ||
    hasPermission("Financeiro.Migracao.aprovar");
  const podeVisualizarConciliacao = podeRevisarConciliacao || podeAprovarConciliacao;
  const podeRevisarConciliacaoFiscal =
    hasPermission("Fiscal", "Migracao", "conciliar") ||
    hasPermission("Fiscal.Migracao.conciliar");
  const podeAprovarConciliacaoFiscal =
    hasPermission("Fiscal", "Migracao", "aprovar") ||
    hasPermission("Fiscal.Migracao.aprovar");
  const podeVisualizarConciliacaoFiscal = podeRevisarConciliacaoFiscal || podeAprovarConciliacaoFiscal;
  const podeVisualizarCentral = podeVisualizarAprovacoes || podeVisualizarConciliacao || podeVisualizarConciliacaoFiscal;
  const { tabVisivel, totalTabs } = resolveConciliacaoCentralTabs({
    activeTab,
    canViewApprovals: podeVisualizarAprovacoes,
    canReviewFinance: podeRevisarConciliacao,
    canApproveFinance: podeAprovarConciliacao,
    canReviewFiscal: podeRevisarConciliacaoFiscal,
    canApproveFiscal: podeAprovarConciliacaoFiscal,
  });
  const consultaHabilitada = Boolean(contextoValido && podeVisualizarAprovacoes);

  /**
   * @param {{
   *   acao: string,
   *   pedido?: Record<string, any>|null,
   *   descricao: string,
   *   sucesso?: boolean,
   *   detalhes?: Record<string, any>
   * }} params
   */
  const auditAprovacao = async ({ acao, pedido = null, descricao, sucesso = true, detalhes = {} }) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.email || "Sistema",
        usuario_id: user?.id || null,
        acao,
        modulo: "Comercial",
        entidade: "Pedido",
        registro_id: pedido?.id || detalhes?.pedido_id || null,
        descricao,
        empresa_id: pedido?.empresa_id || empresaContextoId,
        group_id: pedido?.group_id || pedido?.grupo_id || groupId,
        grupo_id: pedido?.grupo_id || pedido?.group_id || groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        sucesso,
        detalhes: {
          origem: "CentralAprovacoesManager",
          contexto,
          numero_pedido: pedido?.numero_pedido,
          status_anterior: pedido?.status,
          status_aprovacao_anterior: pedido?.status_aprovacao,
          ...detalhes
        },
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.error("[CentralAprovacoesManager] Falha ao auditar aprovacao", {
        error: error?.message || String(error),
        acao,
        pedido_id: pedido?.id || detalhes?.pedido_id || null,
        group_id: pedido?.group_id || pedido?.grupo_id || groupId,
        empresa_id: pedido?.empresa_id || empresaContextoId,
      });
    }
  };

  // Filtrar status_aprovacao no servidor antes do limite 500 (pendente após 500 aprovados não some).
  // Aprovados/negados: ordenar por data_aprovacao no servidor — pedido antigo com decisão recente não some no teto 500.
  // Sem persistir sort: consultas paralelas + finally de restore sequestravam sort_Pedido (usePersistedSort).
  const pedidoScopeFilter = empresaContextoId ? { empresa_id: empresaContextoId } : {};
  const filterPedidoSemPersistirSort = (criterios, order, limit) =>
    filterInContext('Pedido', criterios, order, limit, 'empresa_id', { persistSort: false });
  const pedidosPendentesQuery = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", CENTRAL_APROVACOES_LIST_LIMIT),
    enabled: consultaHabilitada,
  });
  const pedidosAprovadosQuery = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", CENTRAL_APROVACOES_LIST_LIMIT),
    enabled: consultaHabilitada,
  });
  const pedidosNegadosQuery = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", CENTRAL_APROVACOES_LIST_LIMIT),
    enabled: consultaHabilitada,
  });
  const pedidosPendentes = Array.isArray(pedidosPendentesQuery.data) ? pedidosPendentesQuery.data : [];
  const pedidosAprovados = Array.isArray(pedidosAprovadosQuery.data) ? pedidosAprovadosQuery.data : [];
  const pedidosNegados = Array.isArray(pedidosNegadosQuery.data) ? pedidosNegadosQuery.data : [];
  const pendentesState = resolveCentralAprovacoesListState({
    contextoValido: consultaHabilitada,
    isLoading: pedidosPendentesQuery.isLoading,
    isError: pedidosPendentesQuery.isError,
    isSuccess: pedidosPendentesQuery.isSuccess,
    rows: pedidosPendentesQuery.data,
  });
  const aprovadosState = resolveCentralAprovacoesListState({
    contextoValido: consultaHabilitada,
    isLoading: pedidosAprovadosQuery.isLoading,
    isError: pedidosAprovadosQuery.isError,
    isSuccess: pedidosAprovadosQuery.isSuccess,
    rows: pedidosAprovadosQuery.data,
  });
  const negadosState = resolveCentralAprovacoesListState({
    contextoValido: consultaHabilitada,
    isLoading: pedidosNegadosQuery.isLoading,
    isError: pedidosNegadosQuery.isError,
    isSuccess: pedidosNegadosQuery.isSuccess,
    rows: pedidosNegadosQuery.data,
  });
  const pendentesCoverage = resolveCentralAprovacoesCoverage({ rowCount: pedidosPendentes.length });
  const aprovadosCoverage = resolveCentralAprovacoesCoverage({ rowCount: pedidosAprovados.length });
  const negadosCoverage = resolveCentralAprovacoesCoverage({ rowCount: pedidosNegados.length });
  const historicoState = resolveCentralAprovacoesHistoryState({
    aprovadosState,
    negadosState,
    rowCount: pedidosAprovados.length + pedidosNegados.length,
  });

  // Listas separadas: mesclar e ordenar por data para o histórico (senão 20 aprovados escondem negados recentes).
  // Mesma regra do sort local antes do teto 500: data_aprovacao → updated_date → created_date.
  const historicoAprovacoesDesconto = [...pedidosAprovados, ...pedidosNegados]
    .sort((a, b) => pedidoDecisionSortMs(b) - pedidoDecisionSortMs(a))
    .slice(0, 20);
  const historicoLinhas = resolveCentralAprovacoesHistoryRows({
    historyState: historicoState,
    rows: historicoAprovacoesDesconto,
  });

  // V21.6: APROVAÇÃO COM FECHAMENTO AUTOMÁTICO OPCIONAL
  const aprovarPedidoMutation = useMutation({
    mutationFn: async (/** @type {{pedidoId: string, dados: {valorFinal?: number, descontoGeralPercentual?: number, descontoGeralValor?: number, margemMedia?: number, comentarios?: string, itensAtualizados?: (Record<string, unknown> & {tipo: string})[]}, executarFechamento?: boolean}} */ { pedidoId, dados, executarFechamento = false }) => {
      if (!contextoValido || !podeEditarAprovacoes) {
        await auditAprovacao({
          acao: "Aprovacao bloqueada",
          descricao: "Bloqueio ao aprovar pedido na central de aprovacoes",
          sucesso: false,
          detalhes: { pedido_id: pedidoId, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", executarFechamento }
        });
        throw new Error("Sem contexto ou permissao para aprovar pedido.");
      }

      const pedidosCompletos = await filterInContext("Pedido", { id: pedidoId }, undefined, 1);
      const pedido = pedidosCompletos[0];
      if (!pedido) {
        throw new Error("Pedido nao encontrado no contexto.");
      }

      const pedidoParaCredito = {
        ...pedido,
        valor_total: dados.valorFinal || pedido.valor_total || 0,
      };
      const credito = await validarLimiteCredito(pedidoParaCredito, {
        groupId: pedido.group_id || pedido.grupo_id || groupId,
        empresaId: pedido.empresa_id || empresaContextoId,
      }, {
        permitirOverride: hasPermission("Comercial", "Pedido", "aprovar") || hasPermission("Comercial.Pedido.aprovar"),
      });
      if (!credito.aprovado) {
        await auditAprovacao({
          acao: "Aprovacao bloqueada",
          pedido,
          descricao: "Bloqueio por limite de credito na central de aprovacoes",
          sucesso: false,
          detalhes: { pedido_id: pedidoId, motivo: credito.motivo, credito }
        });
        throw new Error(credito.motivo || "Limite de credito insuficiente.");
      }

      const itensRevendaAtualizados = [];
      const itensArmadoAtualizados = [];
      const itensCorteAtualizados = [];

      if (dados.itensAtualizados) {
        dados.itensAtualizados.forEach(item => {
          if (item.tipo === "Revenda") itensRevendaAtualizados.push(item);
          else if (item.tipo === "Armado Padrão") itensArmadoAtualizados.push(item);
          else if (item.tipo === "Corte e Dobra") itensCorteAtualizados.push(item);
        });
      }

      // Atualizar pedido com aprovação
      await updateInContext("Pedido", pedidoId, {
        status_aprovacao: "aprovado",
        status: "Aprovado",
        usuario_aprovador_id: user?.id,
        data_aprovacao: new Date().toISOString(),
        desconto_aprovado_percentual: dados.descontoGeralPercentual || 0,
        desconto_geral_pedido_percentual: dados.descontoGeralPercentual || 0,
        desconto_geral_pedido_valor: dados.descontoGeralValor || 0,
        valor_total: dados.valorFinal || 0,
        margem_aplicada_vendedor: dados.margemMedia || 0,
        comentarios_aprovacao: dados.comentarios || "",
        ...(itensRevendaAtualizados.length > 0 && { itens_revenda: itensRevendaAtualizados }),
        ...(itensArmadoAtualizados.length > 0 && { itens_armado_padrao: itensArmadoAtualizados }),
        ...(itensCorteAtualizados.length > 0 && { itens_corte_dobra: itensCorteAtualizados }),
      });
      await auditAprovacao({
        acao: executarFechamento ? "Aprovacao com fechamento" : "Aprovacao",
        pedido,
        descricao: executarFechamento ? "Pedido aprovado com solicitacao de fechamento automatico" : "Pedido aprovado pela central de aprovacoes",
        detalhes: {
          executarFechamento,
          desconto_percentual: dados.descontoGeralPercentual || 0,
          desconto_valor: dados.descontoGeralValor || 0,
          valor_final: dados.valorFinal || 0,
          margem_media: dados.margemMedia || 0,
          status_novo: "Aprovado",
          status_aprovacao_novo: "aprovado"
        }
      });

      // V21.6: Se solicitado, executar fechamento completo
      if (executarFechamento) {
        const pedidoAtualizado = await filterInContext("Pedido", { id: pedidoId }, undefined, 1);
        return { pedido: pedidoAtualizado[0], executarFechamento: true };
      }

      return { pedido: null, executarFechamento: false };
    },
    onSuccess: (resultado) => {
      invalidateCentralAprovacoesQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.invalidateQueries({ queryKey: ['movimentacoes'] });
      queryClient.invalidateQueries({ queryKey: ['contas-receber'] });
      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      
      toast({ title: "✅ Desconto aprovado!" });
      setAprovacaoDialogOpen(false);
      setPedidoSelecionado(null);

      // V21.6: Se deve executar fechamento, abrir modal de automação
      if (resultado.executarFechamento && resultado.pedido) {
        void auditAprovacao({
          acao: "Automacao de fechamento aberta",
          pedido: resultado.pedido,
          descricao: "Abrir automacao de fechamento apos aprovacao",
          detalhes: { executarFechamento: true }
        });
        setTimeout(() => {
          if (window.__currentOpenWindow) {
            window.__currentOpenWindow(
              AutomacaoFluxoPedido,
              { 
                pedido: resultado.pedido,
                windowMode: true,
                autoExecute: true,
                onComplete: () => {
                  toast({ title: "✅ Pedido fechado automaticamente!" });
                }
              },
              {
                title: `🚀 Automação - ${resultado.pedido.numero_pedido}`,
                width: 1200,
                height: 700
              }
            );
          }
        }, 200);
      }
    },
    onError: (error) => {
      toast({ title: "❌ Erro ao aprovar", description: error.message, variant: "destructive" });
    }
  });

  const negarPedidoMutation = useMutation({
    mutationFn: async (/** @type {{pedidoId: string, comentarios: string}} */ { pedidoId, comentarios }) => {
      if (!contextoValido || !podeEditarAprovacoes) {
        await auditAprovacao({
          acao: "Negacao bloqueada",
          descricao: "Bloqueio ao negar pedido na central de aprovacoes",
          sucesso: false,
          detalhes: { pedido_id: pedidoId, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada" }
        });
        throw new Error("Sem contexto ou permissao para negar pedido.");
      }
      const pedidosCompletos = await filterInContext("Pedido", { id: pedidoId }, undefined, 1);
      const pedido = pedidosCompletos[0];

      await updateInContext("Pedido", pedidoId, {
        status_aprovacao: "negado",
        usuario_aprovador_id: user?.id,
        data_aprovacao: new Date().toISOString(),
        comentarios_aprovacao: comentarios
      });
      await auditAprovacao({
        acao: "Negacao",
        pedido,
        descricao: "Pedido negado pela central de aprovacoes",
        detalhes: {
          comentarios,
          status_aprovacao_novo: "negado"
        }
      });
    },
    onSuccess: () => {
      invalidateCentralAprovacoesQueries(queryClient);
      toast({ title: "❌ Desconto negado" });
      setAprovacaoDialogOpen(false);
      setPedidoSelecionado(null);
    }
  });

  return (
    <CentralAprovacoesShell
      windowMode={windowMode}
      contextoValido={contextoValido}
      acessoPermitido={podeVisualizarCentral}
    >
      <Tabs value={tabVisivel} onValueChange={setActiveTab} className="w-full">
        <TabsList className={`grid h-auto w-full grid-cols-1 ${totalTabs > 1 ? "sm:grid-cols-2" : ""} ${totalTabs >= 3 ? "lg:grid-cols-3" : ""} ${totalTabs >= 4 ? "xl:grid-cols-4" : ""} ${totalTabs >= 5 ? "2xl:grid-cols-5" : ""}`}>
          {podeVisualizarAprovacoes && (
            <>
              <TabsTrigger value="descontos">Descontos</TabsTrigger>
              <TabsTrigger value="limite">Limite de Crédito</TabsTrigger>
              <TabsTrigger value="duplicatas">Duplicatas Vencidas</TabsTrigger>
            </>
          )}
          {podeVisualizarConciliacao && (
            <TabsTrigger value="conciliacao" data-action="visualizar-conciliacao-financeira">
              Conciliação financeira
            </TabsTrigger>
          )}
          {podeVisualizarConciliacaoFiscal && (
            <TabsTrigger value="conciliacao-fiscal" data-action="visualizar-conciliacao-fiscal">
              Conciliação fiscal
            </TabsTrigger>
          )}
        </TabsList>
        
        <TabsContent value="descontos">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 mt-4">
            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-600 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-orange-600" />
                  Pendentes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-orange-600">
                  {formatCentralAprovacoesKpi({ state: pendentesState, rowCount: pedidosPendentes.length })}
                </div>
                {pendentesCoverage.amostraLimitada && pendentesState === 'ready' && (
                  <p className="text-xs text-orange-700 mt-1">{pendentesCoverage.badge}</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  Aprovados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-600">
                  {formatCentralAprovacoesKpi({ state: aprovadosState, rowCount: pedidosAprovados.length })}
                </div>
                {aprovadosCoverage.amostraLimitada && aprovadosState === 'ready' && (
                  <p className="text-xs text-green-700 mt-1">{aprovadosCoverage.badge}</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-slate-600 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-600" />
                  Negados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-600">
                  {formatCentralAprovacoesKpi({ state: negadosState, rowCount: pedidosNegados.length })}
                </div>
                {negadosCoverage.amostraLimitada && negadosState === 'ready' && (
                  <p className="text-xs text-red-700 mt-1">{negadosCoverage.badge}</p>
                )}
              </CardContent>
            </Card>
          </div>
          
          <Card className="border-0 shadow-md">
            <CardHeader className="bg-orange-50 border-b">
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-orange-600" />
                Pedidos Pendentes de Aprovação de Desconto
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Valor Total</TableHead>
                    <TableHead>Desconto Solicitado</TableHead>
                    <TableHead>Margem Após Desconto</TableHead>
                    <TableHead>Vendedor</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pedidosPendentes.map(pedido => {
                    const margemAposDesconto = pedido.margem_aplicada_vendedor || 0;
                    const corMargem = margemAposDesconto < 5 ? "text-red-600" : margemAposDesconto < 10 ? "text-yellow-600" : "text-green-600";
                    
                    return (
                      <TableRow key={pedido.id} className="hover:bg-slate-50">
                        <TableCell className="font-semibold">{pedido.numero_pedido}</TableCell>
                        <TableCell>{pedido.cliente_nome}</TableCell>
                        <TableCell className="font-bold">
                          R$ {(pedido.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-orange-100 text-orange-700">
                            <TrendingDown className="w-3 h-3 mr-1" />
                            {pedido.desconto_solicitado_percentual || 0}%
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className={`font-bold ${corMargem}`}>
                            {margemAposDesconto.toFixed(2)}%
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {pedido.vendedor || '-'}
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(pedido.created_date).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => {
                                void auditAprovacao({
                                  acao: "Analise iniciada",
                                  pedido,
                                  descricao: "Abrir analise de aprovacao de pedido",
                                  detalhes: { executarFechamento: false }
                                });
                                openWindow(
                                  AnalisePedidoAprovacao,
                                  {
                                    pedido,
                                    onAprovar: (dados) => {
                                      aprovarPedidoMutation.mutate({
                                        pedidoId: pedido.id,
                                        dados,
                                        executarFechamento: false
                                      });
                                    },
                                    onNegar: (comentarios) => {
                                      if (!comentarios.trim()) {
                                        toast({ title: "⚠️ Informe o motivo da negação", variant: "destructive" });
                                        return;
                                      }
                                      negarPedidoMutation.mutate({
                                        pedidoId: pedido.id,
                                        comentarios
                                      });
                                    },
                                    windowMode: true
                                  },
                                  {
                                    title: `🔐 Análise: ${pedido.numero_pedido}`,
                                    width: 1400,
                                    height: 800
                                  }
                                );
                              }}
                              className="bg-orange-600 hover:bg-orange-700"
                              disabled={!contextoValido || !podeEditarAprovacoes}
                              data-permission="Comercial.Pedido.aprovar"
                              data-action="analisar-aprovacao-desconto"
                              data-context-required="true"
                              data-sensitive="true"
                            >
                              <ShieldCheck className="w-4 h-4 mr-1" />
                              Analisar
                            </Button>

                            {/* V21.6 NOVO: Aprovar + Fechar Automático */}
                            <Button
                              size="sm"
                              onClick={() => {
                                void auditAprovacao({
                                  acao: "Analise com fechamento iniciada",
                                  pedido,
                                  descricao: "Abrir analise para aprovar e fechar pedido",
                                  detalhes: { executarFechamento: true }
                                });
                                openWindow(
                                  AnalisePedidoAprovacao,
                                  {
                                    pedido,
                                    onAprovar: (dados) => {
                                      aprovarPedidoMutation.mutate({
                                        pedidoId: pedido.id,
                                        dados,
                                        executarFechamento: true
                                      });
                                    },
                                    onNegar: (comentarios) => {
                                      if (!comentarios.trim()) {
                                        toast({ title: "⚠️ Informe o motivo da negação", variant: "destructive" });
                                        return;
                                      }
                                      negarPedidoMutation.mutate({
                                        pedidoId: pedido.id,
                                        comentarios
                                      });
                                    },
                                    windowMode: true
                                  },
                                  {
                                    title: `🔐 Análise: ${pedido.numero_pedido}`,
                                    width: 1400,
                                    height: 800
                                  }
                                );
                              }}
                              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
                              disabled={!contextoValido || !podeEditarAprovacoes}
                              title="Aprovar e Fechar Pedido Automaticamente"
                              data-permission="Comercial.Pedido.aprovar"
                              data-action="aprovar-e-fechar-pedido"
                              data-context-required="true"
                              data-sensitive="true"
                            >
                              <Zap className="w-4 h-4 mr-1" />
                              Aprovar + Fechar
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {pendentesState === 'unavailable' && (
                <div className="text-center py-12 text-slate-500">
                  <Clock className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Pendentes indisponíveis. A consulta falhou ou o contexto não está válido.</p>
                </div>
              )}
              {pendentesState === 'empty' && (
                <div className="text-center py-12 text-slate-500">
                  <Clock className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Nenhum pedido pendente de aprovação de desconto</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-md mt-6">
            <CardHeader className="bg-slate-50 border-b">
              <CardTitle>Histórico de Aprovações de Desconto</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Desconto</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Aprovador</TableHead>
                    <TableHead>Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historicoLinhas.map(pedido => (
                    <TableRow key={pedido.id} className="hover:bg-slate-50">
                      <TableCell className="font-semibold">{pedido.numero_pedido}</TableCell>
                      <TableCell>{pedido.cliente_nome}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {pedido.desconto_aprovado_percentual || pedido.desconto_solicitado_percentual || 0}%
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {pedido.status_aprovacao === "aprovado" ? (
                          <Badge className="bg-green-100 text-green-700">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Aprovado
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700">
                            <XCircle className="w-3 h-3 mr-1" />
                            Negado
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {pedido.usuario_aprovador_id || '-'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatPedidoDecisionDate(pedido.data_aprovacao)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {historicoState === 'loading' && (
                <div className="text-center py-12 text-slate-500">
                  <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Carregando histórico…</p>
                </div>
              )}
              {historicoState === 'unavailable' && (
                <div className="text-center py-12 text-slate-500">
                  <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Histórico indisponível. A consulta falhou ou o contexto não está válido.</p>
                </div>
              )}
              {historicoState === 'empty' && (
                <div className="text-center py-12 text-slate-500">
                  <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Nenhuma aprovação registrada</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="limite">
          <AprovacoesPlaceholder tipo="limite" />
        </TabsContent>

        <TabsContent value="duplicatas">
          <AprovacoesPlaceholder tipo="duplicatas" />
        </TabsContent>

        {podeVisualizarConciliacao && (
          <TabsContent value="conciliacao">
            <ConciliacaoFinanceiraAprovacoesTab
              groupId={groupId}
              empresaId={empresaContextoId}
              contexto={contexto}
              user={user}
              canReview={podeRevisarConciliacao}
              canApprove={podeAprovarConciliacao}
            />
          </TabsContent>
        )}
        {podeVisualizarConciliacaoFiscal && (
          <TabsContent value="conciliacao-fiscal">
            <ConciliacaoFinanceiraAprovacoesTab
              groupId={groupId}
              empresaId={empresaContextoId}
              contexto={contexto}
              user={user}
              canReview={podeRevisarConciliacaoFiscal}
              canApprove={podeAprovarConciliacaoFiscal}
              domain="fiscal"
            />
          </TabsContent>
        )}
      </Tabs>
    </CentralAprovacoesShell>
  );
}

export default CentralAprovacoesManager;
