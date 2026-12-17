import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingUp, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { isDashboardReceivableOverdue } from '@/components/lib/dashboardKpiPolicy';

export const ESTATISTICAS_LIQUIDACAO_ENTITY_LIST_CAP = 500;

function isContaEmAtraso(conta, referenceDate) {
  const statusNorm = String(conta?.status || '').trim().toUpperCase();
  if (['RECEBIDO', 'PAGO', 'CANCELADO', 'CANCELADA'].includes(statusNorm)) return false;
  if (isDashboardReceivableOverdue(conta, referenceDate)) return true;
  return Number(conta?.dias_atraso) > 0;
}

export function computeEstatisticasLiquidacao({
  contasReceber = [],
  contasPagar = [],
  referenceDate = new Date(),
} = {}) {
  const listaReceber = Array.isArray(contasReceber) ? contasReceber : [];
  const listaPagar = Array.isArray(contasPagar) ? contasPagar : [];
  const todas = [...listaReceber, ...listaPagar];

  const liquidados = todas.filter((c) => c?.status === 'Recebido' || c?.status === 'Pago');
  const totalLiquidacoes = liquidados.length;

  const comDetalhes = liquidados.filter(
    (c) => c?.detalhes_pagamento && Object.keys(c.detalhes_pagamento).length > 0
  ).length;

  const comEstagios = liquidados.filter(
    (c) => c?.detalhes_pagamento?.data_recebido_caixa
  ).length;

  const compensados = liquidados.filter(
    (c) => c?.detalhes_pagamento?.data_recebido_caixa && c?.detalhes_pagamento?.data_compensado_banco
  ).length;

  const pendentes = todas.filter((c) => c?.status === 'Pendente').length;
  const atrasados = todas.filter((c) => isContaEmAtraso(c, referenceDate)).length;

  const taxaDetalhamento = totalLiquidacoes > 0 ? Math.round((comDetalhes / totalLiquidacoes) * 100) : 0;
  const taxaEstagios = totalLiquidacoes > 0 ? Math.round((comEstagios / totalLiquidacoes) * 100) : 0;
  const taxaCompensacao = comEstagios > 0 ? Math.round((compensados / comEstagios) * 100) : 0;
  const scoreGeral = Math.round((taxaDetalhamento + taxaEstagios + taxaCompensacao) / 3);

  return {
    totalLiquidacoes,
    comDetalhes,
    comEstagios,
    compensados,
    pendentes,
    atrasados,
    taxaDetalhamento,
    taxaEstagios,
    taxaCompensacao,
    scoreGeral,
  };
}

/**
 * V22.0 ETAPA 4 - Estatísticas de Liquidação
 * KPIs e métricas de desempenho do processo de liquidação
 */
