import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import {
  ORIGEM_QUERY_LIMIT,
  ORIGEM_ENTITY_LIST_CAP,
} from "@/components/relatorios/RelatorioPedidosPorOrigem";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";
import { 
  Bolt, 
  TrendingUp, 
  ShoppingCart, 
  CheckCircle, 
  AlertCircle,
  Activity,
  Download
} from "lucide-react";
import ExportButton from "@/components/ExportButton";
import { base44 } from "@/api/base44Client";

const ORIGEM_TO_CANAL_MAP = {
  Manual: 'ERP',
  Site: 'Site',
  'E-commerce': 'E-commerce',
  Chatbot: 'Chatbot',
  WhatsApp: 'WhatsApp',
  Portal: 'Portal Cliente',
  Marketplace: 'Marketplace',
  API: 'API',
  App: 'App Mobile',
};

const isPedidoCancelado = (pedido) =>
  String(pedido?.status || '').trim().toLowerCase() === 'cancelado';

const isForbiddenError = (err) => {
  const status = err?.status || err?.response?.status || err?.data?.status;
  if (status === 403) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('403') || msg.includes('forbidden') || msg.includes('sem acesso') || msg.includes('permiss');
};

export function computeCanaisOrigemAnalytics({
  parametros = [],
  pedidos = [],
  groupId = null,
  empresaSelecionadaId = null,
} = {}) {
  const listaParametros = Array.isArray(parametros) ? parametros : [];
  const listaPedidos = Array.isArray(pedidos) ? pedidos : [];
  const amostraLimitada =
    listaParametros.length >= ORIGEM_ENTITY_LIST_CAP
    || listaPedidos.length >= ORIGEM_ENTITY_LIST_CAP;

  const pedidosValidos = listaPedidos.filter((p) => p && !isPedidoCancelado(p));
  const metricas = {};

  listaParametros.forEach((param) => {
    const pedidosCanal = pedidosValidos.filter((p) => {
      const canalPedido = ORIGEM_TO_CANAL_MAP[p.origem_pedido] || p.origem_pedido;
      return canalPedido === param.canal;
    });

    const totalPedidos = pedidosCanal.length;
    const valorTotalCents = pedidosCanal.reduce(
      (sum, p) => sum + Math.round(Number(p.valor_total || 0) * 100),
      0,
    );
    const valorTotal = valorTotalCents / 100;
    const pedidosAprovados = pedidosCanal.filter(
      (p) => p.status === 'Aprovado' || p.status === 'Faturado' || p.status === 'Entregue',
    ).length;
    const taxaConversao = totalPedidos > 0 ? (pedidosAprovados / totalPedidos) * 100 : 0;
    const ticketMedio = totalPedidos > 0 ? valorTotal / totalPedidos : 0;

    metricas[param.canal] = {
      nome: param.nome,
      canal: param.canal,
      tipo: param.tipo_criacao,
      cor: param.cor_badge,
      ativo: param.ativo,
      totalPedidos,
      valorTotal,
      pedidosAprovados,
      taxaConversao,
      ticketMedio,
    };
  });

  const canaisAtivos = Object.values(metricas).filter((m) => m.ativo);
  const totalGeralPedidos = canaisAtivos.reduce((sum, m) => sum + m.totalPedidos, 0);
  const totalGeralValor =
    canaisAtivos.reduce((sum, m) => sum + Math.round(m.valorTotal * 100), 0) / 100;

  const dadosExportacao = Object.values(metricas).map((m) => ({
    Canal: m.nome,
    Tipo: m.tipo,
    Ativo: m.ativo ? 'Sim' : 'Nao',
    'Total Pedidos': m.totalPedidos,
    'Valor Total': m.valorTotal,
    'Pedidos Aprovados': m.pedidosAprovados,
    'Taxa Conversao (%)': m.taxaConversao.toFixed(2),
    'Ticket Medio': m.ticketMedio.toFixed(2),
    group_id: groupId || '',
    grupo_id: groupId || '',
    empresa_id: empresaSelecionadaId || '',
  }));

  return {
    metricas,
    canaisAtivos,
    totalGeralPedidos,
    totalGeralValor,
    dadosExportacao,
    amostraLimitada,
  };
}

/**
 * Dashboard de Canais de Origem de Pedidos V21.6
 * Visualiza performance, conversão e volume por canal
 */
