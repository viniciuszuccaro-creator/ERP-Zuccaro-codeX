import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart } from "recharts";
import { Package, TrendingUp, Download, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import ExportMenu from "@/components/ui/ExportMenu";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";

export const RENTABILIDADE_PRODUTO_ENTITY_LIST_CAP = 500;
const SAO_PAULO_TIMEZONE = "America/Sao_Paulo";

export function toRentabilidadeCivilIso(rawValue, { fieldKind = "auto" } = {}) {
  if (rawValue === null || rawValue === undefined || rawValue === "") return null;
  const text = String(rawValue).trim();
  const dateOnlyMatch = text.match(/^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.\d+)?Z)?$/);
  if (dateOnlyMatch && (/^\d{4}-\d{2}-\d{2}$/.test(text) || fieldKind === "date")) {
    const iso = dateOnlyMatch[1];
    const [y, m, d] = iso.split("-").map(Number);
    const probe = new Date(Date.UTC(y, m - 1, d));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      return iso;
    }
    return null;
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SAO_PAULO_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
}

function subtractMonthsCivilIso(civilIso, months) {
  const [y, m, d] = civilIso.split("-").map(Number);
  const targetZeroMonth = m - 1 - (Number(months) || 0);
  const targetYear = y + Math.floor(targetZeroMonth / 12);
  const targetMonth = ((targetZeroMonth % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDay);
  return new Date(Date.UTC(targetYear, targetMonth, clampedDay)).toISOString().slice(0, 10);
}

function toCents(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) : 0;
}

