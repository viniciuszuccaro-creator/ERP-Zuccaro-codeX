import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  BarChart, Bar, LineChart, Line, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from "recharts";
import { Download, TrendingUp, TrendingDown, DollarSign, Percent, AlertCircle } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import FiltrosPeriodoEmpresa from "@/components/relatorios/FiltrosPeriodoEmpresa";
import { exportarCSV } from "@/components/relatorios/exportUtils";
import { isDateInCalendarRange } from "@/components/lib/dashboardKpiPolicy";

export const DRE_QUERY_LIMIT = 9999;
export const DRE_ENTITY_LIST_CAP = 500;

export function resolveDreCivilMonth(item, campo) {
  if (!item) return "";
  if (item[campo]) {
    const str = String(item[campo]).trim();
    const civil = /^(\d{4}-\d{2})/.exec(str);
    if (civil && !str.includes("T")) return civil[1];
  }
  const raw = item[campo] || item.created_at || item.created_date || "";
  if (!raw) return "";
  const str = String(raw).trim();
  const civilOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(str);
  if (civilOnly) return civilOnly[1].slice(0, 7);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return "";
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).format(parsed);
  return fmt.slice(0, 7);
}

export function computeDreReportKpis({
  pedidos = [],
  pagar = [],
  filtros = /** @type {any} */ ({}),
} = {}) {
  const pedidosRaw = Array.isArray(pedidos) ? pedidos : [];
  const pagarRaw = Array.isArray(pagar) ? pagar : [];
  const amostraLimitada =
    pedidosRaw.length >= DRE_ENTITY_LIST_CAP
    || pagarRaw.length >= DRE_ENTITY_LIST_CAP;

  const filtrar = (lista, campo) => lista.filter((i) => {
    const hasCivilDate = Boolean(i?.[campo]);
    const rawDate = hasCivilDate ? i[campo] : (i?.created_at || i?.created_date);
    return isDateInCalendarRange(rawDate, filtros.data_inicio, filtros.data_fim, { fieldKind: hasCivilDate ? 'date' : 'timestamp' });
  });

  const pedidosFiltrados = filtrar(
    pedidosRaw.filter((p) => String(p?.status || '').toUpperCase() !== 'CANCELADO'),
    'data_pedido',
  );
  const pagarFiltrado = filtrar(
    pagarRaw.filter((i) => String(i?.status || '').toUpperCase() !== 'CANCELADO'),
    'data_vencimento',
  );

  const receitaBruta = pedidosFiltrados.reduce((s, p) => s + Number(p.valor_total || 0), 0);
  const cmv = pedidosFiltrados.reduce((s, p) => {
    const itens = [...(p.itens_revenda || []), ...(p.itens_armado_padrao || []), ...(p.itens_corte_dobra || [])];
    return s + itens.reduce((si, it) => si + (Number(it.custo_unitario || it.custo_medio || 0) * Number(it.quantidade || 0)), 0);
  }, 0);
  const lucroBruto = receitaBruta - cmv;
  const despesasOperacionais = pagarFiltrado.reduce((s, i) => s + Number(i.valor || 0), 0);
  const ebitda = lucroBruto - despesasOperacionais;
  const margemBruta = receitaBruta > 0 ? (lucroBruto / receitaBruta) * 100 : 0;
  const margemLiquida = receitaBruta > 0 ? (ebitda / receitaBruta) * 100 : 0;

  const m = {};
  pedidosFiltrados.forEach((p) => {
    const mes = resolveDreCivilMonth(p, 'data_pedido');
    if (!mes) return;
    if (!m[mes]) m[mes] = { mes, receita: 0, cmv: 0, despesas: 0 };
    m[mes].receita += Number(p.valor_total || 0);
    const itens = [...(p.itens_revenda || []), ...(p.itens_armado_padrao || []), ...(p.itens_corte_dobra || [])];
    m[mes].cmv += itens.reduce((s, it) => s + (Number(it.custo_unitario || it.custo_medio || 0) * Number(it.quantidade || 0)), 0);
  });
  pagarFiltrado.forEach((i) => {
    const mes = resolveDreCivilMonth(i, 'data_vencimento');
    if (!mes) return;
    if (!m[mes]) m[mes] = { mes, receita: 0, cmv: 0, despesas: 0 };
    m[mes].despesas += Number(i.valor || 0);
  });
  const dreMensal = Object.values(m).sort((a, b) => a.mes.localeCompare(b.mes)).map((row) => ({
    ...row,
    lucro_bruto: row.receita - row.cmv,
    ebitda: row.receita - row.cmv - row.despesas,
    margem: row.receita > 0 ? ((row.receita - row.cmv - row.despesas) / row.receita * 100).toFixed(1) : 0,
  }));

  const mCat = {};
  pagarFiltrado.forEach((i) => { mCat[i.categoria || 'Outros'] = (mCat[i.categoria || 'Outros'] || 0) + Number(i.valor || 0); });
  const despesasPorCategoria = Object.entries(mCat).sort((a, b) => b[1] - a[1]).map(([categoria, valor]) => ({ categoria, valor }));

  return {
    receitaBruta,
    cmv,
    lucroBruto,
    despesasOperacionais,
    ebitda,
    margemBruta,
    margemLiquida,
    dreMensal,
    despesasPorCategoria,
    amostraLimitada,
  };
}

