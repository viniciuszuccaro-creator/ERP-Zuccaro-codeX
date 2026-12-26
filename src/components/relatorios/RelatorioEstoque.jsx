import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { Download, Package, AlertTriangle, TrendingDown, Archive } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import FiltrosPeriodoEmpresa from "@/components/relatorios/FiltrosPeriodoEmpresa";
import { exportarCSV } from "@/components/relatorios/exportUtils";
import { isDateInCalendarRange, resolveDashboardReportFiltersFromSearch } from "@/components/lib/dashboardKpiPolicy";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
const SAO_PAULO_TIMEZONE = 'America/Sao_Paulo';
export const ESTOQUE_REL_ENTITY_LIST_CAP = 500;

export function toRelatorioEstoqueCivilIso(rawValue, { fieldKind = 'timestamp' } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === '') return null;
  const text = String(rawValue).trim();
  const dateOnlyOrMidnight = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyOrMidnight && (fieldKind === 'date' || /^\d{4}-\d{2}-\d{2}$/.test(text))) {
    return dateOnlyOrMidnight[1];
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SAO_PAULO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed);
}

export function computeRelatorioEstoque({ produtos = [], movimentacoes = [], data_inicio = '', data_fim = '' } = {}) {
  const listaProdutos = Array.isArray(produtos) ? produtos : [];
  const listaMovs = Array.isArray(movimentacoes) ? movimentacoes : [];

  const produtosAtivos = listaProdutos.filter((p) => p?.status === 'Ativo');
  const abaixoMinimo = produtosAtivos.filter((p) => Number(p.estoque_atual ?? 0) <= Number(p.estoque_minimo ?? 0));
  const semEstoque = produtosAtivos.filter((p) => Number(p.estoque_atual ?? 0) <= 0);

  let valorTotalCents = 0;
  const grupoMap = {};
  const classified = { A: 0, B: 0, C: 0, 'Sem Mov.': 0 };

  produtosAtivos.forEach((p) => {
    const qtd = Number(p.estoque_atual ?? 0) || 0;
    const custo = Number(p.custo_medio ?? p.custo_aquisicao ?? 0) || 0;
    const itemCents = Math.round(qtd * custo * 100);
    valorTotalCents += itemCents;

    const g = p.grupo || p.grupo_produto_nome || 'Outros';
    if (!grupoMap[g]) grupoMap[g] = { grupo: g, quantidade: 0, valorCents: 0, valor: 0 };
    grupoMap[g].quantidade += qtd;
    grupoMap[g].valorCents += itemCents;
    grupoMap[g].valor = grupoMap[g].valorCents / 100;

    const abcKey = p.classificacao_abc && Object.prototype.hasOwnProperty.call(classified, p.classificacao_abc)
      ? p.classificacao_abc
      : 'Sem Mov.';
    classified[abcKey] += 1;
  });

  const porGrupo = Object.values(grupoMap)
    .map(({ valorCents: _vc, ...rest }) => rest)
    .sort((a, b) => b.valor - a.valor || a.grupo.localeCompare(b.grupo, 'pt-BR'))
    .slice(0, 10);

  const curvaABC = Object.entries(classified).map(([name, value]) => ({ name, value }));

  const movMap = {};
  listaMovs.forEach((mv) => {
    const hasCivilDate = Boolean(mv?.data_movimentacao);
    const rawDate = hasCivilDate ? mv.data_movimentacao : (mv?.created_at || mv?.created_date);
    const civil = toRelatorioEstoqueCivilIso(rawDate, { fieldKind: hasCivilDate ? 'date' : 'timestamp' });
    if (!civil) return;
    if (!isDateInCalendarRange(civil, data_inicio, data_fim, { fieldKind: 'date' })) return;
    const mes = civil.slice(0, 7);
    if (!movMap[mes]) movMap[mes] = { mes, entradas: 0, saidas: 0 };
    if (mv.tipo_movimento === 'entrada') movMap[mes].entradas += Number(mv.quantidade || 0) || 0;
    if (mv.tipo_movimento === 'saida') movMap[mes].saidas += Number(mv.quantidade || 0) || 0;
  });
  const movMensais = Object.values(movMap).sort((a, b) => a.mes.localeCompare(b.mes));

  return {
    produtosAtivos,
    abaixoMinimo,
    semEstoque,
    valorTotal: valorTotalCents / 100,
    porGrupo,
    curvaABC,
    movMensais,
  };
}

