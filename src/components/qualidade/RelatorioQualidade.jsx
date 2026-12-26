import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, CheckCircle, XCircle, AlertTriangle, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";

export const QUALIDADE_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function toQualidadeCivilIso(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const text = String(rawValue).trim();
  const dateOnlyOrMidnight = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyOrMidnight && /^\d{4}-\d{2}-\d{2}$/.test(text)) {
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

function csvCell(value) {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function normalizeResultadoQualidade(inspecao) {
  const raw = String(inspecao?.resultado ?? inspecao?.status_qualidade ?? "").trim();
  if (raw === "Aprovado" || raw === "Aprovada") return "Aprovado";
  if (raw === "Reprovado" || raw === "Reprovada") return "Reprovado";
  if (raw === "Revisar" || raw === "Aprovado com Ressalvas" || raw === "Em Revisão") return "Revisar";
  return raw;
}

function resolveResponsavelQualidade(inspecao) {
  return String(
    inspecao?.responsavel_nome || inspecao?.aprovado_por || inspecao?.inspetor_nome || ""
  ).trim() || "Não informado";
}

export function computeRelatorioQualidade(inspecoes = [], { periodoInicio = "", periodoFim = "" } = {}) {
  const lista = Array.isArray(inspecoes) ? inspecoes : [];
  const filtradas = lista.filter((i) => {
    const civil = toQualidadeCivilIso(i?.data_inspecao || i?.created_at || i?.created_date);
    if (!civil) return false;
    if (periodoInicio && civil < periodoInicio) return false;
    if (periodoFim && civil > periodoFim) return false;
    return true;
  });

  const totalInspecoes = filtradas.length;
  const aprovadas = filtradas.filter((i) => normalizeResultadoQualidade(i) === "Aprovado").length;
  const reprovadas = filtradas.filter((i) => normalizeResultadoQualidade(i) === "Reprovado").length;
  const revisar = filtradas.filter((i) => normalizeResultadoQualidade(i) === "Revisar").length;
  const taxaAprovacao = totalInspecoes > 0 ? ((aprovadas / totalInspecoes) * 100).toFixed(1) : "0.0";

  const tempoMedio = totalInspecoes > 0
    ? filtradas.reduce((sum, i) => sum + (Number(i.tempo_inspecao_min) || 0), 0) / totalInspecoes
    : 0;

  const dadosResultado = [
    { nome: "Aprovado", valor: aprovadas, cor: "#10b981" },
    { nome: "Reprovado", valor: reprovadas, cor: "#ef4444" },
    { nome: "Revisar", valor: revisar, cor: "#f59e0b" },
  ].filter((d) => d.valor > 0);

  const porMotivo = {};
  filtradas
    .filter((i) => normalizeResultadoQualidade(i) === "Reprovado")
    .forEach((i) => {
      const motivo = String(i.motivo_reprovacao || i.observacoes || "Não informado").substring(0, 50);
      porMotivo[motivo] = (porMotivo[motivo] || 0) + 1;
    });

  const dadosMotivos = Object.entries(porMotivo)
    .map(([motivo, qtd]) => ({ motivo, quantidade: qtd }))
    .sort((a, b) => b.quantidade - a.quantidade || a.motivo.localeCompare(b.motivo, "pt-BR"))
    .slice(0, 10);

  const porResponsavel = {};
  filtradas.forEach((i) => {
    const resp = resolveResponsavelQualidade(i);
    const resNorm = normalizeResultadoQualidade(i);
    if (!porResponsavel[resp]) {
      porResponsavel[resp] = { total: 0, aprovadas: 0, reprovadas: 0 };
    }
    porResponsavel[resp].total += 1;
    if (resNorm === "Aprovado") porResponsavel[resp].aprovadas += 1;
    if (resNorm === "Reprovado") porResponsavel[resp].reprovadas += 1;
  });

  const dadosResponsaveis = Object.entries(porResponsavel)
    .map(([resp, dados]) => ({
      responsavel: resp,
      ...dados,
      taxa_aprovacao: dados.total > 0 ? ((dados.aprovadas / dados.total) * 100).toFixed(1) : "0.0",
    }))
    .sort((a, b) => b.total - a.total || a.responsavel.localeCompare(b.responsavel, "pt-BR"));

  return {
    inspecoesFiltradas: filtradas,
    totalInspecoes,
    aprovadas,
    reprovadas,
    revisar,
    taxaAprovacao,
    tempoMedio,
    dadosResultado,
    dadosMotivos,
    dadosResponsaveis,
  };
}

export function buildQualidadeCsv({
  periodoInicio,
  periodoFim,
  totalInspecoes,
  aprovadas,
  reprovadas,
  taxaAprovacao,
  tempoMedio,
  dadosResponsaveis,
}) {
  const rows = [
    ["Relatório de Qualidade"],
    ["Período", `${periodoInicio} a ${periodoFim}`],
    [""],
    ["KPIs"],
    ["Total Inspeções", totalInspecoes],
    ["Aprovadas", aprovadas],
    ["Reprovadas", reprovadas],
    ["Taxa Aprovação", `${taxaAprovacao}%`],
    ["Tempo Médio (min)", Number(tempoMedio || 0).toFixed(1)],
    [""],
    ["Por Responsável"],
    ["Inspetor", "Total", "Aprovadas", "Reprovadas", "Taxa"],
    ...(dadosResponsaveis || []).map((r) => [
      r.responsavel,
      r.total,
      r.aprovadas,
      r.reprovadas,
      `${r.taxa_aprovacao}%`,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

/**
 * Relatório de Qualidade
 */
export default function RelatorioQualidade({ empresaId }) {
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const [periodoInicio, setPeriodoInicio] = useState(() => {
    const hojeCivil = toQualidadeCivilIso(new Date().toISOString()) || new Date().toISOString().slice(0, 10);
    return addDaysCivilIso(hojeCivil, -30);
  });
  const [periodoFim, setPeriodoFim] = useState(
    () => toQualidadeCivilIso(new Date().toISOString()) || new Date().toISOString().slice(0, 10)
  );

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = contexto === "grupo" ? null : (empresaId || empresaAtual?.id || null);
  const escopoId = empresaSelecionadaId || groupId || "sem-contexto";
  const contextoValido = Boolean(groupId || empresaSelecionadaId);
  const contextKey = `${user?.id || "anon"}:${contexto || "empresa"}:${escopoId}`;
  const canViewQualidade = hasPermission("Producao", "Qualidade", "visualizar") ||
    hasPermission("Produção", "Qualidade", "visualizar") ||
    hasPermission("Qualidade", null, "visualizar") ||
    hasPermission("Producao", null, "visualizar");

  const {
    data: inspecoesRaw = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["inspecoes", contextKey, periodoInicio, periodoFim],
    queryFn: async () => {
      const result = await filterInContext("InspecaoQualidade", {}, "-created_date", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewQualidade,
  });

  const amostraTruncada = inspecoesRaw.length >= QUALIDADE_ENTITY_LIST_CAP;

  const {
    totalInspecoes,
    aprovadas,
    reprovadas,
    taxaAprovacao,
    tempoMedio,
    dadosResultado,
    dadosMotivos,
    dadosResponsaveis,
  } = useMemo(
    () => computeRelatorioQualidade(inspecoesRaw, { periodoInicio, periodoFim }),
    [inspecoesRaw, periodoInicio, periodoFim]
  );

  const exportarExcel = () => {
    if (!contextoValido || !canViewQualidade || isError || amostraTruncada) return;
    const csv = buildQualidadeCsv({
      periodoInicio,
      periodoFim,
      totalInspecoes,
      aprovadas,
      reprovadas,
      taxaAprovacao,
      tempoMedio,
      dadosResponsaveis,
    });

    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Relatorio_Qualidade_${periodoInicio}_${periodoFim}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canViewQualidade) {
    return (
      <div className="space-y-4 w-full" data-permission="Qualidade.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione grupo ou empresa para visualizar o relatório de qualidade."
              : "Acesso negado: seu perfil não possui permissão para visualizar o relatório de qualidade."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 w-full" data-permission="Qualidade.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar relatório de qualidade: {error?.message || "Erro desconhecido"}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-permission="Qualidade.visualizar" data-context-required="group-or-company">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {QUALIDADE_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais e a exportação CSV está bloqueada até haver consulta completa.
          </AlertDescription>
        </Alert>
      )}
      {/* Filtros */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex gap-4 items-end">
            <div>
              <Label className="text-xs">Período Inicial</Label>
              <Input
                type="date"
                value={periodoInicio}
                onChange={(e) => setPeriodoInicio(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs">Período Final</Label>
              <Input
                type="date"
                value={periodoFim}
                onChange={(e) => setPeriodoFim(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              onClick={exportarExcel}
              disabled={!contextoValido || !canViewQualidade || isError || amostraTruncada}
              title={amostraTruncada ? "Exportação bloqueada: amostra limitada aos primeiros 500 registros." : "Exportar CSV"}
            >
              <Download className="w-4 h-4 mr-2" />
              Excel
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <p className="text-xs text-slate-600">Total</p>
            <p className="text-2xl font-bold">{totalInspecoes}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-green-50">
          <CardContent className="p-4">
            <div className="flex justify-between">
              <div>
                <p className="text-xs text-green-700">Aprovadas</p>
                <p className="text-2xl font-bold text-green-900">{aprovadas}</p>
                <p className="text-xs text-green-600 mt-1">{taxaAprovacao}%</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-red-50">
          <CardContent className="p-4">
            <div className="flex justify-between">
              <div>
                <p className="text-xs text-red-700">Reprovadas</p>
                <p className="text-2xl font-bold text-red-900">{reprovadas}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-md bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-blue-700">Tempo Médio</p>
            <p className="text-2xl font-bold text-blue-900">{tempoMedio.toFixed(0)} min</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pizza Resultados */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="text-base">Distribuição de Resultados</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosResultado}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ nome, valor }) => `${nome}: ${valor}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="valor"
                >
                  {dadosResultado.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.cor} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Motivos Reprovação */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="text-base">Principais Motivos de Reprovação</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dadosMotivos}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="motivo" tick={{ fontSize: 9 }} angle={-45} textAnchor="end" height={120} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="quantidade" fill="#ef4444" name="Ocorrências" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabela Inspetores */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="text-base">Performance dos Inspetores</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Inspetor</TableHead>
                <TableHead className="text-center">Total</TableHead>
                <TableHead className="text-center">Aprovadas</TableHead>
                <TableHead className="text-center">Reprovadas</TableHead>
                <TableHead className="text-center">Taxa Aprovação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dadosResponsaveis.map((r, idx) => (
                <TableRow key={idx}>
                  <TableCell className="font-medium">{r.responsavel}</TableCell>
                  <TableCell className="text-center">{r.total}</TableCell>
                  <TableCell className="text-center text-green-600">{r.aprovadas}</TableCell>
                  <TableCell className="text-center text-red-600">{r.reprovadas}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={
                      parseFloat(r.taxa_aprovacao) >= 95 ? 'bg-green-100 text-green-700' :
                      parseFloat(r.taxa_aprovacao) >= 85 ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }>
                      {r.taxa_aprovacao}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {dadosResponsaveis.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <TrendingUp className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhuma inspeção no período</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}