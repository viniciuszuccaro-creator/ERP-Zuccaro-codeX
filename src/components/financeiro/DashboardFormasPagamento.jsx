import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { TrendingUp, DollarSign, Zap } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import HeaderFormasCompacto from './formas-pagamento/HeaderFormasCompacto';
import KPIsFormas from './formas-pagamento/KPIsFormas';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';

export const DASHBOARD_FORMAS_ENTITY_LIST_CAP = 500;

const isCancelado = (item) =>
  String(item?.status || '').trim().toLowerCase() === 'cancelado';

const isForbiddenError = (err) => {
  const status = err?.status || err?.response?.status || err?.data?.status;
  if (status === 401 || status === 403) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('401') || msg.includes('403') || msg.includes('forbidden') || msg.includes('sem acesso') || msg.includes('permiss');
};

const toCents = (val) => Math.round(Number(val || 0) * 100);

export function computeDashboardFormasPagamento({
  formasPagamento = [],
  pedidos = [],
  contasReceber = [],
  movimentosCaixa = [],
} = {}) {
  const formasList = Array.isArray(formasPagamento) ? formasPagamento : [];
  const pedidosRaw = Array.isArray(pedidos) ? pedidos : [];
  const contasRaw = Array.isArray(contasReceber) ? contasReceber : [];
  const movimentosRaw = Array.isArray(movimentosCaixa) ? movimentosCaixa : [];

  const amostraLimitada =
    formasList.length >= DASHBOARD_FORMAS_ENTITY_LIST_CAP
    || pedidosRaw.length >= DASHBOARD_FORMAS_ENTITY_LIST_CAP
    || contasRaw.length >= DASHBOARD_FORMAS_ENTITY_LIST_CAP
    || movimentosRaw.length >= DASHBOARD_FORMAS_ENTITY_LIST_CAP;

  const pedidosValidos = pedidosRaw.filter((p) => p && !isCancelado(p));
  const contasValidas = contasRaw.filter((c) => c && !isCancelado(c));
  const movimentosValidos = movimentosRaw.filter((m) => m && !isCancelado(m));

  const usoPorForma = {};
  formasList.forEach((f) => {
    const pedidosForma = pedidosValidos.filter((p) => p.forma_pagamento === f.descricao);
    const contasForma = contasValidas.filter((c) => c.forma_recebimento === f.descricao);
    const caixaForma = movimentosValidos.filter((m) => m.forma_pagamento === f.descricao);

    const valorPedidosCents = pedidosForma.reduce((sum, p) => sum + toCents(p.valor_total), 0);
    const valorContasCents = contasForma.reduce((sum, c) => sum + toCents(c.valor_recebido || c.valor), 0);
    const valorTotalCents = valorPedidosCents + valorContasCents;
    const qtdPedidosContas = pedidosForma.length + contasForma.length;

    usoPorForma[f.descricao] = {
      forma: f,
      total_usos: pedidosForma.length + contasForma.length + caixaForma.length,
      pedidos: pedidosForma.length,
      contas: contasForma.length,
      caixa: caixaForma.length,
      valor_total_cents: valorTotalCents,
      valor_total: valorTotalCents / 100,
      ticket_medio: qtdPedidosContas > 0 ? (valorTotalCents / 100) / qtdPedidosContas : 0,
    };
  });

  const dadosAnalytics = Object.values(usoPorForma).sort(
    (a, b) => (b.valor_total_cents - a.valor_total_cents) || String(a.forma?.descricao || '').localeCompare(String(b.forma?.descricao || ''), 'pt-BR')
  );

  return {
    dadosAnalytics,
    totalAtivas: formasList.filter((f) => f.ativa).length,
    totalPDV: formasList.filter((f) => f.disponivel_pdv).length,
    totalEcommerce: formasList.filter((f) => f.disponivel_ecommerce).length,
    totalIntegradas: formasList.filter((f) => f.gerar_cobranca_online).length,
    amostraLimitada,
  };
}

