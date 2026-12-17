import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Package, Clock, CheckCircle, TrendingUp, AlertTriangle } from "lucide-react";

export const PRODUCAO_LAUNCHPAD_ENTITY_LIST_CAP = 500;

export function computeKPIsProducao(ordensProducao = [], { totalOficial = null } = {}) {
  const lista = Array.isArray(ordensProducao) ? ordensProducao : [];
  const totalOPs = typeof totalOficial === "number" && Number.isFinite(totalOficial) && totalOficial >= 0
    ? totalOficial
    : lista.length;
  const opsLiberadas = lista.filter((op) => op?.status === "Liberada").length;
  const opsEmProducao = lista.filter((op) =>
    ["Em Corte", "Em Dobra", "Em Armação", "Em Produção"].includes(op?.status)
  ).length;
  const opsFinalizadas = lista.filter((op) => op?.status === "Finalizada").length;

  return {
    totalOPs,
    opsLiberadas,
    opsEmProducao,
    opsFinalizadas,
  };
}

export default function KPIsProducao({
  totalOPs,
  opsLiberadas,
  opsEmProducao,
  opsFinalizadas,
  isLoading = false,
  isError = false,
  errorMessage = "",
  onRetry = null,
  amostraTruncada = false,
}) {
  if (isLoading) {
    return (
      <div className="w-full py-6 text-center text-sm text-slate-500">
        Carregando indicadores de produção...
      </div>
    );
  }

  if (isError) {
    return (
      <Alert className="border-red-300 bg-red-50 text-red-900">
        <AlertTriangle className="w-4 h-4" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
          <span>Falha ao carregar indicadores de produção: {errorMessage || "Erro desconhecido"}.</span>
          {typeof onRetry === "function" && (
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              Tentar novamente
            </Button>
          )}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-2">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription>
            Amostra limitada aos primeiros {PRODUCAO_LAUNCHPAD_ENTITY_LIST_CAP} registros retornados pela API. Os totais por estágio podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Total OPs</CardTitle>
            <Package className="w-4 h-4 text-orange-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-orange-600">{totalOPs}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-yellow-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Liberadas</CardTitle>
            <Clock className="w-4 h-4 text-yellow-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-yellow-700">{opsLiberadas}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-blue-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Produção</CardTitle>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-blue-700">{opsEmProducao}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-green-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Finalizadas</CardTitle>
            <CheckCircle className="w-4 h-4 text-green-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-green-700">{opsFinalizadas}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}