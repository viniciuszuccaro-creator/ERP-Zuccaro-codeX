import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import {
  FileText,
  Download,
  TrendingUp,
  Users,
  Clock,
  MessageCircle,
  ThumbsUp,
  Bot,
  AlertTriangle
} from 'lucide-react';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';

export const ATENDIMENTO_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';

export function toAtendimentoCivilIso(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return null;
  const text = String(rawValue).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [y, m, d] = text.split('-').map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (
      probe.getUTCFullYear() === y &&
      probe.getUTCMonth() === m - 1 &&
      probe.getUTCDate() === d
    ) {
      return text;
    }
    return null;
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(parsed);
}

function addDaysCivilIso(civilIso, deltaDays) {
  const [y, m, d] = civilIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function formatCivilBr(civilIso) {
  const [y, m, d] = civilIso.split('-');
  return `${d}/${m}/${y}`;
}

function csvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function computeRelatoriosAtendimento(conversas, periodo = '7dias', referenceDate = new Date()) {
  const lista = Array.isArray(conversas) ? conversas : [];
  const dias = periodo === '90dias' ? 90 : periodo === '30dias' ? 30 : 7;
  const refIso = referenceDate instanceof Date
    ? referenceDate.toISOString()
    : String(referenceDate || new Date().toISOString());
  const hojeCivil = toAtendimentoCivilIso(refIso) || toAtendimentoCivilIso(new Date().toISOString());
  const inicioCivil = addDaysCivilIso(hojeCivil, -(dias - 1));

  const filtradas = lista.filter((conversa) => {
    const civil = toAtendimentoCivilIso(conversa?.data_inicio || conversa?.created_date);
    return Boolean(civil && civil >= inicioCivil && civil <= hojeCivil);
  });

  if (filtradas.length === 0) return null;

  const resolvidas = filtradas.filter((c) => c.status === 'Resolvida');
  const resolvidasBot = resolvidas.filter((c) => c.tipo_atendimento === 'Bot');
  const resolvidasHumano = resolvidas.filter((c) => c.tipo_atendimento === 'Humano');

  const temposResposta = filtradas
    .map((c) => Number(c.tempo_primeira_resposta_minutos))
    .filter((n) => Number.isFinite(n) && n > 0);

  const tempoMedioResposta = temposResposta.length > 0
    ? temposResposta.reduce((a, b) => a + b, 0) / temposResposta.length
    : 0;

  const avaliacoes = filtradas
    .map((c) => Number(c.score_satisfacao))
    .filter((n) => Number.isFinite(n) && n > 0);
  const csatMedio = avaliacoes.length > 0
    ? avaliacoes.reduce((sum, n) => sum + n, 0) / avaliacoes.length
    : 0;

  const porCanal = {};
  const porStatus = {};
  const porDia = {};
  const porSentimento = {};

  filtradas.forEach((c) => {
    const canal = String(c.canal || 'Não informado');
    porCanal[canal] = (porCanal[canal] || 0) + 1;

    const status = String(c.status || 'Não informado');
    porStatus[status] = (porStatus[status] || 0) + 1;

    const civil = toAtendimentoCivilIso(c.data_inicio || c.created_date);
    if (civil) {
      porDia[civil] = (porDia[civil] || 0) + 1;
    }

    const sent = String(c.sentimento_geral || 'Neutro');
    porSentimento[sent] = (porSentimento[sent] || 0) + 1;
  });

  return {
    periodoInicioCivil: inicioCivil,
    periodoFimCivil: hojeCivil,
    total: filtradas.length,
    resolvidas: resolvidas.length,
    taxaResolucao: filtradas.length > 0 ? (resolvidas.length / filtradas.length) * 100 : 0,
    resolvidasBot: resolvidasBot.length,
    resolvidasHumano: resolvidasHumano.length,
    taxaBot: resolvidas.length > 0 ? (resolvidasBot.length / resolvidas.length) * 100 : 0,
    tempoMedioResposta,
    csatMedio,
    totalAvaliacoes: avaliacoes.length,
    porCanal: Object.entries(porCanal)
      .map(([canal, total]) => ({ canal, total }))
      .sort((a, b) => b.total - a.total || a.canal.localeCompare(b.canal, 'pt-BR')),
    porStatus: Object.entries(porStatus)
      .map(([status, total]) => ({ status, total }))
      .sort((a, b) => b.total - a.total || a.status.localeCompare(b.status, 'pt-BR')),
    porDia: Object.entries(porDia)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([civil, total]) => ({ dia: formatCivilBr(civil), civil, total })),
    porSentimento: Object.entries(porSentimento)
      .map(([sentimento, total]) => ({ sentimento, total }))
      .sort((a, b) => b.total - a.total || a.sentimento.localeCompare(b.sentimento, 'pt-BR'))
  };
}