export default function DashboardFormasPagamento({ windowMode = false }) {
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(empresaId || groupId);
  const contextKey = `${user?.id || 'anon'}:${groupId || 'sem-grupo'}:${empresaId || 'grupo'}`;
  const canViewDashboard = hasPermission('Financeiro', 'Formas de Pagamento', 'visualizar') ||
    hasPermission('Financeiro', 'Relatorios', 'visualizar') ||
    hasPermission('Financeiro', null, 'visualizar');

  const {
    data: formasPagamento = [],
    isLoading: loadingFormas,
    isError: errorFormas,
    error: errorFormasObj,
  } = useQuery({
    queryKey: ['formas-pagamento-dashboard', contextKey],
    queryFn: () => filterInContext('FormaPagamento', {}, 'descricao', 9999),
    enabled: contextoValido && canViewDashboard,
  });

  const {
    data: pedidos = [],
    isLoading: loadingPedidos,
    isError: errorPedidos,
    error: errorPedidosObj,
  } = useQuery({
    queryKey: ['pedidos-analytics-formas', contextKey],
    queryFn: () => filterInContext('Pedido', empresaId ? { empresa_id: empresaId } : {}, '-created_date', 9999),
    enabled: contextoValido && canViewDashboard,
  });

  const {
    data: contasReceber = [],
    isLoading: loadingContas,
    isError: errorContas,
    error: errorContasObj,
  } = useQuery({
    queryKey: ['contas-receber-analytics-formas', contextKey],
    queryFn: () => filterInContext('ContaReceber', empresaId ? { empresa_id: empresaId } : {}, '-created_date', 9999),
    enabled: contextoValido && canViewDashboard,
  });

  const {
    data: movimentosCaixa = [],
    isLoading: loadingMovimentos,
    isError: errorMovimentos,
    error: errorMovimentosObj,
  } = useQuery({
    queryKey: ['movimentos-caixa-analytics', contextKey],
    queryFn: () => filterInContext('CaixaMovimento', empresaId ? { empresa_id: empresaId } : {}, '-data_movimento', 9999),
    enabled: contextoValido && canViewDashboard,
  });

  const {
    dadosAnalytics,
    totalAtivas,
    totalPDV,
    totalEcommerce,
    totalIntegradas,
    amostraLimitada,
  } = computeDashboardFormasPagamento({
    formasPagamento,
    pedidos,
    contasReceber,
    movimentosCaixa,
  });

  const dashNegado =
    !canViewDashboard ||
    (errorFormas && isForbiddenError(errorFormasObj)) ||
    (errorPedidos && isForbiddenError(errorPedidosObj)) ||
    (errorContas && isForbiddenError(errorContasObj)) ||
    (errorMovimentos && isForbiddenError(errorMovimentosObj));
  const dashErro = errorFormas || errorPedidos || errorContas || errorMovimentos;
  const dashIndisponivel = !dashNegado && (dashErro || amostraLimitada || !contextoValido);
  const dashCarregando = !dashNegado && !dashIndisponivel && (loadingFormas || loadingPedidos || loadingContas || loadingMovimentos);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#14b8a6'];

  const content = (
    <div
      className="space-y-1.5 w-full h-full"
      data-permission="Financeiro.Formas de Pagamento.visualizar"
      data-context-required="group-or-company"
    >
      {(!contextoValido || dashNegado) && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="dash-formas-sem-acesso">
          <AlertDescription>
            {dashNegado && contextoValido
              ? 'Sem acesso para visualizar formas de pagamento neste contexto.'
              : 'Selecione grupo ou empresa e confirme permissao para visualizar formas de pagamento.'}
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && !dashNegado && dashErro && (
        <Alert className="border-red-300 bg-red-50" data-testid="dash-formas-erro">
          <AlertDescription>
            Indisponível: não foi possível carregar os dados completos de formas de pagamento.
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && !dashNegado && !dashErro && amostraLimitada && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="dash-formas-amostra-limitada">
          <AlertDescription>
            Amostra limitada ao teto de {DASHBOARD_FORMAS_ENTITY_LIST_CAP} registros da API. Os indicadores estão bloqueados para evitar divergência.
          </AlertDescription>
        </Alert>
      )}
      <HeaderFormasCompacto />
      {dashNegado ? (
        <p className="text-sm text-amber-700 p-2" data-testid="dash-formas-estado">Sem acesso</p>
      ) : dashIndisponivel ? (
        <p className="text-sm text-red-700 p-2" data-testid="dash-formas-estado">Indisponível</p>
      ) : dashCarregando ? (
        <p className="text-sm text-slate-500 p-2" data-testid="dash-formas-estado">Carregando...</p>
      ) : (
        <KPIsFormas totalAtivas={totalAtivas} totalPDV={totalPDV} totalEcommerce={totalEcommerce} totalIntegradas={totalIntegradas} />
      )}

      <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
        <Card className="border-0 shadow-sm">
          <CardHeader className="bg-slate-50 border-b py-2 px-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              Volume de Transações
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={dadosAnalytics.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="forma.descricao" angle={-45} textAnchor="end" height={80} style={{ fontSize: '10px' }} />
                <YAxis style={{ fontSize: '10px' }} />
                <Tooltip />
                <Bar dataKey="total_usos" fill="#3b82f6" name="Usos" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="bg-slate-50 border-b py-2 px-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-green-600" />
              Valor Transacionado
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={dadosAnalytics.filter(d => d.valor_total > 0).slice(0, 8)}
                  dataKey="valor_total"
                  nameKey="forma.descricao"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label={(entry) => `R$ ${(entry.valor_total / 1000).toFixed(0)}k`}
                  style={{ fontSize: '10px' }}
                >
                  {dadosAnalytics.filter(d => d.valor_total > 0).slice(0, 8).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
                <Legend wrapperStyle={{ fontSize: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="bg-green-100 border-b border-green-200 py-2 px-3">
            <CardTitle className="text-sm flex items-center gap-2 text-green-900">
              <TrendingUp className="w-4 h-4" />
              Top 5 por Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <div className="space-y-2">
              {dadosAnalytics.slice(0, 5).map((item, index) => (
                <div key={item.forma.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-green-200">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-green-600 text-white text-xs">#{index + 1}</Badge>
                    <span className="text-lg">{item.forma.icone}</span>
                    <p className="font-semibold text-sm">{item.forma.descricao}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-green-600">{item.total_usos}</p>
                    <p className="text-xs text-slate-500">transações</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="bg-blue-100 border-b border-blue-200 py-2 px-3">
            <CardTitle className="text-sm flex items-center gap-2 text-blue-900">
              <DollarSign className="w-4 h-4" />
              Top 5 por Valor
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            <div className="space-y-2">
              {dadosAnalytics.filter(d => d.valor_total > 0).slice(0, 5).map((item, index) => (
                <div key={item.forma.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-blue-600 text-white text-xs">#{index + 1}</Badge>
                    <span className="text-lg">{item.forma.icone}</span>
                    <div>
                      <p className="font-semibold text-sm">{item.forma.descricao}</p>
                      <p className="text-xs text-slate-500">
                        Ticket: R$ {item.ticket_medio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-blue-600">
                      R$ {item.valor_total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 min-h-[120px] max-h-[120px]">
        <CardHeader className="bg-gradient-to-r from-purple-100 to-blue-100 border-b py-2 px-3">
          <CardTitle className="text-sm flex items-center gap-2 text-purple-900">
            <Zap className="w-4 h-4" />
            🤖 Recomendações da IA
          </CardTitle>
        </CardHeader>
        <CardContent className="p-2 space-y-1 overflow-auto">
          {dadosAnalytics.filter(d => d.total_usos === 0).length > 0 && (
            <Alert className="border-orange-300 bg-orange-50 py-1 px-2">
              <AlertDescription className="text-xs">
                <strong>⚠️ Sem uso:</strong> {dadosAnalytics.filter(d => d.total_usos === 0).map(d => d.forma.descricao).join(', ')}
              </AlertDescription>
            </Alert>
          )}
          
          {dadosAnalytics[0]?.total_usos > 0 && (
            <Alert className="border-green-300 bg-green-50 py-1 px-2">
              <AlertDescription className="text-xs">
                <strong>🏆 Destaque:</strong> {dadosAnalytics[0].forma.descricao} - {dadosAnalytics[0].total_usos} transações
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );

  if (windowMode) {
    return <div className="w-full h-full flex flex-col bg-gradient-to-br from-slate-50 to-indigo-50 overflow-auto p-1.5">{content}</div>;
  }

  return content;
}
