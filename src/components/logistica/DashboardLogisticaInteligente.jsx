import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  TrendingUp,
  TrendingDown,
  Truck,
  Package,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Zap
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";

export const LOGISTICA_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function toLogisticaCivilIso(rawValue, { fieldKind = "timestamp" } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const text = String(rawValue).trim();
  const dateOnlyOrMidnight = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyOrMidnight && (fieldKind === "date" || /^\d{4}-\d{2}-\d{2}$/.test(text))) {
    const iso = dateOnlyOrMidnight[1];
    const [y, m, d] = iso.split("-").map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      return iso;
    }
    return null;
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SAO_PAULO_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
}

function addDaysCivilIso(civilIso, deltaDays) {
  const [y, m, d] = civilIso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

export function computeDashboardLogisticaInteligente({
  pedidos = [],
  entregas = [],
  referenceDate = new Date(),
} = {}) {
  const listaPedidos = Array.isArray(pedidos) ? pedidos : [];
  const listaEntregas = Array.isArray(entregas) ? entregas : [];
  const refIso = referenceDate instanceof Date
    ? referenceDate.toISOString()
    : String(referenceDate || new Date().toISOString());
  const hojeCivil = toLogisticaCivilIso(refIso) || toLogisticaCivilIso(new Date().toISOString());
  const inicio30Civil = addDaysCivilIso(hojeCivil, -29);

  const entregasRecentes = listaEntregas.filter((e) => {
    const civil = toLogisticaCivilIso(e?.created_at || e?.created_date || e?.data_entrega || e?.data_previsao);
    return Boolean(civil && civil >= inicio30Civil && civil <= hojeCivil);
  });

  const entregasPrazo = entregasRecentes.filter((e) => {
    if (e?.status !== "Entregue") return false;
    if (!e?.data_previsao || !e?.data_entrega) return false;
    const prevCivil = toLogisticaCivilIso(e.data_previsao, { fieldKind: "date" });
    const entCivil = toLogisticaCivilIso(e.data_entrega);
    if (!prevCivil || !entCivil) return false;
    return entCivil <= prevCivil;
  }).length;

  const taxaPontualidade = entregasRecentes.length > 0
    ? (entregasPrazo / entregasRecentes.length) * 100
    : 0;

  const entregasConcluidas = entregasRecentes.filter((e) => e?.status === "Entregue").length;
  const entregasFrustradas = entregasRecentes.filter((e) => e?.status === "Entrega Frustrada").length;

  const taxaSucesso = entregasRecentes.length > 0
    ? (entregasConcluidas / entregasRecentes.length) * 100
    : 0;

  const pedidosPorRegiao = {};
  listaPedidos.forEach((p) => {
    if (["Aprovado", "Pronto para Faturar", "Faturado", "Em Expedição", "Em Trânsito"].includes(p?.status)) {
      const regiao = p.endereco_entrega_principal?.cidade || "Sem Região";
      pedidosPorRegiao[regiao] = (pedidosPorRegiao[regiao] || 0) + 1;
    }
  });

  const topRegioes = Object.entries(pedidosPorRegiao)
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "pt-BR"))
    .slice(0, 5)
    .map(([regiao, quantidade]) => ({ regiao, quantidade }));

  const statusDistribuicao = {};
  const statusList = ["Aguardando Separação", "Em Separação", "Pronto para Expedir", "Saiu para Entrega", "Em Trânsito", "Entregue"];
  statusList.forEach((status) => {
    statusDistribuicao[status] = listaEntregas.filter((e) => e?.status === status).length;
  });

  const pieData = Object.entries(statusDistribuicao)
    .filter(([, count]) => count > 0)
    .map(([name, value]) => ({ name, value }));

  return {
    taxaPontualidade,
    taxaSucesso,
    totalEntregas: entregasRecentes.length,
    entregasFrustradas,
    topRegioes,
    pieData,
    emTransito: listaPedidos.filter((p) => p?.status === "Em Trânsito").length,
    prontosFaturar: listaPedidos.filter((p) => p?.status === "Pronto para Faturar").length,
  };
}

/**
 * 📊 DASHBOARD DE LOGÍSTICA INTELIGENTE V21.5
 * Analytics avançado com IA preditiva
 */
