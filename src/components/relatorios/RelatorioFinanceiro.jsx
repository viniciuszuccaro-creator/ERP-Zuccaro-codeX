import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  BarChart, Bar, LineChart, Line, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from "recharts";
import { Download, TrendingUp, TrendingDown, DollarSign, AlertCircle } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import FiltrosPeriodoEmpresa from "@/components/relatorios/FiltrosPeriodoEmpresa";
import { exportarCSV } from "@/components/relatorios/exportUtils";
import {
  filterFinancialReportItems,
  isDashboardReceivableOverdue,
  resolveDashboardReportFiltersFromSearch,
} from "@/components/lib/dashboardKpiPolicy";

export const FINANCEIRO_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function toFinanceiroCivilIso(rawValue, { fieldKind = "auto" } = {}) {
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

function toCents(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

/**
 * @param {{ receber?: any[], pagar?: any[], filtros?: Record<string, any>, referenceDate?: Date }} [params]
 */
export function computeRelatorioFinanceiro({
  receber = [],
  pagar = [],
  filtros = {},
  referenceDate = new Date(),
} = {}) {
  const receberFiltrado = filterFinancialReportItems(Array.isArray(receber) ? receber : [], {
    campo: "data_vencimento",
    data_inicio: filtros.data_inicio,
    data_fim: filtros.data_fim,
    status: filtros.status,
    kpi: filtros.kpi,
    kind: "receber",
  });
  const pagarFiltrado = filterFinancialReportItems(Array.isArray(pagar) ? pagar : [], {
    campo: "data_vencimento",
    data_inicio: filtros.data_inicio,
    data_fim: filtros.data_fim,
    status: filtros.status,
    kpi: filtros.kpi,
    kind: "pagar",
  });

  const totalReceberCentavos = receberFiltrado.reduce((s, i) => s + toCents(i?.valor), 0);
  const totalPagarCentavos = pagarFiltrado.reduce((s, i) => s + toCents(i?.valor), 0);
  const totalReceber = totalReceberCentavos / 100;
  const totalPagar = totalPagarCentavos / 100;
  const saldo = (totalReceberCentavos - totalPagarCentavos) / 100;
  const inadimplentes = receberFiltrado.filter((i) => isDashboardReceivableOverdue(i, referenceDate)).length;

  const mapaMensal = {};
  receberFiltrado.forEach((i) => {
    const civil = toFinanceiroCivilIso(i?.data_vencimento, { fieldKind: "date" });
    const m = civil ? civil.slice(0, 7) : "";
    if (!m) return;
    if (!mapaMensal[m]) mapaMensal[m] = { mes: m, receitasCentavos: 0, despesasCentavos: 0 };
    mapaMensal[m].receitasCentavos += toCents(i?.valor);
  });
  pagarFiltrado.forEach((i) => {
    const civil = toFinanceiroCivilIso(i?.data_vencimento, { fieldKind: "date" });
    const m = civil ? civil.slice(0, 7) : "";
    if (!m) return;
    if (!mapaMensal[m]) mapaMensal[m] = { mes: m, receitasCentavos: 0, despesasCentavos: 0 };
    mapaMensal[m].despesasCentavos += toCents(i?.valor);
  });

  const fluxoMensal = Object.values(mapaMensal)
    .sort((a, b) => a.mes.localeCompare(b.mes))
    .map((m) => ({
      mes: m.mes,
      receitas: m.receitasCentavos / 100,
      despesas: m.despesasCentavos / 100,
      saldo: (m.receitasCentavos - m.despesasCentavos) / 100,
    }));

  const mapaStatus = {};
  receberFiltrado.forEach((i) => {
    const st = i?.status || "N/A";
    mapaStatus[st] = (mapaStatus[st] || 0) + toCents(i?.valor);
  });
  const statusReceber = Object.entries(mapaStatus)
    .map(([status, centavos]) => ({ status, valor: centavos / 100, centavos }))
    .sort((a, b) => b.centavos - a.centavos || String(a.status).localeCompare(String(b.status), "pt-BR"))
    .map(({ status, valor }) => ({ status, valor }));

  return {
    receberFiltrado,
    pagarFiltrado,
    totalReceber,
    totalPagar,
    saldo,
    inadimplentes,
    fluxoMensal,
    statusReceber,
  };
}

export default function RelatorioFinanceiro({ empresaId: empresaIdProp = null } = { empresaId: null }) {
  const [filtros, setFiltros] = useState(() => {
    const synced = resolveDashboardReportFiltersFromSearch(typeof window !== "undefined" ? window.location.search : "");
    const hojeCivil = toFinanceiroCivilIso(new Date().toISOString()) || new Date().toISOString().slice(0, 10);
    const inicioAno = `${hojeCivil.slice(0, 4)}-01-01`;
    return {
      data_inicio: synced.data_inicio || inicioAno,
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

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === "grupo" ? null : (empresaIdProp || empresaAtual?.id || null);
  const escopoId = empresaId || groupId || "sem-contexto";
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || "anon"}:${contexto || "empresa"}:${escopoId}`;
  const canViewRelatorio = hasPermission("Financeiro", "Relatorios", "visualizar") ||
    hasPermission("Financeiro", "Relatorio Financeiro", "visualizar") ||
    hasPermission("Financeiro", null, "visualizar");
  const canExportRelatorio = hasPermission("Financeiro", "Relatorios", "exportar") ||
    hasPermission("Financeiro", "Relatorio Financeiro", "exportar") ||
    hasPermission("Financeiro", null, "exportar");

  const {
    data: receber = [],
    isLoading: loadingReceber,
    isError: errorReceber,
    error: receberError,
    refetch: refetchReceber,
  } = useQuery({
    queryKey: ["rel-receber", contextKey],
    queryFn: async () => {
      const result = await filterInContext("ContaReceber", {}, "-data_vencimento", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    data: pagar = [],
    isLoading: loadingPagar,
    isError: errorPagar,
    error: pagarError,
    refetch: refetchPagar,
  } = useQuery({
    queryKey: ["rel-pagar", contextKey],
    queryFn: async () => {
      const result = await filterInContext("ContaPagar", {}, "-data_vencimento", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const isLoading = loadingReceber || loadingPagar;
  const isError = errorReceber || errorPagar;
  const queryError = receberError || pagarError;
  const amostraTruncada =
    receber.length >= FINANCEIRO_ENTITY_LIST_CAP ||
    pagar.length >= FINANCEIRO_ENTITY_LIST_CAP;

  const handleSetFiltros = (updater) => {
    setFiltros((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!next) return prev;
      const dateChanged = next.data_inicio !== prev.data_inicio || next.data_fim !== prev.data_fim;
      return dateChanged ? { ...next, kpi: null } : next;
    });
  };

  const {
    totalReceber,
    totalPagar,
    saldo,
    inadimplentes,
    fluxoMensal,
    statusReceber,
  } = useMemo(
    () => computeRelatorioFinanceiro({ receber, pagar, filtros }),
    [receber, pagar, filtros]
  );

  const fmt = (v) => `R$ ${Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

  const auditarExportacao = async (nome, quantidade, sucesso = true) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? "Exportacao" : "Bloqueio",
        modulo: "Financeiro",
        entidade: "RelatorioFinanceiro",
        descricao: sucesso ? `Exportacao CSV do relatorio financeiro: ${nome}` : `Exportacao bloqueada no relatorio financeiro: ${nome}`,
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || "Usuario local",
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        dados_novos: { nome, quantidade, filtros, contextKey },
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar exportacao do relatorio financeiro:", error);
    }
  };

  const exportarRelatorio = async (dados, nomeArquivo) => {
    const linhas = Array.isArray(dados) ? dados : [];
    if (!contextoValido || !canExportRelatorio || isError || amostraTruncada) {
      await auditarExportacao(
        amostraTruncada ? `${nomeArquivo}: amostra parcial (>=500)` : nomeArquivo,
        linhas.length,
        false
      );
      return;
    }
    if (!window.confirm(`Exportar ${linhas.length} registro(s) do relatorio financeiro (${nomeArquivo})?`)) {
      await auditarExportacao(`${nomeArquivo}: cancelado pelo usuario`, linhas.length, false);
      return;
    }
    const dadosComContexto = linhas.map((linha) => ({
      ...linha,
      group_id: linha.group_id || groupId,
      grupo_id: linha.grupo_id || linha.group_id || groupId,
      empresa_id: linha.empresa_id || empresaId,
    }));
    exportarCSV(dadosComContexto, nomeArquivo);
    await auditarExportacao(nomeArquivo, dadosComContexto.length, true);
  };

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canViewRelatorio) {
    return (
      <div className="space-y-4 w-full" data-permission="Financeiro.Relatorios.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertCircle className="h-5 w-5" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione grupo ou empresa para visualizar o relatorio financeiro."
              : "Acesso negado: seu perfil não possui permissão para visualizar o relatorio financeiro."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 w-full" data-permission="Financeiro.Relatorios.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertCircle className="h-5 w-5" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar relatorio financeiro: {queryError?.message || "Erro desconhecido"}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => { refetchReceber(); refetchPagar(); }}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full h-full" data-permission="Financeiro.Relatorios.visualizar" data-context-required="group-or-company">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {FINANCEIRO_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais e a exportação CSV está bloqueada.
          </AlertDescription>
        </Alert>
      )}
      <FiltrosPeriodoEmpresa filtros={filtros} setFiltros={handleSetFiltros} />
      {['inadimplencia', 'fluxo_caixa', 'contas_receber', 'contas_pagar'].includes(filtros.kpi) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
          <span>
            {filtros.kpi === 'inadimplencia'
              ? 'Exibindo inadimplência do Dashboard: apenas títulos a receber vencidos (status Pendente vencido ou Atrasado), sem recorte de data de vencimento.'
              : 'Exibindo carteira pendente do Dashboard: títulos a receber e a pagar com status Pendente, sem recorte de data de vencimento.'}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs bg-white"
            onClick={() => setFiltros((prev) => ({ ...prev, kpi: null, status: null }))}
          >
            Filtrar por período
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total a Receber', value: fmt(totalReceber), icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Total a Pagar', value: fmt(totalPagar), icon: TrendingDown, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Saldo Projetado', value: fmt(saldo), icon: DollarSign, color: saldo >= 0 ? 'text-blue-600' : 'text-red-600', bg: saldo >= 0 ? 'bg-blue-50' : 'bg-red-50' },
          { label: 'Títulos Atrasados', value: inadimplentes, icon: AlertCircle, color: 'text-orange-600', bg: 'bg-orange-50' },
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
              <CardTitle className="text-base">Fluxo de Caixa Mensal (Receitas × Despesas)</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarRelatorio(fluxoMensal, 'fluxo_mensal')} disabled={!contextoValido || !canExportRelatorio || isError || amostraTruncada} title={amostraTruncada ? 'Exportação bloqueada: amostra limitada aos primeiros 500 registros.' : 'Exportar CSV'} data-action="RelatorioFinanceiro.exportarFluxo" data-permission="Financeiro.Relatorios.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart data={fluxoMensal}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => fmt(v)} />
                <Legend />
                <Bar dataKey="receitas" fill="#10b981" name="Receitas" />
                <Bar dataKey="despesas" fill="#ef4444" name="Despesas" />
                <Line type="monotone" dataKey="saldo" stroke="#3b82f6" strokeWidth={2} name="Saldo" dot={false} />
                <ReferenceLine y={0} stroke="#64748b" strokeDasharray="4 4" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Contas a Receber por Status</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarRelatorio(statusReceber, 'status_receber')} disabled={!contextoValido || !canExportRelatorio || isError || amostraTruncada} title={amostraTruncada ? 'Exportação bloqueada: amostra limitada aos primeiros 500 registros.' : 'Exportar CSV'} data-action="RelatorioFinanceiro.exportarStatusReceber" data-permission="Financeiro.Relatorios.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={statusReceber}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => fmt(v)} />
                <Bar dataKey="valor" fill="#10b981" name="Valor" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Evolução do Saldo Projetado</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={fluxoMensal}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => fmt(v)} />
                <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="saldo" stroke="#3b82f6" strokeWidth={2} name="Saldo" dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
