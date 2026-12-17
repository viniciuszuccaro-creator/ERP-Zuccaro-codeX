import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { AlertTriangle, TrendingDown, Download, Clock, DollarSign, Shield } from "lucide-react";
import ExportMenu from "@/components/ui/ExportMenu";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";

export const INADIMPLENCIA_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";
const OPEN_RECEIVABLE_STATUSES = new Set(["Pendente", "Atrasado", "Vencido"]);

export function toInadimplenciaCivilIso(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const text = String(rawValue).trim();
  const dateOnlyOrMidnight = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyOrMidnight) {
    const iso = dateOnlyOrMidnight[1];
    const [y, m, d] = iso.split("-").map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (
      probe.getUTCFullYear() === y &&
      probe.getUTCMonth() === m - 1 &&
      probe.getUTCDate() === d
    ) {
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

function diffCivilDays(laterIso, earlierIso) {
  if (!laterIso || !earlierIso) return 0;
  const [ly, lm, ld] = laterIso.split("-").map(Number);
  const [ey, em, ed] = earlierIso.split("-").map(Number);
  const ms = Date.UTC(ly, lm - 1, ld) - Date.UTC(ey, em - 1, ed);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function toCents(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

export function computeDashboardInadimplencia({
  contasReceber = [],
  clientes = [],
  empresaSelecionadaId = null,
  filtroRisco = "todos",
  referenceDate = new Date(),
} = {}) {
  const listaContas = Array.isArray(contasReceber) ? contasReceber : [];
  const listaClientes = Array.isArray(clientes) ? clientes : [];
  const refIso = referenceDate instanceof Date
    ? referenceDate.toISOString()
    : String(referenceDate || new Date().toISOString());
  const hojeCivil = toInadimplenciaCivilIso(refIso) || toInadimplenciaCivilIso(new Date().toISOString());

  const porCliente = {};

  listaContas
    .filter((c) => !empresaSelecionadaId || c?.empresa_id === empresaSelecionadaId)
    .forEach((conta) => {
      const key = conta?.cliente_id || conta?.cliente;
      if (!key) return;

      if (!porCliente[key]) {
        const cliente = listaClientes.find((cl) => cl?.id === conta.cliente_id || cl?.nome === conta.cliente);
        porCliente[key] = {
          cliente_id: conta.cliente_id,
          cliente_nome: conta.cliente || cliente?.nome || "Não informado",
          classificacao_abc: cliente?.classificacao_abc || "Novo",
          titulos_total: 0,
          titulos_vencidos: 0,
          titulos_a_vencer: 0,
          valor_total_cents: 0,
          valor_vencido_cents: 0,
          valor_a_vencer_cents: 0,
          valor_total: 0,
          valor_vencido: 0,
          valor_a_vencer: 0,
          dias_atraso_medio: 0,
          maior_atraso: 0,
          titulos: [],
          score_pagamento: Number(cliente?.score_pagamento ?? 100),
          limite_credito: Number(cliente?.condicao_comercial?.limite_credito || 0),
        };
      }

      const vencimentoCivil = toInadimplenciaCivilIso(conta.data_vencimento);
      const diasAtraso = vencimentoCivil ? diffCivilDays(hojeCivil, vencimentoCivil) : 0;
      const valorCents = toCents(conta.valor);
      const status = String(conta.status || "");

      porCliente[key].titulos_total += 1;
      porCliente[key].valor_total_cents += valorCents;
      porCliente[key].valor_total = porCliente[key].valor_total_cents / 100;

      if (OPEN_RECEIVABLE_STATUSES.has(status)) {
        const isVencido = diasAtraso > 0 || status === "Atrasado" || status === "Vencido";
        const diasEfetivos = Math.max(0, diasAtraso);

        porCliente[key].titulos.push({
          numero: conta.numero_documento,
          vencimento: conta.data_vencimento,
          valor: valorCents / 100,
          dias_atraso: diasEfetivos,
          status: isVencido ? "Vencido" : "A Vencer",
        });

        if (isVencido) {
          porCliente[key].titulos_vencidos += 1;
          porCliente[key].valor_vencido_cents += valorCents;
          porCliente[key].valor_vencido = porCliente[key].valor_vencido_cents / 100;

          if (diasEfetivos > porCliente[key].maior_atraso) {
            porCliente[key].maior_atraso = diasEfetivos;
          }
        } else {
          porCliente[key].titulos_a_vencer += 1;
          porCliente[key].valor_a_vencer_cents += valorCents;
          porCliente[key].valor_a_vencer = porCliente[key].valor_a_vencer_cents / 100;
        }
      }
    });

  const dados = Object.values(porCliente)
    .map((c) => {
      const titulosVencidos = c.titulos.filter((t) => t.status === "Vencido");
      c.dias_atraso_medio = titulosVencidos.length > 0
        ? titulosVencidos.reduce((sum, t) => sum + t.dias_atraso, 0) / titulosVencidos.length
        : 0;

      c.score_risco = Math.min(
        100,
        c.dias_atraso_medio * 2 +
          c.titulos_vencidos * 5 +
          c.maior_atraso +
          (c.valor_vencido / Math.max(1, c.limite_credito)) * 20
      );

      if (c.score_risco >= 70 || c.dias_atraso_medio > 60) c.nivel_risco = "Crítico";
      else if (c.score_risco >= 40 || c.dias_atraso_medio > 30) c.nivel_risco = "Alto";
      else if (c.score_risco >= 20 || c.dias_atraso_medio > 15) c.nivel_risco = "Médio";
      else if (c.titulos_vencidos > 0) c.nivel_risco = "Baixo";
      else c.nivel_risco = "OK";

      c.previsao_recebimento_dias = Math.ceil(c.dias_atraso_medio + 7);
      return c;
    })
    .filter((c) => c.titulos_vencidos > 0 || filtroRisco === "todos")
    .sort(
      (a, b) =>
        b.score_risco - a.score_risco ||
        String(a.cliente_nome || "").localeCompare(String(b.cliente_nome || ""), "pt-BR") ||
        String(a.cliente_id || "").localeCompare(String(b.cliente_id || ""))
    );

  const dadosFiltrados = filtroRisco === "todos"
    ? dados
    : dados.filter((c) => c.nivel_risco === filtroRisco);

  const totalVencidoCents = dados.reduce((sum, c) => sum + c.valor_vencido_cents, 0);
  const totalAVencerCents = dados.reduce((sum, c) => sum + c.valor_a_vencer_cents, 0);
  const totalTitulosVencidos = dados.reduce((sum, c) => sum + c.titulos_vencidos, 0);
  const clientesInadimplentes = dados.filter((c) => c.titulos_vencidos > 0);
  const diasAtrasoMedioGeral = clientesInadimplentes.length > 0
    ? clientesInadimplentes.reduce((sum, c) => sum + c.dias_atraso_medio, 0) / clientesInadimplentes.length
    : 0;

  const distribuicaoRisco = ["Crítico", "Alto", "Médio", "Baixo", "OK"].map((nivel) => {
    const clientesNivel = dados.filter((c) => c.nivel_risco === nivel);
    const nivelCents = clientesNivel.reduce((sum, c) => sum + c.valor_vencido_cents, 0);
    return {
      nivel,
      quantidade: clientesNivel.length,
      valor: nivelCents / 100,
    };
  });

  return {
    dados,
    dadosFiltrados,
    totalVencido: totalVencidoCents / 100,
    totalAVencer: totalAVencerCents / 100,
    totalTitulosVencidos,
    diasAtrasoMedioGeral,
    distribuicaoRisco,
  };
}

export default function DashboardInadimplencia({ empresaId }) {
  const [filtroRisco, setFiltroRisco] = useState("todos");
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = empresaId || empresaAtual?.id || null;
  const escopoId = empresaSelecionadaId || groupId || "sem-contexto";
  const contextoValido = escopoId !== "sem-contexto";
  const contextKey = `${user?.id || "anon"}:${escopoId}`;
  const canViewInadimplencia = hasPermission("Financeiro", "Inadimplencia", "visualizar") ||
    hasPermission("Financeiro", "Relatorios", "visualizar") ||
    hasPermission("Financeiro", null, "visualizar");

  const {
    data: contasReceber = [],
    isLoading: isLoadingContas,
    isError: isErrorContas,
    error: errorContas,
    refetch: refetchContas,
  } = useQuery({
    queryKey: ["contasReceber", "dashboard-inadimplencia", contextKey],
    queryFn: () => filterInContext("ContaReceber", {}, "-data_vencimento", 9999),
    enabled: contextoValido && canViewInadimplencia,
  });

  const {
    data: clientes = [],
    isLoading: isLoadingClientes,
    isError: isErrorClientes,
    error: errorClientes,
    refetch: refetchClientes,
  } = useQuery({
    queryKey: ["clientes", "dashboard-inadimplencia", contextKey],
    queryFn: () => filterInContext("Cliente", {}, "nome", 9999),
    enabled: contextoValido && canViewInadimplencia,
  });

  const isLoading = isLoadingContas || isLoadingClientes;
  const isError = isErrorContas || isErrorClientes;
  const errorMessage = errorContas?.message || errorClientes?.message || "Erro desconhecido";
  const amostraTruncada =
    (Array.isArray(contasReceber) && contasReceber.length >= INADIMPLENCIA_ENTITY_LIST_CAP) ||
    (Array.isArray(clientes) && clientes.length >= INADIMPLENCIA_ENTITY_LIST_CAP);

  const {
    dados,
    dadosFiltrados,
    totalVencido,
    totalAVencer,
    totalTitulosVencidos,
    diasAtrasoMedioGeral,
    distribuicaoRisco,
  } = React.useMemo(
    () =>
      computeDashboardInadimplencia({
        contasReceber,
        clientes,
        empresaSelecionadaId,
        filtroRisco,
      }),
    [contasReceber, clientes, empresaSelecionadaId, filtroRisco]
  );

  const COLORS = {
    "Crítico": "#ef4444",
    "Alto": "#f97316",
    "Médio": "#f59e0b",
    "Baixo": "#3b82f6",
    "OK": "#10b981",
  };

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full h-full" data-permission="Financeiro.Inadimplencia.visualizar" data-context-required="group-or-company">
      {!contextoValido && (
        <Alert className="border-amber-300 bg-amber-50">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>Selecione grupo ou empresa para visualizar inadimplência.</AlertDescription>
        </Alert>
      )}
      {contextoValido && !canViewInadimplencia && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <AlertDescription>Acesso negado: seu perfil não possui permissão para visualizar inadimplência.</AlertDescription>
        </Alert>
      )}
      {contextoValido && canViewInadimplencia && isError && (
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar inadimplência: {errorMessage}.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                refetchContas();
                refetchClientes();
              }}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && canViewInadimplencia && !isError && amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {INADIMPLENCIA_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && canViewInadimplencia && !isError && (
        <>
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Dashboard de Inadimplência</h2>
          <p className="text-sm text-slate-600">Score de risco e análise de inadimplência</p>
        </div>
        <div className="flex gap-3">
          <select
            value={filtroRisco}
            onChange={(e) => setFiltroRisco(e.target.value)}
            className="border rounded-lg px-3 py-2"
          >
            <option value="todos">Todos</option>
            <option value="Crítico">Crítico</option>
            <option value="Alto">Alto</option>
            <option value="Médio">Médio</option>
            <option value="Baixo">Baixo</option>
            <option value="OK">OK</option>
          </select>
          <ExportMenu
            data={dadosFiltrados.map((c) => ({
              Cliente: c.cliente_nome,
              "Total Devido": `R$ ${c.valor_vencido.toFixed(2)}`,
              "Dias Atraso Médio": c.dias_atraso_medio.toFixed(0),
              "Score de Risco": c.score_risco.toFixed(0),
              Classificacao: c.nivel_risco,
              group_id: groupId,
              grupo_id: groupId,
              empresa_id: empresaSelecionadaId,
            }))}
            fileName="dashboard_inadimplencia"
            title="Dashboard de Inadimplência"
            module="Financeiro"
            section="Inadimplencia"
            action="exportar"
          />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md bg-red-50 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-red-700">Valor Vencido</p>
                <p className="text-2xl font-bold text-red-900">
                  R$ {totalVencido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-red-600 mt-1">{totalTitulosVencidos} títulos</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">A Vencer</p>
              <p className="text-2xl font-bold text-blue-600">
                R$ {totalAVencer.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-slate-500 mt-1">próximos vencimentos</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md bg-orange-50 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-700">Dias Atraso Médio</p>
                <p className="text-2xl font-bold text-orange-900">
                  {diasAtrasoMedioGeral.toFixed(0)}
                </p>
                <p className="text-xs text-orange-600 mt-1">dias</p>
              </div>
              <Clock className="w-8 h-8 text-orange-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Clientes com Atraso</p>
              <p className="text-2xl font-bold text-slate-900">
                {dados.filter(c => c.titulos_vencidos > 0).length}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {((dados.filter(c => c.titulos_vencidos > 0).length / Math.max(1, dados.length)) * 100).toFixed(1)}% do total
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Distribuição por Nível de Risco */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Distribuição por Nível de Risco</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={distribuicaoRisco.filter(d => d.quantidade > 0)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.nivel}: ${entry.quantidade}`}
                  outerRadius={100}
                  dataKey="quantidade"
                >
                  {distribuicaoRisco.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.nivel]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="grid grid-cols-3 gap-2 mt-4">
              {distribuicaoRisco.filter(d => d.quantidade > 0).map((item, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-lg border" style={{ borderColor: COLORS[item.nivel] }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-600">{item.nivel}</p>
                      <p className="font-bold">{item.quantidade}</p>
                    </div>
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[item.nivel] }} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    R$ {item.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top 10 Maiores Devedores */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Top 10 Maiores Devedores</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dadosFiltrados.slice(0, 10)} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="cliente_nome" angle={-45} textAnchor="end" height={100} fontSize={10} />
                <YAxis />
                <Tooltip
                  formatter={(value) => `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                />
                <Legend />
                <Bar dataKey="valor_vencido" fill="#ef4444" name="Valor Vencido" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabela Detalhada */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-red-600" />
            Análise Detalhada de Inadimplência
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Cliente</TableHead>
                  <TableHead>ABC</TableHead>
                  <TableHead className="text-right">Títulos Vencidos</TableHead>
                  <TableHead className="text-right">Valor Vencido</TableHead>
                  <TableHead className="text-right">Dias Atraso Médio</TableHead>
                  <TableHead className="text-right">Maior Atraso</TableHead>
                  <TableHead className="text-right">Score Risco</TableHead>
                  <TableHead>Nível Risco</TableHead>
                  <TableHead className="text-right">Previsão Recebimento</TableHead>
                  <TableHead>Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dadosFiltrados.map((cliente, idx) => (
                  <TableRow key={idx} className={`hover:bg-slate-50 ${
                    cliente.nivel_risco === 'Crítico' ? 'bg-red-50' :
                    cliente.nivel_risco === 'Alto' ? 'bg-orange-50' : ''
                  }`}>
                    <TableCell className="font-medium">{cliente.cliente_nome}</TableCell>
                    <TableCell>
                      <Badge className={
                        cliente.classificacao_abc === 'A' ? 'bg-blue-100 text-blue-700' :
                        cliente.classificacao_abc === 'B' ? 'bg-green-100 text-green-700' :
                        'bg-yellow-100 text-yellow-700'
                      }>
                        {cliente.classificacao_abc}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold text-red-600">
                      {cliente.titulos_vencidos}
                    </TableCell>
                    <TableCell className="text-right font-bold text-red-600">
                      R$ {cliente.valor_vencido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right">
                      {cliente.dias_atraso_medio.toFixed(0)} dias
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {cliente.maior_atraso} dias
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-slate-200 rounded-full h-2">
                          <div
                            className="h-2 rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, cliente.score_risco)}%`,
                              backgroundColor: COLORS[cliente.nivel_risco]
                            }}
                          />
                        </div>
                        <span className="font-bold text-sm">{cliente.score_risco.toFixed(0)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        className="text-white"
                        style={{ backgroundColor: COLORS[cliente.nivel_risco] }}
                      >
                        {cliente.nivel_risco}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      ~{cliente.previsao_recebimento_dias} dias
                    </TableCell>
                    <TableCell>
                      {cliente.nivel_risco === 'Crítico' && (
                        <Badge className="bg-red-100 text-red-700">
                          Bloquear
                        </Badge>
                      )}
                      {cliente.nivel_risco === 'Alto' && (
                        <Badge className="bg-orange-100 text-orange-700">
                          Cobrar
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {dadosFiltrados.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <TrendingDown className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p>Nenhum cliente com inadimplência no filtro selecionado</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
        </>
      )}
    </div>
  );
}
