import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, DollarSign, FileText, CheckCircle2, ArrowUpRight } from "lucide-react";

const STATE_BADGES = {
  carregando: { text: "Carregando", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  erro: { text: "Indisponível", cls: "bg-red-50 text-red-700 border-red-200" },
  parcial: { text: "Parcial", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  sem_acesso: { text: "Sem acesso", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  sem_contexto: { text: "Sem contexto", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  zero_confirmado: { text: "Zero confirmado", cls: "bg-slate-100 text-slate-700 border-slate-200" },
};

const ICON_BY_KEY = {
  valor_pedidos: { icon: DollarSign, bg: "bg-emerald-50", text: "text-emerald-700" },
  faturamento_nfe: { icon: FileText, bg: "bg-indigo-50", text: "text-indigo-700" },
  titulos_receber: { icon: TrendingUp, bg: "bg-teal-50", text: "text-teal-700" },
  titulos_pagar: { icon: TrendingDown, bg: "bg-orange-50", text: "text-orange-700" },
  recebimentos: { icon: CheckCircle2, bg: "bg-sky-50", text: "text-sky-700" },
};

const safeMoney = (val) => {
  if (val === null || val === undefined || val === "") return "Indisponível";
  const num = Number(val);
  if (!Number.isFinite(num)) return "Indisponível";
  return `R$ ${num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * FinancialSummary — separa claramente Valor de Pedidos, Faturamento (NF-e),
 * Títulos (A Receber / A Pagar) e Recebimentos respeitando estados fail-closed
 * (sem fabricar R$ 0,00 em erro, parcial, loading ou sem acesso).
 */
export default function FinancialSummary({
  receitasPendentes = null,
  despesasPendentes = null,
  fluxoCaixa = null,
  viewModel = null,
  onNavigate = null,
}) {
  const items = Array.isArray(viewModel?.financialSeparation) && viewModel.financialSeparation.length > 0
    ? viewModel.financialSeparation
    : [
      {
        key: "titulos_receber",
        metricDomain: "titulos_receber",
        label: "Títulos a Receber",
        description: "Títulos financeiros pendentes",
        formattedValue: safeMoney(receitasPendentes),
        indicatorState: { state: receitasPendentes == null ? "erro" : (Number(receitasPendentes) === 0 ? "zero_confirmado" : "ok") },
        source: "derived",
        drillDownUrl: "",
      },
      {
        key: "titulos_pagar",
        metricDomain: "titulos_pagar",
        label: "Títulos a Pagar",
        description: "Despesas financeiras pendentes",
        formattedValue: safeMoney(despesasPendentes),
        indicatorState: { state: despesasPendentes == null ? "erro" : (Number(despesasPendentes) === 0 ? "zero_confirmado" : "ok") },
        source: "derived",
        drillDownUrl: "",
      },
      {
        key: "valor_pedidos",
        metricDomain: "fluxo_caixa",
        label: "Saldo Projetado (Títulos)",
        description: "Diferença entre títulos a receber e a pagar",
        formattedValue: safeMoney(fluxoCaixa),
        indicatorState: { state: fluxoCaixa == null ? "erro" : (Number(fluxoCaixa) === 0 ? "zero_confirmado" : "ok") },
        source: "derived",
        drillDownUrl: "",
      },
    ];

  return (
    <Card className="border border-slate-200 shadow-sm bg-white" data-block="dashboard-financial-separation">
      <CardHeader className="border-b bg-slate-50/80 py-3 px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base font-semibold text-slate-900">
            Separação Comercial × Fiscal × Financeiro
          </CardTitle>
          <span className="text-xs text-slate-500">
            Valor de Pedidos ≠ Faturamento (NF-e) ≠ Títulos ≠ Recebimentos
          </span>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {items.map((item) => {
            const state = item.indicatorState?.state || "ok";
            const badge = STATE_BADGES[state];
            const visual = ICON_BY_KEY[item.key] || ICON_BY_KEY.valor_pedidos;
            const Icon = visual.icon;
            const interactive = Boolean(item.drillDownUrl && typeof onNavigate === "function")
              && state !== "sem_acesso"
              && state !== "sem_contexto";

            const activate = () => {
              if (interactive) onNavigate(item.drillDownUrl);
            };

            return (
              <div
                key={item.key}
                role={interactive ? "button" : undefined}
                tabIndex={interactive ? 0 : undefined}
                onClick={activate}
                onKeyDown={(e) => {
                  if (!interactive) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    activate();
                  }
                }}
                data-financial-card={item.key}
                data-metric-domain={item.metricDomain || item.key}
                data-indicator-state={state}
                data-indicator-source={item.source || "derived"}
                data-drilldown-url={item.drillDownUrl || ""}
                className={`p-3.5 rounded-lg border border-slate-200 flex flex-col justify-between gap-2 transition-all ${visual.bg} ${
                  interactive
                    ? "cursor-pointer hover:shadow-md hover:border-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    : "opacity-90"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${visual.text}`} aria-hidden />
                    <span className="text-xs font-semibold text-slate-800 truncate">{item.label}</span>
                  </div>
                  {interactive && <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />}
                </div>
                <div className={`text-lg font-bold tabular-nums ${visual.text}`}>
                  {item.formattedValue}
                </div>
                <div className="space-y-1">
                  <p className="text-[11px] text-slate-600 leading-snug">{item.description}</p>
                  <div className="flex flex-wrap items-center gap-1">
                    {badge && (
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${badge.cls}`}>
                        {badge.text}
                      </Badge>
                    )}
                    {item.source === "official" && (state === "ok" || state === "zero_confirmado") && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-emerald-50 text-emerald-700 border-emerald-200">
                        Oficial
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}