export default function RelatorioEstoque() {
  const [filtros, setFiltros] = useState(() => {
    const synced = resolveDashboardReportFiltersFromSearch(typeof window !== 'undefined' ? window.location.search : '');
    const hojeCivil = toRelatorioEstoqueCivilIso(new Date().toISOString()) || new Date().toISOString().split('T')[0];
    return {
      data_inicio: synced.data_inicio || `${hojeCivil.slice(0, 4)}-01-01`,
      data_fim: synced.data_fim || hojeCivil,
      status: synced.status || null,
      kpi: synced.kpi || null,
      origem: synced.origem || null,
      periodoLabel: synced.periodoLabel || null,
    };
  });
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = contexto === 'grupo' ? null : (empresaAtual?.id || null);
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || 'anon'}:${contexto || 'empresa'}:${groupId || 'sem-grupo'}:${empresaId || 'todas'}`;
  const canViewRelatorio = hasPermission("Estoque", "Relatorios", "visualizar") ||
    hasPermission("Estoque", null, "visualizar");
  const canExportRelatorio = hasPermission("Estoque", "Relatorios", "exportar") ||
    hasPermission("Estoque", null, "exportar");

  const {
    data: produtos = [],
    isLoading: isLoadingProdutos,
    isError: isErrorProdutos,
    error: errorProdutos,
    refetch: refetchProdutos,
  } = useQuery({
    queryKey: ['rel-produtos', contextKey],
    queryFn: () => filterInContext('Produto', {}, '-estoque_atual', 9999),
    enabled: contextoValido && canViewRelatorio,
  });
  const {
    data: movimentacoes = [],
    isLoading: isLoadingMov,
    isError: isErrorMov,
    error: errorMov,
    refetch: refetchMov,
  } = useQuery({
    queryKey: ['rel-mov', contextKey],
    queryFn: () => filterInContext('MovimentacaoEstoque', {}, '-data_movimentacao', 9999),
    enabled: contextoValido && canViewRelatorio,
  });

  const isLoading = isLoadingProdutos || isLoadingMov;
  const isError = isErrorProdutos || isErrorMov;
  const errorMessage = errorProdutos?.message || errorMov?.message || 'Erro desconhecido';
  const amostraTruncada =
    (Array.isArray(produtos) && produtos.length >= ESTOQUE_REL_ENTITY_LIST_CAP) ||
    (Array.isArray(movimentacoes) && movimentacoes.length >= ESTOQUE_REL_ENTITY_LIST_CAP);

  const {
    produtosAtivos,
    abaixoMinimo,
    semEstoque,
    valorTotal,
    porGrupo,
    curvaABC,
    movMensais,
  } = useMemo(
    () =>
      computeRelatorioEstoque({
        produtos,
        movimentacoes,
        data_inicio: filtros.data_inicio,
        data_fim: filtros.data_fim,
      }),
    [produtos, movimentacoes, filtros.data_inicio, filtros.data_fim]
  );

  const fmt = (v) => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

  const auditarExportacao = async (nome, quantidade, sucesso = true, motivo = null) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? "Exportacao" : "Bloqueio",
        modulo: "Estoque",
        entidade: "RelatorioEstoque",
        descricao: sucesso ? `Exportacao CSV do relatorio de estoque: ${nome}` : (motivo || `Exportacao bloqueada no relatorio de estoque: ${nome}`),
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || "Usuario local",
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        dados_novos: { nome, quantidade, filtros, contextKey },
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar exportacao de estoque:", error);
    }
  };

  const exportarRelatorio = async (dados, nomeArquivo) => {
    const quantidade = dados?.length || 0;
    if (!contextoValido || !canExportRelatorio || isError) {
      await auditarExportacao(nomeArquivo, quantidade, false, "Tentativa de exportar relatorio de estoque sem contexto grupo/empresa, sem permissao RBAC ou com erro de carga.");
      return;
    }
    const confirmado = window.confirm(`Exportar ${quantidade} registros de ${nomeArquivo} para CSV?`);
    if (!confirmado) {
      await auditarExportacao(nomeArquivo, quantidade, false, "Exportacao CSV do relatorio de estoque cancelada pelo usuario.");
      return;
    }
    const dadosComContexto = (dados || []).map(item => ({
      ...item,
      group_id: groupId,
      grupo_id: groupId,
      empresa_id: empresaId,
    }));
    exportarCSV(dadosComContexto, nomeArquivo);
    await auditarExportacao(nomeArquivo, dadosComContexto.length, true);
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
      <div className="space-y-6 w-full h-full" data-permission="Estoque.Relatorios.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione grupo ou empresa para visualizar o relatório de estoque."
              : "Acesso negado: seu perfil não possui permissão para visualizar o relatório de estoque."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6 w-full h-full" data-permission="Estoque.Relatorios.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertTriangle className="h-5 w-5" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar relatório de estoque: {errorMessage}.</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                refetchProdutos();
                refetchMov();
              }}
            >
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full h-full" data-permission="Estoque.Relatorios.visualizar" data-context-required="group-or-company">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {ESTOQUE_REL_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <FiltrosPeriodoEmpresa filtros={filtros} setFiltros={setFiltros} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Produtos Ativos', value: produtosAtivos.length, icon: Package, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Valor em Estoque', value: fmt(valorTotal), icon: Archive, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Abaixo do Mínimo', value: abaixoMinimo.length, icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Sem Estoque', value: semEstoque.length, icon: TrendingDown, color: 'text-red-600', bg: 'bg-red-50' },
        ].map(k => (
          <Card key={k.label} className="border-0 shadow-md">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${k.bg} flex items-center justify-center`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="text-lg font-bold text-slate-900">{k.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Movimentações por Mês (Entradas × Saídas)</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarRelatorio(movMensais, 'movimentacoes_mensais')} disabled={!contextoValido || !canExportRelatorio} data-action="RelatorioEstoque.exportarMovimentacoes" data-permission="Estoque.Relatorios.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={movMensais}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="entradas" fill="#10b981" name="Entradas" />
                <Bar dataKey="saidas" fill="#ef4444" name="Saídas" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Valor em Estoque por Grupo</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarRelatorio(porGrupo, 'estoque_por_grupo')} disabled={!contextoValido || !canExportRelatorio} data-action="RelatorioEstoque.exportarGrupo" data-permission="Estoque.Relatorios.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={porGrupo} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="grupo" width={120} tick={{ fontSize: 10 }} />
                <Tooltip formatter={v => fmt(v)} />
                <Bar dataKey="valor" fill="#8b5cf6" name="Valor" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Classificação ABC</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={curvaABC} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,value}) => `${name}: ${value}`}>
                  {curvaABC.map((_,i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
