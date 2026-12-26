import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { MapPin, TrendingUp, DollarSign, Users, Package, Award, FileDown, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export const VENDAS_REGIAO_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';
const CORES_GRAFICO = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#6366F1'];

export function toVendasRegiaoCivilIso(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return null;
  const text = String(rawValue).trim();
  const dateOnlyMatch = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyMatch && /^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const iso = dateOnlyMatch[1];
    const [y, m, d] = iso.split('-').map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      return iso;
    }
    return null;
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed);
}

function addDaysCivilIso(civilIso, deltaDays) {
  const [y, m, d] = civilIso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
}

function toCents(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

function csvCell(value) {
  const str = String(value ?? '');
  if (/[;,"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function computeRelatorioVendasPorRegiao({
  regioes = [],
  pedidos = [],
  clientes = [],
  periodoDias = 30,
  vendedorSelecionado = 'todos',
  empresaSelecionadaId = null,
  referenceDate = new Date(),
} = {}) {
  const listaRegioes = Array.isArray(regioes) ? regioes : [];
  const listaPedidos = Array.isArray(pedidos) ? pedidos : [];
  const listaClientes = Array.isArray(clientes) ? clientes : [];

  const refIso = referenceDate instanceof Date
    ? referenceDate.toISOString()
    : String(referenceDate || new Date().toISOString());
  const hojeCivil = toVendasRegiaoCivilIso(refIso) || toVendasRegiaoCivilIso(new Date().toISOString());
  const dias = Math.max(1, Number(periodoDias) || 30);
  const dataLimiteIso = addDaysCivilIso(hojeCivil, -dias);

  const pedidosFiltrados = listaPedidos.filter((p) => {
    const statusNorm = String(p?.status || '').trim().toUpperCase();
    if (statusNorm === 'CANCELADO' || statusNorm === 'CANCELADA') return false;
    if (empresaSelecionadaId && p?.empresa_id !== empresaSelecionadaId) return false;
    if (vendedorSelecionado !== 'todos' && p?.vendedor_id !== vendedorSelecionado) return false;
    const civil = toVendasRegiaoCivilIso(p?.data_pedido || p?.created_at || p?.created_date);
    return Boolean(civil && civil >= dataLimiteIso && civil <= hojeCivil);
  });

  const dadosPorRegiao = listaRegioes
    .map((regiao) => {
      const clientesDaRegiao = listaClientes.filter((c) => c?.regiao_atendimento_id === regiao?.id);
      const clienteIds = new Set(clientesDaRegiao.map((c) => c?.id));
      const pedidosDaRegiao = pedidosFiltrados.filter((p) => clienteIds.has(p?.cliente_id));

      const valorCentavos = pedidosDaRegiao.reduce((sum, p) => sum + toCents(p?.valor_total), 0);
      const valorTotal = valorCentavos / 100;
      const quantidadePedidos = pedidosDaRegiao.length;
      const ticketMedio = quantidadePedidos > 0 ? valorTotal / quantidadePedidos : 0;
      const metaMensal = Number(regiao?.comercial?.meta_vendas_mensal) || 0;
      const percentualMeta = metaMensal > 0 ? (valorTotal / metaMensal) * 100 : 0;

      return {
        id: regiao?.id,
        nome: regiao?.nome_regiao || 'Sem Região',
        tipo: regiao?.tipo_regiao || '',
        cor: regiao?.cor_identificacao,
        totalClientes: clientesDaRegiao.length,
        quantidadePedidos,
        valorCentavos,
        valorTotal,
        ticketMedio,
        metaMensal,
        percentualMeta,
      };
    })
    .sort(
      (a, b) =>
        b.valorCentavos - a.valorCentavos ||
        String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR') ||
        String(a.id || '').localeCompare(String(b.id || ''), 'pt-BR')
    );

  const totalVendasCentavos = dadosPorRegiao.reduce((sum, r) => sum + r.valorCentavos, 0);
  const totaisGerais = {
    totalClientes: dadosPorRegiao.reduce((sum, r) => sum + r.totalClientes, 0),
    totalPedidos: dadosPorRegiao.reduce((sum, r) => sum + r.quantidadePedidos, 0),
    totalVendas: totalVendasCentavos / 100,
  };

  return { dadosPorRegiao, totaisGerais };
}

export function buildVendasRegiaoCsv({ dadosPorRegiao = [], groupId = '', empresaId = '' } = {}) {
  const headers = ['Região', 'Tipo', 'Total Clientes', 'Qtd Pedidos', 'Valor Total', 'Ticket Médio', 'Meta Mensal', '% Meta', 'group_id', 'grupo_id', 'empresa_id'];
  const rows = dadosPorRegiao.map((r) => [
    r.nome,
    r.tipo,
    r.totalClientes,
    r.quantidadePedidos,
    Number(r.valorTotal || 0).toFixed(2),
    Number(r.ticketMedio || 0).toFixed(2),
    Number(r.metaMensal || 0).toFixed(2),
    Number(r.percentualMeta || 0).toFixed(1),
    groupId || '',
    groupId || '',
    empresaId || '',
  ]);
  return [headers, ...rows].map((row) => row.map(csvCell).join(';')).join('\n');
}

export default function RelatorioVendasPorRegiao({ empresaId: empresaIdProp = null } = { empresaId: null }) {
  const [periodoSelecionado, setPeriodoSelecionado] = useState('30');
  const [vendedorSelecionado, setVendedorSelecionado] = useState('todos');
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === 'grupo' ? null : (empresaIdProp || empresaAtual?.id || null);
  const escopoId = empresaId || groupId || 'sem-contexto';
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || 'anon'}:${contexto || 'empresa'}:${escopoId}`;
  const canViewRelatorio = hasPermission('Comercial', 'Relatorios', 'visualizar') ||
    hasPermission('Comercial', 'Vendas', 'visualizar') ||
    hasPermission('Comercial', null, 'visualizar');
  const canExportRelatorio = hasPermission('Comercial', 'Relatorios', 'exportar') ||
    hasPermission('Comercial', 'Vendas', 'exportar') ||
    hasPermission('Comercial', null, 'exportar');

  const {
    data: regioes = [],
    isLoading: loadingRegioes,
    isError: errorRegioes,
    error: regioesError,
    refetch: refetchRegioes,
  } = useQuery({
    queryKey: ['regioes-atendimento', contextKey],
    queryFn: async () => {
      const result = await filterInContext('RegiaoAtendimento', {}, 'nome_regiao', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    data: pedidos = [],
    isLoading: loadingPedidos,
    isError: errorPedidos,
    error: pedidosError,
    refetch: refetchPedidos,
  } = useQuery({
    queryKey: ['pedidos-vendas-regiao', contextKey],
    queryFn: async () => {
      const result = await filterInContext('Pedido', {}, '-data_pedido', 9999);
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
    queryKey: ['clientes-vendas-regiao', contextKey],
    queryFn: async () => {
      const result = await filterInContext('Cliente', {}, 'nome', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    data: colaboradores = [],
    isLoading: loadingColab,
    isError: errorColab,
    error: colabError,
    refetch: refetchColab,
  } = useQuery({
    queryKey: ['colaboradores-comercial-vendas-regiao', contextKey],
    queryFn: async () => {
      const result = await filterInContext('Colaborador', { departamento: 'Comercial' }, 'nome_completo', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRelatorio,
  });

  const isLoading = loadingRegioes || loadingPedidos || loadingClientes || loadingColab;
  const isError = errorRegioes || errorPedidos || errorClientes || errorColab;
  const queryError = regioesError || pedidosError || clientesError || colabError;
  const amostraTruncada =
    regioes.length >= VENDAS_REGIAO_ENTITY_LIST_CAP ||
    pedidos.length >= VENDAS_REGIAO_ENTITY_LIST_CAP ||
    clientes.length >= VENDAS_REGIAO_ENTITY_LIST_CAP;

  const { dadosPorRegiao, totaisGerais } = useMemo(
    () => computeRelatorioVendasPorRegiao({
      regioes,
      pedidos,
      clientes,
      periodoDias: parseInt(periodoSelecionado, 10) || 30,
      vendedorSelecionado,
      empresaSelecionadaId: empresaId,
    }),
    [regioes, pedidos, clientes, periodoSelecionado, vendedorSelecionado, empresaId]
  );

  const dadosGraficoBarras = dadosPorRegiao.map((r) => ({
    nome: r.nome,
    Vendas: r.valorTotal,
    Meta: r.metaMensal,
    Pedidos: r.quantidadePedidos,
  }));

  const dadosGraficoPizza = dadosPorRegiao.map((r) => ({
    name: r.nome,
    value: r.valorTotal,
  }));

  const auditarExportacao = async (sucesso = true, motivo = null) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? 'Exportacao' : 'Bloqueio',
        modulo: 'Comercial',
        entidade: 'RelatorioVendasPorRegiao',
        descricao: sucesso
          ? 'Exportacao CSV do relatorio de vendas por regiao'
          : (motivo || 'Bloqueio de exportacao do relatorio de vendas por regiao por contexto ou RBAC'),
        usuario_id: user?.id || null,
        usuario: user?.email || user?.full_name || 'Usuario',
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        dados_novos: {
          periodoSelecionado,
          vendedorSelecionado,
          quantidadeRegioes: dadosPorRegiao.length,
          totalVendas: totaisGerais.totalVendas,
          contextKey,
        },
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('Falha ao auditar exportacao de vendas por regiao:', error);
    }
  };

  const exportarCSV = async () => {
    if (!contextoValido || !canExportRelatorio || isError || amostraTruncada) {
      await auditarExportacao(
        false,
        amostraTruncada
          ? 'Bloqueio de exportacao: amostra limitada aos primeiros 500 registros.'
          : 'Tentativa de exportar vendas por regiao sem contexto grupo/empresa ou permissao RBAC.'
      );
      return;
    }

    const confirmado = window.confirm(`Exportar ${dadosPorRegiao.length} regioes para CSV?`);
    if (!confirmado) {
      await auditarExportacao(false, 'Exportacao CSV do relatorio de vendas por regiao cancelada pelo usuario.');
      return;
    }

    const csv = buildVendasRegiaoCsv({ dadosPorRegiao, groupId, empresaId });
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const hojeCivil = toVendasRegiaoCivilIso(new Date().toISOString()) || new Date().toISOString().slice(0, 10);
    link.download = `vendas_por_regiao_${hojeCivil}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    await auditarExportacao(true);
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
      <div
        className="space-y-4 w-full"
        data-permission="Comercial.Relatorios.visualizar"
        data-context-required="group-or-company"
      >
        <Alert className={contextoValido ? 'border-red-300 bg-red-50 text-red-900' : 'border-amber-300 bg-amber-50 text-amber-900'}>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            {!contextoValido
              ? 'Selecione grupo ou empresa para visualizar vendas por regiao.'
              : 'Acesso negado: seu perfil não possui permissão para visualizar vendas por regiao.'}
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
            <span>Falha ao carregar vendas por região: {queryError?.message || 'Erro desconhecido'}.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => { refetchRegioes(); refetchPedidos(); refetchClientes(); refetchColab(); }}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div
      className="space-y-6 w-full h-full"
      data-permission="Comercial.Relatorios.visualizar"
      data-context-required="group-or-company"
    >
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {VENDAS_REGIAO_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais e a exportação CSV está bloqueada.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MapPin className="w-7 h-7 text-blue-600" />
            Relatório de Vendas por Região
          </h2>
          <p className="text-sm text-slate-600 mt-1">Análise de desempenho comercial segmentado por região de atendimento</p>
        </div>
        <Button
          onClick={exportarCSV}
          variant="outline"
          disabled={!contextoValido || !canExportRelatorio || isError || amostraTruncada}
          title={amostraTruncada ? 'Exportação bloqueada: amostra limitada aos primeiros 500 registros.' : 'Exportar CSV'}
          data-action="RelatorioVendasPorRegiao.exportarCSV"
          data-permission="Comercial.Relatorios.exportar"
          data-context-required="group-or-company"
          data-sensitive="true"
        >
          <FileDown className="w-4 h-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Período</Label>
              <Select value={periodoSelecionado} onValueChange={setPeriodoSelecionado}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Últimos 7 dias</SelectItem>
                  <SelectItem value="30">Últimos 30 dias</SelectItem>
                  <SelectItem value="60">Últimos 60 dias</SelectItem>
                  <SelectItem value="90">Últimos 90 dias</SelectItem>
                  <SelectItem value="180">Últimos 6 meses</SelectItem>
                  <SelectItem value="365">Último ano</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Vendedor</Label>
              <Select value={vendedorSelecionado} onValueChange={setVendedorSelecionado}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os vendedores</SelectItem>
                  {colaboradores.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome_completo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Clientes</p>
                <p className="text-2xl font-bold">{totaisGerais.totalClientes}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Pedidos</p>
                <p className="text-2xl font-bold">{totaisGerais.totalPedidos}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Vendas</p>
                <p className="text-2xl font-bold">
                  R$ {totaisGerais.totalVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Ticket Médio</p>
                <p className="text-2xl font-bold">
                  R$ {totaisGerais.totalPedidos > 0 
                    ? (totaisGerais.totalVendas / totaisGerais.totalPedidos).toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                    : '0,00'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Vendas por Região (R$)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dadosGraficoBarras}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nome" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip 
                  formatter={(value) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                />
                <Legend />
                <Bar dataKey="Vendas" fill="#3B82F6" />
                <Bar dataKey="Meta" fill="#94A3B8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distribuição de Vendas (%)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dadosGraficoPizza}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dadosGraficoPizza.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CORES_GRAFICO[index % CORES_GRAFICO.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tabela Detalhada */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhamento por Região</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {dadosPorRegiao.map((regiao, index) => (
              <div key={regiao.id} className="border rounded-lg p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-4 h-4 rounded" 
                      style={{ backgroundColor: regiao.cor || CORES_GRAFICO[index % CORES_GRAFICO.length] }}
                    />
                    <div>
                      <p className="font-bold text-lg">{regiao.nome}</p>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{regiao.tipo}</Badge>
                        <Badge className="bg-blue-100 text-blue-700 text-xs">
                          {regiao.totalClientes} clientes
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  {regiao.metaMensal > 0 && (
                    <div className="text-right">
                      <Badge className={
                        regiao.percentualMeta >= 100 ? 'bg-green-100 text-green-700' :
                        regiao.percentualMeta >= 70 ? 'bg-orange-100 text-orange-700' :
                        'bg-red-100 text-red-700'
                      }>
                        {regiao.percentualMeta.toFixed(1)}% da meta
                      </Badge>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Pedidos</p>
                    <p className="text-xl font-bold">{regiao.quantidadePedidos}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Valor Total</p>
                    <p className="text-xl font-bold text-green-600">
                      R$ {regiao.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Ticket Médio</p>
                    <p className="text-xl font-bold text-blue-600">
                      R$ {regiao.ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Meta Mensal</p>
                    <p className="text-xl font-bold text-slate-700">
                      {regiao.metaMensal > 0 
                        ? `R$ ${regiao.metaMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                        : 'Não definida'
                      }
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {dadosPorRegiao.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <MapPin className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhuma região cadastrada ou sem vendas no período</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Análise de Performance */}
      <Card className="border-2 border-purple-200">
        <CardHeader className="bg-gradient-to-r from-purple-50 to-blue-50">
          <CardTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-600" />
            Top 3 Regiões
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-3 gap-4">
            {dadosPorRegiao.slice(0, 3).map((regiao, index) => (
              <div key={regiao.id} className="text-center p-4 border rounded-lg bg-gradient-to-br from-white to-slate-50">
                <div className="text-4xl mb-2">
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                </div>
                <p className="font-bold text-lg mb-1">{regiao.nome}</p>
                <p className="text-2xl font-bold text-green-600">
                  R$ {regiao.valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  {regiao.quantidadePedidos} pedidos • {regiao.totalClientes} clientes
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
