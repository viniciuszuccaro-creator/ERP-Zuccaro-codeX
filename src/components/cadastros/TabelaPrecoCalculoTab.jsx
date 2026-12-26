import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calculator, Sparkles, Loader2 } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function TabelaPrecoCalculoTab({
  regraCalculo = { base: "custo_medio", tipo: "markup", valor: 30, aplicar_por_setor: false, markup_por_setor: {} },
  setRegraCalculo,
  calculando = false,
  itensTabela = [],
  handleRecalcularPrecos,
  handleSugerirPrecosIA,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean" ? podeEditar : !permLoading && Boolean(canEdit?.("Cadastros"));

  const listaItens = Array.isArray(itensTabela) ? itensTabela : [];

  return (
    <>
      <Alert className="border-purple-200 bg-purple-50">
        <Sparkles className="w-4 h-4 mr-2 text-purple-600" />
        <AlertDescription className="text-sm text-purple-900">
          <strong>PriceBrain 3.0:</strong> IA analisa Setor + Grupo + Marca e sugere markup diferenciado
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader className="bg-slate-50 border-b pb-3">
          <CardTitle className="text-base">Motor de Cálculo Manual</CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Base de Cálculo</label>
            <select
              disabled={!allowEditar}
              value={regraCalculo.base || "custo_medio"}
              onChange={(e) => setRegraCalculo?.({ ...regraCalculo, base: e.target.value })}
              className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            >
              <option value="custo_medio">Custo Médio (Estoque)</option>
              <option value="custo_aquisicao">Último Custo de Aquisição</option>
              <option value="custo_base">Custo Base Personalizado</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Tipo de Cálculo</label>
            <select
              disabled={!allowEditar}
              value={regraCalculo.tipo || "markup"}
              onChange={(e) => setRegraCalculo?.({ ...regraCalculo, tipo: e.target.value })}
              className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            >
              <option value="markup">Markup (%)</option>
              <option value="margem">Margem Desejada (%)</option>
              <option value="valor_fixo">Valor Fixo (R$)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {regraCalculo.tipo === "markup" && "Percentual de Markup (%)"}
              {regraCalculo.tipo === "margem" && "Margem Desejada (%)"}
              {regraCalculo.tipo === "valor_fixo" && "Valor a Adicionar (R$)"}
            </label>
            <input
              type="number"
              step="0.01"
              disabled={!allowEditar}
              value={regraCalculo.valor ?? 0}
              onChange={(e) => setRegraCalculo?.({ ...regraCalculo, valor: parseFloat(e.target.value) || 0 })}
              placeholder="30"
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
            <p className="text-xs text-slate-500 mt-1">
              {regraCalculo.tipo === "markup" && "Preço = Custo × (1 + Markup%)"}
              {regraCalculo.tipo === "margem" && "Preço = Custo ÷ (1 - Margem%)"}
              {regraCalculo.tipo === "valor_fixo" && "Preço = Custo + Valor"}
            </p>
          </div>

          <button
            type="button"
            data-testid="btn-recalcular-tabela"
            onClick={handleRecalcularPrecos}
            disabled={!allowEditar || calculando || listaItens.length === 0}
            className="w-full h-9 px-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
          >
            {calculando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Calculator className="w-4 h-4 mr-2" />}
            Recalcular Todos os Preços
          </button>
        </CardContent>
      </Card>

      <Card className="border-purple-200 bg-purple-50">
        <CardHeader className="bg-purple-100 border-b pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-700" />
            IA PriceBrain 3.0 - Precificação Inteligente
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          <Alert className="border-purple-300 bg-white">
            <AlertDescription className="text-xs text-purple-900">
              A IA analisa Setor + Grupo + Marca e sugere markup diferenciado por categoria
            </AlertDescription>
          </Alert>

          <button
            type="button"
            data-testid="btn-sugerir-ia-tabela"
            onClick={handleSugerirPrecosIA}
            disabled={!allowEditar || calculando || listaItens.length === 0}
            className="w-full h-9 px-4 rounded-md bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
          >
            {calculando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            Sugerir Preços com IA
          </button>

          {regraCalculo.aplicar_por_setor &&
            regraCalculo.markup_por_setor &&
            Object.keys(regraCalculo.markup_por_setor).length > 0 && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-3">
                  <p className="text-xs font-semibold text-green-900 mb-2">Markup por Setor (IA):</p>
                  <div className="space-y-1">
                    {Object.entries(regraCalculo.markup_por_setor).map(([setor, markup]) => (
                      <div key={setor} className="flex justify-between text-xs">
                        <span className="text-green-800">{setor}</span>
                        <span className="font-bold text-green-900">{Number(markup || 0).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
        </CardContent>
      </Card>

      {listaItens.length > 0 && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Preview - Primeiros 5 Produtos</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              {listaItens.slice(0, 5).map((item, idx) => (
                <div key={item.produto_id || idx} className="p-2 bg-white rounded border text-sm">
                  <p className="font-semibold">{item.produto_descricao}</p>
                  <div className="flex gap-2 mt-1 flex-wrap">
                    {item.setor_atividade_nome && (
                      <Badge className="bg-indigo-100 text-indigo-700 text-xs">{item.setor_atividade_nome}</Badge>
                    )}
                    {item.grupo_produto_nome && (
                      <Badge className="bg-cyan-100 text-cyan-700 text-xs">{item.grupo_produto_nome}</Badge>
                    )}
                  </div>
                  <div className="flex gap-4 mt-1 text-xs">
                    <span>Custo: {formatBRL(item.custo_base)}</span>
                    <span className="text-green-700 font-semibold">Preço: {formatBRL(item.preco)}</span>
                    <span>Margem: {Number(item.margem_percentual || 0).toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
