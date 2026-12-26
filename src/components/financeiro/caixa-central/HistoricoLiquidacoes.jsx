import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useQuery } from '@tanstack/react-query';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';

export const HISTORICO_LIQUIDACOES_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';

export function computeHistoricoLiquidacoes(ordensLiquidacao = [], { empresaId = null } = {}) {
  const lista = Array.isArray(ordensLiquidacao) ? ordensLiquidacao : [];
  const filtradas = empresaId
    ? lista.filter((o) => !o?.empresa_id || o.empresa_id === empresaId)
    : lista;

  const ordensLiquidadas = filtradas.filter((o) => {
    const st = String(o?.status || '').trim().toUpperCase();
    return st === 'LIQUIDADO' || st === 'LIQUIDADA';
  });
  const ordensCanceladas = filtradas.filter((o) => {
    const st = String(o?.status || '').trim().toUpperCase();
    return st === 'CANCELADO' || st === 'CANCELADA';
  });

  const ordenadas = [...ordensLiquidadas, ...ordensCanceladas].sort((a, b) => {
    const tA = Date.parse(a?.data_processamento || a?.created_date || '') || 0;
    const tB = Date.parse(b?.data_processamento || b?.created_date || '') || 0;
    if (tB !== tA) return tB - tA;
    return String(a?.id || '').localeCompare(String(b?.id || ''), 'pt-BR');
  });

  return { ordensLiquidadas, ordensCanceladas, ordenadas };
}

export default function HistoricoLiquidacoes({ empresaId: empresaIdProp = null } = { empresaId: null }) {
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === 'grupo' ? null : (empresaIdProp || empresaAtual?.id || null);
  const escopoId = empresaId || groupId || 'sem-contexto';
  const contextoValido = Boolean(groupId || empresaId);
  const scopeKey = `${user?.id || 'anon'}:${contexto || 'empresa'}:${escopoId}`;
  const canViewHistorico = hasPermission('Financeiro', 'Caixa Central', 'visualizar') ||
    hasPermission('Financeiro', 'Caixa', 'visualizar') ||
    hasPermission('Financeiro', null, 'visualizar');

  const {
    data: ordensLiquidacao = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['caixa-ordens-liquidacao', scopeKey],
    queryFn: async () => {
      const result = await filterInContext('CaixaOrdemLiquidacao', {}, '-created_date', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewHistorico,
  });

  const amostraTruncada = ordensLiquidacao.length >= HISTORICO_LIQUIDACOES_ENTITY_LIST_CAP;

  const { ordensLiquidadas, ordensCanceladas, ordenadas } = useMemo(
    () => computeHistoricoLiquidacoes(ordensLiquidacao, { empresaId }),
    [ordensLiquidacao, empresaId]
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-slate-500">
          Carregando histórico...
        </CardContent>
      </Card>
    );
  }

  if (!contextoValido || !canViewHistorico) {
    return (
      <div className="space-y-4 w-full" data-permission="Financeiro.CaixaCentral.visualizar" data-context-required="true">
        <Alert className={contextoValido ? 'border-red-300 bg-red-50 text-red-900' : 'border-amber-300 bg-amber-50 text-amber-900'}>
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription>
            {!contextoValido
              ? 'Selecione grupo ou empresa para visualizar historico de liquidacoes.'
              : 'Acesso negado: seu perfil não possui permissão para visualizar historico de liquidacoes.'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 w-full" data-permission="Financeiro.CaixaCentral.visualizar" data-context-required="true">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar histórico de liquidações: {error?.message || 'Erro desconhecido'}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <Card className="border-0 shadow-md" data-permission="Financeiro.CaixaCentral.visualizar" data-context-required="true">
      {amostraTruncada && (
        <Alert className="m-4 border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {HISTORICO_LIQUIDACOES_ENTITY_LIST_CAP} registros retornados pela API. Os resultados exibidos podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <CardHeader className="bg-slate-50 border-b">
        <CardTitle className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          Histórico de Liquidações
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="max-h-[500px] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Data Processamento</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Títulos Vinculados</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordenadas.map((ordem) => (
                <TableRow key={ordem.id} className={String(ordem.status || '').trim().toUpperCase().startsWith('CANCELAD') ? 'opacity-50' : ''}>
                  <TableCell className="text-sm">
                    {ordem.data_processamento ? new Date(ordem.data_processamento).toLocaleString('pt-BR', { timeZone: SAO_PAULO_TIMEZONE }) : '-'}
                  </TableCell>
                  <TableCell>
                    <Badge className={ordem.tipo_operacao === "Recebimento" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                      {ordem.tipo_operacao === "Recebimento" ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                      {ordem.tipo_operacao}
                    </Badge>
                  </TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{ordem.origem}</Badge></TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {ordem.titulos_vinculados?.slice(0, 2).map((titulo, idx) => (
                        <div key={idx} className="text-xs">
                          <span className="font-semibold">{titulo.numero_titulo}</span>
                          <span className="text-slate-500"> • {titulo.cliente_fornecedor_nome}</span>
                        </div>
                      ))}
                      {ordem.titulos_vinculados?.length > 2 && (
                        <p className="text-xs text-slate-500">+{ordem.titulos_vinculados.length - 2} mais</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-bold">R$ {(ordem.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell>
                    <Badge className={ordem.status === "Liquidado" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                      {ordem.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {ordensLiquidadas.length === 0 && ordensCanceladas.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <CheckCircle2 className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Nenhum histórico ainda</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
