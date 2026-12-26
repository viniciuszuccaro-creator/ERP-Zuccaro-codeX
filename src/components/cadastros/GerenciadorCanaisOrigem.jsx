import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import usePermissions from "@/components/lib/usePermissions";
import useContextoVisual from "@/components/lib/useContextoVisual";
import { isHttpBackendMode } from "@/api/base44Client";
import { readErpHttpSession } from "@/api/erpHttpSession";
import { central360SessionKey } from "@/api/httpApiClient";
import {
  buildParametrosOrigemQueryKey,
  buildPedidosUltimosOrigemQueryKey,
  isParametrosOrigemScopeCurrent,
  resolveParametrosOrigemKpiState,
  resolveParametrosOrigemMetricasKpiState,
  canExportParametrosOrigemMetricas,
} from "./parametrosOrigemScope";
import { 
  Activity, 
  CheckCircle, 
  AlertTriangle,
  Settings,
  Bolt,
  Shield,
  Download
} from "lucide-react";
import { toast } from "sonner";
import ExportButton from "@/components/ExportButton";

/** HTTP: sessão ERP. Legado/remoto: user.id — sem limpar token Base44 órfão. */
function readOrigemActorAndSession(user) {
  if (isHttpBackendMode) {
    const session = readErpHttpSession();
    const actorId = (typeof session?.actorId === 'string' && session.actorId.trim())
      || (typeof user?.id === 'string' && user.id.trim())
      || null;
    return { actorId, sessionKey: central360SessionKey(session?.token) };
  }
  const actorId = typeof user?.id === 'string' && user.id.trim() ? user.id.trim() : null;
  return { actorId, sessionKey: actorId ? `legacy-actor:${actorId}` : null };
}

/**
 * V21.6 - Gerenciador Avançado de Canais de Origem
 * Ativação/desativação rápida + insights + controle de acesso
 */
