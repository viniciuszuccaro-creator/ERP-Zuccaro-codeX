import React, { useCallback } from "react";
import { Search, RefreshCw, Plus, Trash2, X, Download } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getDisplayValue, fmtValueText } from "@/components/cadastros/VisualizadorTableBody";

const PAGE_SIZES = [10, 20, 50, 100];

export default function VisualizadorToolbar({
  ENTITY,
  TITULO,
  COLUMNS = [],
  totalCount,
  countsLoading = false,
  search = "",
  setSearch,
  pageSize = 20,
  setPageSize,
  setPage,
  sortField = "updated_date",
  sortDir = "desc",
  handleSortDropdown,
  isFetching = false,
  onRefresh,
  FormComponent,
  onNew,
  contextoValido = false,
  canCreateCadastro = false,
  canExportCadastro = true,
  effSelectedCount = 0,
  onDeleteSelected,
  canDeleteCadastro = false,
  items = [],
}) {
  const handleExportCSV = useCallback(() => {
    if (!items?.length || !COLUMNS?.length) return;
    const header = COLUMNS.map((c) => c.label).join(";");
    const rows = items.map((item) =>
      COLUMNS.map((c, idx) => {
        const v = getDisplayValue(item, c, idx === 0);
        return fmtValueText(v, c).replace(/;/g, ",").replace(/\r?\n/g, " ");
      }).join(";")
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const dateStr = new Date().toLocaleDateString("en-CA", {
      timeZone: "America/Sao_Paulo",
    });
    a.download = `${TITULO || ENTITY}_${dateStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    (async () => {
      try {
        const user = await base44.auth.me().catch(() => null);
        const sample = items[0] || {};
        await base44.entities.AuditLog.create({
          acao: "Exportação",
          modulo: "Cadastros",
          tipo_auditoria: "entidade",
          entidade: ENTITY,
          descricao: `Exportação CSV de ${items.length} registro(s) de ${ENTITY}`,
          usuario: user?.full_name || user?.email || "Usuário",
          usuario_id: user?.id || null,
          empresa_id: sample.empresa_id || null,
          group_id: sample.group_id || null,
          dados_novos: { quantidade: items.length },
          data_hora: new Date().toISOString(),
        });
      } catch (err) {
        console.error("[AuditLog] Falha ao auditar exportação CSV:", err?.message || err);
      }
    })();
  }, [items, COLUMNS, TITULO, ENTITY]);

  return (
    <div className="flex items-center gap-2 flex-wrap shrink-0">
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-sm font-semibold text-slate-700 truncate max-w-[160px]">
          {TITULO}:
        </span>
        <span className="inline-block rounded-sm border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 tabular-nums min-w-[32px] text-center">
          {Number.isFinite(totalCount)
            ? totalCount.toLocaleString("pt-BR")
            : countsLoading
            ? "···"
            : "—"}
        </span>
      </div>

      <div className="relative flex-1 min-w-[120px]">
        <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
        <input
          type="text"
          placeholder="Buscar..."
          value={search}
          onChange={(e) => setSearch?.(e.target.value)}
          className="w-full pl-8 pr-7 h-9 rounded-sm text-sm bg-white border border-slate-200"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch?.("")}
            className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600"
            aria-label="Limpar busca"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <select
        value={pageSize}
        onChange={(e) => {
          setPageSize?.(Number(e.target.value));
          setPage?.(1);
        }}
        className="border border-slate-200 rounded-sm h-9 px-2 text-sm text-slate-700 bg-white cursor-pointer shrink-0"
      >
        {PAGE_SIZES.map((ps) => (
          <option key={ps} value={ps}>
            {ps}/pág
          </option>
        ))}
      </select>

      <select
        value={`${sortField}|${sortDir}`}
        onChange={(e) => handleSortDropdown?.(e.target.value)}
        className="border border-slate-200 rounded-sm h-9 px-2 text-sm text-slate-700 bg-white cursor-pointer shrink-0"
      >
        <option value="updated_date|desc">↓ Mais Recentes</option>
        <option value="updated_date|asc">↑ Mais Antigos</option>
        <option value="created_date|desc">↓ Criação (novo)</option>
        <option value="created_date|asc">↑ Criação (antigo)</option>
        {COLUMNS.filter(
          (c) => c.sortable !== false && c.field !== "updated_date" && c.field !== "created_date"
        ).flatMap((c) => [
          <option key={`${c.field}|asc`} value={`${c.field}|asc`}>
            {c.label} ↑
          </option>,
          <option key={`${c.field}|desc`} value={`${c.field}|desc`}>
            {c.label} ↓
          </option>,
        ])}
      </select>

      <button
        type="button"
        onClick={onRefresh}
        className="h-9 w-9 flex items-center justify-center border border-slate-200 rounded-sm bg-white hover:bg-slate-50 shrink-0"
        title="Recarregar"
      >
        <RefreshCw
          className={`w-4 h-4 ${isFetching ? "animate-spin text-blue-500" : "text-slate-500"}`}
        />
      </button>

      {items?.length > 0 && canExportCadastro && (
        <button
          type="button"
          onClick={handleExportCSV}
          className="h-9 w-9 flex items-center justify-center border border-slate-200 rounded-sm bg-white hover:bg-slate-50 shrink-0"
          title="Exportar CSV"
        >
          <Download className="w-4 h-4 text-slate-500" />
        </button>
      )}

      {FormComponent && canCreateCadastro && (
        <button
          type="button"
          onClick={onNew}
          disabled={!contextoValido}
          className="inline-flex items-center h-9 px-3 rounded-sm bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 gap-1 shrink-0"
          title={!contextoValido ? "Selecione uma empresa ou grupo primeiro" : undefined}
        >
          <Plus className="w-4 h-4" /> Novo
        </button>
      )}

      {effSelectedCount > 0 && canDeleteCadastro && (
        <button
          type="button"
          onClick={onDeleteSelected}
          className="inline-flex items-center h-9 px-3 rounded-sm bg-red-600 text-white text-sm font-medium hover:bg-red-700 gap-1 shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          Excluir {effSelectedCount >= totalCount && totalCount > 0 ? "TODOS" : effSelectedCount}
        </button>
      )}
    </div>
  );
}
