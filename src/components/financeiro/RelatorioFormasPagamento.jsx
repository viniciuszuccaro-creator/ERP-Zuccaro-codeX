import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Download, DollarSign } from 'lucide-react';
import { format, subDays } from 'date-fns';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';

export const FORMAS_PAGAMENTO_ENTITY_LIST_CAP = 500;

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SQL_UTC_MIDNIGHT_RE = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;
const SAO_PAULO_ISO_PARTS_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toFormasPagamentoCivilIso(raw, fieldKind = 'date') {
  if (!raw) return '';
  const text = String(raw).trim();
  const dateOnly = DATE_ONLY_RE.exec(text);
  if (dateOnly) return dateOnly[0];
  if (fieldKind !== 'timestamp') {
    const sqlMatch = SQL_UTC_MIDNIGHT_RE.exec(text);
    if (sqlMatch) return sqlMatch[1];
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return '';
  const parts = SAO_PAULO_ISO_PARTS_FMT.formatToParts(parsed);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return year && month && day ? `${year}-${month}-${day}` : '';
}

const isCancelado = (item) =>
  String(item?.status || '').trim().toLowerCase() === 'cancelado';

const isForbiddenError = (err) => {
  const status = err?.status || err?.response?.status || err?.data?.status;
  if (status === 401 || status === 403) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('401') || msg.includes('403') || msg.includes('forbidden') || msg.includes('sem acesso') || msg.includes('permiss');
};

const toCents = (val) => Math.round(Number(val || 0) * 100);

export function computeRelatorioFormasPagamento({
  formasPagamento = [],
  pedidos = [],
  contasReceber = [],
  movimentosCaixa = [],
  periodo = 30,
  referenceDate = new Date(),
} = {}) {
  const formasList = Array.isArray(formasPagamento) ? formasPagamento : [];
  const pedidosRaw = Array.isArray(pedidos) ? pedidos : [];
  const contasRaw = Array.isArray(contasReceber) ? contasReceber : [];
  const movimentosRaw = Array.isArray(movimentosCaixa) ? movimentosCaixa : [];

  const amostraLimitada =
    formasList.length >= FORMAS_PAGAMENTO_ENTITY_LIST_CAP
    || pedidosRaw.length >= FORMAS_PAGAMENTO_ENTITY_LIST_CAP
    || contasRaw.length >= FORMAS_PAGAMENTO_ENTITY_LIST_CAP
    || movimentosRaw.length >= FORMAS_PAGAMENTO_ENTITY_LIST_CAP;

  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  const fimIso = toFormasPagamentoCivilIso(ref.toISOString(), 'timestamp') || format(ref, 'yyyy-MM-dd');
  const [fimY, fimM, fimD] = fimIso.split('-').map(Number);
  const hojeLocal = new Date(fimY, fimM - 1, fimD);
  const dias = Math.max(1, parseInt(String(periodo), 10) || 30);
  const inicioLocal = subDays(hojeLocal, dias - 1);
  const inicioIso = format(inicioLocal, 'yyyy-MM-dd');

  const pedidosPeriodo = pedidosRaw.filter((p) => {
    if (!p || isCancelado(p)) return false;
    const rawDate = p.data_pedido || p.created_at || p.created_date;
    const iso = toFormasPagamentoCivilIso(rawDate, p.data_pedido ? 'date' : 'timestamp');
    return Boolean(iso && iso >= inicioIso && iso <= fimIso);
  });

  const contasPeriodo = contasRaw.filter((c) => {
    if (!c || isCancelado(c)) return false;
    const rawDate = c.data_emissao || c.data_vencimento || c.created_at || c.created_date;
    const fieldKind = (c.data_emissao || c.data_vencimento) ? 'date' : 'timestamp';
    const iso = toFormasPagamentoCivilIso(rawDate, fieldKind);
    return Boolean(iso && iso >= inicioIso && iso <= fimIso);
  });

  const movimentosPeriodo = movimentosRaw.filter((m) => {
    if (!m || isCancelado(m)) return false;
    const rawDate = m.data_movimento || m.created_at || m.created_date;
    const iso = toFormasPagamentoCivilIso(rawDate, m.data_movimento ? 'date' : 'timestamp');
    return Boolean(iso && iso >= inicioIso && iso <= fimIso);
  });

  const dadosTemporal = [];
  for (let i = dias - 1; i >= 0; i--) {
    const dataDia = subDays(hojeLocal, i);
    const dataIso = format(dataDia, 'yyyy-MM-dd');
    const dataStr = format(dataDia, 'dd/MM');
    const registro = { data: dataStr, dataIso };

    formasList.forEach((forma) => {
      const pedidosDiaCents = pedidosPeriodo
        .filter((p) => {
          const iso = toFormasPagamentoCivilIso(
            p.data_pedido || p.created_at || p.created_date,
            p.data_pedido ? 'date' : 'timestamp'
          );
          return iso === dataIso && p.forma_pagamento === forma.descricao;
        })
        .reduce((sum, p) => sum + toCents(p.valor_total), 0);
      registro[forma.descricao] = pedidosDiaCents / 100;
    });

    dadosTemporal.push(registro);
  }

  const totalizadores = formasList
    .map((forma) => {
      const pedidosForma = pedidosPeriodo.filter((p) => p.forma_pagamento === forma.descricao);
      const contasForma = contasPeriodo.filter((c) => c.forma_recebimento === forma.descricao);
      const movimentosForma = movimentosPeriodo.filter((m) => m.forma_pagamento === forma.descricao);

      const valorPedidosCents = pedidosForma.reduce((sum, p) => sum + toCents(p.valor_total), 0);
      const valorContasCents = contasForma.reduce((sum, c) => sum + toCents(c.valor_recebido || c.valor), 0);
      const valorMovimentosCents = movimentosForma.reduce((sum, m) => sum + toCents(m.valor), 0);
      const valorTotalCents = valorPedidosCents + valorContasCents + valorMovimentosCents;
      const qtdTicket = pedidosForma.length + contasForma.length;

      return {
        forma,
        pedidos: pedidosForma.length,
        contas: contasForma.length,
        movimentos: movimentosForma.length,
        valor_total_cents: valorTotalCents,
        valor_total: valorTotalCents / 100,
        ticket_medio: qtdTicket > 0 ? ((valorPedidosCents + valorContasCents) / 100) / qtdTicket : 0,
      };
    })
    .sort((a, b) => b.valor_total_cents - a.valor_total_cents);

  const valorTotalGeralCents = totalizadores.reduce((sum, t) => sum + t.valor_total_cents, 0);
  const valorTotalGeral = valorTotalGeralCents / 100;

  return {
    dadosTemporal,
    totalizadores,
    valorTotalGeral,
    amostraLimitada,
  };
}

const escapeFormasCsvCell = (value) => {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export function buildFormasPagamentoCsv({
  totalizadores = [],
  valorTotalGeral = 0,
  groupId = '',
  empresaSelecionadaId = '',
} = {}) {
  const headers = ['Forma de Pagamento', 'Tipo', 'Pedidos', 'Contas', 'Movimentos', 'Valor Total', 'Ticket Médio', '% do Total', 'group_id', 'empresa_id'];
  const rows = (Array.isArray(totalizadores) ? totalizadores : []).map((t) => [
    t.forma?.descricao ?? '',
    t.forma?.tipo ?? '',
    t.pedidos ?? 0,
    t.contas ?? 0,
    t.movimentos ?? 0,
    Number(t.valor_total || 0).toFixed(2),
    Number(t.ticket_medio || 0).toFixed(2),
    (valorTotalGeral > 0 ? ((Number(t.valor_total || 0) / valorTotalGeral) * 100).toFixed(1) : '0.0') + '%',
    groupId || '',
    empresaSelecionadaId || '',
  ]);
  return [headers, ...rows]
    .map((row) => row.map(escapeFormasCsvCell).join(','))
    .join('\n');
}

/**
 * RELATÓRIO AVANÇADO DE FORMAS DE PAGAMENTO V21.8
 * Análise temporal, comparativo e exportação
 */
export default function RelatorioFormasPagamento({ empresaId }) {
  const [periodo, setPeriodo] = useState(30); // dias
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = empresaId || empresaAtual?.id || null;
  const contextoValido = Boolean(empresaSelecionadaId || groupId);
  const contextKey = `${user?.id || 'anon'}:${groupId || 'sem-grupo'}:${empresaSelecionadaId || 'grupo'}`;

  const canView =
    hasPermission('Financeiro', 'Relatorios', 'visualizar') ||
    hasPermission('Financeiro', 'FormasPagamento', 'visualizar') ||
    hasPermission('Financeiro', null, 'visualizar');
  const canExport =
    hasPermission('Financeiro', 'Relatorios', 'exportar') ||
    hasPermission('Financeiro', 'FormasPagamento', 'exportar') ||
    hasPermission('Financeiro', null, 'exportar');

  const {
    data: formasPagamento = [],
    isLoading: loadingFormas,
    isError: errorFormas,
    error: errorFormasObj,
  } = useQuery({
    queryKey: ['formas-pagamento', contextKey],
    queryFn: () => filterInContext('FormaPagamento', {}, 'descricao', 9999),
    enabled: contextoValido && canView,
  });

  const {
    data: pedidos = [],
    isLoading: loadingPedidos,
    isError: errorPedidos,
    error: errorPedidosObj,
  } = useQuery({
    queryKey: ['pedidos-relatorio-formas', contextKey],
    queryFn: () => filterInContext('Pedido', empresaSelecionadaId ? { empresa_id: empresaSelecionadaId } : {}, '-created_date', 9999),
    enabled: contextoValido && canView,
  });

  const {
    data: contasReceber = [],
    isLoading: loadingContas,
    isError: errorContas,
    error: errorContasObj,
  } = useQuery({
    queryKey: ['contas-receber-relatorio-formas', contextKey],
    queryFn: () => filterInContext('ContaReceber', empresaSelecionadaId ? { empresa_id: empresaSelecionadaId } : {}, '-created_date', 9999),
    enabled: contextoValido && canView,
  });

  const {
    data: movimentosCaixa = [],
    isLoading: loadingMovimentos,
    isError: errorMovimentos,
    error: errorMovimentosObj,
  } = useQuery({
    queryKey: ['movimentos-caixa-relatorio-formas', contextKey],
    queryFn: () => filterInContext('CaixaMovimento', empresaSelecionadaId ? { empresa_id: empresaSelecionadaId } : {}, '-data_movimento', 9999),
    enabled: contextoValido && canView,
  });

  const {
    dadosTemporal,
    totalizadores,
    valorTotalGeral,
    amostraLimitada,
  } = computeRelatorioFormasPagamento({
    formasPagamento,
    pedidos,
    contasReceber,
    movimentosCaixa,
    periodo,
  });

  const relNegado =
    !canView ||
    (errorFormas && isForbiddenError(errorFormasObj)) ||
    (errorPedidos && isForbiddenError(errorPedidosObj)) ||
    (errorContas && isForbiddenError(errorContasObj)) ||
    (errorMovimentos && isForbiddenError(errorMovimentosObj));
  const relErro = errorFormas || errorPedidos || errorContas || errorMovimentos;
  const relIndisponivel = !relNegado && (relErro || amostraLimitada || !contextoValido);
  const relCarregando = !relNegado && !relIndisponivel && (loadingFormas || loadingPedidos || loadingContas || loadingMovimentos);
  const exportDisabled = !contextoValido || !canExport || relNegado || relIndisponivel || relCarregando;

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#14b8a6'];

  const auditarExportacao = async (sucesso = true, motivo = null) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? 'Exportacao' : 'Bloqueio',
        modulo: 'Financeiro',
        entidade: 'RelatorioFormasPagamento',
        descricao: sucesso
          ? 'Exportacao CSV do relatorio de formas de pagamento'
          : (motivo || 'Bloqueio de exportacao do relatorio de formas de pagamento'),
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || 'Usuario local',
        empresa_id: empresaSelecionadaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        dados_novos: { periodo, quantidadeFormas: totalizadores.length, contextKey },
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('Falha ao auditar exportacao de formas de pagamento:', error);
    }
  };

  const exportarCSV = async () => {
    if (exportDisabled) {
      await auditarExportacao(false, 'Tentativa de exportar formas de pagamento sem contexto, permissao ou amostra completa.');
      return;
    }

    const csv = buildFormasPagamentoCsv({
      totalizadores,
      valorTotalGeral,
      groupId,
      empresaSelecionadaId,
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-formas-pagamento-${periodo}dias.csv`;
    a.click();
    await auditarExportacao(true);
  };

  return (
    <div className="space-y-6" data-permission="Financeiro.Relatorios.visualizar" data-context-required="group-or-company">
      {(!contextoValido || relNegado) && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="formas-sem-acesso">
          <AlertDescription>
            {relNegado && contextoValido
              ? 'Sem acesso para visualizar o relatório de formas de pagamento neste contexto.'
              : 'Selecione grupo ou empresa e confirme permissão para visualizar o relatório de formas de pagamento.'}
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && !relNegado && relErro && (
        <Alert className="border-red-300 bg-red-50" data-testid="formas-erro">
          <AlertDescription>
            Indisponível: não foi possível carregar os dados completos de formas de pagamento.
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && !relNegado && !relErro && amostraLimitada && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="formas-amostra-limitada">
          <AlertDescription>
            Amostra limitada ao teto de {FORMAS_PAGAMENTO_ENTITY_LIST_CAP} registros da API. Totais e exportação estão bloqueados para evitar divergência.
          </AlertDescription>
        </Alert>
      )}

      {/* CONTROLES */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button 
            variant={periodo === 7 ? 'default' : 'outline'}
            onClick={() => setPeriodo(7)}
            size="sm"
          >
            7 dias
          </Button>
          <Button 
            variant={periodo === 30 ? 'default' : 'outline'}
            onClick={() => setPeriodo(30)}
            size="sm"
          >
            30 dias
          </Button>
          <Button 
            variant={periodo === 90 ? 'default' : 'outline'}
            onClick={() => setPeriodo(90)}
            size="sm"
          >
            90 dias
          </Button>
        </div>
        <Button
          onClick={exportarCSV}
          disabled={exportDisabled}
          data-testid="formas-export-btn"
          data-action="RelatorioFormasPagamento.exportarCSV"
          data-permission="Financeiro.Relatorios.exportar"
          data-context-required="group-or-company"
          data-sensitive="true"
          className="bg-green-600 hover:bg-green-700"
        >
          <Download className="w-4 h-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {/* GRÁFICO TEMPORAL */}
      <Card>
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Evolução nos últimos {periodo} dias
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={dadosTemporal}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="data" />
              <YAxis />
              <Tooltip formatter={(value) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
              <Legend />
              {formasPagamento.slice(0, 5).map((forma, index) => (
                <Line 
                  key={forma.id}
                  type="monotone" 
                  dataKey={forma.descricao} 
                  stroke={COLORS[index]}
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* DISTRIBUIÇÃO PERCENTUAL */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-600" />
              Distribuição por Valor
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={totalizadores.filter(t => t.valor_total > 0)}
                  dataKey="valor_total"
                  nameKey="forma.descricao"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label={(entry) => `${((entry.valor_total / valorTotalGeral) * 100).toFixed(0)}%`}
                >
                  {totalizadores.filter(t => t.valor_total > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-600" />
              Volume de Transações
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={totalizadores.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="forma.descricao" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="pedidos" fill="#3b82f6" name="Pedidos" stackId="a" />
                <Bar dataKey="contas" fill="#10b981" name="Contas" stackId="a" />
                <Bar dataKey="movimentos" fill="#f59e0b" name="Movimentos" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* TABELA DETALHADA */}
      <Card>
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle>Detalhamento por Forma</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {relNegado ? (
            <p className="p-4 text-sm text-amber-700" data-testid="formas-tabela-estado">Sem acesso</p>
          ) : relIndisponivel ? (
            <p className="p-4 text-sm text-red-700" data-testid="formas-tabela-estado">Indisponível</p>
          ) : relCarregando ? (
            <p className="p-4 text-sm text-slate-500" data-testid="formas-tabela-estado">Carregando...</p>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="text-left p-3 text-xs font-semibold">Forma</th>
                  <th className="text-center p-3 text-xs font-semibold">Pedidos</th>
                  <th className="text-center p-3 text-xs font-semibold">Contas</th>
                  <th className="text-center p-3 text-xs font-semibold">Movimentos</th>
                  <th className="text-right p-3 text-xs font-semibold">Valor Total</th>
                  <th className="text-right p-3 text-xs font-semibold">Ticket Médio</th>
                  <th className="text-right p-3 text-xs font-semibold">% do Total</th>
                </tr>
              </thead>
              <tbody>
                {totalizadores.map((item, index) => (
                  <tr key={item.forma.id} className="border-b hover:bg-slate-50">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{item.forma.icone}</span>
                        <span className="font-semibold text-sm">{item.forma.descricao}</span>
                      </div>
                    </td>
                    <td className="text-center p-3 text-sm">{item.pedidos}</td>
                    <td className="text-center p-3 text-sm">{item.contas}</td>
                    <td className="text-center p-3 text-sm">{item.movimentos}</td>
                    <td className="text-right p-3 font-bold text-sm">
                      R$ {item.valor_total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right p-3 text-sm">
                      R$ {item.ticket_medio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right p-3">
                      <Badge className={index < 3 ? 'bg-green-600' : 'bg-slate-600'}>
                        {valorTotalGeral > 0 ? ((item.valor_total / valorTotalGeral) * 100).toFixed(1) : '0.0'}%
                      </Badge>
                    </td>
                  </tr>
                ))}
                <tr className="bg-blue-50 font-bold border-t-2">
                  <td className="p-3">TOTAL GERAL</td>
                  <td className="text-center p-3">{totalizadores.reduce((s, t) => s + t.pedidos, 0)}</td>
                  <td className="text-center p-3">{totalizadores.reduce((s, t) => s + t.contas, 0)}</td>
                  <td className="text-center p-3">{totalizadores.reduce((s, t) => s + t.movimentos, 0)}</td>
                  <td className="text-right p-3 text-blue-900" data-testid="formas-total-geral">
                    R$ {valorTotalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="text-right p-3">-</td>
                  <td className="text-right p-3">100%</td>
                </tr>
              </tbody>
            </table>
          </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}