export function computeRentabilidadeProduto({
  produtos = [],
  pedidos = [],
  periodoMeses = 12,
  ordenacao = "margem_valor",
  empresaSelecionadaId = null,
  referenceDate = new Date(),
} = {}) {
  const listaProdutos = Array.isArray(produtos) ? produtos : [];
  const listaPedidos = Array.isArray(pedidos) ? pedidos : [];
  const refIso = referenceDate instanceof Date
    ? referenceDate.toISOString()
    : String(referenceDate || new Date().toISOString());
  const hojeCivil = toRentabilidadeCivilIso(refIso) || toRentabilidadeCivilIso(new Date().toISOString());
  const dataCorteIso = subtractMonthsCivilIso(hojeCivil, periodoMeses);

  const porProduto = {};

  listaPedidos
    .filter((p) => {
      const statusNorm = String(p?.status || "").trim();
      if (statusNorm === "Cancelado" || statusNorm === "Cancelada") return false;
      if (empresaSelecionadaId && p?.empresa_id !== empresaSelecionadaId) return false;
      const civil = toRentabilidadeCivilIso(p?.data_pedido || p?.created_at || p?.created_date);
      return Boolean(civil && civil >= dataCorteIso && civil <= hojeCivil);
    })
    .forEach((pedido) => {
      const itensRevenda = Array.isArray(pedido?.itens_revenda) ? pedido.itens_revenda : [];
      itensRevenda.forEach((item) => {
        const key = item?.produto_id || item?.codigo_sku || item?.descricao;
        if (!key) return;

        if (!porProduto[key]) {
          const produto = listaProdutos.find(
            (prod) => (item?.produto_id && prod?.id === item.produto_id) || (item?.codigo_sku && prod?.codigo === item.codigo_sku)
          );
          porProduto[key] = {
            produto_id: item?.produto_id || produto?.id || key,
            codigo: item?.codigo_sku || produto?.codigo || "",
            descricao: item?.descricao || produto?.descricao || String(key),
            unidade: item?.unidade || produto?.unidade_medida || "",
            classificacao_abc: produto?.classificacao_abc || "Novo",
            grupo: produto?.grupo || "Outros",
            quantidade_vendida: 0,
            receita_centavos: 0,
            custo_centavos: 0,
            receita_total: 0,
            custo_total: 0,
            margem_valor: 0,
            margem_percentual: 0,
            quantidade_pedidos: 0,
            preco_medio_venda: 0,
            custo_medio: Number(produto?.custo_medio) || 0,
            estoque_atual: Number(produto?.estoque_atual) || 0,
            giro_estoque: 0,
          };
        }

        const qtd = Number(item?.quantidade) || 0;
        const receitaItem = item?.valor_item !== undefined && item?.valor_item !== null
          ? Number(item.valor_item) || 0
          : qtd * (Number(item?.preco_unitario) || 0);
        const custoItem = (Number(item?.custo_unitario) || 0) * qtd;

        porProduto[key].quantidade_vendida += qtd;
        porProduto[key].receita_centavos += toCents(receitaItem);
        porProduto[key].custo_centavos += toCents(custoItem);
        porProduto[key].quantidade_pedidos += 1;
      });
    });

  const dados = Object.values(porProduto)
    .map((p) => {
      const margemCentavos = p.receita_centavos - p.custo_centavos;
      const receitaTotal = p.receita_centavos / 100;
      const custoTotal = p.custo_centavos / 100;
      const margemValor = margemCentavos / 100;
      const margemPercentual = p.receita_centavos > 0 ? (margemCentavos / p.receita_centavos) * 100 : 0;
      const precoMedioVenda = p.quantidade_vendida > 0 ? receitaTotal / p.quantidade_vendida : 0;
      const estoqueMedio = p.estoque_atual > 0 ? p.estoque_atual : 1;
      const giroEstoque = p.quantidade_vendida / estoqueMedio;

      return {
        ...p,
        receita_total: receitaTotal,
        custo_total: custoTotal,
        margem_valor: margemValor,
        margem_percentual: margemPercentual,
        preco_medio_venda: precoMedioVenda,
        giro_estoque: giroEstoque,
      };
    })
    .filter((p) => p.receita_centavos > 0)
    .sort((a, b) => {
      let diff = 0;
      if (ordenacao === "margem_valor") diff = b.receita_centavos - b.custo_centavos - (a.receita_centavos - a.custo_centavos);
      else if (ordenacao === "margem_percentual") diff = b.margem_percentual - a.margem_percentual;
      else if (ordenacao === "receita") diff = b.receita_centavos - a.receita_centavos;
      else if (ordenacao === "quantidade") diff = b.quantidade_vendida - a.quantidade_vendida;
      if (diff !== 0) return diff;
      const byName = String(a.descricao || "").localeCompare(String(b.descricao || ""), "pt-BR");
      if (byName !== 0) return byName;
      return String(a.codigo || a.produto_id || "").localeCompare(String(b.codigo || b.produto_id || ""), "pt-BR");
    });

  const totalReceitaCentavos = dados.reduce((sum, p) => sum + p.receita_centavos, 0);
  const totalMargemCentavos = dados.reduce((sum, p) => sum + (p.receita_centavos - p.custo_centavos), 0);
  const totalReceita = totalReceitaCentavos / 100;
  const totalMargem = totalMargemCentavos / 100;
  const margemMediaPonderada = totalReceitaCentavos > 0 ? (totalMargemCentavos / totalReceitaCentavos) * 100 : 0;
  const produtosMargemNegativa = dados.filter((p) => p.margem_percentual < 0);

  const sortedAbc = [...dados].sort(
    (a, b) =>
      b.receita_centavos - a.receita_centavos ||
      String(a.descricao || "").localeCompare(String(b.descricao || ""), "pt-BR") ||
      String(a.produto_id || "").localeCompare(String(b.produto_id || ""), "pt-BR")
  );
  let acumuladoCentavos = 0;
  const curvaAbcData = sortedAbc
    .map((p, idx) => {
      acumuladoCentavos += p.receita_centavos;
      const percentualAcumulado = totalReceitaCentavos > 0 ? (acumuladoCentavos / totalReceitaCentavos) * 100 : 0;
      let classe = "C";
      if (percentualAcumulado <= 80) classe = "A";
      else if (percentualAcumulado <= 95) classe = "B";
      return {
        produto: String(p.descricao || "").substring(0, 20),
        receita: p.receita_total,
        percentualAcumulado,
        classe,
        posicao: idx + 1,
      };
    })
    .slice(0, 30);

  return {
    dados,
    top20: dados.slice(0, 20),
    totalReceita,
    totalMargem,
    margemMediaPonderada,
    produtosMargemNegativa,
    curvaAbcData,
  };
}

