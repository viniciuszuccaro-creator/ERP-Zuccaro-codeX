import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BadgeOrigemPedido from "@/components/comercial/BadgeOrigemPedido";
import DashboardCanaisOrigem from "@/components/cadastros/DashboardCanaisOrigem";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FileText,
  Download,
  Eye,
  TrendingUp,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import { useWindow } from "@/components/lib/useWindow";
import PedidoFormCompleto from "@/components/comercial/PedidoFormCompleto";

export const PEDIDOS_ORIGEM_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function toPedidosOrigemCivilIso(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const text = String(rawValue).trim();
  const dateOnlyMatch = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyMatch && /^\d{4}-\d{2}-\d{2}$/.test(text)) {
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

function csvCell(value) {
  const str = String(value ?? "");
  if (/[;,"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function computeRelatorioPedidosPorOrigem(
  pedidos = [],
  { dataInicio = "", dataFim = "", origemFiltro = "todos", empresaSelecionadaId = null } = {}
) {
  const lista = Array.isArray(pedidos) ? pedidos : [];
  const hasDateFilter = Boolean(dataInicio || dataFim);

  const pedidosFiltrados = lista.filter((p) => {
    if (empresaSelecionadaId && p?.empresa_id !== empresaSelecionadaId) return false;
    if (hasDateFilter) {
      const civil = toPedidosOrigemCivilIso(p?.data_pedido || p?.created_at || p?.created_date);
      if (!civil) return false;
      if (dataInicio && civil < dataInicio) return false;
      if (dataFim && civil > dataFim) return false;
    }
    const origem = p?.origem_pedido || "Não Definido";
    if (origemFiltro !== "todos" && origem !== origemFiltro) return false;
    return true;
  });

  const pedidosPorOrigem = {};
  pedidosFiltrados.forEach((p) => {
    const origem = p?.origem_pedido || "Não Definido";
    if (!pedidosPorOrigem[origem]) {
      pedidosPorOrigem[origem] = {
        pedidos: [],
        total: 0,
        valorCentavos: 0,
        valorTotal: 0,
        aprovados: 0,
      };
    }
    pedidosPorOrigem[origem].pedidos.push(p);
    pedidosPorOrigem[origem].total += 1;
    pedidosPorOrigem[origem].valorCentavos += toCents(p?.valor_total);
    if (p?.status === "Aprovado" || p?.status === "Faturado" || p?.status === "Entregue") {
      pedidosPorOrigem[origem].aprovados += 1;
    }
  });

  Object.values(pedidosPorOrigem).forEach((entry) => {
    entry.valorTotal = entry.valorCentavos / 100;
  });

  const origens = Object.keys(pedidosPorOrigem).sort(
    (a, b) =>
      pedidosPorOrigem[b].total - pedidosPorOrigem[a].total ||
      String(a).localeCompare(String(b), "pt-BR")
  );

  return { pedidosFiltrados, pedidosPorOrigem, origens };
}

export function buildPedidosOrigemCsv({
  origens = [],
  pedidosPorOrigem = {},
  groupId = "",
  empresaSelecionadaId = "",
} = {}) {
  const rows = [
    ["Origem", "Total Pedidos", "Valor Total", "Aprovados", "Taxa Conversão", "group_id", "grupo_id", "empresa_id"],
    ...origens.map((origem) => {
      const dados = pedidosPorOrigem[origem] || { total: 0, valorTotal: 0, aprovados: 0 };
      const taxa = dados.total > 0 ? ((dados.aprovados / dados.total) * 100).toFixed(1) : "0.0";
      return [
        origem,
        dados.total,
        `R$ ${Number(dados.valorTotal || 0).toFixed(2)}`,
        dados.aprovados,
        `${taxa}%`,
        groupId || "",
        groupId || "",
        empresaSelecionadaId || "",
      ];
    }),
  ];
  return rows.map((row) => row.map(csvCell).join(";")).join("\n");
}

/**
 * V21.6 - Relatório de Pedidos por Origem
 * Filtro, análise e exportação de pedidos agrupados por canal
 */
export default function RelatorioPedidosPorOrigem({ empresaId, windowMode = false }) {
  const { openWindow } = useWindow();
  const [abaAtiva, setAbaAtiva] = useState("relatorio");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [origemFiltro, setOrigemFiltro] = useState("todos");
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = contexto === "grupo" ? null : (empresaId || empresaAtual?.id || null);
  const escopoId = empresaSelecionadaId || groupId || "sem-contexto";
  const contextoValido = Boolean(groupId || empresaSelecionadaId);
  const contextKey = `${user?.id || "anon"}:${contexto || "empresa"}:${escopoId}`;
  const canViewRelatorio = hasPermission("Comercial", "Relatorios", "visualizar") ||
    hasPermission("Comercial", "Pedidos", "visualizar") ||
    hasPermission("Comercial", null, "visualizar");
  const canExportRelatorio = hasPermission("Comercial", "Relatorios", "exportar") ||
    hasPermission("Comercial", "Pedidos", "exportar") ||
    hasPermission("Comercial", null, "exportar");

  const {
    data: pedidos = [],
    isLoading: loadingPedidos,
    isError: errorPedidos,
    error: pedidosError,
    refetch: refetchPedidos,
  } = useQuery({
    queryKey: ["pedidos-origem", contextKey],
    queryFn: async () => {
      const result = await filterInContext(
        "Pedido",
        empresaSelecionadaId ? { empresa_id: empresaSelecionadaId } : {},
        "-created_date",
        9999
      );
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    data: clientes = [],
    isLoading: loadingClientes,
    isError: errorClientes,
    error: clientesError,
    refetch: refetchClientes,
  } = useQuery({
    queryKey: ["clientes-pedidos-origem", contextKey],
    queryFn: async () => {
      const result = await filterInContext("Cliente", {}, "nome", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const isLoading = loadingPedidos || loadingClientes;
  const isError = errorPedidos || errorClientes;
  const queryError = pedidosError || clientesError;
  const amostraTruncada = pedidos.length >= PEDIDOS_ORIGEM_ENTITY_LIST_CAP;

  const { pedidosFiltrados, pedidosPorOrigem, origens } = useMemo(
    () => computeRelatorioPedidosPorOrigem(pedidos, {
      dataInicio,
      dataFim,
      origemFiltro,
      empresaSelecionadaId,
    }),
    [pedidos, dataInicio, dataFim, origemFiltro, empresaSelecionadaId]
  );

  const auditarExportacao = async (sucesso = true, motivo = null) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? "Exportacao" : "Bloqueio",
        modulo: "Comercial",
        entidade: "RelatorioPedidosPorOrigem",
        descricao: sucesso
          ? "Exportacao CSV do relatorio de pedidos por origem"
          : (motivo || "Bloqueio de exportacao do relatorio de pedidos por origem por contexto ou RBAC"),
        usuario_id: user?.id || null,
        usuario: user?.email || user?.full_name || "Usuario",
        empresa_id: empresaSelecionadaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        dados_novos: {
          dataInicio,
          dataFim,
          origemFiltro,
          quantidadeOrigens: origens.length,
          quantidadePedidos: pedidosFiltrados.length,
          contextKey,
        },
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar exportacao de pedidos por origem:", error);
    }
  };

  const handleExportar = async () => {
    if (!contextoValido || !canExportRelatorio || isError || amostraTruncada) {
      await auditarExportacao(
        false,
        amostraTruncada
          ? "Bloqueio de exportacao: amostra limitada aos primeiros 500 registros."
          : "Tentativa de exportar pedidos por origem sem contexto grupo/empresa ou permissao RBAC."
      );
      return;
    }

    const confirmado = window.confirm(`Exportar ${origens.length} origens e ${pedidosFiltrados.length} pedidos para CSV?`);
    if (!confirmado) {
      await auditarExportacao(false, "Exportacao CSV do relatorio de pedidos por origem cancelada pelo usuario.");
      return;
    }

    const csvContent = buildPedidosOrigemCsv({
      origens,
      pedidosPorOrigem,
      groupId,
      empresaSelecionadaId,
    });

    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const hojeCivil = toPedidosOrigemCivilIso(new Date().toISOString()) || new Date().toISOString().slice(0, 10);
    link.download = `pedidos_por_origem_${hojeCivil}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    await auditarExportacao(true);
  };

  const containerClass = windowMode
    ? "w-full h-full flex flex-col overflow-hidden"
    : "w-full h-full";

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canViewRelatorio) {
    return (
      <div
        className="space-y-4 w-full"
        data-permission="Comercial.Relatorios.visualizar"
        data-context-required="group-or-company"
      >
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione grupo ou empresa para visualizar pedidos por origem."
              : "Acesso negado: seu perfil não possui permissão para visualizar pedidos por origem."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="space-y-4 w-full"
        data-permission="Comercial.Relatorios.visualizar"
        data-context-required="group-or-company"
      >
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar pedidos por origem: {queryError?.message || "Erro desconhecido"}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => { refetchPedidos(); refetchClientes(); }}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div
      className={containerClass}
      data-permission="Comercial.Relatorios.visualizar"
      data-context-required="group-or-company"
    >
      {amostraTruncada && (
        <Alert className="mb-4 border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {PEDIDOS_ORIGEM_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais e a exportação CSV está bloqueada.
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className={windowMode ? "w-full h-full flex flex-col" : ""}>
        <div className={windowMode ? "p-6 pb-4 flex items-center justify-between gap-3" : "mb-4 flex items-center justify-between gap-3"}>
          <TabsList className="bg-slate-100">
            <TabsTrigger value="relatorio">
              <FileText className="w-4 h-4 mr-2" />
              Relatório Detalhado
            </TabsTrigger>
            <TabsTrigger value="dashboard">
              <BarChart3 className="w-4 h-4 mr-2" />
              Dashboard Analytics
            </TabsTrigger>
          </TabsList>

          <Button
            onClick={handleExportar}
            variant="outline"
            disabled={!contextoValido || !canExportRelatorio || isError || amostraTruncada}
            title={amostraTruncada ? "Exportação bloqueada: amostra limitada aos primeiros 500 registros." : "Exportar CSV"}
            data-action="RelatorioPedidosPorOrigem.exportarCSV"
            data-permission="Comercial.Relatorios.exportar"
            data-context-required="group-or-company"
            data-sensitive="true"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar CSV
          </Button>
        </div>

        {/* ABA: RELATÓRIO DETALHADO */}
        <TabsContent value="relatorio" className={windowMode ? "mt-0 flex-1 overflow-auto p-6 pt-0" : "mt-0"}>
          
          {/* Filtros */}
          <Card className="mb-4">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="data-inicio">Data Início</Label>
                  <Input
                    id="data-inicio"
                    type="date"
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="data-fim">Data Fim</Label>
                  <Input
                    id="data-fim"
                    type="date"
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="origem-filtro">Filtrar por Origem</Label>
                  <select
                    id="origem-filtro"
                    value={origemFiltro}
                    onChange={(e) => setOrigemFiltro(e.target.value)}
                    className="w-full h-10 rounded-md border border-slate-300 px-3"
                  >
                    <option value="todos">Todas as Origens</option>
                    {origens.map(origem => (
                      <option key={origem} value={origem}>{origem}</option>
                    ))}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Resumo por Origem */}
          <Card className="mb-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Resumo por Origem ({pedidosFiltrados.length} pedidos)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Origem</TableHead>
                    <TableHead className="text-right">Pedidos</TableHead>
                    <TableHead className="text-right">Valor Total</TableHead>
                    <TableHead className="text-right">Aprovados</TableHead>
                    <TableHead className="text-right">Taxa Conversão</TableHead>
                    <TableHead className="text-right">Ticket Médio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {origens.map(origem => {
                    const dados = pedidosPorOrigem[origem];
                    const taxa = dados.total > 0 ? ((dados.aprovados / dados.total) * 100) : 0;
                    const ticketMedio = dados.total > 0 ? (dados.valorTotal / dados.total) : 0;

                    return (
                      <TableRow key={origem}>
                        <TableCell>
                          <BadgeOrigemPedido origemPedido={origem} showLock={false} />
                        </TableCell>
                        <TableCell className="text-right font-semibold">{dados.total}</TableCell>
                        <TableCell className="text-right text-green-600 font-semibold">
                          R$ {dados.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-right">{dados.aprovados}</TableCell>
                        <TableCell className="text-right">
                          <Badge className={taxa >= 70 ? 'bg-green-100 text-green-700' : taxa >= 40 ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}>
                            {taxa.toFixed(1)}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-blue-600 font-semibold">
                          R$ {ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Lista de Pedidos */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-slate-600" />
                Pedidos Detalhados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Origem</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pedidosFiltrados.slice(0, 50).map(pedido => (
                      <TableRow key={pedido.id}>
                        <TableCell className="font-mono text-xs">
                          {pedido.numero_pedido}
                        </TableCell>
                        <TableCell>{pedido.cliente_nome}</TableCell>
                        <TableCell className="text-xs">
                          {new Date(pedido.data_pedido).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <BadgeOrigemPedido origemPedido={pedido.origem_pedido} />
                        </TableCell>
                        <TableCell>
                          <Badge className={
                            pedido.status === 'Aprovado' ? 'bg-green-100 text-green-700' :
                            pedido.status === 'Rascunho' ? 'bg-slate-100 text-slate-700' :
                            pedido.status === 'Aguardando Aprovação' ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-100 text-blue-700'
                          }>
                            {pedido.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-green-600">
                          R$ {(pedido.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openWindow({
                              title: `Pedido ${pedido.numero_pedido}`,
                              component: PedidoFormCompleto,
                              props: { pedido, clientes },
                              size: 'xlarge'
                            })}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

        </TabsContent>

        {/* ABA: DASHBOARD ANALYTICS */}
        <TabsContent value="dashboard" className={windowMode ? "mt-0 flex-1 overflow-auto" : "mt-0"}>
          <DashboardCanaisOrigem empresaId={empresaSelecionadaId} windowMode={windowMode} />
        </TabsContent>
      </Tabs>

    </div>
  );
}