export default function GerenciadorCanaisOrigem({ windowMode = false }) {
  const { user, canEdit, hasPermission, isAdmin } = usePermissions();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, filterInContext, updateInContext } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const { actorId, sessionKey } = readOrigemActorAndSession(user);
  const contextoValido = Boolean(groupId || empresaId);
  const podeVer = hasPermission('Cadastros', 'ParametroOrigemPedido', 'visualizar')
    || hasPermission('Cadastros', 'Canais de Origem', 'visualizar')
    || hasPermission('Cadastros', null, 'visualizar');
  const podeEditar = canEdit('Cadastros', 'ParametroOrigemPedido')
    || canEdit('Cadastros', 'Canais de Origem')
    || canEdit('Cadastros', null)
    || (typeof isAdmin === 'function' ? isAdmin() : false)
    || user?.role === 'admin';
  const origemQueryKey = buildParametrosOrigemQueryKey({ groupId, empresaId, actorId, sessionKey });
  const pedidosQueryKey = buildPedidosUltimosOrigemQueryKey({ groupId, empresaId, actorId, sessionKey });
  const scopeExpected = { actorId, sessionKey, groupId, empresaId };

  const {
    data: parametros,
    isLoading,
    isError,
    error,
    isFetching,
  } = useQuery({
    queryKey: origemQueryKey,
    queryFn: async ({ signal }) => {
      const rows = await filterInContext('ParametroOrigemPedido', {}, 'canal', 500);
      if (signal?.aborted) {
        const err = new Error('PARAM_ORIGEM_ABORTED');
        err.name = 'AbortError';
        throw err;
      }
      const live = { ...readOrigemActorAndSession(user), groupId, empresaId };
      if (!isParametrosOrigemScopeCurrent(scopeExpected, live)) {
        throw new Error('PARAM_ORIGEM_STALE_SCOPE');
      }
      return rows;
    },
    enabled: contextoValido && podeVer && Boolean(actorId),
  });

  const {
    data: pedidos,
    isError: isErrorPedidos,
    isLoading: isLoadingPedidos,
    isFetching: isFetchingPedidos,
  } = useQuery({
    queryKey: pedidosQueryKey,
    queryFn: async ({ signal }) => {
      const rows = await filterInContext(
        'Pedido',
        empresaId ? { empresa_id: empresaId } : {},
        '-created_date',
        200,
      );
      if (signal?.aborted) {
        const err = new Error('PARAM_ORIGEM_PEDIDOS_ABORTED');
        err.name = 'AbortError';
        throw err;
      }
      const livePed = { ...readOrigemActorAndSession(user), groupId, empresaId };
      if (!isParametrosOrigemScopeCurrent(scopeExpected, livePed)) {
        throw new Error('PARAM_ORIGEM_PEDIDOS_STALE_SCOPE');
      }
      return rows;
    },
    enabled: contextoValido && podeVer && Boolean(actorId),
  });

  const lista = Array.isArray(parametros) ? parametros : [];
  const kpiState = resolveParametrosOrigemKpiState({
    contextoValido,
    podeVer,
    isLoading,
    isError,
    isFetching,
    dataDefined: parametros !== undefined,
  });
  const metricasKpiState = resolveParametrosOrigemMetricasKpiState({
    contextoValido,
    podeVer,
    isLoading,
    isError,
    isFetching,
    dataDefined: parametros !== undefined,
    pedidosIsError: isErrorPedidos,
    pedidosIsLoading: isLoadingPedidos,
    pedidosIsFetching: isFetchingPedidos,
    pedidosDataDefined: pedidos !== undefined,
  });
  const listaPedidos = metricasKpiState === 'ready' && Array.isArray(pedidos) ? pedidos : [];
  const contagemIndisponivel = kpiState !== 'ready';
  const metricasIndisponivel = metricasKpiState !== 'ready';
  const podeExportarMetricas = canExportParametrosOrigemMetricas(metricasKpiState);

  const toggleAtivo = useMutation({
    mutationFn: async ({ id, ativo }) => {
      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de alterar status.');
      if (!podeEditar) throw new Error('Sem permissão para alterar status de canais.');
      return updateInContext('ParametroOrigemPedido', id, { ativo });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parametros-origem-pedido'] });
      toast.success('Status atualizado!');
    },
    onError: (err) => {
      toast.error(err?.message || 'Falha ao atualizar status do canal.');
    },
  });

  // Calcular métricas por canal
  const calcularMetricas = (param) => {
    const origemMap = {
      'ERP': 'Manual',
      'Site': 'Site',
      'E-commerce': 'E-commerce',
      'Chatbot': 'Chatbot',
      'WhatsApp': 'WhatsApp',
      'Portal Cliente': 'Portal',
      'Marketplace': 'Marketplace',
      'API': 'API',
      'App Mobile': 'App'
    };

    const origemEsperada = origemMap[param.canal] || param.canal;
    
    const pedidosCanal = listaPedidos.filter(p => {
      const origemPedido = origemMap[p.origem_pedido] || p.origem_pedido;
      return origemPedido === param.canal || p.origem_pedido === origemEsperada;
    });

    const totalPedidos = pedidosCanal.length;
    const valorTotal = pedidosCanal.reduce((sum, p) => sum + (p.valor_total || 0), 0);
    const ultimos7dias = pedidosCanal.filter(p => {
      const diasAtras = (new Date() - new Date(p.created_date)) / (1000 * 60 * 60 * 24);
      return diasAtras <= 7;
    }).length;

    return { totalPedidos, valorTotal, ultimos7dias };
  };

  const CORES_BADGE = {
    blue: 'bg-blue-100 text-blue-700 border-blue-300',
    green: 'bg-green-100 text-green-700 border-green-300',
    purple: 'bg-purple-100 text-purple-700 border-purple-300',
    orange: 'bg-orange-100 text-orange-700 border-orange-300',
    red: 'bg-red-100 text-red-700 border-red-300',
    yellow: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    pink: 'bg-pink-100 text-pink-700 border-pink-300',
    cyan: 'bg-cyan-100 text-cyan-700 border-cyan-300'
  };

  const containerClass = windowMode 
    ? "w-full h-full overflow-auto p-6" 
    : "";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!contextoValido || !podeVer) {
    return (
      <div className={containerClass}>
        <Alert className="border-slate-300 bg-slate-50">
          <AlertDescription className="text-sm text-slate-700">
            Contexto de grupo/empresa e permissão são obrigatórios. Contagens indisponíveis não são zero.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={containerClass}>
        <Alert className="border-red-300 bg-red-50">
          <AlertDescription className="text-sm text-red-700">
            Falha ao carregar canais: {error?.message || 'erro desconhecido'}. Contagens não são zero.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const canaisAtivos = lista.filter(p => p.ativo);
  const kpiLabel = (value) => (contagemIndisponivel ? '—' : value);
  const kpiPedidosLabel = (value) => (metricasIndisponivel ? '—' : value);
  const metricasLabel = (value) => (metricasIndisponivel ? '—' : value);

  return (
    <div className={containerClass}>
      
      {/* Header KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Total Canais</p>
                <p className="text-2xl font-bold text-blue-600" data-testid="gerenciador-origem-kpi-total">{kpiLabel(lista.length)}</p>
              </div>
              <Settings className="w-8 h-8 text-blue-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Canais Ativos</p>
                <p className="text-2xl font-bold text-green-600" data-testid="gerenciador-origem-kpi-ativos">{kpiLabel(canaisAtivos.length)}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Automáticos</p>
                <p className="text-2xl font-bold text-sky-600" data-testid="gerenciador-origem-kpi-auto">
                  {kpiLabel(lista.filter(p => p.tipo_criacao === 'Automático' || p.tipo_criacao === 'Misto').length)}
                </p>
              </div>
              <Bolt className="w-8 h-8 text-sky-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-600">Pedidos (últimos 200)</p>
                <p className="text-2xl font-bold text-orange-600" data-testid="gerenciador-origem-kpi-pedidos">{kpiPedidosLabel(listaPedidos.length)}</p>
              </div>
              <Activity className="w-8 h-8 text-orange-600 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerta se nenhum canal ativo */}
      {!contagemIndisponivel && canaisAtivos.length === 0 && (
        <Alert className="mb-6 border-orange-300 bg-orange-50">
          <AlertTriangle className="w-4 h-4 text-orange-600" />
          <AlertDescription className="text-sm text-orange-800">
            Nenhum canal está ativo. Ative pelo menos um canal para começar a rastrear origens de pedidos.
          </AlertDescription>
        </Alert>
      )}

      {/* Lista de Canais com Toggle Rápido */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600" />
            Canais Configurados
          </h3>
          <ExportButton
            data={podeExportarMetricas
              ? lista.map(p => ({ ...calcularMetricas(p), canal: p.canal, nome: p.nome, ativo: p.ativo }))
              : []}
            filename="canais-origem-status"
            className="bg-green-600 hover:bg-green-700"
            disabled={!podeExportarMetricas}
            title={podeExportarMetricas ? undefined : 'Aguarde pedidos válidos antes de exportar (pendência/erro ≠ zero).'}
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar Status
          </ExportButton>
        </div>

        <div className="space-y-2">
          {lista.map((param) => {
            const metricas = calcularMetricas(param);
            const temAtividade = metricas.ultimos7dias > 0;

            return (
              <Card 
                key={param.id} 
                className={`transition-all ${param.ativo ? 'border-l-4' : 'opacity-60'}`}
                style={param.ativo ? { borderLeftColor: CORES_BADGE[param.cor_badge]?.replace('bg-', '#') } : {}}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    
                    {/* Info do Canal */}
                    <div className="flex items-center gap-3 flex-1">
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                        param.ativo 
                          ? `bg-${param.cor_badge}-100` 
                          : 'bg-slate-100'
                      }`}>
                        {param.tipo_criacao === 'Automático' || param.tipo_criacao === 'Misto' ? (
                          <Bolt className="w-6 h-6 text-slate-600" />
                        ) : (
                          <Settings className="w-6 h-6 text-slate-600" />
                        )}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-slate-900">{param.nome}</h4>
                          <Badge className={CORES_BADGE[param.cor_badge] || CORES_BADGE.blue}>
                            {param.canal}
                          </Badge>
                        </div>

                        <div className="flex gap-2 flex-wrap">
                          <Badge variant="outline" className="text-xs">
                            {param.tipo_criacao}
                          </Badge>
                          
                          {param.bloquear_edicao_automatico && (
                            <Badge variant="outline" className="text-xs">
                              🔒 Auto-bloqueio
                            </Badge>
                          )}

                          {!metricasIndisponivel && temAtividade && (
                            <Badge className="bg-green-600 text-white text-xs">
                              <Activity className="w-3 h-3 mr-1" />
                              {metricas.ultimos7dias} pedidos (7d)
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Métricas Rápidas */}
                    <div className="hidden md:flex gap-6 text-center">
                      <div>
                        <p className="text-xs text-slate-600">Total</p>
                        <p className="text-lg font-bold text-blue-600">{metricasLabel(metricas.totalPedidos)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Valor</p>
                        <p className="text-lg font-bold text-green-600">
                          {metricasIndisponivel ? '—' : `R$ ${(metricas.valorTotal / 1000).toFixed(0)}k`}
                        </p>
                      </div>
                    </div>

                    {/* Toggle Ativo/Inativo */}
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-xs text-slate-600">Status</p>
                        <p className={`text-sm font-semibold ${param.ativo ? 'text-green-600' : 'text-red-600'}`}>
                          {param.ativo ? 'Ativo' : 'Inativo'}
                        </p>
                      </div>
                      
                      <Switch
                        checked={!!param.ativo}
                        onCheckedChange={(checked) => {
                          if (!podeEditar) {
                            toast.error('Sem permissão para alterar status de canais');
                            return;
                          }
                          toggleAtivo.mutate({ id: param.id, ativo: checked });
                        }}
                        disabled={toggleAtivo.isPending || !podeEditar}
                        data-permission="Cadastros.ParametroOrigemPedido.editar"
                        aria-label={`Canal ${param.nome}`}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Insights IA sobre Configuração */}
      <Card className="mt-6 border-sky-300 bg-gradient-to-r from-sky-50 to-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bolt className="w-5 h-5 text-sky-600" />
            🤖 Insights Inteligentes de Configuração
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(() => {
            const insights = [];

            if (metricasIndisponivel) {
              insights.push({
                tipo: 'info',
                texto: metricasKpiState === 'loading'
                  ? 'Métricas de pedidos ainda carregando — insights de volume não são zero.'
                  : metricasKpiState === 'error'
                    ? 'Falha ao carregar pedidos — insights de volume indisponíveis (≠ zero).'
                    : 'Contexto de pedidos indisponível para insights de volume.',
              });
            }

            // Insight: Canais sem atividade (só com Pedido ready)
            const canaisSemAtividade = metricasIndisponivel ? [] : lista.filter(p => {
              const metricas = calcularMetricas(p);
              return p.ativo && metricas.ultimos7dias === 0;
            });

            if (canaisSemAtividade.length > 0) {
              insights.push({
                tipo: 'warning',
                texto: `${canaisSemAtividade.length} canal(is) ativo(s) sem pedidos nos últimos 7 dias — considere desativar ou investigar`
              });
            }

            // Insight: Potencial de automação
            const canaisManuaisComVolume = metricasIndisponivel ? [] : lista.filter(p => {
              const metricas = calcularMetricas(p);
              return p.tipo_criacao === 'Manual' && metricas.totalPedidos > 10;
            });

            if (canaisManuaisComVolume.length > 0) {
              insights.push({
                tipo: 'info',
                texto: `${canaisManuaisComVolume.length} canal(is) manual(is) com alto volume — considere implementar automação (tipo Misto)`
              });
            }

            // Insight: Taxa de automação
            const canaisAutomaticos = lista.filter(p =>
              p.tipo_criacao === 'Automático' || p.tipo_criacao === 'Misto'
            ).length;
            const taxaAutomacao = lista.length > 0
              ? (canaisAutomaticos / lista.length) * 100
              : 0;

            if (taxaAutomacao < 50) {
              insights.push({
                tipo: 'info',
                texto: `Taxa de automação: ${taxaAutomacao.toFixed(0)}% — você pode aumentar convertendo canais manuais em automáticos`
              });
            } else {
              insights.push({
                tipo: 'success',
                texto: `Taxa de automação: ${taxaAutomacao.toFixed(0)}% — excelente nível de automação`
              });
            }

            // Insight: Canais bloqueados
            const canaisBloqueados = lista.filter(p => p.bloquear_edicao_automatico).length;
            if (canaisBloqueados === lista.length && lista.length > 0) {
              insights.push({
                tipo: 'success',
                texto: `100% dos canais estão com bloqueio de edição automática ativo`
              });
            }

            return insights.map((insight, idx) => (
              <Alert 
                key={idx} 
                className={`${
                  insight.tipo === 'success' ? 'border-green-300 bg-green-50' :
                  insight.tipo === 'warning' ? 'border-orange-300 bg-orange-50' :
                  'border-blue-300 bg-blue-50'
                }`}
              >
                <AlertDescription className="text-sm">
                  {insight.texto}
                </AlertDescription>
              </Alert>
            ));
          })()}
        </CardContent>
      </Card>

      {/* Controle de Acesso */}
      <Card className="mt-6 border-slate-300">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="w-5 h-5 text-slate-600" />
            Controle de Acesso
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription className="text-sm text-slate-600">
              Ativar/desativar canais exige permissão de edição em Cadastros / Parâmetro de Origem (ou perfil admin).
              Sem permissão, o toggle permanece desabilitado (fail-closed).
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

    </div>
  );
}