export default function EstatisticasLiquidacao({ empresaId: empresaIdProp = null } = { empresaId: null }) {
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === 'grupo' ? null : (empresaIdProp || empresaAtual?.id || null);
  const escopoId = empresaId || groupId || 'sem-contexto';
  const contextoValido = Boolean(groupId || empresaId);
  const scopeKey = `${user?.id || 'anon'}:${contexto || 'empresa'}:${escopoId}`;
  const canView =
    hasPermission('Financeiro', 'Caixa', 'visualizar') ||
    hasPermission('Financeiro', 'Relatorios', 'visualizar') ||
    hasPermission('Financeiro', null, 'visualizar');

  const {
    data: contasReceber = [],
    isLoading: loadingReceber,
    isError: errorReceber,
    error: receberError,
    refetch: refetchReceber,
  } = useQuery({
    queryKey: ['stats-receber', scopeKey],
    queryFn: async () => {
      const result = await filterInContext('ContaReceber', {}, '-created_date', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canView,
  });

  const {
    data: contasPagar = [],
    isLoading: loadingPagar,
    isError: errorPagar,
    error: pagarError,
    refetch: refetchPagar,
  } = useQuery({
    queryKey: ['stats-pagar', scopeKey],
    queryFn: async () => {
      const result = await filterInContext('ContaPagar', {}, '-created_date', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canView,
  });

  const isLoading = loadingReceber || loadingPagar;
  const isError = errorReceber || errorPagar;
  const queryError = receberError || pagarError;
  const amostraTruncada =
    contasReceber.length >= ESTATISTICAS_LIQUIDACAO_ENTITY_LIST_CAP ||
    contasPagar.length >= ESTATISTICAS_LIQUIDACAO_ENTITY_LIST_CAP;

  const {
    totalLiquidacoes,
    comDetalhes,
    comEstagios,
    compensados,
    pendentes,
    atrasados,
    taxaDetalhamento,
    taxaEstagios,
    taxaCompensacao,
  } = useMemo(
    () => computeEstatisticasLiquidacao({ contasReceber, contasPagar }),
    [contasReceber, contasPagar]
  );

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canView) {
    return (
      <div className="space-y-4 w-full p-4" data-permission="Financeiro.Caixa.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? 'border-red-300 bg-red-50 text-red-900' : 'border-amber-300 bg-amber-50 text-amber-900'}>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>
            {!contextoValido
              ? 'Selecione grupo ou empresa para visualizar estatísticas de liquidação.'
              : 'Acesso negado: seu perfil não possui permissão para visualizar estatísticas de liquidação.'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 w-full p-4" data-permission="Financeiro.Caixa.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar estatísticas de liquidação: {queryError?.message || 'Erro desconhecido'}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => { refetchReceber(); refetchPagar(); }}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="w-full h-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4" data-permission="Financeiro.Caixa.visualizar" data-context-required="group-or-company">
      {amostraTruncada && (
        <Alert className="md:col-span-2 lg:col-span-3 border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {ESTATISTICAS_LIQUIDACAO_ENTITY_LIST_CAP} registros retornados pela API. Os indicadores exibidos podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <Card className="border-2 border-green-300 bg-gradient-to-br from-green-50 to-emerald-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            Total Liquidado
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-green-600">{totalLiquidacoes}</p>
          <p className="text-xs text-slate-600 mt-1">Títulos processados</p>
        </CardContent>
      </Card>

      <Card className="border-2 border-blue-300 bg-gradient-to-br from-blue-50 to-cyan-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            Taxa Detalhamento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-blue-600">{taxaDetalhamento}%</p>
          <p className="text-xs text-slate-600 mt-1">{comDetalhes} com detalhes completos</p>
        </CardContent>
      </Card>

      <Card className="border-2 border-purple-300 bg-gradient-to-br from-purple-50 to-pink-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-600" />
            Taxa Estágios
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-purple-600">{taxaEstagios}%</p>
          <p className="text-xs text-slate-600 mt-1">{comEstagios} com data_recebido_caixa</p>
        </CardContent>
      </Card>

      <Card className="border-2 border-cyan-300 bg-gradient-to-br from-cyan-50 to-blue-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-cyan-600" />
            Taxa Compensação
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-cyan-600">{taxaCompensacao}%</p>
          <p className="text-xs text-slate-600 mt-1">{compensados} compensados no banco</p>
        </CardContent>
      </Card>

      <Card className="border-2 border-orange-300 bg-gradient-to-br from-orange-50 to-yellow-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-600" />
            Pendentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-orange-600">{pendentes}</p>
          <p className="text-xs text-slate-600 mt-1">Aguardando liquidação</p>
        </CardContent>
      </Card>

      <Card className="border-2 border-red-300 bg-gradient-to-br from-red-50 to-pink-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            Atrasados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold text-red-600">{atrasados}</p>
          <p className="text-xs text-slate-600 mt-1">Requerem atenção</p>
        </CardContent>
      </Card>

      {/* Score Geral */}
      <Card className="md:col-span-2 lg:col-span-3 border-4 border-green-500 bg-gradient-to-br from-green-100 to-emerald-100">
        <CardContent className="p-6 text-center">
          <h3 className="text-lg font-bold text-slate-900 mb-3">Score de Qualidade Financeira</h3>
          <div className="flex items-center justify-center gap-6">
            <div>
              <p className="text-6xl font-bold text-green-600">
                {Math.round((taxaDetalhamento + taxaEstagios + taxaCompensacao) / 3)}%
              </p>
              <p className="text-sm text-slate-600 mt-2">Índice Geral</p>
            </div>
            <div className="text-left space-y-1 text-sm">
              <p className="text-green-700">✅ Detalhamento: {taxaDetalhamento}%</p>
              <p className="text-purple-700">✅ Estágios: {taxaEstagios}%</p>
              <p className="text-cyan-700">✅ Compensação: {taxaCompensacao}%</p>
            </div>
          </div>
          {Math.round((taxaDetalhamento + taxaEstagios + taxaCompensacao) / 3) === 100 && (
            <Badge className="bg-green-600 text-white text-lg px-6 py-2 mt-4">
              🏆 Sistema 100% Rastreável!
            </Badge>
          )}
        </CardContent>
      </Card>
    </div>
  );
}