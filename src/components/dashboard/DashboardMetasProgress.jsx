import React from "react";
import { Target, TrendingUp, Truck, AlertCircle } from "lucide-react";

function MetaBar({ label, realizado, meta, icon: Icon, color, formato = "numero", limite = false }) {
  if (!Number.isFinite(realizado) || realizado < 0 || !Number.isFinite(meta) || meta <= 0) {
    return <p className="text-xs text-slate-600">{label} · Dados indisponíveis</p>;
  }
  const pct = Math.round((realizado / meta) * 100);
  const atingiu = limite ? realizado <= meta : realizado >= meta;
  const fmt = (v) =>
    formato === "moeda"
      ? new Intl.NumberFormat("pt-BR", {
          style: "currency",
          currency: "BRL",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(Number(v) || 0)
      : formato === "percentual"
      ? `${v}%`
      : (Number(v) || 0).toLocaleString("pt-BR");

  return (
    <div className="flex items-center gap-3">
      <div className={`p-1.5 rounded-md ${color.bg} flex-shrink-0`}>
        <Icon className={`w-3.5 h-3.5 ${color.text}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-slate-600 font-medium truncate">{label}</span>
          <span
            className={`text-xs font-bold ${
              atingiu ? "text-emerald-600" : "text-slate-700"
            }`}
          >
            {fmt(realizado)} / {fmt(meta)}
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              atingiu
                ? "bg-emerald-500"
                : limite ? "bg-red-400"
              : pct >= 70
                ? "bg-blue-500"
                : pct >= 40
                ? "bg-amber-400"
                : "bg-red-400"
            }`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-400 mt-0.5">{pct}% {limite ? "do limite" : "da meta"}</p>
      </div>
    </div>
  );
}

export default function DashboardMetasProgress({
  totalVendas,
  entregasConcluidas,
  taxaInadimplencia,
  metaVendasMensal,
  metaEntregasMensal,
  metaInadimplenciaMax,
}) {
  return (
    <div className="w-full rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="px-4 pt-4 pb-2">
        <h3 className="text-sm font-semibold flex items-center gap-2 text-slate-800">
          <Target className="w-4 h-4 text-blue-600" />
          Metas do Mês
        </h3>
      </div>
      <div className="px-4 pb-4 space-y-4">
        <MetaBar
          label="Vendas Mensais"
          realizado={totalVendas}
          meta={metaVendasMensal}
          icon={TrendingUp}
          color={{ bg: "bg-green-50", text: "text-green-600" }}
          formato="moeda"
        />
        <MetaBar
          label="Entregas Concluídas"
          realizado={entregasConcluidas}
          meta={metaEntregasMensal}
          icon={Truck}
          color={{ bg: "bg-blue-50", text: "text-blue-600" }}
        />
        <MetaBar
          label="Inadimplência Máxima"
          realizado={taxaInadimplencia}
          meta={metaInadimplenciaMax}
          limite
          icon={AlertCircle}
          color={{ bg: "bg-rose-50", text: "text-rose-600" }}
          formato="percentual"
        />
      </div>
    </div>
  );
}