function DashboardLogisticaInteligente({ windowMode = false }) {
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === "grupo" ? null : (empresaAtual?.id || null);
  const escopoId = empresaId || groupId || "sem-contexto";
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || "anon"}:${contexto || "empresa"}:${escopoId}`;

  const canViewLogistica = hasPermission("Expedicao", "Logistica", "visualizar") ||
    hasPermission("Expedicao", "Entregas", "visualizar") ||
    hasPermission("Expedicao", null, "visualizar") ||
    hasPermission("Logistica", null, "visualizar");

  const {
    data: pedidos = [],
    isLoading: isLoadingPedidos,
    isError: isErrorPedidos,
    error: errorPedidos,
    refetch: refetchPedidos,
  } = useQuery({
    queryKey: ["logistica-inteligente", "pedidos", contextKey],
    queryFn: () => filterInContext("Pedido", {}, "-created_date", 9999),
    enabled: contextoValido && canViewLogistica,
  });

  const {
    data: entregas = [],
    isLoading: isLoadingEntregas,
    isError: isErrorEntregas,
    error: errorEntregas,
    refetch: refetchEntregas,
  } = useQuery({
    queryKey: ["logistica-inteligente", "entregas", contextKey],
    queryFn: () => filterInContext("Entrega", {}, "-created_date", 9999),
    enabled: contextoValido && canViewLogistica,
  });

  const {
    data: regioes = [],
    isLoading: isLoadingRegioes,
    isError: isErrorRegioes,
    error: errorRegioes,
    refetch: refetchRegioes,
  } = useQuery({
    queryKey: ["logistica-inteligente", "regioes", contextKey],
    queryFn: () => filterInContext("RegiaoAtendimento", {}, "nome", 9999),
    enabled: contextoValido && canViewLogistica,
  });

  const isLoading = isLoadingPedidos || isLoadingEntregas || isLoadingRegioes;
  const isError = isErrorPedidos || isErrorEntregas || isErrorRegioes;
  const errorMessage = errorPedidos?.message || errorEntregas?.message || errorRegioes?.message || "Erro desconhecido";
  const amostraTruncada =
    (Array.isArray(pedidos) && pedidos.length >= LOGISTICA_ENTITY_LIST_CAP) ||
    (Array.isArray(entregas) && entregas.length >= LOGISTICA_ENTITY_LIST_CAP);

  // 🤖 IA: Análise de Performance
  const analytics = useMemo(
    () => computeDashboardLogisticaInteligente({ pedidos, entregas }),
    [pedidos, entregas]
  );

  const COLORS = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4"];

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "w-full h-full space-y-6";

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canViewLogistica) {
    return (
      <div className="p-6 w-full" data-permission="Expedicao.Logistica.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione grupo ou empresa para visualizar o dashboard de logística."
              : "Acesso negado: seu perfil não possui permissão para visualizar o dashboard de logística."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 w-full" data-permission="Expedicao.Logistica.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar dashboard de logística: {errorMessage}.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                refetchPedidos();
                refetchEntregas();
                refetchRegioes();
              }}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className={containerClass} data-permission="Expedicao.Logistica.visualizar" data-context-required="group-or-company">
      <div className={windowMode ? "p-6 space-y-6 flex-1 overflow-auto" : "space-y-6"}>
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {LOGISTICA_ENTITY_LIST_CAP} registros retornados pela API. Os indicadores podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-blue-50 to-blue-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-700 font-medium">Taxa de Pontualidade</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">
                  {analytics.taxaPontualidade.toFixed(1)}%
                </p>
                <p className="text-xs text-blue-600 mt-1">Últimos 30 dias</p>
              </div>
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
            </div>
            <Progress value={analytics.taxaPontualidade} className="mt-4" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-green-50 to-green-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-700 font-medium">Taxa de Sucesso</p>
                <p className="text-3xl font-bold text-green-900 mt-2">
                  {analytics.taxaSucesso.toFixed(1)}%
                </p>
                <p className="text-xs text-green-600 mt-1">Entregas bem-sucedidas</p>
              </div>
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
            </div>
            <Progress value={analytics.taxaSucesso} className="mt-4" />
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-purple-50 to-purple-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-700 font-medium">Em Trânsito</p>
                <p className="text-3xl font-bold text-purple-900 mt-2">
                  {analytics.emTransito}
                </p>
                <p className="text-xs text-purple-600 mt-1">Veículos em rota</p>
              </div>
              <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                <Truck className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg bg-gradient-to-br from-orange-50 to-orange-100">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-700 font-medium">Prontos p/ Faturar</p>
                <p className="text-3xl font-bold text-orange-900 mt-2">
                  {analytics.prontosFaturar}
                </p>
                <p className="text-xs text-orange-600 mt-1">Aguardando NF-e</p>
              </div>
              <div className="w-12 h-12 bg-orange-600 rounded-full flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 🤖 IA: Previsão e Alertas */}
      <Card className="border-0 shadow-lg bg-gradient-to-r from-indigo-500 to-purple-600 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            🤖 Insights de IA
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="bg-white/10 rounded-lg p-3">
            <p className="text-sm font-medium">💡 Recomendação:</p>
            <p className="text-sm opacity-90">
              {analytics.taxaPontualidade < 85 
                ? "Considere redistribuir rotas - taxa de pontualidade abaixo do ideal."
                : analytics.emTransito > 10
                ? "Alto volume em trânsito - reforce a equipe de expedição."
                : "Performance excelente! Continue assim."}
            </p>
          </div>
          
          {analytics.entregasFrustradas > 0 && (
            <div className="bg-yellow-500/20 border border-yellow-300/30 rounded-lg p-3">
              <p className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                ⚠️ Atenção:
              </p>
              <p className="text-sm opacity-90">
                {analytics.entregasFrustradas} entrega(s) frustrada(s) nos últimos 30 dias. Revisar logística reversa.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Regiões */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              Top 5 Regiões - Pedidos Ativos
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.topRegioes}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="regiao" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="quantidade" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Distribuição por Status */}
        <Card className="border-0 shadow-lg">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5 text-purple-600" />
              Distribuição por Status
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {analytics.pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Alertas Operacionais */}
      <Card className="border-0 shadow-lg border-l-4 border-l-orange-500">
        <CardHeader className="bg-orange-50">
          <CardTitle className="flex items-center gap-2 text-orange-900">
            <AlertTriangle className="w-5 h-5" />
            ⚡ Alertas Operacionais
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-3">
            {analytics.prontosFaturar > 5 && (
              <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                <Package className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-blue-900">
                    {analytics.prontosFaturar} pedidos prontos para faturar
                  </p>
                  <p className="text-sm text-blue-700">
                    Acelere a emissão de NF-e para não atrasar entregas
                  </p>
                </div>
              </div>
            )}

            {analytics.emTransito > 15 && (
              <div className="flex items-start gap-3 p-3 bg-purple-50 rounded-lg">
                <Truck className="w-5 h-5 text-purple-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-purple-900">
                    Alto volume em trânsito ({analytics.emTransito} entregas)
                  </p>
                  <p className="text-sm text-purple-700">
                    Monitore atrasos e prepare equipe para descarga
                  </p>
                </div>
              </div>
            )}

            {analytics.taxaPontualidade < 85 && (
              <div className="flex items-start gap-3 p-3 bg-red-50 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900">
                    Taxa de pontualidade baixa ({analytics.taxaPontualidade.toFixed(1)}%)
                  </p>
                  <p className="text-sm text-red-700">
                    Revisar rotas, prazos e capacidade de entrega
                  </p>
                </div>
              </div>
            )}

            {analytics.entregasFrustradas > 0 && (
              <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg">
                <Clock className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-yellow-900">
                    {analytics.entregasFrustradas} entrega(s) frustrada(s)
                  </p>
                  <p className="text-sm text-yellow-700">
                    Reagendar e verificar endereços/contatos
                  </p>
                </div>
              </div>
            )}

            {analytics.taxaSucesso > 95 && analytics.taxaPontualidade > 90 && (
              <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-900">
                    🎉 Performance excepcional!
                  </p>
                  <p className="text-sm text-green-700">
                    Logística operando com excelência - {analytics.taxaSucesso.toFixed(1)}% de sucesso
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
  }
  export default React.memo(DashboardLogisticaInteligente);