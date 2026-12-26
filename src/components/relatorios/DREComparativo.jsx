import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { format, subMonths } from "date-fns";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";

import ExportMenu from "@/components/ui/ExportMenu";

export const DRE_COMP_ENTITY_LIST_CAP = 500;

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const SQL_UTC_MIDNIGHT_RE = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;
const SAO_PAULO_MONTH_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
});

export function resolveDreCompCivilMonth(raw, fieldKind = "date") {
  if (!raw) return "";
  const text = String(raw).trim();
  const dateMatch = DATE_ONLY_RE.exec(text);
  if (dateMatch) return `${dateMatch[1]}-${dateMatch[2]}`;
  if (fieldKind !== "timestamp") {
    const sqlMatch = SQL_UTC_MIDNIGHT_RE.exec(text);
    if (sqlMatch) return sqlMatch[1].slice(0, 7);
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return "";
  const parts = SAO_PAULO_MONTH_FMT.formatToParts(parsed);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return year && month ? `${year}-${month}` : "";
}

const isCancelado = (item) =>
  String(item?.status || "").trim().toLowerCase() === "cancelado";

const isForbiddenError = (err) => {
  const status = err?.status || err?.response?.status || err?.data?.status;
  if (status === 403 || status === 401) return true;
  const msg = String(err?.message || "").toLowerCase();
  return msg.includes("403") || msg.includes("401") || msg.includes("forbidden") || msg.includes("sem acesso") || msg.includes("permiss");
};

const toCents = (val) => Math.round(Number(val || 0) * 100);

export function computeDreComparativo({
  pedidos = [],
  contasPagar = [],
  contasReceber = [],
  periodo = "3",
  empresaId = null,
  referenceDate = new Date(),
} = {}) {
  const pedidosList = Array.isArray(pedidos) ? pedidos : [];
  const pagarList = Array.isArray(contasPagar) ? contasPagar : [];
  const receberList = Array.isArray(contasReceber) ? contasReceber : [];
  const amostraLimitada =
    pedidosList.length >= DRE_COMP_ENTITY_LIST_CAP
    || pagarList.length >= DRE_COMP_ENTITY_LIST_CAP
    || receberList.length >= DRE_COMP_ENTITY_LIST_CAP;

  const meses = Math.max(1, parseInt(String(periodo), 10) || 3);
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  const baseMonthDate = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const dados = [];

  for (let i = meses - 1; i >= 0; i--) {
    const dataRef = subMonths(baseMonthDate, i);
    const mesRef = format(dataRef, "yyyy-MM");
    const mesNome = format(dataRef, "MMM/yy");

    const pedidosMes = pedidosList.filter((p) => {
      if (!p) return false;
      if (empresaId && p.empresa_id && p.empresa_id !== empresaId) return false;
      if (p.status !== "Faturado" && p.status !== "Entregue") return false;
      const rawDate = p.data_pedido || p.created_at || p.created_date;
      const mesPedido = resolveDreCompCivilMonth(rawDate, p.data_pedido ? "date" : "timestamp");
      return mesPedido === mesRef;
    });

    const receitaBrutaCents = pedidosMes.reduce((sum, p) => sum + toCents(p.valor_total), 0);
    const cpvCents = pedidosMes.reduce((sum, p) => sum + toCents(p.custo_total), 0);

    const despesasCents = pagarList
      .filter((c) => {
        if (!c || isCancelado(c)) return false;
        if (empresaId && c.empresa_id && c.empresa_id !== empresaId) return false;
        const rawDate = c.data_emissao || c.data_vencimento || c.created_at || c.created_date;
        const fieldKind = (c.data_emissao || c.data_vencimento) ? "date" : "timestamp";
        return resolveDreCompCivilMonth(rawDate, fieldKind) === mesRef;
      })
      .reduce((sum, c) => sum + toCents(c.valor), 0);

    const receitaLiquidaCents = Math.round(receitaBrutaCents * 0.92);
    const lucroBrutoCents = receitaLiquidaCents - cpvCents;
    const lucroLiquidoCents = lucroBrutoCents - despesasCents;

    const receitaBruta = receitaBrutaCents / 100;
    const receitaLiquida = receitaLiquidaCents / 100;
    const cpv = cpvCents / 100;
    const lucroBruto = lucroBrutoCents / 100;
    const despesas = despesasCents / 100;
    const lucroLiquido = lucroLiquidoCents / 100;

    dados.push({
      mes: mesNome,
      mesCompleto: mesRef,
      receitaBruta,
      receitaLiquida,
      cpv,
      lucroBruto,
      despesas,
      lucroLiquido,
      margemBruta: receitaLiquidaCents > 0 ? (lucroBrutoCents / receitaLiquidaCents) * 100 : 0,
      margemLiquida: receitaLiquidaCents > 0 ? (lucroLiquidoCents / receitaLiquidaCents) * 100 : 0,
    });
  }

  return {
    dadosComparativos: dados,
    amostraLimitada,
  };
}

export default function DREComparativo({ empresaId, windowMode = false }) {
  const [periodo, setPeriodo] = useState("3"); // 3, 6, 12 meses
  const [tipoGrafico, setTipoGrafico] = useState("linha");
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = empresaId || empresaAtual?.id || null;
  const contextoValido = Boolean(empresaSelecionadaId || groupId);
  const contextKey = `${user?.id || "anon"}:${groupId || "sem-grupo"}:${empresaSelecionadaId || "grupo"}`;
  const canViewDRE = hasPermission("Financeiro", "DRE", "visualizar") ||
    hasPermission("Financeiro", "Relatorios", "visualizar") ||
    hasPermission("Financeiro", null, "visualizar");
  const canExportDRE = hasPermission("Financeiro", "DRE", "exportar") ||
    hasPermission("Financeiro", "Relatorios", "exportar") ||
    hasPermission("Financeiro", null, "exportar");

  const {
    data: contasReceber = [],
    isLoading: receberLoading,
    isError: receberError,
    error: receberErrorObj,
  } = useQuery({
    queryKey: ['contasReceber', 'dre-comparativo', contextKey],
    queryFn: () => filterInContext('ContaReceber', {}, '-data_emissao', 9999),
    enabled: contextoValido && canViewDRE,
  });

  const {
    data: contasPagar = [],
    isLoading: pagarLoading,
    isError: pagarError,
    error: pagarErrorObj,
  } = useQuery({
    queryKey: ['contasPagar', 'dre-comparativo', contextKey],
    queryFn: () => filterInContext('ContaPagar', {}, '-data_emissao', 9999),
    enabled: contextoValido && canViewDRE,
  });

  const {
    data: pedidos = [],
    isLoading: pedidosLoading,
    isError: pedidosError,
    error: pedidosErrorObj,
  } = useQuery({
    queryKey: ['pedidos', 'dre-comparativo', contextKey],
    queryFn: () => filterInContext('Pedido', {}, '-data_pedido', 9999),
    enabled: contextoValido && canViewDRE,
  });

  const { dadosComparativos, amostraLimitada } = computeDreComparativo({
    pedidos,
    contasPagar,
    contasReceber,
    periodo,
    empresaId: empresaSelecionadaId,
  });

  const dreNegado = !canViewDRE
    || (receberError && isForbiddenError(receberErrorObj))
    || (pagarError && isForbiddenError(pagarErrorObj))
    || (pedidosError && isForbiddenError(pedidosErrorObj));
  const dreIndisponivel = !dreNegado && (receberError || pagarError || pedidosError || amostraLimitada);
  const dreCarregando = !dreNegado && !dreIndisponivel && (receberLoading || pagarLoading || pedidosLoading);
  const exportDisabled = !contextoValido || !canExportDRE || dreNegado || dreIndisponivel || dreCarregando;

  const formatKpiMoney = (v) => {
    if (dreNegado) return "Sem acesso";
    if (dreIndisponivel || !contextoValido) return "Indisponível";
    if (dreCarregando) return "Carregando...";
    return `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  // Calcular variações mês a mês
  const calcularVariacao = (mes, campo) => {
    const idx = dadosComparativos.findIndex(d => d.mes === mes);
    if (idx <= 0) return null;
    
    const atual = dadosComparativos[idx][campo];
    const anterior = dadosComparativos[idx - 1][campo];
    
    if (anterior === 0) return null;
    return ((atual - anterior) / anterior) * 100;
  };

  /** @type {Partial<(typeof dadosComparativos)[number]>} */
  const ultimoMes = dadosComparativos[dadosComparativos.length - 1] || {};
  /** @type {Partial<(typeof dadosComparativos)[number]>} */
  const penultimoMes = dadosComparativos[dadosComparativos.length - 2] || {};

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-6";

  return (
    <div className={containerClass} data-permission="Financeiro.DRE.visualizar" data-context-required="group-or-company">
      <div className={windowMode ? "p-6 space-y-6 flex-1 overflow-auto" : "space-y-6"}>
      {(!contextoValido || dreNegado) && (
        <Alert className="border-amber-300 bg-amber-50" data-permission="Financeiro.DRE.visualizar" data-context-required="group-or-company">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            {dreNegado && contextoValido
              ? "Sem acesso para visualizar o DRE comparativo neste contexto."
              : "Selecione grupo ou empresa e confirme permissao para visualizar o DRE comparativo."}
          </AlertDescription>
        </Alert>
      )}
      {contextoValido && !dreNegado && (receberError || pagarError || pedidosError) && (
        <Alert className="border-red-300 bg-red-50" data-testid="dre-comparativo-erro">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <AlertDescription>Indisponível: não foi possível carregar os dados completos do DRE comparativo.</AlertDescription>
        </Alert>
      )}
      {contextoValido && !dreNegado && !receberError && !pagarError && !pedidosError && amostraLimitada && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="dre-comparativo-amostra-limitada">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada ao teto de {DRE_COMP_ENTITY_LIST_CAP} registros da API. Totais e exportação estão bloqueados para evitar divergência.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">DRE Comparativo Multi-Períodos</h2>
          <p className="text-sm text-slate-600">Análise comparativa de desempenho com IA</p>
        </div>
        <div className="flex gap-3">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">3 meses</SelectItem>
              <SelectItem value="6">6 meses</SelectItem>
              <SelectItem value="12">12 meses</SelectItem>
            </SelectContent>
          </Select>
          <Select value={tipoGrafico} onValueChange={setTipoGrafico}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="linha">Linha</SelectItem>
              <SelectItem value="barra">Barra</SelectItem>
            </SelectContent>
          </Select>
          <ExportMenu 
            data={dadosComparativos.map(d => ({
              Mês: d.mes,
              'Receita Bruta': d.receitaBruta,
              'Receita Líquida': d.receitaLiquida,
              CPV: d.cpv,
              'Lucro Bruto': d.lucroBruto,
              Despesas: d.despesas,
              'Lucro Líquido': d.lucroLiquido,
              'Margem Bruta %': d.margemBruta,
              'Margem Líquida %': d.margemLiquida,
              group_id: groupId,
              grupo_id: groupId,
              empresa_id: empresaSelecionadaId,
            }))} 
            fileName="dre_comparativo" 
            title="DRE Comparativo Multi-Períodos"
            module="Financeiro"
            section="DRE"
            action="exportar"
            disabled={exportDisabled}
          />
        </div>
      </div>

      {/* KPIs Último Mês */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Receita Líquida</p>
                <p className="text-2xl font-bold text-blue-600" data-testid="kpi-drecomp-receita">
                  {formatKpiMoney(ultimoMes.receitaLiquida)}
                </p>
                {!dreNegado && !dreIndisponivel && !dreCarregando && Boolean(penultimoMes.receitaLiquida) && (
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    {calcularVariacao(ultimoMes.mes, 'receitaLiquida') > 0 ? (
                      <TrendingUp className="w-3 h-3 text-green-600" />
                    ) : (
                      <TrendingDown className="w-3 h-3 text-red-600" />
                    )}
                    {Math.abs(calcularVariacao(ultimoMes.mes, 'receitaLiquida') || 0).toFixed(1)}% vs mês anterior
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Lucro Bruto</p>
              <p className="text-2xl font-bold text-green-600" data-testid="kpi-drecomp-lucro-bruto">
                {formatKpiMoney(ultimoMes.lucroBruto)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Margem: {(ultimoMes.margemBruta || 0).toFixed(1)}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Despesas</p>
              <p className="text-2xl font-bold text-orange-600" data-testid="kpi-drecomp-despesas">
                {formatKpiMoney(ultimoMes.despesas)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {((ultimoMes.despesas / ultimoMes.receitaLiquida) * 100 || 0).toFixed(1)}% da receita
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Lucro Líquido</p>
              <p className={`text-2xl font-bold ${ultimoMes.lucroLiquido >= 0 ? 'text-emerald-600' : 'text-red-600'}`} data-testid="kpi-drecomp-lucro-liquido">
                {formatKpiMoney(ultimoMes.lucroLiquido)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Margem: {(ultimoMes.margemLiquida || 0).toFixed(1)}%
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Evolução */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Evolução Financeira</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            {tipoGrafico === "linha" ? (
              <LineChart data={dadosComparativos}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mes" />
                <YAxis />
                <Tooltip
                  formatter={(value) => `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                />
                <Legend />
                <Line type="monotone" dataKey="receitaLiquida" stroke="#3b82f6" name="Receita Líquida" strokeWidth={2} />
                <Line type="monotone" dataKey="lucroBruto" stroke="#10b981" name="Lucro Bruto" strokeWidth={2} />
                <Line type="monotone" dataKey="lucroLiquido" stroke="#8b5cf6" name="Lucro Líquido" strokeWidth={2} />
              </LineChart>
            ) : (
              <BarChart data={dadosComparativos}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mes" />
                <YAxis />
                <Tooltip
                  formatter={(value) => `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                />
                <Legend />
                <Bar dataKey="receitaLiquida" fill="#3b82f6" name="Receita Líquida" />
                <Bar dataKey="lucroBruto" fill="#10b981" name="Lucro Bruto" />
                <Bar dataKey="lucroLiquido" fill="#8b5cf6" name="Lucro Líquido" />
              </BarChart>
            )}
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tabela Comparativa */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Tabela Comparativa Detalhada</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Mês</TableHead>
                  <TableHead className="text-right">Receita Bruta</TableHead>
                  <TableHead className="text-right">Receita Líquida</TableHead>
                  <TableHead className="text-right">CPV</TableHead>
                  <TableHead className="text-right">Lucro Bruto</TableHead>
                  <TableHead className="text-right">Despesas</TableHead>
                  <TableHead className="text-right">Lucro Líquido</TableHead>
                  <TableHead className="text-right">Margem %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dadosComparativos.map((mes, idx) => {
                  const variacao = calcularVariacao(mes.mes, 'lucroLiquido');
                  return (
                    <TableRow key={idx} className="hover:bg-slate-50">
                      <TableCell className="font-medium">{mes.mes}</TableCell>
                      <TableCell className="text-right">
                        R$ {mes.receitaBruta.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        R$ {mes.receitaLiquida.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right text-red-600">
                        R$ {mes.cpv.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right text-green-600 font-semibold">
                        R$ {mes.lucroBruto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right text-orange-600">
                        R$ {mes.despesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className={`text-right font-bold ${mes.lucroLiquido >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        R$ {mes.lucroLiquido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        {variacao !== null && (
                          <span className="text-xs ml-2">
                            {variacao > 0 ? '+' : ''}{variacao.toFixed(1)}%
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="text-xs">
                          <div>Bruta: {mes.margemBruta.toFixed(1)}%</div>
                          <div>Líquida: {mes.margemLiquida.toFixed(1)}%</div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
