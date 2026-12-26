import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { TrendingUp, DollarSign, Target, BarChart3, AlertTriangle } from "lucide-react";

export default function KPIsCRM({
  oportunidadesAbertas = 0,
  totalOportunidades = 0,
  valorPipeline = 0,
  valorPonderado = 0,
  taxaConversao = "0.0",
  isLoading = false,
  isError = false,
  errorMessage = "",
  amostraTruncada = false,
  onRetry = null,
}) {
  if (isLoading) {
    return (
      <div className="p-3 text-xs text-slate-500 border rounded bg-slate-50">
        Carregando indicadores do CRM...
      </div>
    );
  }

  if (isError) {
    return (
      <Alert className="border-red-300 bg-red-50 text-red-900">
        <AlertTriangle className="w-4 h-4 text-red-600" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>Falha ao carregar indicadores do CRM{errorMessage ? `: ${errorMessage}` : ""}.</span>
          {onRetry && (
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              Tentar novamente
            </Button>
          )}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-1.5">
      {amostraTruncada && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900 py-1.5">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription className="text-xs">
            Amostra limitada às primeiras 500 oportunidades retornadas pela API. Os totais podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Abertas</CardTitle>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-blue-600">{oportunidadesAbertas}</div>
            <p className="text-xs text-slate-500">de {totalOportunidades}</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Pipeline</CardTitle>
            <DollarSign className="w-4 h-4 text-green-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-xl font-bold text-green-600">
              {valorPipeline > 1000 ? `${(valorPipeline / 1000).toFixed(0)}k` : Number(valorPipeline || 0).toFixed(0)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Ponderado</CardTitle>
            <Target className="w-4 h-4 text-purple-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-xl font-bold text-purple-600">
              {valorPonderado > 1000 ? `${(valorPonderado / 1000).toFixed(0)}k` : Number(valorPonderado || 0).toFixed(0)}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Conversão</CardTitle>
            <BarChart3 className="w-4 h-4 text-orange-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-orange-600">{taxaConversao}%</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}