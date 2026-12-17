import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { Download, Factory, CheckCircle, Clock, AlertCircle, AlertTriangle } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { base44 } from "@/api/base44Client";
import FiltrosPeriodoEmpresa from "@/components/relatorios/FiltrosPeriodoEmpresa";
import { exportarCSV } from "@/components/relatorios/exportUtils";
import { isDateInCalendarRange, resolveDashboardReportFiltersFromSearch } from "@/components/lib/dashboardKpiPolicy";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';
export const PRODUCAO_REL_ENTITY_LIST_CAP = 500;

export function toRelatorioProducaoCivilIso(rawValue, { fieldKind = 'timestamp' } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return null;
  const text = String(rawValue).trim();
  const dateOnlyOrMidnight = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyOrMidnight && (fieldKind === 'date' || /^\d{4}-\d{2}-\d{2}$/.test(text))) {
    return dateOnlyOrMidnight[1];
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed);
}

export function computeRelatorioProducao(ordens = [], { data_inicio = '', data_fim = '' } = {}) {
  const lista = Array.isArray(ordens) ? ordens : [];
  const orsFiltrados = lista.filter((o) => {
    const hasCivilDate = Boolean(o?.data_inicio);
    const rawDate = hasCivilDate ? o.data_inicio : (o?.created_at || o?.created_date);
    const civil = toRelatorioProducaoCivilIso(rawDate, { fieldKind: hasCivilDate ? 'date' : 'timestamp' });
    if (!civil) return false;
    return isDateInCalendarRange(civil, data_inicio, data_fim, { fieldKind: 'date' });
  });

  const total = orsFiltrados.length;
  const concluidas = orsFiltrados.filter((o) => o.status === 'Concluída' || o.status === 'Finalizado').length;
  const emAndamento = orsFiltrados.filter((o) => ['Em Produção', 'Em Andamento', 'Iniciada'].includes(o.status)).length;
  const atrasadas = orsFiltrados.filter((o) => o.status === 'Atrasada' || Number(o.atraso_dias) > 0).length;

  const statusMap = {};
  orsFiltrados.forEach((o) => {
    const key = o.status || 'N/A';
    statusMap[key] = (statusMap[key] || 0) + 1;
  });
  const porStatus = Object.entries(statusMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'pt-BR'));

  const mensalMap = {};
  orsFiltrados.forEach((o) => {
    const hasCivilDate = Boolean(o?.data_inicio);
    const rawDate = hasCivilDate ? o.data_inicio : (o?.created_at || o?.created_date);
    const civil = toRelatorioProducaoCivilIso(rawDate, { fieldKind: hasCivilDate ? 'date' : 'timestamp' });
    const mes = civil ? civil.slice(0, 7) : '';
    if (!mes) return;
    if (!mensalMap[mes]) mensalMap[mes] = { mes, total: 0, concluidas: 0 };
    mensalMap[mes].total += 1;
    if (o.status === 'Concluída' || o.status === 'Finalizado') mensalMap[mes].concluidas += 1;
  });
  const producaoMensal = Object.values(mensalMap).sort((a, b) => a.mes.localeCompare(b.mes));

  const produtoMap = {};
  orsFiltrados.forEach((o) => {
    const p = o.produto_descricao || o.descricao || 'N/A';
    if (!produtoMap[p]) produtoMap[p] = { produto: p, quantidade: 0, ops: 0 };
    produtoMap[p].quantidade += Number(o.quantidade_produzida ?? o.quantidade ?? 0) || 0;
    produtoMap[p].ops += 1;
  });
  const porProduto = Object.values(produtoMap)
    .sort((a, b) => b.quantidade - a.quantidade || a.produto.localeCompare(b.produto, 'pt-BR'))
    .slice(0, 10);

  const eficiencia = total > 0 ? Math.round((concluidas / total) * 100) : 0;

  return {
    orsFiltrados,
    total,
    concluidas,
    emAndamento,
    atrasadas,
    porStatus,
    producaoMensal,
    porProduto,
    eficiencia,
  };
}