export function buildAtendimentoCsv(metricas) {
  if (!metricas) return '';
  const rows = [
    ['Métrica', 'Valor'],
    ['Total Conversas', metricas.total],
    ['Resolvidas', metricas.resolvidas],
    ['Taxa Resolução', `${metricas.taxaResolucao.toFixed(1)}%`],
    ['Resolvidas Bot', metricas.resolvidasBot],
    ['Resolvidas Humano', metricas.resolvidasHumano],
    ['Taxa Bot', `${metricas.taxaBot.toFixed(1)}%`],
    ['Tempo Médio Resposta', `${metricas.tempoMedioResposta.toFixed(1)} min`],
    ['CSAT Médio', `${metricas.csatMedio.toFixed(1)}/5`],
    [],
    ['Canal', 'Total'],
    ...metricas.porCanal.map((c) => [c.canal, c.total])
  ];
  return rows.map((row) => row.map(csvCell).join(',')).join('\n');
}

/**
 * V21.6 - RELATÓRIOS DE ATENDIMENTO
 *
 * Relatórios completos:
 * ✅ Performance por período
 * ✅ Análise de canais
 * ✅ Métricas de SLA
 * ✅ Ranking de atendentes
 * ✅ Tendências
 */
export default function RelatoriosAtendimento() {
  const [periodo, setPeriodo] = useState('7dias');
  const { filterInContext, createInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const escopoId = empresaId || groupId || 'sem-contexto';
  const contextoValido = escopoId !== 'sem-contexto';
  const contextKey = `${user?.id || 'anon'}:${escopoId}`;
  const canViewRelatorio = hasPermission('CRM', 'Atendimento', 'visualizar') ||
    hasPermission('CRM', 'Relatorios', 'visualizar') ||
    hasPermission('CRM', null, 'visualizar');
  const canExportRelatorio = hasPermission('CRM', 'Atendimento', 'exportar') ||
    hasPermission('CRM', 'Relatorios', 'exportar') ||
    hasPermission('CRM', null, 'exportar');

  const CORES = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  const {
    data: conversasRaw = [],
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ['relatorio-conversas', periodo, contextKey],
    queryFn: async () => {
      const conversasContexto = await filterInContext('ConversaOmnicanal', {}, '-data_inicio', 9999);
      return Array.isArray(conversasContexto) ? conversasContexto : [];
    },
    enabled: contextoValido && canViewRelatorio
  });

  const amostraTruncada = conversasRaw.length >= ATENDIMENTO_ENTITY_LIST_CAP;

  const metricas = React.useMemo(
    () => computeRelatoriosAtendimento(conversasRaw, periodo),
    [conversasRaw, periodo]
  );

  const auditarExportacao = async (sucesso = true) => {
    try {
      await createInContext('AuditLog', {
        ...(groupId ? { group_id: groupId, grupo_id: groupId } : {}),
        ...(empresaId ? { empresa_id: empresaId } : {}),
        acao: sucesso ? 'Exportacao' : 'Bloqueio',
        modulo: 'CRM',
        entidade: 'RelatoriosAtendimento',
        descricao: sucesso
          ? 'Exportacao CSV de relatorio de atendimento'
          : 'Bloqueio de exportacao de relatorio de atendimento por contexto ou RBAC',
        usuario_id: user?.id || null,
        usuario: user?.email || user?.full_name || 'Usuario',
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        sucesso,
        dados_novos: {
          periodo,
          totalConversas: metricas?.total || 0
        },
        data_hora: new Date().toISOString()
      });
    } catch (auditError) {
      console.warn('Falha ao auditar relatorio de atendimento:', auditError);
    }
  };

  const exportarRelatorio = async () => {
    if (!contextoValido || !canExportRelatorio || isError) {
      await auditarExportacao(false);
      return;
    }
    if (!metricas) return;

    const csv = buildAtendimentoCsv(metricas);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-atendimento-${periodo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    await auditarExportacao(true);
  };

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div
      className="w-full h-full overflow-auto p-4 lg:p-6"
      data-permission="CRM.Atendimento.visualizar"
      data-context-required="group-or-company"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        {!contextoValido && (
          <Alert className="border-amber-300 bg-amber-50">
            <AlertDescription>
              Selecione grupo ou empresa para visualizar relatórios de atendimento.
            </AlertDescription>
          </Alert>
        )}

        {contextoValido && !canViewRelatorio && (
          <Alert className="border-red-300 bg-red-50 text-red-900">
            <AlertDescription>
              Acesso negado: seu perfil não possui permissão para visualizar relatórios de atendimento.
            </AlertDescription>
          </Alert>
        )}

        {contextoValido && canViewRelatorio && isError && (
          <Alert className="border-red-300 bg-red-50 text-red-900">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Falha ao carregar relatórios de atendimento: {error?.message || 'Erro desconhecido'}.
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
                Tentar novamente
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {contextoValido && canViewRelatorio && !isError && amostraTruncada && (
          <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <AlertDescription className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Amostra limitada aos primeiros {ATENDIMENTO_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais.
              </span>
            </AlertDescription>
          </Alert>
        )}

        {/* Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-3">
              <FileText className="w-8 h-8 text-blue-600" />
              Relatórios de Atendimento
            </h1>
            <p className="text-slate-600 mt-1">Métricas e análises do Hub Omnicanal</p>
          </div>

          <div className="flex gap-2">
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              className="px-3 py-2 border rounded-md text-sm bg-white"
            >
              <option value="7dias">Últimos 7 dias</option>
              <option value="30dias">Últimos 30 dias</option>
              <option value="90dias">Últimos 90 dias</option>
            </select>

            <Button
              onClick={exportarRelatorio}
              variant="outline"
              disabled={!contextoValido || !canExportRelatorio || isError || !metricas}
              data-action="RelatoriosAtendimento.exportarCSV"
              data-permission="CRM.Atendimento.exportar"
              data-context-required="group-or-company"
              data-sensitive="true"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>

        {contextoValido && canViewRelatorio && !isError && metricas && (
          <>
            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-slate-600 text-xs mb-1">
                    <MessageCircle className="w-3 h-3" />
                    Total
                  </div>
                  <p className="text-xl font-bold">{metricas.total}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-green-600 text-xs mb-1">
                    <TrendingUp className="w-3 h-3" />
                    Resolvidas
                  </div>
                  <p className="text-xl font-bold text-green-600">{metricas.resolvidas}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-blue-600 text-xs mb-1">
                    Taxa
                  </div>
                  <p className="text-xl font-bold text-blue-600">{metricas.taxaResolucao.toFixed(0)}%</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-purple-600 text-xs mb-1">
                    <Bot className="w-3 h-3" />
                    Bot
                  </div>
                  <p className="text-xl font-bold text-purple-600">{metricas.resolvidasBot}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-indigo-600 text-xs mb-1">
                    <Users className="w-3 h-3" />
                    Humano
                  </div>
                  <p className="text-xl font-bold text-indigo-600">{metricas.resolvidasHumano}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-orange-600 text-xs mb-1">
                    <Clock className="w-3 h-3" />
                    Tempo
                  </div>
                  <p className="text-xl font-bold text-orange-600">{metricas.tempoMedioResposta.toFixed(1)}m</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-yellow-600 text-xs mb-1">
                    <ThumbsUp className="w-3 h-3" />
                    CSAT
                  </div>
                  <p className="text-xl font-bold text-yellow-600">{metricas.csatMedio.toFixed(1)}/5</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-pink-600 text-xs mb-1">
                    % Bot
                  </div>
                  <p className="text-xl font-bold text-pink-600">{metricas.taxaBot.toFixed(0)}%</p>
                </CardContent>
              </Card>
            </div>

            {/* Gráficos */}
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Evolução por dia */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Evolução de Conversas</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={metricas.porDia}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="dia" fontSize={10} />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="total" stroke="#3b82f6" fill="#93c5fd" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Por Canal */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Por Canal</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={metricas.porCanal}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="canal" fontSize={10} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="total" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Por Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Por Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={metricas.porStatus}
                        dataKey="total"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {metricas.porStatus.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CORES[index % CORES.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Por Sentimento */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Sentimento</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={metricas.porSentimento}
                        dataKey="total"
                        nameKey="sentimento"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {metricas.porSentimento.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={
                            entry.sentimento === 'Positivo' ? '#10b981' :
                            entry.sentimento === 'Negativo' ? '#ef4444' :
                            entry.sentimento === 'Frustrado' ? '#dc2626' :
                            '#6b7280'
                          } />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {contextoValido && canViewRelatorio && !isError && !metricas && (
          <Card>
            <CardContent className="p-12 text-center">
              <FileText className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="text-slate-500">Nenhum dado disponível para o período selecionado</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
