import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery } from "@tanstack/react-query";
import {
  Truck,
  TrendingUp,
  AlertCircle,
  Clock,
  CheckCircle,
  MapPin,
  Activity
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";

export const ENTREGAS_REALTIME_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function toEntregasRealtimeCivilIso(rawValue, { fieldKind = "auto" } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const text = String(rawValue).trim();
  const dateOnlyMatch = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyMatch && (/^\d{4}-\d{2}-\d{2}$/.test(text) || fieldKind === "date")) {
    const iso = dateOnlyMatch[1];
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

export function computeDashboardEntregasRealtime({
  entregas = [],
  rotas = [],
  referenceDate = new Date(),
} = {}) {
  const listaEntregas = Array.isArray(entregas) ? entregas : [];
  const listaRotas = Array.isArray(rotas) ? rotas : [];
  const refIso = referenceDate instanceof Date
    ? referenceDate.toISOString()
    : String(referenceDate || new Date().toISOString());
  const hojeCivil = toEntregasRealtimeCivilIso(refIso) || toEntregasRealtimeCivilIso(new Date().toISOString());

  const entregasHoje = listaEntregas.filter(
    (e) => toEntregasRealtimeCivilIso(e?.data_entrega) === hojeCivil
  );
  const entregasConcluidas = listaEntregas.filter((e) => e?.status === "Entregue");
  const entregasPrazo = entregasConcluidas.filter((e) => {
    if (!e?.data_entrega || !e?.data_previsao) return false;
    const entCivil = toEntregasRealtimeCivilIso(e.data_entrega);
    const prevCivil = toEntregasRealtimeCivilIso(e.data_previsao, { fieldKind: "date" });
    if (!entCivil || !prevCivil) return false;
    return entCivil <= prevCivil;
  }).length;

  const entregasAtrasadas = listaEntregas.filter((e) => {
    const statusNorm = String(e?.status || "").trim();
    if (statusNorm === "Entregue" || statusNorm === "Cancelado" || statusNorm === "Cancelada") return false;
    if (!e?.data_previsao) return false;
    const prevCivil = toEntregasRealtimeCivilIso(e.data_previsao, { fieldKind: "date" });
    return Boolean(prevCivil && prevCivil < hojeCivil);
  }).length;

  const taxaSucesso = entregasConcluidas.length > 0 ? (entregasPrazo / entregasConcluidas.length) * 100 : 0;
  const tempos = listaEntregas
    .filter((e) => Number(e?.tempo_total_minutos) > 0)
    .map((e) => Number(e.tempo_total_minutos));
  const tempoMedio = tempos.length > 0 ? tempos.reduce((a, b) => a + b, 0) / tempos.length : 0;
  const kmTotal = listaRotas
    .filter((r) => {
      const rotaCivil = r?.data_rota
        ? toEntregasRealtimeCivilIso(r.data_rota, { fieldKind: "date" })
        : toEntregasRealtimeCivilIso(r?.created_at || r?.created_date);
      return rotaCivil === hojeCivil;
    })
    .reduce((sum, r) => sum + (Number(r?.otimizacao_ia?.distancia_total_km || r?.distancia_total_km) || 0), 0);

  const metricas = {
    entregasHoje: entregasHoje.length,
    entregasPrazo,
    entregasAtrasadas,
    taxaSucesso: Number(taxaSucesso.toFixed(1)),
    tempoMedioEntrega: Number(tempoMedio.toFixed(0)),
    kmRodadoHoje: Number(kmTotal.toFixed(1)),
  };

  const dadosEntregasPorDia = [];
  for (let i = 6; i >= 0; i--) {
    const dataStr = addDaysCivilIso(hojeCivil, -i);
    const qtd = listaEntregas.filter((e) => toEntregasRealtimeCivilIso(e?.data_entrega) === dataStr).length;
    const [y, m, d] = dataStr.split("-").map(Number);
    const dia = new Date(Date.UTC(y, m - 1, d, 15, 0, 0)).toLocaleDateString("pt-BR", {
      timeZone: SAO_PAULO_TIMEZONE,
      weekday: "short",
    });
    dadosEntregasPorDia.push({ dia, entregas: qtd });
  }

  return { metricas, dadosEntregasPorDia };
}

/**
 * ETAPA 6: Dashboard de entregas em tempo real V21.4.
 * Consolidacao e melhoria do modulo de expedicao.
 */
function DashboardEntregasRealtime({ empresaId, windowMode = false }) {
  const { contexto, filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const effectiveEmpresaId = contexto === "grupo" ? null : (empresaId || empresaAtual?.id || null);
  const effectiveGroupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const escopoId = effectiveEmpresaId || effectiveGroupId || "sem-contexto";
  const contextoValido = contexto === "grupo"
    ? Boolean(effectiveGroupId)
    : Boolean(effectiveGroupId && effectiveEmpresaId);
  const scopeKey = `${user?.id || "anon"}:${contexto || "empresa"}:${escopoId}`;
  const canViewDashboard = hasPermission("Expedicao", "Dashboard", "visualizar")
    || hasPermission("Expedicao", "Entregas", "visualizar")
    || hasPermission("Expedicao", "Painel Logistico", "visualizar");

  const {
    data: entregas = [],
    isLoading: loadingEntregas,
    isError: errorEntregas,
    error: entregasError,
    refetch: refetchEntregas,
  } = useQuery({
    queryKey: ["dashboard-entregas-realtime", scopeKey],
    queryFn: async () => {
      const result = await filterInContext("Entrega", {}, "-updated_date", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewDashboard,
    staleTime: 15000,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  const {
    data: rotas = [],
    isLoading: loadingRotas,
    isError: errorRotas,
    error: rotasError,
    refetch: refetchRotas,
  } = useQuery({
    queryKey: ["dashboard-rotas-realtime", scopeKey],
    queryFn: async () => {
      const result = await filterInContext("RoteirizacaoInteligente", {}, "-updated_date", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewDashboard,
    staleTime: 15000,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });

  const isLoading = loadingEntregas || loadingRotas;
  const isError = errorEntregas || errorRotas;
  const queryError = entregasError || rotasError;
  const amostraTruncada =
    entregas.length >= ENTREGAS_REALTIME_ENTITY_LIST_CAP ||
    rotas.length >= ENTREGAS_REALTIME_ENTITY_LIST_CAP;

  const { metricas, dadosEntregasPorDia } = useMemo(
    () => computeDashboardEntregasRealtime({ entregas, rotas }),
    [entregas, rotas]
  );

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "w-full h-full space-y-6";

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canViewDashboard) {
    return (
      <div className={containerClass} data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
        <Card className="border-yellow-200 bg-yellow-50" data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
          <CardContent className="p-4 text-sm text-yellow-800">
            {!contextoValido
              ? (contexto === "grupo"
                ? "Selecione um grupo para visualizar o dashboard de entregas."
                : "Selecione uma empresa vinculada a um grupo para visualizar o dashboard de entregas.")
              : "Acesso negado: seu perfil não possui permissão para visualizar o dashboard de entregas."}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={containerClass} data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar dashboard de entregas: {queryError?.message || "Erro desconhecido"}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => { refetchEntregas(); refetchRotas(); }}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className={containerClass} data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
      <div className={windowMode ? "p-6 space-y-6 flex-1 overflow-auto" : "space-y-6"}>
        {amostraTruncada && (
          <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <AlertDescription>
              Amostra limitada aos primeiros {ENTREGAS_REALTIME_ENTITY_LIST_CAP} registros retornados pela API. Os indicadores exibidos podem estar parciais.
            </AlertDescription>
          </Alert>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Entregas Hoje</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><Truck className="w-5 h-5 text-blue-600" /><span className="text-2xl font-bold">{metricas.entregasHoje}</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">No Prazo</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-600" /><span className="text-2xl font-bold text-green-600">{metricas.entregasPrazo}</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Atrasadas</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><AlertCircle className="w-5 h-5 text-red-600" /><span className="text-2xl font-bold text-red-600">{metricas.entregasAtrasadas}</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Taxa Sucesso</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-green-600" /><span className="text-2xl font-bold">{metricas.taxaSucesso}%</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Tempo Medio</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><Clock className="w-5 h-5 text-purple-600" /><span className="text-2xl font-bold">{metricas.tempoMedioEntrega}</span><span className="text-sm text-slate-600">min</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">KM Rodado Hoje</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><MapPin className="w-5 h-5 text-orange-600" /><span className="text-2xl font-bold">{metricas.kmRodadoHoje}</span><span className="text-sm text-slate-600">km</span></div></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-sm">Entregas nos Ultimos 7 Dias</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={dadosEntregasPorDia}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="dia" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="entregas" stroke="#3b82f6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-orange-200">
          <CardHeader className="bg-orange-50"><CardTitle className="flex items-center gap-2 text-orange-800"><Activity className="w-5 h-5" />Monitoramento em Tempo Real</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {metricas.entregasAtrasadas > 0 && <div className="p-3 bg-red-50 border border-red-200 rounded"><Badge variant="destructive">Urgente</Badge><span className="ml-2 font-medium">{metricas.entregasAtrasadas} entregas atrasadas</span></div>}
              {metricas.taxaSucesso < 90 && <div className="p-3 bg-yellow-50 border border-yellow-200 rounded"><Badge className="bg-yellow-600">Atencao</Badge><span className="ml-2 font-medium">Taxa de sucesso abaixo da meta (90%)</span></div>}
              {metricas.entregasAtrasadas === 0 && metricas.taxaSucesso >= 90 && <div className="p-3 bg-green-50 border border-green-200 rounded text-center"><CheckCircle className="w-5 h-5 inline text-green-600 mr-2" /><span className="font-medium text-green-800">Operacao logistica dentro dos padroes!</span></div>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default React.memo(DashboardEntregasRealtime);
