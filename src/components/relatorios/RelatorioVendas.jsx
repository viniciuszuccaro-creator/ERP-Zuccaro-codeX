import React, { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from "recharts";
import { Download, TrendingUp, ShoppingCart, Users, DollarSign, AlertCircle } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import FiltrosPeriodoEmpresa from "@/components/relatorios/FiltrosPeriodoEmpresa";
import { exportarCSV } from "@/components/relatorios/exportUtils";
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from "@/api/erpHttpSession";
import { buildErpSessionFingerprint, fetchOfficialPedidoResumo, isErpSessionAlignedWithDashboardContext } from "@/components/dashboard/dashboardPedidoResumoClient";
import { isDateInCalendarRange, normalizePedidoResumoContract, resolveDashboardReportFiltersFromSearch } from "@/components/lib/dashboardKpiPolicy";

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4','#64748b'];
export const VENDAS_QUERY_LIMIT = 9999;
export const VENDAS_ENTITY_LIST_CAP = 500;

export function resolvePedidoCivilMonth(pedido) {
  if (!pedido) return "";
  if (pedido.data_pedido) {
    const str = String(pedido.data_pedido).trim();
    const civil = /^(\d{4}-\d{2})/.exec(str);
    if (civil && !str.includes("T")) return civil[1];
  }
  const raw = pedido.data_pedido || pedido.created_at || pedido.created_date || "";
  if (!raw) return "";
  const str = String(raw).trim();
  const civilOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(str);
  if (civilOnly) return civilOnly[1].slice(0, 7);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return "";
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).format(parsed);
  return fmt.slice(0, 7);
}

export function computeVendasReportKpis({
  pedidos = [],
  filtros = /** @type {any} */ ({}),
} = {}) {
  const rawList = Array.isArray(pedidos) ? pedidos : [];
  const amostraLimitada = rawList.length >= VENDAS_ENTITY_LIST_CAP;

  const pedidosFiltrados = rawList.filter((p) => {
    const hasCivilDate = Boolean(p.data_pedido);
    const rawDate = hasCivilDate ? p.data_pedido : (p.created_at || p.created_date);
    if (!(isDateInCalendarRange(rawDate, filtros.data_inicio, filtros.data_fim, { fieldKind: hasCivilDate ? 'date' : 'timestamp' }) && String(p.status || '').toUpperCase() !== 'CANCELADO')) return false;
    if (filtros.status && String(p.status || '').toLowerCase() !== String(filtros.status).toLowerCase()) return false;
    return true;
  });

  const totalFaturado = pedidosFiltrados.reduce((s, p) => s + Number(p.valor_total || 0), 0);
  const qtdPedidos = pedidosFiltrados.length;
  const ticketMedio = qtdPedidos > 0 ? totalFaturado / qtdPedidos : 0;
  const totalClientesUnicos = new Set(pedidosFiltrados.map((p) => p.cliente_id || p.cliente_nome).filter(Boolean)).size;

  const mapaMensal = {};
  pedidosFiltrados.forEach((p) => {
    const mes = resolvePedidoCivilMonth(p);
    if (!mes) return;
    mapaMensal[mes] = (mapaMensal[mes] || 0) + Number(p.valor_total || 0);
  });
  const vendasMensais = Object.entries(mapaMensal).sort().map(([mes, valor]) => ({ mes, valor }));

  const mapaStatus = {};
  pedidosFiltrados.forEach((p) => {
    const s = p.status || 'Sem Status';
    mapaStatus[s] = (mapaStatus[s] || 0) + 1;
  });
  const vendasPorStatus = Object.entries(mapaStatus).map(([name, value]) => ({ name, value }));

  const mapaClientes = {};
  pedidosFiltrados.forEach((p) => {
    const key = p.cliente_id ? `id:${p.cliente_id}` : `nome:${p.cliente_nome || 'N/A'}`;
    if (!mapaClientes[key]) {
      mapaClientes[key] = {
        cliente_id: p.cliente_id || null,
        cliente: p.cliente_nome || 'N/A',
        valorCents: 0,
      };
    }
    mapaClientes[key].valorCents += Math.round(Number(p.valor_total || 0) * 100);
  });
  const top10Clientes = Object.values(mapaClientes)
    .sort((a, b) => b.valorCents - a.valorCents)
    .slice(0, 10)
    .map((entry) => ({
      cliente_id: entry.cliente_id,
      cliente: entry.cliente,
      valor: entry.valorCents / 100,
    }));

  return {
    pedidosFiltrados,
    totalFaturado,
    qtdPedidos,
    ticketMedio,
    clientesUnicos: totalClientesUnicos,
    vendasMensais,
    vendasPorStatus,
    top10Clientes,
    amostraLimitada,
  };
}

