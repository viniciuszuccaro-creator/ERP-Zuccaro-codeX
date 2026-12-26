import React from "react";
import { TrendingUp } from "lucide-react";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function RegiaoTabMetricas({ formData = {} }) {
  const metricas = formData?.metricas;
  return (
    <div className="space-y-4 mt-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <TrendingUp className="w-4 h-4 inline mr-2" />
          As métricas são calculadas automaticamente pela IA com base nas vendas e entregas realizadas nesta região.
        </p>
      </div>
      {metricas && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border rounded-lg p-3">
            <span className="text-xs text-slate-500">Total de Clientes</span>
            <p className="text-2xl font-bold">{metricas.total_clientes || 0}</p>
          </div>
          <div className="border rounded-lg p-3">
            <span className="text-xs text-slate-500">Pedidos/Mês</span>
            <p className="text-2xl font-bold">{metricas.total_pedidos_mes || 0}</p>
          </div>
          <div className="border rounded-lg p-3">
            <span className="text-xs text-slate-500">Vendido/Mês</span>
            <p className="text-2xl font-bold">{formatBRL(metricas.valor_vendido_mes)}</p>
          </div>
          <div className="border rounded-lg p-3">
            <span className="text-xs text-slate-500">Ticket Médio</span>
            <p className="text-2xl font-bold">{formatBRL(metricas.ticket_medio)}</p>
          </div>
          <div className="border rounded-lg p-3">
            <span className="text-xs text-slate-500">Tempo Médio Entrega</span>
            <p className="text-2xl font-bold">{metricas.tempo_medio_entrega_dias || 0} dias</p>
          </div>
          <div className="border rounded-lg p-3">
            <span className="text-xs text-slate-500">Taxa Sucesso Entregas</span>
            <p className="text-2xl font-bold">{metricas.taxa_sucesso_entregas_percentual || 0}%</p>
          </div>
        </div>
      )}
    </div>
  );
}
