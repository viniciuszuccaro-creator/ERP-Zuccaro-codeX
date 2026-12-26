import React from "react";
import { Badge } from "@/components/ui/badge";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function RegiaoDetalheCard({ regiao = {}, corFallback = "#3b82f6" }) {
  const metaMensal = Number(regiao.metaMensal || 0);
  const percentualMeta = Number(regiao.percentualMeta || 0);

  const metricas = [
    { label: "Pedidos", value: Number(regiao.quantidadePedidos || 0) },
    { label: "Valor Total", value: formatBRL(regiao.valorTotal), cor: "text-green-600" },
    { label: "Ticket Médio", value: formatBRL(regiao.ticketMedio), cor: "text-blue-600" },
    {
      label: "Meta Mensal",
      value: metaMensal > 0 ? formatBRL(metaMensal) : "Não definida",
      cor: "text-slate-700",
    },
  ];

  return (
    <div className="border rounded-lg p-4 hover:bg-slate-50 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: regiao.cor || corFallback }} />
          <div>
            <p className="font-bold text-lg">{regiao.nome}</p>
            <div className="flex gap-2 mt-1">
              <Badge variant="outline" className="text-xs">
                {regiao.tipo}
              </Badge>
              <Badge className="bg-blue-100 text-blue-700 text-xs">{regiao.totalClientes || 0} clientes</Badge>
            </div>
          </div>
        </div>
        {metaMensal > 0 && (
          <Badge
            className={
              percentualMeta >= 100
                ? "bg-green-100 text-green-700"
                : percentualMeta >= 70
                ? "bg-orange-100 text-orange-700"
                : "bg-red-100 text-red-700"
            }
          >
            {percentualMeta.toFixed(1)}% da meta
          </Badge>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {metricas.map((m, i) => (
          <div key={i}>
            <p className="text-xs text-slate-500">{m.label}</p>
            <p className={`text-xl font-bold ${m.cor || ""}`}>{m.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
