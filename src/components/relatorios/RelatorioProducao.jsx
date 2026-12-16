import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { Download, Factory, CheckCircle, Clock, AlertCircle } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { base44 } from "@/api/base44Client";
import FiltrosPeriodoEmpresa from "@/components/relatorios/FiltrosPeriodoEmpresa";
import { exportarCSV } from "@/components/relatorios/exportUtils";
import { isCappedListUnreliable, isDateInCalendarRange, resolveDashboardReportFiltersFromSearch } from "@/components/lib/dashboardKpiPolicy";

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4'];
export const PROD_QUERY_LIMIT = 9999;

export function isOpConcluida(o) {
  return ['concluída', 'concluida', 'finalizado', 'finalizada'].includes(
    String(o?.status || '').trim().toLowerCase(),
  );
}

export function resolveOpLocalDate(o) {
  if (!o) return null;
  const hasCivilDate = Boolean(o.data_inicio);
  const rawDate = hasCivilDate ? o.data_inicio : (o.created_at || o.created_date);
  if (!rawDate) return null;
  const str = String(rawDate).trim();
  const civilMatch = /^(\d{4}-\d{2}-\d{2})$/.exec(str);
  if (civilMatch) return civilMatch[1];
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(parsed);
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

export function computeProducaoReportKpis(ordens = [], filtros = {}) {
  const empresaId = filtros?.empresaId || null;
  const rawList = Array.isArray(ordens) ? ordens : [];
  const amostraLimitada = isCappedListUnreliable(rawList) || rawList.length >= PROD_QUERY_LIMIT;
  const orsFiltrados = rawList.filter((o) => {
    if (!o) return false;
    if (empresaId && o.empresa_id && o.empresa_id !== empresaId) return false;
    if (empresaId && !o.empresa_id) return false;
    const localIso = resolveOpLocalDate(o);
    return isDateInCalendarRange(localIso, filtros.data_inicio, filtros.data_fim, {
      fieldKind: 'date',
    });
  });

  const total = orsFiltrados.length;
  const concluidas = orsFiltrados.filter(isOpConcluida).length;
  const emAndamento = orsFiltrados.filter((o) =>
    ['Em Produção', 'Em Andamento', 'Iniciada'].includes(o.status),
  ).length;
  const atrasadas = orsFiltrados.filter((o) => {
    const st = String(o.status || '').trim().toLowerCase();
    if (st === 'cancelada' || st === 'cancelado' || isOpConcluida(o)) {
      return false;
    }
    return o.status === 'Atrasada' || Number(o.atraso_dias || 0) > 0;
  }).length;

  const porMes = {};
  orsFiltrados.forEach((o) => {
    const localIso = resolveOpLocalDate(o);
    const mes = localIso ? localIso.slice(0, 7) : '';
    if (!mes) return;
    if (!porMes[mes]) porMes[mes] = { mes, total: 0, concluidas: 0 };
    porMes[mes].total += 1;
    if (isOpConcluida(o)) porMes[mes].concluidas += 1;
  });
  const producaoMensal = Object.values(porMes).sort((a, b) => a.mes.localeCompare(b.mes));

  return { orsFiltrados, total, concluidas, emAndamento, atrasadas, producaoMensal, amostraLimitada };
}

export default function RelatorioProducao() {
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
  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || "anon"}:${groupId || "sem-grupo"}:${empresaId || "grupo"}`;
  const podeVerRelatorio = hasPermission("Produção", "Relatórios", "visualizar") ||
    hasPermission("Produção", null, "visualizar") ||
    hasPermission("Producao", "Relatorios", "visualizar") ||
    hasPermission("Producao", null, "visualizar");
  const podeExportarRelatorio = hasPermission("Produção", "Relatórios", "exportar") ||
    hasPermission("Producao", "Relatorios", "exportar") ||
    hasPermission("Relatórios", "Produção", "exportar") ||
    hasPermission("Relatorios", "Producao", "exportar");

  const {
    data: ordens = [],
    isLoading: opsLoading,
    isError: opsError,
    error: opsErrorObj,
  } = useQuery({
    queryKey: ['rel-ops', contextKey],
    queryFn: () => filterInContext('OrdemProducao', {}, '-created_date', PROD_QUERY_LIMIT),
    enabled: contextoValido && podeVerRelatorio,
  });
  const { data: apontamentos = [] } = useQuery({
    queryKey: ['rel-apontamentos', contextKey],
    queryFn: () => filterInContext('ApontamentoProducao', {}, '-created_date', PROD_QUERY_LIMIT),
    enabled: contextoValido && podeVerRelatorio,
  });

  const {
    orsFiltrados,
    total,
    concluidas,
    emAndamento,
    atrasadas,
    producaoMensal,
    amostraLimitada,
  } = useMemo(
    () => computeProducaoReportKpis(ordens, { ...filtros, empresaId }),
    [ordens, filtros, empresaId],
  );

  const prodCarregando = Boolean(contextoValido && podeVerRelatorio && opsLoading);
  const opsErrStatus = Number(/** @type {any} */ (opsErrorObj)?.status);
  const prodNegado = !podeVerRelatorio || (opsError && [401, 403].includes(opsErrStatus));
  const prodIndisponivel = !contextoValido || opsError || amostraLimitada;

  const porStatus = useMemo(() => {
    const m = {};
    orsFiltrados.forEach(o => { m[o.status||'N/A'] = (m[o.status||'N/A']||0)+1; });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [orsFiltrados]);

  const porProduto = useMemo(() => {
    const m = {};
    orsFiltrados.forEach(o => {
      const p = o.produto_descricao || o.descricao || 'N/A';
      if(!m[p]) m[p] = { produto: p, quantidade: 0, ops: 0 };
      m[p].quantidade += o.quantidade_produzida || o.quantidade || 0;
      m[p].ops++;
    });
    return Object.values(m).sort((a,b)=>b.quantidade-a.quantidade).slice(0,10);
  }, [orsFiltrados]);

  const eficiencia = total > 0 ? Math.round((concluidas / total) * 100) : 0;

  const auditarExportacao = async ({ nomeArquivo, linhas, sucesso = true, motivo = null }) => {
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || "Usuario local",
        usuario_id: user?.id || null,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        acao: sucesso ? "Exportação" : "RelatorioProducao.bloqueado",
        modulo: "Produção",
        entidade: "RelatorioProducao",
        tipo_auditoria: sucesso ? "ui" : "seguranca",
        descricao: sucesso ? `CSV ${nomeArquivo} exportado.` : motivo,
        dados_novos: { nomeArquivo, linhas, filtros, contextKey },
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar exportação de produção:", error);
    }
  };

  const handleExportarCSV = async (dados, nomeArquivo) => {
    const linhas = dados?.length || 0;
    if (!contextoValido || !podeExportarRelatorio) {
      await auditarExportacao({ nomeArquivo, linhas, sucesso: false, motivo: "Tentativa de exportar relatorio de producao sem contexto grupo/empresa ou permissao RBAC." });
      return;
    }
    const confirmado = window.confirm(`Exportar ${linhas} registros de ${nomeArquivo} para CSV?`);
    if (!confirmado) {
      await auditarExportacao({ nomeArquivo, linhas, sucesso: false, motivo: "Exportacao CSV do relatorio de producao cancelada pelo usuario." });
      return;
    }
    const dadosComContexto = (dados || []).map(item => ({
      ...item,
      group_id: groupId,
      grupo_id: groupId,
      empresa_id: empresaId,
    }));
    exportarCSV(dadosComContexto, nomeArquivo);
    await auditarExportacao({ nomeArquivo, linhas: dadosComContexto.length });
  };

  if (!contextoValido || !podeVerRelatorio) {
    return (
      <div className="space-y-6 w-full h-full" data-permission="Producao.Relatorios.visualizar" data-context-required="true">
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-6 text-amber-800">
            {!contextoValido ? "Selecione um grupo ou empresa para visualizar relatórios de produção." : "Seu perfil não possui permissão para visualizar relatórios de produção."}
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatProdCount = (val, suffix = "") => {
    if (prodNegado) return "Sem acesso";
    if (prodIndisponivel) return "Indisponível";
    if (prodCarregando) return "Carregando...";
    return suffix ? `${val} ${suffix}` : String(val);
  };
  const eficienciaLabel = prodNegado
    ? "Eficiência —"
    : prodIndisponivel
      ? "Eficiência —"
      : prodCarregando
        ? "Eficiência ..."
        : `Eficiência ${eficiencia}%`;

  return (
    <div className="space-y-6 w-full h-full" data-permission="Producao.Relatorios.visualizar" data-context-required="true">
      {opsError && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-red-800 text-sm">
            {prodNegado
              ? "Acesso negado ao consultar ordens de produção."
              : "Não foi possível carregar as ordens de produção neste momento."}
          </CardContent>
        </Card>
      )}
      {!opsError && amostraLimitada && (
        <Card className="border-amber-200 bg-amber-50" data-testid="relatorio-producao-amostra-limitada">
          <CardContent className="p-4 text-amber-900 text-sm">
            Amostra limitada (≥ 500 OPs): refine o período ou empresa para apurar totais completos.
          </CardContent>
        </Card>
      )}
      <FiltrosPeriodoEmpresa filtros={filtros} setFiltros={setFiltros} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { id: 'total', label: 'Total de OPs', value: formatProdCount(total), icon: Factory, color: 'text-blue-600', bg: 'bg-blue-50' },
          { id: 'concluidas', label: 'Concluídas', value: formatProdCount(concluidas), icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
          { id: 'andamento', label: 'Em Andamento', value: formatProdCount(emAndamento), icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
          { id: 'atrasadas', label: eficienciaLabel, value: formatProdCount(atrasadas, 'atrasadas'), icon: AlertCircle, color: atrasadas > 0 ? 'text-red-600' : 'text-green-600', bg: atrasadas > 0 ? 'bg-red-50' : 'bg-green-50' },
        ].map(k => (
          <Card key={k.id} className="border-0 shadow-md">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${k.bg} flex items-center justify-center`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="text-lg font-bold text-slate-900" data-testid={`relatorio-producao-${k.id}`}>{k.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">OPs por Mês (Total × Concluídas)</CardTitle>
              <Button size="sm" variant="outline" onClick={() => handleExportarCSV(producaoMensal, 'producao_mensal')} disabled={!contextoValido || !podeExportarRelatorio || prodIndisponivel || prodCarregando} data-permission="Producao.Relatorios.exportar" data-action="RelatorioProducao.exportarMensal" data-context-required="group-or-company" data-sensitive>
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {prodIndisponivel ? (
              <div className="h-[280px] flex items-center justify-center text-sm text-slate-600" data-testid="relatorio-producao-grafico-indisponivel">
                {prodNegado ? "Acesso negado para consultar gráfico mensal." : "Gráfico mensal indisponível para amostra incompleta."}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={producaoMensal}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" fill="#94a3b8" name="Total" />
                  <Bar dataKey="concluidas" fill="#10b981" name="Concluídas" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">OPs por Status</CardTitle>
          </CardHeader>
          <CardContent>
            {prodIndisponivel ? (
              <div className="h-[260px] flex items-center justify-center text-sm text-slate-600">
                {prodNegado ? "Acesso negado." : "Distribuição indisponível para amostra incompleta."}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={porStatus} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,value}) => `${name}: ${value}`} labelLine={false}>
                    {porStatus.map((_,i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Top 10 Produtos Produzidos</CardTitle>
              <Button size="sm" variant="outline" onClick={() => handleExportarCSV(porProduto, 'top_produtos_producao')} disabled={!contextoValido || !podeExportarRelatorio || prodIndisponivel || prodCarregando} data-permission="Producao.Relatorios.exportar" data-action="RelatorioProducao.exportarProdutos" data-context-required="group-or-company" data-sensitive>
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {prodIndisponivel ? (
              <div className="h-[260px] flex items-center justify-center text-sm text-slate-600">
                {prodNegado ? "Acesso negado." : "Ranking indisponível para amostra incompleta."}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={porProduto} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="produto" width={130} tick={{ fontSize: 9 }} />
                  <Tooltip />
                  <Bar dataKey="quantidade" fill="#8b5cf6" name="Qtd Produzida" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