export default function RelatorioProducao() {
  const [filtros, setFiltros] = useState(() => {
    const synced = resolveDashboardReportFiltersFromSearch(typeof window !== 'undefined' ? window.location.search : '');
    const hojeCivil = toRelatorioProducaoCivilIso(new Date().toISOString()) || new Date().toISOString().split('T')[0];
    return {
      data_inicio: synced.data_inicio || `${hojeCivil.slice(0, 7)}-01`,
      data_fim: synced.data_fim || hojeCivil,
      status: synced.status || null,
      kpi: synced.kpi || null,
      origem: synced.origem || null,
      periodoLabel: synced.periodoLabel || null,
    };
  });
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const empresaId = contexto === 'grupo' ? null : (empresaAtual?.id || null);
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || 'anon'}:${contexto || 'empresa'}:${groupId || 'sem-grupo'}:${empresaId || 'todas'}`;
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
    isLoading: isLoadingOrdens,
    isError: isErrorOrdens,
    error: errorOrdens,
    refetch: refetchOrdens,
  } = useQuery({
    queryKey: ['rel-ops', contextKey],
    queryFn: () => filterInContext('OrdemProducao', {}, '-created_date', 9999),
    enabled: contextoValido && podeVerRelatorio,
  });
  const {
    data: apontamentos = [],
    isLoading: isLoadingApontamentos,
    isError: isErrorApontamentos,
    error: errorApontamentos,
    refetch: refetchApontamentos,
  } = useQuery({
    queryKey: ['rel-apontamentos', contextKey],
    queryFn: () => filterInContext('ApontamentoProducao', {}, '-created_date', 9999),
    enabled: contextoValido && podeVerRelatorio,
  });

  const isLoading = isLoadingOrdens || isLoadingApontamentos;
  const isError = isErrorOrdens || isErrorApontamentos;
  const errorMessage = errorOrdens?.message || errorApontamentos?.message || 'Erro desconhecido';
  const amostraTruncada =
    (Array.isArray(ordens) && ordens.length >= PRODUCAO_REL_ENTITY_LIST_CAP) ||
    (Array.isArray(apontamentos) && apontamentos.length >= PRODUCAO_REL_ENTITY_LIST_CAP);

  const {
    orsFiltrados,
    total,
    concluidas,
    emAndamento,
    atrasadas,
    porStatus,
    producaoMensal,
    porProduto,
    eficiencia,
  } = useMemo(
    () => computeRelatorioProducao(ordens, { data_inicio: filtros.data_inicio, data_fim: filtros.data_fim }),
    [ordens, filtros.data_inicio, filtros.data_fim]
  );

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
    if (!contextoValido || !podeExportarRelatorio || isError) {
      await auditarExportacao({ nomeArquivo, linhas, sucesso: false, motivo: "Tentativa de exportar relatorio de producao sem contexto grupo/empresa, sem permissao RBAC ou com erro de carga." });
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

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !podeVerRelatorio) {
    return (
      <div className="space-y-6 w-full h-full" data-permission="Producao.Relatorios.visualizar" data-context-required="true">
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione um grupo ou empresa para visualizar relatórios de produção."
              : "Acesso negado: seu perfil não possui permissão para visualizar relatórios de produção."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6 w-full h-full" data-permission="Producao.Relatorios.visualizar" data-context-required="true">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar relatório de produção: {errorMessage}.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                refetchOrdens();
                refetchApontamentos();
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
    <div className="space-y-6 w-full h-full" data-permission="Producao.Relatorios.visualizar" data-context-required="true">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {PRODUCAO_REL_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <FiltrosPeriodoEmpresa filtros={filtros} setFiltros={setFiltros} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total de OPs', value: total, icon: Factory, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Concluídas', value: concluidas, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Em Andamento', value: emAndamento, icon: Clock, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: `Eficiência ${eficiencia}%`, value: atrasadas + ' atrasadas', icon: AlertCircle, color: atrasadas > 0 ? 'text-red-600' : 'text-green-600', bg: atrasadas > 0 ? 'bg-red-50' : 'bg-green-50' },
        ].map(k => (
          <Card key={k.label} className="border-0 shadow-md">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${k.bg} flex items-center justify-center`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="text-lg font-bold text-slate-900">{k.value}</p>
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
              <Button size="sm" variant="outline" onClick={() => handleExportarCSV(producaoMensal, 'producao_mensal')} disabled={!contextoValido || !podeExportarRelatorio} data-permission="Producao.Relatorios.exportar" data-action="RelatorioProducao.exportarMensal" data-context-required="group-or-company" data-sensitive>
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">OPs por Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={porStatus} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,value}) => `${name}: ${value}`} labelLine={false}>
                  {porStatus.map((_,i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Top 10 Produtos Produzidos</CardTitle>
              <Button size="sm" variant="outline" onClick={() => handleExportarCSV(porProduto, 'top_produtos_producao')} disabled={!contextoValido || !podeExportarRelatorio} data-permission="Producao.Relatorios.exportar" data-action="RelatorioProducao.exportarProdutos" data-context-required="group-or-company" data-sensitive>
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={porProduto} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="produto" width={130} tick={{ fontSize: 9 }} />
                <Tooltip />
                <Bar dataKey="quantidade" fill="#8b5cf6" name="Qtd Produzida" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
