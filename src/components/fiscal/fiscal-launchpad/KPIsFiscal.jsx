import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FileText, CheckCircle, XCircle, Clock, AlertCircle, AlertTriangle } from "lucide-react";

export function computeFiscalStatusCounts(notasFiscais = []) {
  const lista = Array.isArray(notasFiscais) ? notasFiscais : [];
  return {
    total: lista.length,
    autorizadas: lista.filter((n) => n?.status === "Autorizada").length,
    rascunho: lista.filter((n) => n?.status === "Rascunho").length,
    rejeitadas: lista.filter((n) => n?.status === "Rejeitada").length,
    canceladas: lista.filter((n) => n?.status === "Cancelada").length,
  };
}

export default function KPIsFiscal({
  total = 0,
  autorizadas = 0,
  rascunho = 0,
  rejeitadas = 0,
  canceladas = 0,
  isLoading = false,
  isError = false,
  errorMessage = "",
  amostraTruncada = false,
  onRetry = null,
}) {
  if (isLoading) {
    return (
      <div className="p-3 text-xs text-slate-500 border rounded bg-slate-50">
        Carregando indicadores fiscais...
      </div>
    );
  }

  if (isError) {
    return (
      <Alert className="border-red-300 bg-red-50 text-red-900">
        <AlertTriangle className="w-4 h-4 text-red-600" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>Falha ao carregar indicadores fiscais{errorMessage ? `: ${errorMessage}` : ""}.</span>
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
            Amostra limitada às primeiras 100 NF-e retornadas pela consulta. Os totais podem estar parciais.
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-1.5">
        <Card className="border-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Total</CardTitle>
            <FileText className="w-4 h-4 text-slate-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-slate-900">{total}</div>
            <p className="text-xs text-slate-500">NF-e</p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-green-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Autorizadas</CardTitle>
            <CheckCircle className="w-4 h-4 text-green-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-green-700">{autorizadas}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-yellow-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Rascunho</CardTitle>
            <Clock className="w-4 h-4 text-yellow-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-yellow-700">{rascunho}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-red-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Rejeitadas</CardTitle>
            <XCircle className="w-4 h-4 text-red-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-red-700">{rejeitadas}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm bg-slate-100">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 pt-3 px-3">
            <CardTitle className="text-xs font-medium">Canceladas</CardTitle>
            <AlertCircle className="w-4 h-4 text-slate-600" />
          </CardHeader>
          <CardContent className="px-3 pb-2">
            <div className="text-2xl font-bold text-slate-700">{canceladas}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}