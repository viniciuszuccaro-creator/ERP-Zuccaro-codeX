import React from "react";

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function safeDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const formatCurrency = (value) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(safeNumber(value));

const formatDateSP = (value) => {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value.split("-").reverse().join("/");
  }
  const date = safeDate(value);
  return date ? date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "-";
};

function PedidoRow({ pedido, mode = "valor" }) {
  return (
    <div className="flex items-center justify-between gap-3 p-2 rounded border border-slate-200 bg-white min-w-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-slate-900 truncate">
          #{pedido?.numero_pedido || "-"} • {pedido?.cliente_nome || "Cliente não informado"}
        </div>
        <div className="text-xs text-slate-500">
          {mode === "aprovacao"
            ? `solicit.: ${pedido?.vendedor || "-"} • desc ${safeNumber(
                pedido?.desconto_solicitado_percentual
              )}%`
            : `${formatDateSP(pedido?.data_pedido || pedido?.created_date)} • ${
                pedido?.status || "-"
              }`}
        </div>
      </div>
      {mode === "aprovacao" ? (
        <span className="rounded bg-rose-100 text-rose-700 px-2 py-0.5 text-[10px] font-medium shrink-0">
          {pedido?.status_aprovacao || "pendente"}
        </span>
      ) : (
        <div className="text-sm font-semibold text-slate-700 shrink-0">
          {formatCurrency(pedido?.valor_total)}
        </div>
      )}
    </div>
  );
}

function PedidoColumn({ title, badge, pedidos, emptyText, mode, footer }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        {badge}
      </div>
      <div className="space-y-2 max-h-64 overflow-auto pr-1">
        {pedidos.map((pedido) => (
          <PedidoRow
            key={pedido?.id || `${title}-${pedido?.numero_pedido}`}
            pedido={pedido}
            mode={mode}
          />
        ))}
        {pedidos.length === 0 && <p className="text-sm text-slate-500">{emptyText}</p>}
        {footer}
      </div>
    </div>
  );
}

export default function PedidosResumoPanel({
  pedidosRecentes = [],
  pedidosPendentes = [],
  pedidosAguardandoAprovacao = [],
  totalAguardandoAprovacaoPeriodo = pedidosAguardandoAprovacao.length,
  onVerTodos,
}) {
  return (
    <div className="bg-white/80 backdrop-blur-sm rounded-md border border-slate-200 shadow-sm w-full h-full p-4">
      <h2 className="text-base font-semibold text-slate-800 mb-3">
        Pedidos (Recentes, Pendentes, Aprovação)
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <PedidoColumn
          title="Recentes"
          badge={
            <span className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700">
              {pedidosRecentes.length}
            </span>
          }
          pedidos={pedidosRecentes}
          emptyText="Sem pedidos."
        />
        <PedidoColumn
          title="Pendentes"
          badge={
            <span className="rounded bg-amber-100 text-amber-700 px-2 py-0.5 text-xs font-medium">
              {pedidosPendentes.length}
            </span>
          }
          pedidos={pedidosPendentes}
          emptyText="Sem pendências."
        />
        <PedidoColumn
          title="Aguardando Aprovação"
          badge={
            <span className="rounded bg-red-100 text-red-700 px-2 py-0.5 text-xs font-medium">
              {totalAguardandoAprovacaoPeriodo}
            </span>
          }
          pedidos={pedidosAguardandoAprovacao}
          emptyText="Sem aprovações pendentes."
          mode="aprovacao"
          footer={totalAguardandoAprovacaoPeriodo > pedidosAguardandoAprovacao.length && (
            <p className="text-xs text-slate-500">
              Exibindo {pedidosAguardandoAprovacao.length} de {totalAguardandoAprovacaoPeriodo} no período.
            </p>
          )}
        />
      </div>
      <div className="flex justify-end mt-3">
        <button
          type="button"
          data-permission="Comercial.visualizar"
          data-action="Dashboard.abrir.Comercial"
          onClick={onVerTodos}
          className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Ver todos
        </button>
      </div>
    </div>
  );
}