export default function DashboardCanaisOrigem({ empresaId, windowMode = false }) {
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = empresaId || empresaAtual?.id || null;
  const contextoValido = Boolean(empresaSelecionadaId || groupId);
  const contextKey = `${user?.id || 'anon'}:${groupId || 'sem-grupo'}:${empresaSelecionadaId || 'grupo'}`;
  const canViewDashboard = hasPermission('Comercial', 'Relatorios', 'visualizar') ||
    hasPermission('Comercial', 'Pedidos', 'visualizar') ||
    hasPermission('Comercial', null, 'visualizar');
  const canExportDashboard = hasPermission('Comercial', 'Relatorios', 'exportar') ||
    hasPermission('Comercial', 'Pedidos', 'exportar') ||
    hasPermission('Comercial', null, 'exportar');

  const auditDashboardCanais = async ({ acao, sucesso = true, motivo = null, detalhes = {} }) => {
    try {
      await base44.entities.AuditLog.create({
        acao,
        modulo: 'Comercial',
        entidade: 'DashboardCanaisOrigem',
        tipo_auditoria: sucesso ? 'relatorio' : 'seguranca',
        descricao: motivo || 'Auditoria do dashboard de canais de origem.',
        dados_novos: detalhes,
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaSelecionadaId,
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('Falha ao auditar dashboard de canais de origem:', error);
    }
  };
  
  // Buscar parâmetros de origem
  const {
    data: parametros = [],
    isLoading: loadingParametros,
    isError: errorParametros,
    error: errorParametrosObj,
  } = useQuery({
    queryKey: ['parametros-origem-pedido', contextKey],
    queryFn: () => filterInContext('ParametroOrigemPedido', {}, 'canal', ORIGEM_QUERY_LIMIT),
    enabled: contextoValido && canViewDashboard,
  });

  // Buscar pedidos para análise
  const {
    data: pedidos = [],
    isLoading: loadingPedidos,
    isError: errorPedidos,
    error: errorPedidosObj,
  } = useQuery({
    queryKey: ['pedidos-canais-origem', contextKey],
    queryFn: () => filterInContext('Pedido', empresaSelecionadaId ? { empresa_id: empresaSelecionadaId } : {}, '-created_date', ORIGEM_QUERY_LIMIT),
    enabled: contextoValido && canViewDashboard,
  });

  const {
    metricas,
    canaisAtivos,
    totalGeralPedidos,
    totalGeralValor,
    dadosExportacao,
    amostraLimitada,
  } = computeCanaisOrigemAnalytics({
    parametros,
    pedidos,
    groupId,
    empresaSelecionadaId,
  });

  const dashNegado = !canViewDashboard
    || (errorParametros && isForbiddenError(errorParametrosObj))
    || (errorPedidos && isForbiddenError(errorPedidosObj));
  const dashIndisponivel = !dashNegado && (errorParametros || errorPedidos || amostraLimitada);
  const dashCarregando = !dashNegado && !dashIndisponivel && (loadingParametros || loadingPedidos);

  // Dados para gráficos
  const dadosBarras = Object.values(metricas)
    .filter(m => m.totalPedidos > 0)
    .sort((a, b) => b.totalPedidos - a.totalPedidos)
    .slice(0, 8);

  const dadosPizza = Object.values(metricas)
    .filter(m => m.totalPedidos > 0)
    .map(m => ({
      name: m.canal,
      value: m.totalPedidos
    }));

  const beforeExportDashboard = async (formato) => {
    if (!contextoValido || !canExportDashboard || dashNegado || dashIndisponivel || dashCarregando) {
      await auditDashboardCanais({
        acao: 'DashboardCanaisOrigem.exportar_bloqueado',
        sucesso: false,
        motivo: !contextoValido
          ? 'contexto_obrigatorio'
          : dashNegado
          ? 'permissao_negada'
          : dashIndisponivel
          ? 'amostra_ou_erro_indisponivel'
          : 'carregando',
        detalhes: { formato, linhas: dadosExportacao.length },
      });
      return false;
    }

    const confirmado = window.confirm(`Confirma exportar ${dadosExportacao.length} canais de origem em ${String(formato).toUpperCase()}?`);
    if (!confirmado) {
      await auditDashboardCanais({
        acao: 'DashboardCanaisOrigem.exportar_cancelado',
        sucesso: false,
        motivo: 'confirmacao_cancelada',
        detalhes: { formato, linhas: dadosExportacao.length },
      });
      return false;
    }

    await auditDashboardCanais({
      acao: 'DashboardCanaisOrigem.exportar',
      detalhes: {
        formato,
        linhas: dadosExportacao.length,
        totalPedidos: totalGeralPedidos,
        valorTotal: totalGeralValor,
      },
    });
    return true;
  };
  const CORES = {
    blue: '#3b82f6',
    green: '#22c55e',
    purple: '#a855f7',
    orange: '#f97316',
    red: '#ef4444',
    yellow: '#eab308',
    pink: '#ec4899',
    cyan: '#06b6d4'
  };

  const containerClass = windowMode 
    ? "w-full h-full flex flex-col overflow-hidden" 
    : "space-y-6";

  if (dashCarregando) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div
      className={containerClass}
      data-permission="Comercial.Relatorios.visualizar"
      data-context-required="group-or-company"
    >
      <div className={windowMode ? "flex-1 overflow-auto p-6" : ""}>
        {(!contextoValido || dashNegado) && (
          <Alert className="mb-4 border-amber-300 bg-amber-50">
            <AlertDescription>
              {dashNegado && contextoValido
                ? 'Sem acesso para visualizar canais de origem neste contexto.'
                : 'Selecione grupo ou empresa e confirme permissao para visualizar canais de origem.'}
            </AlertDescription>
          </Alert>
        )}

        {contextoValido && !dashNegado && (errorParametros || errorPedidos) && (
          <Alert className="mb-4 border-red-300 bg-red-50">
            <AlertDescription>
              Indisponível: não foi possível carregar os dados completos de canais de origem.
            </AlertDescription>
          </Alert>
        )}

        {contextoValido && !dashNegado && !errorParametros && !errorPedidos && amostraLimitada && (
          <Alert className="mb-4 border-amber-300 bg-amber-50">
            <AlertDescription>
              Amostra limitada ao teto de {ORIGEM_ENTITY_LIST_CAP} registros da API. Totais e exportação estão bloqueados para evitar divergência.
            </AlertDescription>
          </Alert>
        )}
        
        {/* KPIs Gerais */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-600">Canais Ativos</p>
                  <p className="text-2xl font-bold text-blue-600" data-testid="canais-kpi-ativos">
                    {dashNegado ? 'Sem acesso' : dashIndisponivel ? 'Indisponível' : canaisAtivos.length}
                  </p>
                </div>
                <Bolt className="w-8 h-8 text-blue-600 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-600">Total Pedidos</p>
                  <p className="text-2xl font-bold text-green-600" data-testid="canais-kpi-pedidos">
                    {dashNegado ? 'Sem acesso' : dashIndisponivel ? 'Indisponível' : totalGeralPedidos}
                  </p>
                </div>
                <ShoppingCart className="w-8 h-8 text-green-600 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-600">Valor Total</p>
                  <p className="text-2xl font-bold text-sky-600" data-testid="canais-kpi-valor">
                    {dashNegado
                      ? 'Sem acesso'
                      : dashIndisponivel
                      ? 'Indisponível'
                      : `R$ ${totalGeralValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                  </p>
                </div>
                <TrendingUp className="w-8 h-8 text-sky-600 opacity-20" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-600">Taxa Conversão Média</p>
                  <p className="text-2xl font-bold text-orange-600" data-testid="canais-kpi-conversao">
                    {dashNegado
                      ? 'Sem acesso'
                      : dashIndisponivel
                      ? 'Indisponível'
                      : `${canaisAtivos.length > 0
                          ? (canaisAtivos.reduce((sum, m) => sum + m.taxaConversao, 0) / canaisAtivos.length).toFixed(0)
                          : 0}%`}
                  </p>
                </div>
                <Activity className="w-8 h-8 text-orange-600 opacity-20" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Performance por Canal */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Performance por Canal
              </CardTitle>
              <ExportButton
                data={dadosExportacao}
                filename="performance-canais-origem"
                className="bg-green-600 hover:bg-green-700"
                disabled={!contextoValido || !canExportDashboard || dashNegado || dashIndisponivel || dashCarregando}
                onBeforeExport={beforeExportDashboard}
                data-action="DashboardCanaisOrigem.exportar"
                data-permission="Comercial.Relatorios.exportar"
                data-context-required="group-or-company"
                data-sensitive="true"
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </ExportButton>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.values(metricas)
                .sort((a, b) => b.totalPedidos - a.totalPedidos)
                .map((metrica, idx) => {
                  const participacao = totalGeralPedidos > 0 
                    ? (metrica.totalPedidos / totalGeralPedidos) * 100 
                    : 0;

                  return (
                    <div key={idx} className="p-4 border rounded-lg hover:bg-slate-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div 
                            className={`w-3 h-3 rounded-full`} 
                            style={{ backgroundColor: CORES[metrica.cor] || '#3b82f6' }}
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{metrica.nome}</p>
                            <div className="flex gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">{metrica.tipo}</Badge>
                              {metrica.ativo ? (
                                <Badge className="bg-green-100 text-green-700 text-xs">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Ativo
                                </Badge>
                              ) : (
                                <Badge className="bg-gray-100 text-gray-700 text-xs">
                                  <AlertCircle className="w-3 h-3 mr-1" />
                                  Inativo
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-6 text-right">
                          <div>
                            <p className="text-xs text-slate-600">Pedidos</p>
                            <p className="text-lg font-bold text-blue-600">{metrica.totalPedidos}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Valor Total</p>
                            <p className="text-lg font-bold text-green-600">
                              R$ {(metrica.valorTotal / 1000).toFixed(1)}k
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Conversão</p>
                            <p className="text-lg font-bold text-sky-600">
                              {metrica.taxaConversao.toFixed(0)}%
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-600">Ticket Médio</p>
                            <p className="text-lg font-bold text-orange-600">
                              R$ {metrica.ticketMedio.toFixed(0)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2">
                        <div className="flex justify-between text-xs text-slate-600 mb-1">
                          <span>Participação</span>
                          <span>{participacao.toFixed(1)}%</span>
                        </div>
                        <Progress value={participacao} className="h-2" />
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Gráfico de Barras - Volume por Canal */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Volume de Pedidos por Canal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dadosBarras}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="canal" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="totalPedidos" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico de Pizza - Distribuição */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Distribuição de Pedidos</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={dadosPizza}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {dadosPizza.map((entry, index) => {
                      const metrica = Object.values(metricas).find(m => m.canal === entry.name);
                      return (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={CORES[metrica?.cor] || '#3b82f6'} 
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Ranking de Conversão */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">🏆 Ranking de Conversão</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.values(metricas)
                  .filter(m => m.totalPedidos > 0)
                  .sort((a, b) => b.taxaConversao - a.taxaConversao)
                  .slice(0, 5)
                  .map((metrica, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="text-2xl font-bold text-slate-300 w-8">
                        {idx + 1}º
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-sm">{metrica.nome}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Progress value={metrica.taxaConversao} className="flex-1 h-2" />
                          <span className="text-sm font-bold text-green-600">
                            {metrica.taxaConversao.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* Ticket Médio por Canal */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">💰 Ticket Médio por Canal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart 
                  data={Object.values(metricas)
                    .filter(m => m.totalPedidos > 0)
                    .sort((a, b) => b.ticketMedio - a.ticketMedio)}
                  layout="horizontal"
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="canal" type="category" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value) => `R$ ${typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '-'}`} />
                  <Bar dataKey="ticketMedio" fill="#a855f7" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Insights IA */}
        <Card className="mt-6 border-sky-300 bg-gradient-to-r from-sky-50 to-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bolt className="w-5 h-5 text-sky-600" />
              💡 Insights Inteligentes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(() => {
              const insights = [];
              
              // Canal com maior conversão
              const melhorConversao = Object.values(metricas)
                .filter(m => m.totalPedidos > 0)
                .sort((a, b) => b.taxaConversao - a.taxaConversao)[0];
              
              if (melhorConversao) {
                insights.push({
                  tipo: 'success',
                  texto: `🏆 Canal com melhor conversão: ${melhorConversao.nome} (${melhorConversao.taxaConversao.toFixed(0)}%)`
                });
              }

              // Canal com maior volume
              const maiorVolume = Object.values(metricas)
                .sort((a, b) => b.totalPedidos - a.totalPedidos)[0];
              
              if (maiorVolume && maiorVolume.totalPedidos > 0) {
                insights.push({
                  tipo: 'info',
                  texto: `📊 Canal com maior volume: ${maiorVolume.nome} (${maiorVolume.totalPedidos} pedidos)`
                });
              }

              // Canal com maior ticket médio
              const maiorTicket = Object.values(metricas)
                .filter(m => m.totalPedidos > 0)
                .sort((a, b) => b.ticketMedio - a.ticketMedio)[0];
              
              if (maiorTicket) {
                insights.push({
                  tipo: 'success',
                  texto: `💰 Maior ticket médio: ${maiorTicket.nome} (R$ ${maiorTicket.ticketMedio.toFixed(2)})`
                });
              }

              // Canais inativos
              const canaisInativos = parametros.filter(p => !p.ativo).length;
              if (canaisInativos > 0) {
                insights.push({
                  tipo: 'warning',
                  texto: `⚠️ ${canaisInativos} canal(is) inativo(s) - considere ativar para aumentar vendas`
                });
              }

              // Oportunidade de automação
              const canaisManuais = Object.values(metricas)
                .filter(m => m.tipo === 'Manual' && m.totalPedidos > 5);
              
              if (canaisManuais.length > 0) {
                insights.push({
                  tipo: 'info',
                  texto: `🤖 Oportunidade: ${canaisManuais.length} canal(is) manual(is) com volume alto - considere automação`
                });
              }

              return insights.map((insight, idx) => (
                <div 
                  key={idx}
                  className={`p-3 rounded-lg border ${
                    insight.tipo === 'success' ? 'bg-green-50 border-green-200' :
                    insight.tipo === 'warning' ? 'bg-orange-50 border-orange-200' :
                    'bg-blue-50 border-blue-200'
                  }`}
                >
                  <p className="text-sm text-slate-700">{insight.texto}</p>
                </div>
              ));
            })()}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
