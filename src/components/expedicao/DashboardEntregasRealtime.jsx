import React, { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";

/**
 * ETAPA 6: Dashboard de entregas em tempo real V21.4.
 * Consolidacao e melhoria do modulo de expedicao.
 */
function DashboardEntregasRealtime({ windowMode = false }) {
  const { filterInContext, contextoCanonico, contextoValido, isLoading: carregandoContexto } = useContextoVisual();
  const { user } = useUser();
  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const escopo = [user?.id, groupId, empresaId, scopeType];
  const canViewDashboard = hasPermission("Expedicao", "Dashboard Entregas", "visualizar")
    || hasPermission("Expedicao", "Dashboard", "visualizar")
    || hasPermission("Expedicao", "Entregas", "visualizar")
    || hasPermission("Expedicao", "Painel Logistico", "visualizar");

  const podeConsultar = contextoValido && !carregandoContexto && !carregandoPermissoes && Boolean(user?.id) && canViewDashboard;

  const { data: entregas = [], isPending: entregasCarregando, isError: erroEntregas } = useQuery({
    queryKey: ["dashboard-entregas-realtime", ...escopo],
    queryFn: () => filterInContext("Entrega", {}, "-updated_date", 500),
    enabled: podeConsultar,
    staleTime: 15000,
    refetchInterval: 30000,
    refetchIntervalInBackground: false
  });

  const { data: rotas = [], isPending: rotasCarregando, isError: erroRotas } = useQuery({
    queryKey: ["dashboard-rotas-realtime", ...escopo],
    queryFn: () => filterInContext("RoteirizacaoInteligente", {}, "-updated_date", 300),
    enabled: podeConsultar,
    staleTime: 15000,
    refetchInterval: 30000,
    refetchIntervalInBackground: false
  });

  const metricas = useMemo(() => {
    const hoje = new Date().toISOString().split("T")[0];
    const entregasHoje = entregas.filter(e => e.data_entrega?.startsWith(hoje));
    const entregasConcluidas = entregas.filter(e => e.status === "Entregue");
    const entregasPrazo = entregasConcluidas.filter(e => {
      if (!e.data_entrega || !e.data_previsao) return false;
      return new Date(e.data_entrega) <= new Date(e.data_previsao);
    }).length;

    const entregasAtrasadas = entregas.filter(e => {
      if (e.status === "Entregue") return false;
      if (!e.data_previsao) return false;
      return new Date(e.data_previsao) < new Date();
    }).length;

    const taxaSucesso = entregasConcluidas.length > 0 ? (entregasPrazo / entregasConcluidas.length) * 100 : 0;
    const tempos = entregas.filter(e => Number(e.tempo_total_minutos) > 0).map(e => Number(e.tempo_total_minutos));
    const tempoMedio = tempos.length > 0 ? tempos.reduce((a, b) => a + b, 0) / tempos.length : 0;
    const kmTotal = rotas
      .filter(r => r.data_rota === hoje || r.created_date?.startsWith?.(hoje))
      .reduce((sum, r) => sum + Number(r.otimizacao_ia?.distancia_total_km || r.distancia_total_km || 0), 0);

    return {
      entregasHoje: entregasHoje.length,
      entregasPrazo,
      entregasAtrasadas,
      taxaSucesso: Number(taxaSucesso.toFixed(1)),
      tempoMedioEntrega: Number(tempoMedio.toFixed(0)),
      kmRodadoHoje: Number(kmTotal.toFixed(1))
    };
  }, [entregas, rotas]);

  const dadosEntregasPorDia = useMemo(() => {
    const dados = [];
    for (let i = 6; i >= 0; i--) {
      const data = new Date();
      data.setDate(data.getDate() - i);
      const dataStr = data.toISOString().split("T")[0];
      const qtd = entregas.filter(e => e.data_entrega?.startsWith(dataStr)).length;
      dados.push({ dia: data.toLocaleDateString("pt-BR", { weekday: "short" }), entregas: qtd });
    }
    return dados;
  }, [entregas]);

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "w-full h-full space-y-6";

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto das entregas…</p>;

  if (!podeConsultar) {
    return (
      <div className={containerClass} data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
        <Card className="border-yellow-200 bg-yellow-50" data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
          <CardContent className="p-4 text-sm text-yellow-800">
            {!contextoValido
              ? (scopeType === 'grupo'
                ? 'Selecione um grupo para visualizar o dashboard de entregas.'
                : 'Selecione uma empresa vinculada a um grupo para visualizar o dashboard de entregas.')
              : 'Seu perfil não possui permissão para visualizar o dashboard de entregas.'}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (erroEntregas || erroRotas) return <p role="alert">Não foi possível carregar os indicadores de entregas.</p>;
  if (entregasCarregando || rotasCarregando) return <p role="status">Carregando indicadores de entregas…</p>;

  return (
    <div className={containerClass} data-permission="Expedicao.Dashboard.visualizar" data-context-required="group-or-company">
      <div className={windowMode ? "p-6 space-y-6 flex-1 overflow-auto" : "space-y-6"}>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Entregas Hoje</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><Truck className="w-5 h-5 text-blue-600" /><span className="text-2xl font-bold">{metricas.entregasHoje}</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">No Prazo</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><CheckCircle className="w-5 h-5 text-green-600" /><span className="text-2xl font-bold text-green-600">{metricas.entregasPrazo}</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Atrasadas</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><AlertCircle className="w-5 h-5 text-red-600" /><span className="text-2xl font-bold text-red-600">{metricas.entregasAtrasadas}</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Entregas no Prazo</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><TrendingUp className="w-5 h-5 text-green-600" /><span className="text-2xl font-bold">{metricas.taxaSucesso}%</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Tempo Médio</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><Clock className="w-5 h-5 text-purple-600" /><span className="text-2xl font-bold">{metricas.tempoMedioEntrega}</span><span className="text-sm text-slate-600">min</span></div></CardContent></Card>
          <Card><CardHeader className="pb-3"><CardTitle className="text-sm font-medium text-slate-600">Quilometragem das Rotas de Hoje</CardTitle></CardHeader><CardContent><div className="flex items-center gap-2"><MapPin className="w-5 h-5 text-orange-600" /><span className="text-2xl font-bold">{metricas.kmRodadoHoje}</span><span className="text-sm text-slate-600">km</span></div></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-sm">Entregas nos Últimos 7 Dias</CardTitle></CardHeader>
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
              {metricas.entregasAtrasadas === 0 && metricas.taxaSucesso >= 90 && <div className="p-3 bg-green-50 border border-green-200 rounded text-center"><CheckCircle className="w-5 h-5 inline text-green-600 mr-2" /><span className="font-medium text-green-800">Operação logística dentro dos padrões!</span></div>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default React.memo(DashboardEntregasRealtime);
