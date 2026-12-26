import React, { useState } from "react";
import {
  Clock,
  FileText,
  Search,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from "lucide-react";

const safeArray = (value) => (Array.isArray(value) ? value : []);

const ACAO_CONFIG = {
  Bloqueio: { color: "bg-red-100 text-red-700", icon: Lock },
  Criação: { color: "bg-blue-100 text-blue-700", icon: CheckCircle2 },
  Edição: { color: "bg-amber-100 text-amber-700", icon: FileText },
  Exclusão: { color: "bg-red-100 text-red-700", icon: AlertTriangle },
  Visualização: { color: "bg-slate-100 text-slate-600", icon: Clock },
};

const PAGE_SIZE = 10;

function formatDateTimeSP(value) {
  if (!value) return "sem data";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export default function AccessAuditTimeline({ auditorias = [] }) {
  const [search, setSearch] = useState("");
  const [filterAcao, setFilterAcao] = useState("todas");
  const [page, setPage] = useState(0);

  const rows = safeArray(auditorias);
  const acoes = ["todas", ...Array.from(new Set(rows.map((r) => r.acao).filter(Boolean)))];

  const filtered = rows.filter((item) => {
    const matchAcao = filterAcao === "todas" || item.acao === filterAcao;
    const matchSearch =
      !search ||
      [item.usuario, item.descricao, item.entidade]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchAcao && matchSearch;
  });

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="w-full rounded-lg border border-slate-200 bg-white shadow-sm p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-slate-900">Auditoria de Acessos</h3>
        </div>
        <span className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700">
          {filtered.length} evento(s)
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            className="w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 h-8 text-xs"
            placeholder="Buscar evento..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <div className="flex gap-1 flex-wrap">
          {acoes.slice(0, 6).map((acao) => (
            <button
              key={acao}
              type="button"
              className={`h-8 text-xs px-2.5 rounded-md border font-medium ${
                filterAcao === acao
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
              onClick={() => {
                setFilterAcao(acao);
                setPage(0);
              }}
            >
              {acao === "todas" ? "Todas" : acao}
            </button>
          ))}
        </div>
      </div>

      {paginated.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 p-4 text-sm text-slate-500 text-center">
          Nenhum evento encontrado no escopo atual.
        </div>
      ) : (
        <div className="space-y-2">
          {paginated.map((item, idx) => {
            const cfg = ACAO_CONFIG[item.acao] || ACAO_CONFIG.Visualização;
            const Icon = cfg.icon;
            return (
              <div
                key={item.id || `${item.acao}-${item.data_hora}-${idx}`}
                className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 bg-slate-50 hover:bg-white transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-slate-500" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-slate-900">
                      {item.acao || "Evento"}
                    </p>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${cfg.color}`}>
                      {item.entidade || "Acesso"}
                    </span>
                    {item.empresa_nome && (
                      <span className="rounded border border-slate-300 px-1.5 py-0.5 text-[10px] text-slate-600">
                        {item.empresa_nome}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 break-words mt-0.5">
                    {item.descricao || "Sem descrição"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {item.usuario || "Usuário"} • {formatDateTimeSP(item.data_hora)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <button
            type="button"
            className="h-7 px-2.5 rounded border border-slate-300 bg-white text-xs text-slate-700 disabled:opacity-40"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Anterior
          </button>
          <span className="text-xs text-slate-500">
            {page + 1}/{totalPages}
          </span>
          <button
            type="button"
            className="h-7 px-2.5 rounded border border-slate-300 bg-white text-xs text-slate-700 disabled:opacity-40"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima →
          </button>
        </div>
      )}
    </div>
  );
}
