import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Building2,
  TrendingUp,
  TrendingDown,
  Calendar,
  Download,
  Filter,
  AlertTriangle
} from 'lucide-react';

export const EXTRATO_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';

export function toExtratoCivilIso(rawValue) {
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

export function computeExtratoBancarioResumo(extratos = [], { dataInicio = '', dataFim = '', empresaId = null } = {}) {
  const lista = Array.isArray(extratos) ? extratos : [];
  const filtrados = lista.filter((ext) => {
    if (empresaId && ext?.empresa_id && ext.empresa_id !== empresaId) return false;
    const civil = toExtratoCivilIso(ext?.data_lancamento || ext?.created_at || ext?.created_date);
    if (!civil) return false;
    if (dataInicio && civil < dataInicio) return false;
    if (dataFim && civil > dataFim) return false;
    return true;
  });

  const entradasCentavos = filtrados
    .filter((e) => e?.tipo_lancamento === 'Crédito')
    .reduce((sum, e) => sum + toCents(e?.valor), 0);
  const saidasCentavos = filtrados
    .filter((e) => e?.tipo_lancamento === 'Débito')
    .reduce((sum, e) => sum + toCents(e?.valor), 0);

  const porContaMap = {};
  filtrados.forEach((ext) => {
    const conta = ext?.conta_bancaria_nome || 'Não definido';
    if (!porContaMap[conta]) {
      porContaMap[conta] = { creditosCentavos: 0, debitosCentavos: 0, creditos: 0, debitos: 0, saldo: 0 };
    }
    const valCents = toCents(ext?.valor);
    if (ext?.tipo_lancamento === 'Crédito') porContaMap[conta].creditosCentavos += valCents;
    else porContaMap[conta].debitosCentavos += valCents;
  });

  const porConta = Object.fromEntries(
    Object.entries(porContaMap)
      .sort(([a], [b]) => String(a).localeCompare(String(b), 'pt-BR'))
      .map(([conta, d]) => [
        conta,
        {
          creditos: d.creditosCentavos / 100,
          debitos: d.debitosCentavos / 100,
          saldo: (d.creditosCentavos - d.debitosCentavos) / 100,
        },
      ])
  );

  return {
    extratosFiltrados: filtrados,
    totalEntradas: entradasCentavos / 100,
    totalSaidas: saidasCentavos / 100,
    saldoPeriodo: (entradasCentavos - saidasCentavos) / 100,
    porConta,
  };
}

export function buildExtratoBancarioCsv({ extratos = [], groupId = '', empresaId = '' } = {}) {
  const colunas = ['data', 'conta', 'tipo', 'historico', 'valor', 'saldo', 'group_id', 'grupo_id', 'empresa_id'];
  const linhas = (Array.isArray(extratos) ? extratos : []).map((ext) => [
    toExtratoCivilIso(ext?.data_lancamento || ext?.created_at || ext?.created_date) || '',
    ext?.conta_bancaria_nome || '',
    ext?.tipo_lancamento || '',
    ext?.historico || ext?.descricao || '',
    Number(ext?.valor || 0).toFixed(2),
    Number(ext?.saldo_apos || 0).toFixed(2),
    ext?.group_id || groupId || '',
    ext?.grupo_id || ext?.group_id || groupId || '',
    ext?.empresa_id || empresaId || '',
  ]);
  return [colunas, ...linhas].map((row) => row.map(csvCell).join(';')).join('\n');
}

export default function ExtratoBancarioResumo({ empresaId: empresaIdProp = null } = { empresaId: null }) {
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const hojeCivil = toExtratoCivilIso(new Date().toISOString()) || new Date().toISOString().slice(0, 10);
  const [dataInicio, setDataInicio] = useState(() => `${hojeCivil.slice(0, 7)}-01`);
  const [dataFim, setDataFim] = useState(() => hojeCivil);

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === 'grupo' ? null : (empresaIdProp || empresaAtual?.id || null);
  const escopoId = empresaId || groupId || 'sem-contexto';
  const contextoValido = Boolean(groupId || empresaId);
  const scopeKey = `${user?.id || 'anon'}:${contexto || 'empresa'}:${escopoId}`;
  const canViewExtrato = hasPermission('Financeiro', 'Extrato Bancario', 'visualizar') ||
    hasPermission('Financeiro', 'Caixa Central', 'visualizar') ||
    hasPermission('Financeiro', null, 'visualizar');
  const canExportExtrato = hasPermission('Financeiro', 'Extrato Bancario', 'exportar') ||
    hasPermission('Financeiro', 'Caixa Central', 'exportar') ||
    hasPermission('Financeiro', null, 'exportar');

  const {
    data: extratosRaw = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['extrato-bancario', dataInicio, dataFim, scopeKey],
    queryFn: async () => {
      const result = await filterInContext('ExtratoBancario', {}, '-data_lancamento', 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewExtrato,
  });

  const amostraTruncada = extratosRaw.length >= EXTRATO_ENTITY_LIST_CAP;

  const {
    extratosFiltrados: extratos,
    totalEntradas,
    totalSaidas,
    saldoPeriodo,
    porConta,
  } = useMemo(
    () => computeExtratoBancarioResumo(extratosRaw, { dataInicio, dataFim, empresaId }),
    [extratosRaw, dataInicio, dataFim, empresaId]
  );

  const auditarExtrato = async ({ acao, descricao, dadosNovos, sucesso = true }) => {
    try {
      await base44.entities.AuditLog.create({
        acao,
        modulo: 'Financeiro',
        entidade: 'ExtratoBancario',
        descricao,
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || 'Usuario local',
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        dados_novos: dadosNovos,
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('Falha ao auditar extrato bancario:', err);
    }
  };

  const handleExportar = async () => {
    if (!contextoValido || !canExportExtrato || isError || amostraTruncada) {
      await auditarExtrato({
        acao: 'Bloqueio',
        descricao: amostraTruncada
          ? 'Exportacao de extrato bloqueada por amostra limitada a 500 registros.'
          : 'Exportacao de extrato bloqueada por falta de contexto ou permissao.',
        dadosNovos: { dataInicio, dataFim, quantidade: extratos.length, scopeKey },
        sucesso: false,
      });
      return;
    }
    if (!dataInicio || !dataFim || dataInicio > dataFim) {
      await auditarExtrato({
        acao: 'Bloqueio',
        descricao: 'Exportacao de extrato bloqueada por periodo invalido.',
        dadosNovos: { dataInicio, dataFim },
        sucesso: false,
      });
      return;
    }
    if (!window.confirm(`Exportar ${extratos.length} lancamento(s) bancario(s) de ${dataInicio} ate ${dataFim}?`)) {
      await auditarExtrato({
        acao: 'Cancelamento',
        descricao: 'Exportacao de extrato bancario cancelada pelo usuario.',
        dadosNovos: { dataInicio, dataFim, quantidade: extratos.length },
        sucesso: false,
      });
      return;
    }

    const csv = buildExtratoBancarioCsv({ extratos, groupId, empresaId });
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `extrato-bancario-${dataInicio}-${dataFim}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    await auditarExtrato({
      acao: 'Exportacao',
      descricao: 'Exportacao CSV do resumo de extrato bancario.',
      dadosNovos: { dataInicio, dataFim, quantidade: extratos.length, group_id: groupId, empresa_id: empresaId },
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-slate-500">
          Carregando extrato bancário...
        </CardContent>
      </Card>
    );
  }

  if (!contextoValido || !canViewExtrato) {
    return (
      <div className="space-y-4 w-full" data-permission="Financeiro.ExtratoBancario.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? 'border-red-300 bg-red-50 text-red-900' : 'border-amber-300 bg-amber-50 text-amber-900'}>
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription>
            {!contextoValido
              ? 'Selecione grupo ou empresa para visualizar o extrato bancario.'
              : 'Acesso negado: seu perfil não possui permissão para visualizar o extrato bancario.'}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 w-full" data-permission="Financeiro.ExtratoBancario.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar extrato bancário: {error?.message || 'Erro desconhecido'}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-4 w-full h-full" data-permission="Financeiro.ExtratoBancario.visualizar" data-context-required="group-or-company">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {EXTRATO_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais e a exportação CSV está bloqueada.
          </AlertDescription>
        </Alert>
      )}
      {/* Filtros de Período */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-slate-50 border-b py-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              Extrato Bancário - Resumo
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <Input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="w-40 h-8"
                />
                <span className="text-slate-500">até</span>
                <Input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  className="w-40 h-8"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportar}
                disabled={!contextoValido || !canExportExtrato || isError || amostraTruncada}
                title={amostraTruncada ? 'Exportação bloqueada: amostra limitada aos primeiros 500 registros.' : 'Exportar CSV'}
                data-action="ExtratoBancarioResumo.exportarCSV"
                data-permission="Financeiro.ExtratoBancario.exportar"
                data-context-required="group-or-company"
                data-sensitive="true"
              >
                <Download className="w-4 h-4 mr-1" />
                Exportar
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* KPIs do Período */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="border-2 border-green-300 bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-4 h-4 text-green-600" />
              <span className="text-xs font-semibold text-slate-700">Créditos</span>
            </div>
            <p className="text-xl font-bold text-green-600">
              R$ {totalEntradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {extratos.filter(e => e.tipo_lancamento === 'Crédito').length} lançamentos
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 border-red-300 bg-gradient-to-br from-red-50 to-orange-50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="w-4 h-4 text-red-600" />
              <span className="text-xs font-semibold text-slate-700">Débitos</span>
            </div>
            <p className="text-xl font-bold text-red-600">
              R$ {totalSaidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {extratos.filter(e => e.tipo_lancamento === 'Débito').length} lançamentos
            </p>
          </CardContent>
        </Card>

        <Card className="border-2 border-blue-300 bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-semibold text-slate-700">Saldo Período</span>
            </div>
            <p className={`text-xl font-bold ${saldoPeriodo >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              R$ {Math.abs(saldoPeriodo).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">{saldoPeriodo >= 0 ? 'Positivo' : 'Negativo'}</p>
          </CardContent>
        </Card>
      </div>

      {/* Resumo por Conta Bancária */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-slate-50 border-b py-2">
          <CardTitle className="text-base">Movimentação por Conta Bancária</CardTitle>
        </CardHeader>
        <CardContent className="py-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(porConta).map(([conta, valores]) => (
              <div key={conta} className="p-3 border rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors">
                <p className="font-semibold text-slate-900 mb-2 text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  {conta}
                </p>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-green-600">Créditos:</span>
                    <span className="font-semibold text-green-600">R$ {valores.creditos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-600">Débitos:</span>
                    <span className="font-semibold text-red-600">R$ {valores.debitos.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t">
                    <span className="text-blue-600 font-semibold">Saldo:</span>
                    <span className={`font-bold ${valores.saldo >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                      R$ {valores.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Lançamentos */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-slate-50 border-b py-2">
          <CardTitle className="text-base">Lançamentos Bancários</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-96 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Data</TableHead>
                  <TableHead>Conta</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Histórico</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Saldo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {extratos.map((ext) => (
                  <TableRow key={ext.id} className="hover:bg-slate-50">
                    <TableCell className="text-sm">
                      {ext.data_lancamento ? new Date(ext.data_lancamento).toLocaleDateString('pt-BR') : '-'}
                    </TableCell>
                    <TableCell className="text-sm">
                      <Badge variant="outline" className="text-xs">
                        {ext.conta_bancaria_nome || '-'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {ext.tipo_lancamento === 'Crédito' ? (
                        <Badge className="bg-green-100 text-green-700">
                          <TrendingUp className="w-3 h-3 mr-1" />
                          Crédito
                        </Badge>
                      ) : (
                        <Badge className="bg-red-100 text-red-700">
                          <TrendingDown className="w-3 h-3 mr-1" />
                          Débito
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm max-w-xs truncate">
                      {ext.historico || ext.descricao || '-'}
                    </TableCell>
                    <TableCell className={`font-semibold ${ext.tipo_lancamento === 'Crédito' ? 'text-green-600' : 'text-red-600'}`}>
                      {ext.tipo_lancamento === 'Crédito' ? '+' : '-'} R$ {(ext.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="font-semibold text-blue-600">
                      R$ {(ext.saldo_apos || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {extratos.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Building2 className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhum lançamento bancário encontrado no período</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