export default function RelatorioDRE() {
  const [filtros, setFiltros] = useState({
    data_inicio: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    data_fim: new Date().toISOString().split('T')[0],
  });
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(groupId || empresaId);
  const contextKey = `${user?.id || "anon"}:${groupId || "sem-grupo"}:${empresaId || "grupo"}`;
  const canViewDRE = hasPermission("Financeiro", "DRE", "visualizar") ||
    hasPermission("Financeiro", "Relatorios", "visualizar") ||
    hasPermission("Financeiro", null, "visualizar");
  const canExportDRE = hasPermission("Financeiro", "DRE", "exportar") ||
    hasPermission("Financeiro", "Relatorios", "exportar") ||
    hasPermission("Financeiro", null, "exportar");

  const {
    data: pedidos = [],
    isLoading: pedidosLoading,
    isError: pedidosError,
    error: pedidosErrorObj,
  } = useQuery({
    queryKey: ['dre-pedidos', contextKey],
    queryFn: () => filterInContext('Pedido', {}, '-data_pedido', DRE_QUERY_LIMIT),
    enabled: contextoValido && canViewDRE,
  });
  const {
    data: pagar = [],
    isLoading: pagarLoading,
    isError: pagarError,
    error: pagarErrorObj,
  } = useQuery({
    queryKey: ['dre-pagar', contextKey],
    queryFn: () => filterInContext('ContaPagar', {}, '-data_vencimento', DRE_QUERY_LIMIT),
    enabled: contextoValido && canViewDRE,
  });

  const {
    receitaBruta,
    cmv,
    lucroBruto,
    despesasOperacionais,
    ebitda,
    margemBruta,
    margemLiquida,
    dreMensal,
    despesasPorCategoria,
    amostraLimitada,
  } = useMemo(
    () => computeDreReportKpis({ pedidos, pagar, filtros }),
    [pedidos, pagar, filtros],
  );

  const dreCarregando = Boolean(contextoValido && canViewDRE && (pedidosLoading || pagarLoading));
  const pedidosErrStatus = Number(/** @type {any} */ (pedidosErrorObj)?.status);
  const pagarErrStatus = Number(/** @type {any} */ (pagarErrorObj)?.status);
  const dreNegado = !canViewDRE
    || (pedidosError && [401, 403].includes(pedidosErrStatus))
    || (pagarError && [401, 403].includes(pagarErrStatus));
  const dreIndisponivel = !contextoValido || pedidosError || pagarError || amostraLimitada;
  const exportDisabled = !contextoValido || !canExportDRE || dreNegado || dreIndisponivel || dreCarregando;

  const fmt = v => `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  const fmtPct = v => `${Number(v).toFixed(1)}%`;
  const formatKpiMoney = (v) => {
    if (dreNegado) return "Sem acesso";
    if (dreIndisponivel) return "Indisponível";
    if (dreCarregando) return "Carregando...";
    return fmt(v);
  };
  const formatKpiPct = (v) => {
    if (dreNegado) return "Sem acesso";
    if (dreIndisponivel) return "Indisponível";
    if (dreCarregando) return "Carregando...";
    return fmtPct(v);
  };

  const linhasDRE = [
    { label: '(+) Receita Bruta', valor: receitaBruta, destaque: false },
    { label: '(-) CMV / CPV', valor: -cmv, destaque: false },
    { label: '(=) Lucro Bruto', valor: lucroBruto, destaque: true, margem: margemBruta },
    { label: '(-) Despesas Operacionais', valor: -despesasOperacionais, destaque: false },
    { label: '(=) EBITDA / Resultado', valor: ebitda, destaque: true, margem: margemLiquida },
  ];

  const auditarExportacao = async (nome, quantidade, sucesso = true) => {
    try {
      await base44.entities.AuditLog.create({
        acao: sucesso ? "Exportacao" : "Bloqueio",
        modulo: "Financeiro",
        entidade: "RelatorioDRE",
        descricao: sucesso ? `Exportacao CSV do DRE: ${nome}` : `Exportacao bloqueada no DRE: ${nome}`,
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || "Usuario local",
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        dados_novos: { nome, quantidade, filtros },
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar exportacao do DRE:", error);
    }
  };

  const exportarDRE = async (dados, nomeArquivo) => {
    const linhas = Array.isArray(dados) ? dados : [];
    if (exportDisabled) {
      await auditarExportacao(nomeArquivo, linhas.length, false);
      return;
    }
    if (!window.confirm(`Exportar ${linhas.length} linha(s) do DRE (${nomeArquivo})?`)) {
      await auditarExportacao(`${nomeArquivo}: cancelado pelo usuario`, linhas.length, false);
      return;
    }
    const dadosComContexto = linhas.map((linha) => ({
      ...linha,
      group_id: linha.group_id || groupId,
      grupo_id: linha.grupo_id || linha.group_id || groupId,
      empresa_id: linha.empresa_id || empresaId
    }));
    exportarCSV(dadosComContexto, nomeArquivo);
    await auditarExportacao(nomeArquivo, dadosComContexto.length, true);
  };

  return (
    <div className="space-y-6 w-full h-full" data-permission="Financeiro.DRE.visualizar" data-context-required="group-or-company">
      {(!contextoValido || !canViewDRE) && (
        <Alert className="border-amber-300 bg-amber-50">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <AlertDescription>Selecione grupo ou empresa e confirme permissao para visualizar o DRE.</AlertDescription>
        </Alert>
      )}
      {(pedidosError || pagarError) && (
        <Alert className="border-red-300 bg-red-50" data-testid="relatorio-dre-erro">
          <AlertCircle className="h-5 w-5 text-red-600" />
          <AlertDescription>
            {dreNegado
              ? "Acesso negado ao consultar dados do DRE."
              : "Não foi possível carregar os dados do DRE neste momento."}
          </AlertDescription>
        </Alert>
      )}
      {!pedidosError && !pagarError && amostraLimitada && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="relatorio-dre-amostra-limitada">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada ao teto de 500 registros da consulta; totais, gráficos e exportação estão indisponíveis até consulta paginada.
          </AlertDescription>
        </Alert>
      )}
      <FiltrosPeriodoEmpresa filtros={filtros} setFiltros={setFiltros} />

      {/* DRE Resumido */}
      <Card className="border-0 shadow-md">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-center">
            <CardTitle className="text-base">DRE Resumida — {filtros.data_inicio} a {filtros.data_fim}</CardTitle>
            <Button size="sm" variant="outline" onClick={() => exportarDRE(linhasDRE.map(l=>({descricao:l.label, valor:l.valor, margem:l.margem})), 'dre_resumida')} disabled={exportDisabled} data-action="RelatorioDRE.exportarResumo" data-permission="Financeiro.DRE.exportar" data-context-required="group-or-company" data-sensitive="true">
              <Download className="w-3 h-3 mr-1" /> CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {linhasDRE.map((linha, i) => (
              <div key={i} className={`flex items-center justify-between px-4 py-2 rounded-lg ${linha.destaque ? 'bg-slate-100 font-bold' : 'hover:bg-slate-50'}`}>
                <span className={`text-sm ${linha.destaque ? 'text-slate-900 font-bold' : 'text-slate-700'}`}>{linha.label}</span>
                <div className="flex items-center gap-4">
                  {linha.margem !== undefined && (
                    <Badge variant="outline" className={linha.margem >= 0 ? 'text-green-700 border-green-300' : 'text-red-700 border-red-300'}>
                      {formatKpiPct(linha.margem)}
                    </Badge>
                  )}
                  <span className={`text-sm font-semibold ${linha.valor >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {formatKpiMoney(linha.valor)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { testId: 'kpi-dre-receita', label: 'Receita Bruta', value: formatKpiMoney(receitaBruta), icon: TrendingUp, color: 'text-blue-600', bg: 'bg-blue-50' },
          { testId: 'kpi-dre-lucro', label: 'Lucro Bruto', value: formatKpiMoney(lucroBruto), icon: DollarSign, color: lucroBruto>=0?'text-green-600':'text-red-600', bg: lucroBruto>=0?'bg-green-50':'bg-red-50' },
          { testId: 'kpi-dre-ebitda', label: 'EBITDA', value: formatKpiMoney(ebitda), icon: ebitda>=0?TrendingUp:TrendingDown, color: ebitda>=0?'text-green-600':'text-red-600', bg: ebitda>=0?'bg-green-50':'bg-red-50' },
          { testId: 'kpi-dre-margem', label: 'Margem Líquida', value: formatKpiPct(margemLiquida), icon: Percent, color: margemLiquida>=0?'text-purple-600':'text-red-600', bg: 'bg-purple-50' },
        ].map(k => (
          <Card key={k.label} className="border-0 shadow-md">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg ${k.bg} flex items-center justify-center`}>
                <k.icon className={`w-5 h-5 ${k.color}`} />
              </div>
              <div>
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="text-lg font-bold text-slate-900" data-testid={k.testId}>{k.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">DRE Mensal (Receita × CMV × EBITDA)</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarDRE(dreMensal, 'dre_mensal')} disabled={exportDisabled} data-action="RelatorioDRE.exportarMensal" data-permission="Financeiro.DRE.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(dreNegado || dreIndisponivel) ? (
              <p className="text-sm text-slate-500 py-8 text-center" data-testid="relatorio-dre-grafico-indisponivel">
                {dreNegado ? "Sem acesso aos dados do DRE." : "Gráfico indisponível para a amostra atual."}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart data={dreMensal}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                  <Tooltip formatter={v => typeof v === 'number' ? fmt(v) : v} />
                  <Legend />
                  <Bar dataKey="receita" fill="#3b82f6" name="Receita" />
                  <Bar dataKey="cmv" fill="#f59e0b" name="CMV" />
                  <Bar dataKey="despesas" fill="#ef4444" name="Despesas" />
                  <Line type="monotone" dataKey="ebitda" stroke="#10b981" strokeWidth={2} name="EBITDA" dot={{ r: 3 }} />
                  <ReferenceLine y={0} stroke="#64748b" strokeDasharray="4 4" />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle className="text-base">Despesas por Categoria</CardTitle>
              <Button size="sm" variant="outline" onClick={() => exportarDRE(despesasPorCategoria, 'despesas_categoria')} disabled={exportDisabled} data-action="RelatorioDRE.exportarDespesas" data-permission="Financeiro.DRE.exportar" data-context-required="group-or-company" data-sensitive="true">
                <Download className="w-3 h-3 mr-1" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {(dreNegado || dreIndisponivel) ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {dreNegado ? "Sem acesso aos dados do DRE." : "Gráfico indisponível para a amostra atual."}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={despesasPorCategoria} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `R$${(v/1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="categoria" width={130} tick={{ fontSize: 9 }} />
                  <Tooltip formatter={v => fmt(v)} />
                  <Bar dataKey="valor" fill="#ef4444" name="Despesas" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Evolução da Margem Líquida (%)</CardTitle>
          </CardHeader>
          <CardContent>
            {(dreNegado || dreIndisponivel) ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                {dreNegado ? "Sem acesso aos dados do DRE." : "Gráfico indisponível para a amostra atual."}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={dreMensal}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="mes" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
                  <Tooltip formatter={v => `${v}%`} />
                  <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="margem" stroke="#8b5cf6" strokeWidth={2} name="Margem %" dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
