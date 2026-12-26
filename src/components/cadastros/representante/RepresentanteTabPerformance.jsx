import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, TrendingUp, DollarSign } from "lucide-react";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Aba Performance: KPIs de vendas e comissões.
 */
export default function RepresentanteTabPerformance({
  clientesIndicados = [],
  totais = { totalVendas: 0, totalComissao: 0, quantidadePedidos: 0 },
  formData = {},
  representante,
}) {
  const lista = Array.isArray(clientesIndicados) ? clientesIndicados : [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              Clientes Indicados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-600">{lista.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-600" />
              Total em Vendas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatBRL(totais.totalVendas)}</p>
            <p className="text-xs text-slate-500 mt-1">{totais.quantidadePedidos || 0} pedidos</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-purple-600" />
              Comissão Gerada
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-purple-600">{formatBRL(totais.totalComissao)}</p>
          </CardContent>
        </Card>
      </div>

      {representante?.id && (
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardHeader>
            <CardTitle className="text-sm">Performance Detalhada</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600">Total Vendas Indicadas:</p>
                <p className="font-bold">{formatBRL(formData.total_vendas_indicadas)}</p>
              </div>
              <div>
                <p className="text-slate-600">Total Comissão Gerada:</p>
                <p className="font-bold text-purple-600">{formatBRL(formData.total_comissao_gerada)}</p>
              </div>
              <div>
                <p className="text-slate-600">Comissão Paga:</p>
                <p className="font-bold text-green-600">{formatBRL(formData.total_comissao_paga)}</p>
              </div>
              <div>
                <p className="text-slate-600">Comissão Pendente:</p>
                <p className="font-bold text-orange-600">{formatBRL(formData.total_comissao_pendente)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
