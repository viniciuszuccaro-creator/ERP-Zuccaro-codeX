import React, { useState } from "react";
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
import { isDateInCalendarRange } from "@/components/lib/dashboardKpiPolicy";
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
  BarChart3
} from "lucide-react";
import { useWindow } from "@/components/lib/useWindow";
import PedidoFormCompleto from "@/components/comercial/PedidoFormCompleto";

export const ORIGEM_QUERY_LIMIT = 9999;
export const ORIGEM_ENTITY_LIST_CAP = 500;

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SQL_UTC_MIDNIGHT_RE = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;
const SAO_PAULO_PARTS_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const toSaoPauloIsoDate = (raw, fieldKind = 'date') => {
  if (!raw) return null;
  const text = String(raw).trim();
  const dateOnlyMatch = DATE_ONLY_RE.exec(text);
  if (dateOnlyMatch) return dateOnlyMatch[0];
  if (fieldKind !== 'timestamp') {
    const sqlMidnightMatch = SQL_UTC_MIDNIGHT_RE.exec(text);
    if (sqlMidnightMatch) return sqlMidnightMatch[1];
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  const parts = SAO_PAULO_PARTS_FMT.formatToParts(parsed);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
};

export function formatOrigemPedidoDateLocal(raw, fieldKind = 'date') {
  const iso = toSaoPauloIsoDate(raw, fieldKind);
  if (!iso) return '-';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

const isPedidoCancelado = (pedido) =>
  String(pedido?.status || '').trim().toLowerCase() === 'cancelado';

export function computePedidosPorOrigem({
  pedidos = [],
  clientes = [],
  dataInicio = '',
  dataFim = '',
  origemFiltro = 'todos',
} = {}) {
  const listaPedidos = Array.isArray(pedidos) ? pedidos : [];
  const listaClientes = Array.isArray(clientes) ? clientes : [];
  const amostraLimitadaPedidos = listaPedidos.length >= ORIGEM_ENTITY_LIST_CAP;
  const amostraLimitadaClientes = listaClientes.length >= ORIGEM_ENTITY_LIST_CAP;
  const amostraLimitada = amostraLimitadaPedidos || amostraLimitadaClientes;

  const pedidosFiltrados = listaPedidos.filter((p) => {
    if (!p || isPedidoCancelado(p)) return false;

    const rawDate = p.data_pedido || p.created_at || p.created_date;
    const fieldKind = p.data_pedido ? 'date' : 'timestamp';
    const civilIso = toSaoPauloIsoDate(rawDate, fieldKind);
    if ((dataInicio || dataFim) && !isDateInCalendarRange(civilIso, dataInicio, dataFim, { fieldKind: 'date' })) {
      return false;
    }

    const origem = p.origem_pedido || 'Não Definido';
    if (origemFiltro && origemFiltro !== 'todos' && origem !== origemFiltro) {
      return false;
    }

    return true;
  });

  const pedidosPorOrigem = pedidosFiltrados.reduce((acc, p) => {
    const origem = p.origem_pedido || 'Não Definido';
    if (!acc[origem]) {
      acc[origem] = {
        pedidos: [],
        total: 0,
        valorTotalCents: 0,
        valorTotal: 0,
        aprovados: 0,
      };
    }
    acc[origem].pedidos.push(p);
    acc[origem].total += 1;
    acc[origem].valorTotalCents += Math.round(Number(p.valor_total || 0) * 100);
    acc[origem].valorTotal = acc[origem].valorTotalCents / 100;
    if (p.status === 'Aprovado' || p.status === 'Faturado' || p.status === 'Entregue') {
      acc[origem].aprovados += 1;
    }
    return acc;
  }, {});

  const origens = Object.keys(pedidosPorOrigem);
  const todasOrigens = Array.from(
    new Set(
      listaPedidos
        .filter((p) => p && !isPedidoCancelado(p))
        .map((p) => p.origem_pedido || 'Não Definido')
    )
  );

  return {
    pedidosFiltrados,
    pedidosPorOrigem,
    origens,
    todasOrigens,
    amostraLimitada,
    amostraLimitadaPedidos,
    amostraLimitadaClientes,
  };
}

const isForbiddenError = (err) => {
  const status = err?.status || err?.response?.status || err?.data?.status;
  if (status === 403) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('403') || msg.includes('forbidden') || msg.includes('sem acesso') || msg.includes('permiss');
};

/**
 * V21.6 - Relatório de Pedidos por Origem
 * Filtro, análise e exportação de pedidos agrupados por canal
 */
export default function RelatorioPedidosPorOrigem({ empresaId, windowMode = false }) {
  const { openWindow } = useWindow();
  const [abaAtiva, setAbaAtiva] = useState('relatorio');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [origemFiltro, setOrigemFiltro] = useState('todos');
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = empresaId || empresaAtual?.id || null;
  const contextoValido = Boolean(empresaSelecionadaId || groupId);
  const contextKey = `${user?.id || 'anon'}:${groupId || 'sem-grupo'}:${empresaSelecionadaId || 'grupo'}`;
  const canViewRelatorio = hasPermission('Comercial', 'Relatorios', 'visualizar') ||
    hasPermission('Comercial', 'Pedidos', 'visualizar') ||
    hasPermission('Comercial', null, 'visualizar');
  const canExportRelatorio = hasPermission('Comercial', 'Relatorios', 'exportar') ||
    hasPermission('Comercial', 'Pedidos', 'exportar') ||
    hasPermission('Comercial', null, 'exportar');

  // Buscar pedidos
  const {
    data: pedidos = [],
    isLoading: isLoadingPedidos,
    isError: isErrorPedidos,
    error: errorPedidos,
  } = useQuery({
    queryKey: ['pedidos-origem', contextKey],
    queryFn: () => filterInContext('Pedido', empresaSelecionadaId ? { empresa_id: empresaSelecionadaId } : {}, '-created_date', ORIGEM_QUERY_LIMIT),
    enabled: contextoValido && canViewRelatorio,
  });

  // Buscar clientes para referência
  const {
    data: clientes = [],
    isLoading: isLoadingClientes,
    isError: isErrorClientes,
    error: errorClientes,
  } = useQuery({
    queryKey: ['clientes-pedidos-origem', contextKey],
    queryFn: () => filterInContext('Cliente', {}, 'nome', ORIGEM_QUERY_LIMIT),
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    pedidosFiltrados,
    pedidosPorOrigem,
    origens,
    todasOrigens,
    amostraLimitada,
  } = computePedidosPorOrigem({
    pedidos,
    clientes,
    dataInicio,
    dataFim,
    origemFiltro,
  });

  const origNegado = !canViewRelatorio ||
    (isErrorPedidos && isForbiddenError(errorPedidos)) ||
    (isErrorClientes && isForbiddenError(errorClientes));
  const origIndisponivel = !origNegado && (isErrorPedidos || isErrorClientes || amostraLimitada);
  const origCarregando = !origNegado && !origIndisponivel && (isLoadingPedidos || isLoadingClientes);

  const auditarExportacao = async (sucesso = true, motivo = null) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? 'Exportacao' : 'Bloqueio',
        modulo: 'Comercial',
        entidade: 'RelatorioPedidosPorOrigem',
        descricao: sucesso
          ? 'Exportacao CSV do relatorio de pedidos por origem'
          : (motivo || 'Bloqueio de exportacao do relatorio de pedidos por origem por contexto ou RBAC'),
        usuario_id: user?.id || null,
        usuario: user?.email || user?.full_name || 'Usuario',
        empresa_id: empresaSelecionadaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        dados_novos: {
          dataInicio,
          dataFim,
          origemFiltro,
          quantidadeOrigens: origens.length,
          quantidadePedidos: pedidosFiltrados.length,
          contextKey
        },
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn('Falha ao auditar exportacao de pedidos por origem:', error);
    }
  };

  const handleExportar = async () => {
    if (!contextoValido || !canExportRelatorio || origNegado || origIndisponivel || origCarregando) {
      await auditarExportacao(
        false,
        'Tentativa de exportar pedidos por origem sem contexto grupo/empresa, permissao RBAC ou dados completos.'
      );
      return;
    }

    const confirmado = window.confirm(`Exportar ${origens.length} origens e ${pedidosFiltrados.length} pedidos para CSV?`);
    if (!confirmado) {
      await auditarExportacao(false, 'Exportacao CSV do relatorio de pedidos por origem cancelada pelo usuario.');
      return;
    }

    const csvContent = [
      ['Origem', 'Total Pedidos', 'Valor Total', 'Aprovados', 'Taxa Conversão', 'group_id', 'grupo_id', 'empresa_id'],
      ...origens.map(origem => {
        const dados = pedidosPorOrigem[origem];
        const taxa = dados.total > 0 ? ((dados.aprovados / dados.total) * 100).toFixed(1) : 0;
        return [
          origem,
          dados.total,
          `R$ ${dados.valorTotal.toFixed(2)}`,
          dados.aprovados,
          `${taxa}%`,
          groupId || '',
          groupId || '',
          empresaSelecionadaId || ''
        ];
      })
    ].map(row => row.join(';')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `pedidos_por_origem_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    await auditarExportacao(true);
  };

  const containerClass = windowMode 
    ? "w-full h-full flex flex-col overflow-hidden" 
    : "w-full h-full";

  return (
    <div
      className={containerClass}
      data-permission="Comercial.Relatorios.visualizar"
      data-context-required="group-or-company"
    >
      {(!contextoValido || origNegado) && (
        <Alert className="mb-4 border-amber-300 bg-amber-50">
          <AlertDescription>
            {origNegado && contextoValido
              ? 'Sem acesso para visualizar pedidos por origem neste contexto.'
              : 'Selecione grupo ou empresa e confirme permissao para visualizar pedidos por origem.'}
          </AlertDescription>
        </Alert>
      )}

      {contextoValido && !origNegado && (isErrorPedidos || isErrorClientes) && (
        <Alert className="mb-4 border-red-300 bg-red-50">
          <AlertDescription>
            Indisponível: não foi possível carregar os dados completos de pedidos por origem.
          </AlertDescription>
        </Alert>
      )}

      {contextoValido && !origNegado && !isErrorPedidos && !isErrorClientes && amostraLimitada && (
        <Alert className="mb-4 border-amber-300 bg-amber-50">
          <AlertDescription>
            Amostra limitada ao teto de {ORIGEM_ENTITY_LIST_CAP} registros da API. Totais e exportação estão bloqueados para evitar divergência.
          </AlertDescription>
        </Alert>
      )}
      
      <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className={windowMode ? "w-full h-full flex flex-col" : ""}>
        <div className={windowMode ? "p-6 pb-4" : "mb-4"}>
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
            disabled={!contextoValido || !canExportRelatorio || origNegado || origIndisponivel || origCarregando}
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
                    {todasOrigens.map(origem => (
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
                Resumo por Origem (
                {origNegado
                  ? 'Sem acesso'
                  : origIndisponivel
                  ? 'Indisponível'
                  : origCarregando
                  ? 'Carregando...'
                  : `${pedidosFiltrados.length} pedidos`}
                )
              </CardTitle>
            </CardHeader>
            <CardContent>
              {origNegado ? (
                <p className="text-sm text-amber-700 py-4">Sem acesso aos dados deste relatório.</p>
              ) : origIndisponivel ? (
                <p className="text-sm text-red-700 py-4">Indisponível: aguarde normalização ou refine o filtro.</p>
              ) : origCarregando ? (
                <p className="text-sm text-slate-500 py-4">Carregando...</p>
              ) : (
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
              )}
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
              {origNegado ? (
                <p className="text-sm text-amber-700 py-4">Sem acesso aos pedidos.</p>
              ) : origIndisponivel ? (
                <p className="text-sm text-red-700 py-4">Indisponível.</p>
              ) : origCarregando ? (
                <p className="text-sm text-slate-500 py-4">Carregando...</p>
              ) : (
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
                          {formatOrigemPedidoDateLocal(
                            pedido.data_pedido || pedido.created_at || pedido.created_date,
                            pedido.data_pedido ? 'date' : 'timestamp'
                          )}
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
              )}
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