export default function RentabilidadeProduto({ empresaId }) {
  const [periodo, setPeriodo] = useState(12);
  const [ordenacao, setOrdenacao] = useState("margem_valor");
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaSelecionadaId = contexto === "grupo" ? null : (empresaId || empresaAtual?.id || null);
  const escopoId = empresaSelecionadaId || groupId || "sem-contexto";
  const contextoValido = Boolean(groupId || empresaSelecionadaId);
  const scopeKey = `${user?.id || "anon"}:${contexto || "empresa"}:${escopoId}`;
  const canViewRentabilidade = hasPermission("Comercial", "Rentabilidade", "visualizar") ||
    hasPermission("Comercial", "Relatorios", "visualizar") ||
    hasPermission("Financeiro", "Relatorios", "visualizar") ||
    hasPermission("Comercial", null, "visualizar");

  const {
    data: produtos = [],
    isLoading: loadingProdutos,
    isError: errorProdutos,
    error: produtosError,
    refetch: refetchProdutos,
  } = useQuery({
    queryKey: ["produtos", "rentabilidade-produto", scopeKey],
    queryFn: async () => {
      const result = await filterInContext("Produto", {}, "descricao", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRentabilidade,
  });

  const {
    data: pedidos = [],
    isLoading: loadingPedidos,
    isError: errorPedidos,
    error: pedidosError,
    refetch: refetchPedidos,
  } = useQuery({
    queryKey: ["pedidos", "rentabilidade-produto", scopeKey],
    queryFn: async () => {
      const result = await filterInContext("Pedido", {}, "-data_pedido", 9999);
      return Array.isArray(result) ? result : [];
    },
    enabled: contextoValido && canViewRentabilidade,
  });

  const isLoading = loadingProdutos || loadingPedidos;
  const isError = errorProdutos || errorPedidos;
  const queryError = produtosError || pedidosError;
  const amostraTruncada =
    produtos.length >= RENTABILIDADE_PRODUTO_ENTITY_LIST_CAP ||
    pedidos.length >= RENTABILIDADE_PRODUTO_ENTITY_LIST_CAP;

  const {
    dados,
    top20,
    totalReceita,
    totalMargem,
    margemMediaPonderada,
    produtosMargemNegativa,
    curvaAbcData,
  } = useMemo(
    () => computeRentabilidadeProduto({
      produtos,
      pedidos,
      periodoMeses: periodo,
      ordenacao,
      empresaSelecionadaId,
    }),
    [produtos, pedidos, periodo, ordenacao, empresaSelecionadaId]
  );

  const curvaABC = () => curvaAbcData;

  if (isLoading) {
    return (
      <div className="w-full h-48 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!contextoValido || !canViewRentabilidade) {
    return (
      <div className="space-y-4 w-full" data-permission="Comercial.Rentabilidade.visualizar" data-context-required="group-or-company">
        <Alert className={contextoValido ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900"}>
          <AlertCircle className="h-5 w-5" />
          <AlertDescription>
            {!contextoValido
              ? "Selecione grupo ou empresa para visualizar rentabilidade por produto."
              : "Acesso negado: seu perfil não possui permissão para visualizar rentabilidade por produto."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-4 w-full" data-permission="Comercial.Rentabilidade.visualizar" data-context-required="group-or-company">
        <Alert className="border-red-300 bg-red-50 text-red-900">
          <AlertCircle className="h-5 w-5" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>Falha ao carregar rentabilidade por produto: {queryError?.message || "Erro desconhecido"}.</span>
            <Button type="button" variant="outline" size="sm" onClick={() => { refetchProdutos(); refetchPedidos(); }}>
              Tentar novamente
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full h-full" data-permission="Comercial.Rentabilidade.visualizar" data-context-required="group-or-company">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {RENTABILIDADE_PRODUTO_ENTITY_LIST_CAP} registros retornados pela API. Os totais exibidos podem estar parciais e a exportação foi bloqueada.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Rentabilidade por Produto (Curva ABC)</h2>
          <p className="text-sm text-slate-600">Classificação ABC de produtos</p>
        </div>
        <div className="flex gap-3">
          <select
            value={periodo}
            onChange={(e) => setPeriodo(parseInt(e.target.value, 10))}
            className="border rounded-lg px-3 py-2"
          >
            <option value={3}>3 meses</option>
            <option value={6}>6 meses</option>
            <option value={12}>12 meses</option>
            <option value={24}>24 meses</option>
          </select>
          <select
            value={ordenacao}
            onChange={(e) => setOrdenacao(e.target.value)}
            className="border rounded-lg px-3 py-2"
          >
            <option value="margem_valor">Margem (R$)</option>
            <option value="margem_percentual">Margem (%)</option>
            <option value="receita">Receita</option>
            <option value="quantidade">Quantidade</option>
          </select>
          <ExportMenu
            data={dados.map((p) => ({
              "Código": p.codigo,
              "Produto": p.descricao,
              "ABC": p.classificacao_abc,
              "Qtd Vendida": p.quantidade_vendida.toFixed(2),
              "Receita Total": `R$ ${p.receita_total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
              "Custo Total": `R$ ${p.custo_total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
              "Margem R$": `R$ ${p.margem_valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
              "Margem %": `${p.margem_percentual.toFixed(1)}%`,
              "Preço Médio": `R$ ${p.preco_medio_venda.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
              "Pedidos": p.quantidade_pedidos,
              "Giro Estoque": p.giro_estoque.toFixed(2),
              PeriodoMeses: periodo,
              Ordenacao: ordenacao,
              group_id: groupId,
              grupo_id: groupId,
              empresa_id: empresaSelecionadaId,
            }))}
            fileName="rentabilidade_produtos"
            title="Rentabilidade por Produto - Curva ABC"
            module="Comercial"
            section="Rentabilidade"
            action="exportar"
            disabled={!contextoValido || !canViewRentabilidade || isError || amostraTruncada}
          />
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Total Produtos Vendidos</p>
              <p className="text-2xl font-bold text-blue-600">{dados.length}</p>
              <p className="text-xs text-slate-500 mt-1">no período</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Receita Total</p>
              <p className="text-2xl font-bold text-green-600">
                R$ {totalReceita.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Margem Média</p>
              <p className="text-2xl font-bold text-purple-600">
                {margemMediaPonderada.toFixed(1)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                R$ {totalMargem.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className={`border-0 shadow-md ${produtosMargemNegativa.length > 0 ? 'bg-red-50 border-red-200' : ''}`}>
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-red-700">Produtos com Margem Negativa</p>
              <p className="text-2xl font-bold text-red-600">{produtosMargemNegativa.length}</p>
              {produtosMargemNegativa.length > 0 && (
                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Requer atenção
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Comparativo Receita x Custo x Margem */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Receita x Custo x Margem (Top 20)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <ComposedChart data={top20}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="descricao" angle={-45} textAnchor="end" height={120} fontSize={10} />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip
                  formatter={(value, name) => {
                    if (name === 'Margem %') return `${Number(value).toFixed(1)}%`;
                    return `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                  }}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="receita_total" fill="#10b981" name="Receita" />
                <Bar yAxisId="left" dataKey="custo_total" fill="#ef4444" name="Custo" />
                <Line yAxisId="right" type="monotone" dataKey="margem_percentual" stroke="#8b5cf6" strokeWidth={2} name="Margem %" />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Curva ABC */}
        <Card className="border-0 shadow-md">
          <CardHeader>
            <CardTitle>Curva ABC - Participação na Receita</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={curvaABC()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="posicao" label={{ value: 'Produtos (ordenados)', position: 'insideBottom', offset: -5 }} />
                <YAxis label={{ value: '% Acumulado', angle: -90, position: 'insideLeft' }} />
                <Tooltip
                  formatter={(value, name) => {
                    if (name === '% Acumulado') return `${Number(value).toFixed(1)}%`;
                    return `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="percentualAcumulado" stroke="#3b82f6" strokeWidth={3} name="% Acumulado" />
                {/* Linhas de referência ABC */}
                <Line dataKey={() => 80} stroke="#10b981" strokeDasharray="5 5" name="Classe A (80%)" strokeWidth={1} dot={false} />
                <Line dataKey={() => 95} stroke="#f59e0b" strokeDasharray="5 5" name="Classe B (95%)" strokeWidth={1} dot={false} />
              </LineChart>
            </ResponsiveContainer>

            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-xs text-blue-700">Classe A (0-80%)</p>
                <p className="font-bold text-blue-900">
                  {curvaABC().filter(c => c.classe === 'A').length} produtos
                </p>
                <p className="text-xs text-blue-600 mt-1">80% da receita</p>
              </div>
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-xs text-green-700">Classe B (80-95%)</p>
                <p className="font-bold text-green-900">
                  {curvaABC().filter(c => c.classe === 'B').length} produtos
                </p>
                <p className="text-xs text-green-600 mt-1">15% da receita</p>
              </div>
              <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="text-xs text-yellow-700">Classe C (95-100%)</p>
                <p className="font-bold text-yellow-900">
                  {curvaABC().filter(c => c.classe === 'C').length} produtos
                </p>
                <p className="text-xs text-yellow-600 mt-1">5% da receita</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertas de Produtos com Problema */}
      {produtosMargemNegativa.length > 0 && (
        <Card className="border-0 shadow-md bg-red-50 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-8 h-8 text-red-600" />
              <div>
                <p className="font-semibold text-red-900">⚠️ Produtos com Margem Negativa</p>
                <p className="text-sm text-red-700">
                  {produtosMargemNegativa.length} produto(s) estão vendendo abaixo do custo
                </p>
                <p className="text-xs text-red-600 mt-1">
                  Produtos: {produtosMargemNegativa.slice(0, 3).map(p => p.descricao).join(', ')}
                  {produtosMargemNegativa.length > 3 && ` e mais ${produtosMargemNegativa.length - 3}...`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabela Detalhada */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Análise Detalhada - Top 20 Produtos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>#</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>ABC</TableHead>
                  <TableHead className="text-right">Qtd Vendida</TableHead>
                  <TableHead className="text-right">Receita</TableHead>
                  <TableHead className="text-right">Custo</TableHead>
                  <TableHead className="text-right">Margem R$</TableHead>
                  <TableHead className="text-right">Margem %</TableHead>
                  <TableHead className="text-right">Preço Médio</TableHead>
                  <TableHead className="text-right">Giro</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {top20.map((produto, idx) => (
                  <TableRow key={idx} className={`hover:bg-slate-50 ${produto.margem_percentual < 0 ? 'bg-red-50' : ''}`}>
                    <TableCell>
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white ${
                        idx < 3 ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 'bg-slate-400'
                      }`}>
                        {idx + 1}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-slate-500">{produto.codigo || '-'}</TableCell>
                    <TableCell className="font-medium">{produto.descricao}</TableCell>
                    <TableCell>
                      <Badge className={
                        produto.classificacao_abc === 'A' ? 'bg-blue-100 text-blue-700' :
                        produto.classificacao_abc === 'B' ? 'bg-green-100 text-green-700' :
                        produto.classificacao_abc === 'C' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-slate-100 text-slate-700'
                      }>
                        {produto.classificacao_abc}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {produto.quantidade_vendida.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} {produto.unidade}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-green-600">
                      R$ {produto.receita_total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right text-red-600">
                      R$ {produto.custo_total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className={`text-right font-bold ${produto.margem_valor >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
                      R$ {produto.margem_valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className={`text-right font-bold ${produto.margem_percentual >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {produto.margem_percentual.toFixed(1)}%
                    </TableCell>
                    <TableCell className="text-right">
                      R$ {produto.preco_medio_venda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline">{produto.giro_estoque.toFixed(1)}x</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
