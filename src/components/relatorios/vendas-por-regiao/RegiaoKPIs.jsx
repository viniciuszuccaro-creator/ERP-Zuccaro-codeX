import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Package, DollarSign, TrendingUp } from "lucide-react";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function RegiaoKPIs({ totais = {} }) {
  const totalPedidos = Number(totais.totalPedidos || 0);
  const totalVendas = Number(totais.totalVendas || 0);
  const totalClientes = Number(totais.totalClientes || 0);
  const ticketMedio = totalPedidos > 0 ? totalVendas / totalPedidos : 0;

  const kpis = [
    { icon: Users, box: "bg-blue-100", text: "text-blue-600", label: "Total Clientes", value: totalClientes },
    { icon: Package, box: "bg-purple-100", text: "text-purple-600", label: "Total Pedidos", value: totalPedidos },
    { icon: DollarSign, box: "bg-green-100", text: "text-green-600", label: "Total Vendas", value: formatBRL(totalVendas) },
    { icon: TrendingUp, box: "bg-orange-100", text: "text-orange-600", label: "Ticket Médio", value: formatBRL(ticketMedio) },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, i) => {
        const Icon = kpi.icon;
        return (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 ${kpi.box} rounded-lg flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${kpi.text}`} />
                </div>
                <div>
                  <p className="text-sm text-slate-600">{kpi.label}</p>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
