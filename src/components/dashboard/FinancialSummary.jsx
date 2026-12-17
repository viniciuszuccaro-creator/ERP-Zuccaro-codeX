import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { buildResumoFinanceiro } from "@/components/lib/dashboardFinancialSummaryPolicy";

export default function FinancialSummary({ receitasPendentes, despesasPendentes, fluxoCaixa, states }) {
  const resumo = buildResumoFinanceiro({ receitasPendentes, despesasPendentes, fluxoCaixa, states });
  const saldoTone = resumo.saldoPositivo === null ? 'slate' : resumo.saldoPositivo ? 'blue' : 'orange';
  const saldoBg = { slate: 'bg-slate-50', blue: 'bg-blue-50', orange: 'bg-orange-50' }[saldoTone];
  const saldoText = { slate: 'text-slate-600', blue: 'text-blue-600', orange: 'text-orange-600' }[saldoTone];

  return (
    <Card className="border-0 shadow-md" data-block="dashboard-resumo-financeiro">
      <CardHeader className="border-b bg-slate-50">
        <CardTitle>Resumo Financeiro do Período</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-green-50 rounded-lg">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 text-green-600" />
            <p className="text-sm text-slate-600 mb-1">Receitas Pendentes</p>
            <p className="text-2xl font-bold text-green-600" data-resumo="receitas" data-indicator-state={resumo.receitas.state}>{resumo.receitas.text}</p>
          </div>
          <div className="text-center p-6 bg-red-50 rounded-lg">
            <TrendingDown className="w-8 h-8 mx-auto mb-2 text-red-600" />
            <p className="text-sm text-slate-600 mb-1">Despesas Pendentes</p>
            <p className="text-2xl font-bold text-red-600" data-resumo="despesas" data-indicator-state={resumo.despesas.state}>{resumo.despesas.text}</p>
          </div>
          <div className={`text-center p-6 ${saldoBg} rounded-lg`}>
            <DollarSign className={`w-8 h-8 mx-auto mb-2 ${saldoText}`} />
            <p className="text-sm text-slate-600 mb-1">Saldo Projetado</p>
            <p className={`text-2xl font-bold ${saldoText}`} data-resumo="saldo" data-indicator-state={resumo.saldo.state}>{resumo.saldo.text}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}