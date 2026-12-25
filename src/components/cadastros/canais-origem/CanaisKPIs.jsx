import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Bolt, TrendingUp, ShoppingCart, Activity } from "lucide-react";

function formatCompactBRL(valor) {
  const num = Number(valor || 0);
  if (num >= 1000) {
    return `R$ ${(num / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  }
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function CanaisKPIs({
  canaisAtivos = [],
  totalGeralPedidos = 0,
  totalGeralValor = 0,
}) {
  const lista = Array.isArray(canaisAtivos) ? canaisAtivos : [];
  const conversaoMedia =
    lista.length > 0
      ? (lista.reduce((sum, m) => sum + Number(m.taxaConversao || 0), 0) / lista.length).toFixed(0)
      : "0";

  const kpis = [
    { label: "Canais Ativos", value: lista.length, icon: Bolt, color: "text-blue-600" },
    { label: "Total Pedidos", value: Number(totalGeralPedidos || 0), icon: ShoppingCart, color: "text-green-600" },
    { label: "Valor Total", value: formatCompactBRL(totalGeralValor), icon: TrendingUp, color: "text-purple-600" },
    { label: "Taxa Conversão Média", value: `${conversaoMedia}%`, icon: Activity, color: "text-orange-600" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      {kpis.map((kpi, idx) => {
        const Icon = kpi.icon;
        return (
          <Card key={idx}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-600">{kpi.label}</p>
                  <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
                </div>
                <Icon className={`w-8 h-8 ${kpi.color} opacity-20`} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