export default function RelatorioVendas() {
  const [filtros, setFiltros] = useState(() => {
    const synced = resolveDashboardReportFiltersFromSearch(typeof window !== 'undefined' ? window.location.search : '');
    return {
      data_inicio: synced.data_inicio || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
      data_fim: synced.data_fim || new Date().toISOString().split('T')[0],
      status: synced.status || null,
      kpi: synced.kpi || null,
      origem: synced.origem || null,
      periodoLabel: synced.periodoLabel || null,
    };
  });
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || "anon"}:${groupId || "sem-grupo"}:${empresaId || "grupo"}`;
  const canViewRelatorio = hasPermission("Comercial", "Relatorios", "visualizar") ||
    hasPermission("Comercial", "Vendas", "visualizar") ||
    hasPermission("Comercial", null, "visualizar");
  const canExportRelatorio = hasPermission("Comercial", "Relatorios", "exportar") ||
    hasPermission("Comercial", "Vendas", "exportar") ||
    hasPermission("Comercial", null, "exportar");

  const [contextEpoch, setContextEpoch] = useState(0);
  useEffect(() => {
    if (!isHttpBackendMode) return;
    const refresh = () => setContextEpoch(value => value + 1);
    window.addEventListener(HTTP_CONTEXT_CHANGED, refresh);
    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, refresh);
  }, []);
  const scope = { groupId, empresaId, scopeType: empresaId ? 'empresa' : 'grupo' };
  const session = isHttpBackendMode ? readErpHttpSession() : null;
  const usaResumo = isHttpBackendMode && !filtros.status;
  const resumoHabilitado = usaResumo && canViewRelatorio && isErpSessionAlignedWithDashboardContext(session, scope);
  const resumoQuery = useQuery({
    queryKey: ['pedidos-resumo-vendas', groupId, empresaId, buildErpSessionFingerprint(session), contextEpoch,
      filtros.data_inicio, filtros.data_fim],
    enabled: resumoHabilitado,
    retry: false,
    queryFn: ({ signal }) => fetchOfficialPedidoResumo({
      ...scope, range: { data_inicio: filtros.data_inicio, data_fim: filtros.data_fim }, signal,
    }),
  });

  const {
    data: pedidos = [],
    isLoading,
    isError: pedidosError,
    error: pedidosErrorObj,
  } = useQuery({
    queryKey: ['pedidos-relatorio', contextKey],
    queryFn: () => filterInContext('Pedido', {}, '-data_pedido', VENDAS_QUERY_LIMIT),
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    totalFaturado,
    qtdPedidos,
    ticketMedio,
    clientesUnicos: clientesUnicosKpi,
    vendasMensais,
    vendasPorStatus,
    top10Clientes,
    amostraLimitada,
  } = useMemo(
    () => computeVendasReportKpis({ pedidos, filtros }),
    [pedidos, filtros],
  );

  const pedidosErrStatus = Number(/** @type {any} */ (pedidosErrorObj)?.status);
  const pedidosNegado = !canViewRelatorio || (pedidosError && [401, 403].includes(pedidosErrStatus));
  const pedidosIndisponivel = !contextoValido || pedidosError || amostraLimitada;
  const pedidosCarregando = Boolean(contextoValido && canViewRelatorio && isLoading);
  const estadoLista = pedidosNegado
    ? 'Sem acesso'
    : pedidosIndisponivel
      ? 'Indisponível'
      : pedidosCarregando
        ? 'Carregando...'
        : null;
  const exportDisabled = !contextoValido || !canExportRelatorio || pedidosNegado || pedidosIndisponivel || pedidosCarregando;

  const resumo = resumoHabilitado && !resumoQuery.isError
    ? normalizePedidoResumoContract(resumoQuery.data, scope)
    : null;
  const statusResumo = /** @type {{ status?: number } | null} */ (resumoQuery.error)?.status;
  const estadoResumo = !canViewRelatorio || [401, 403].includes(statusResumo)
    ? 'Acesso restrito'
    : resumoHabilitado && resumoQuery.isPending ? 'Carregando' : 'Indisponível';
  const valorKpi = usaResumo ? resumo?.totalVendas : totalFaturado;
  const quantidadeKpi = usaResumo ? resumo?.quantidade : qtdPedidos;
  const ticketKpi = usaResumo ? resumo?.ticketMedio : ticketMedio;
  const clientesUnicos = clientesUnicosKpi;

  const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  const auditarExportacao = async (nome, quantidade, sucesso = true, motivo = null) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? "Exportacao" : "Bloqueio",
        modulo: "Comercial",
        entidade: "RelatorioVendas",
        descricao: sucesso ? `Exportacao CSV do relatorio de vendas: ${nome}` : (motivo || `Exportacao bloqueada no relatorio de vendas: ${nome}`),
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || "Usuario local",
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        dados_novos: { nome, quantidade, filtros, contextKey },
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar exportacao de vendas:", error);
    }
  };

  const exportarRelatorio = async (dados, nomeArquivo) => {
    const quantidade = dados?.length || 0;
    if (exportDisabled) {
      await auditarExportacao(nomeArquivo, quantidade, false, "Tentativa de exportar relatorio de vendas sem contexto, permissao ou amostra confiavel.");
      return;
    }
    const confirmado = window.confirm(`Exportar ${quantidade} registros de ${nomeArquivo} para CSV?`);
    if (!confirmado) {
      await auditarExportacao(nomeArquivo, quantidade, false, "Exportacao CSV do relatorio de vendas cancelada pelo usuario.");
      return;
    }
    const dadosComContexto = (dados || []).map(item => ({
      ...item,
      group_id: groupId,
      grupo_id: groupId,
      empresa_id: empresaId,
    }));
    exportarCSV(dadosComContexto, nomeArquivo);
    await auditarExportacao(nomeArquivo, dadosComContexto.length, true);
  };

  return (
    <div className="space-y-6 w-full h-full" data-permission="Comercial.Relatorios.visualizar" data-context-required="group-or-company">
      {(!contextoValido || !canViewRelatorio) && (
        <Alert className="border-amber-300 bg-amber-50">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <AlertDescription>Selecione grupo ou empresa e confirme permissao para visualizar o relatorio de vendas.</AlertDescription>
        </Alert>
      )}
      {pedidosError && (
        <Alert className="border-red-300 bg-red-50" data-testid="relatorio-vendas-erro">
          <AlertCircle className="h-5 w-5 text-red-600" />
          <AlertDescription>
            {pedidosNegado
              ? "Acesso negado ao consultar pedidos."
              : "Não foi possível carregar os pedidos neste momento."}
          </AlertDescription>
        </Alert>
      )}
      {!pedidosError && amostraLimitada && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="relatorio-vendas-amostra-limitada">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada ao teto de 500 pedidos da consulta; totais por listagem, gráficos e exportação estão indisponíveis até consulta paginada.
          </AlertDescription>
        </Alert>
      )}
      <FiltrosPeriodoEmpresa filtros={filtros} setFiltros={setFiltros} />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { testId: 'kpi-vendas-valor', label: 'Valor dos pedidos', value: usaResumo ? (valorKpi == null ? estadoResumo : fmt(valorKpi)) : (estadoLista ?? fmt(valorKpi)), icon: DollarSign, color: 'text-blue-600', bg: 'bg-blue-50' },
          { testId: 'kpi-vendas-qtd', label: 'Pedidos', value: usaResumo ? (quantidadeKpi ?? estadoResumo) : (estadoLista ?? quantidadeKpi), icon: ShoppingCart, color: 'text-green-600', bg: 'bg-green-50' },
          { testId: 'kpi-vendas-ticket', label: 'Ticket Médio', value: usaResumo ? (ticketKpi == null ? estadoResumo : fmt(ticketKpi)) : (estadoLista ?? fmt(ticketKpi)), icon: TrendingUp, color: 'text-purple-600', bg: 'bg-purple-50' },
          { testId: 'kpi-vendas-clientes', label: 'Clientes Ativos', value: estadoLista ?? clientesUnicos, icon: Users, color: 'text-orange-600', bg: 'bg-orange-50' },
        ].map(k => (
          <Card key={k.label} className="border-0 shadow-md">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${k.bg} flex items-center justify-center`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="text-lg font-bold text-slate-900" data-testid={k.testId}>{k.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Faturamento Mensal</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarRelatorio(vendasMensais, 'vendas_mensais')} disabled={exportDisabled} data-action="RelatorioVendas.exportarMensal" data-permission="Comercial.Relatorios.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(pedidosNegado || pedidosIndisponivel) ? (
              <p className="text-sm text-slate-500 py-8 text-center" data-testid="relatorio-vendas-grafico-indisponivel">
                {pedidosNegado ? "Sem acesso aos pedidos." : "Gráfico indisponível para a amostra atual."}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={vendasMensais}>
                  <defs>
                    <linearGradient id="colorVendas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Area type="monotone" dataKey="valor" stroke="#3b82f6" fill="url(#colorVendas)" name="Faturamento" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Pedidos por Status</CardTitle>
          </CardHeader>
          <CardContent>
            {(pedidosNegado || pedidosIndisponivel) ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {pedidosNegado ? "Sem acesso aos pedidos." : "Gráfico indisponível para a amostra atual."}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={vendasPorStatus} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name, percent}) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                    {vendasPorStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Top 10 Clientes por Faturamento</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarRelatorio(top10Clientes, 'top_clientes')} disabled={exportDisabled} data-action="RelatorioVendas.exportarClientes" data-permission="Comercial.Relatorios.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(pedidosNegado || pedidosIndisponivel) ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {pedidosNegado ? "Sem acesso aos pedidos." : "Gráfico indisponível para a amostra atual."}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={top10Clientes} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="cliente" width={140} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Bar dataKey="valor" fill="#3b82f6" name="Faturamento" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
