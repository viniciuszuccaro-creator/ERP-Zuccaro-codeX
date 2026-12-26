import React from "react";
import { Plus, Trash2 } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function AgendaToolbar({
  visualizacao = "calendario",
  setVisualizacao,
  filtroUsuario = "",
  setFiltroUsuario,
  usuarios = [],
  onNovoEvento,
  onDeleteEvento,
  eventoSelecionado,
  podeCriar,
  podeExcluir,
}) {
  const { canCreate, canDelete, isLoading: permLoading } = usePermissions();

  const allowCreate =
    typeof podeCriar === "boolean"
      ? podeCriar
      : !permLoading && canCreate("Agenda", "Evento");
  const allowDelete =
    typeof podeExcluir === "boolean"
      ? podeExcluir
      : !permLoading && canDelete("Agenda", "Evento");

  return (
    <div className="flex items-center justify-between flex-wrap gap-3 p-4 border-b border-slate-200 bg-slate-50">
      <div className="flex items-center gap-2">
        <label htmlFor="agenda-view" className="text-sm font-medium text-slate-700">
          Visualização:
        </label>
        <select
          id="agenda-view"
          value={visualizacao}
          onChange={(e) => setVisualizacao?.(e.target.value)}
          className="w-32 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
        >
          <option value="calendario">Calendário</option>
          <option value="lista">Lista</option>
          <option value="dia">Dia</option>
          <option value="semana">Semana</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="agenda-user" className="text-sm font-medium text-slate-700">
          Responsável:
        </label>
        <select
          id="agenda-user"
          value={filtroUsuario || ""}
          onChange={(e) => setFiltroUsuario?.(e.target.value || null)}
          className="w-44 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
        >
          <option value="">Todos</option>
          {usuarios.map((u) => (
            <option key={u.id} value={u.id}>
              {u.full_name || u.email}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onNovoEvento}
          disabled={!allowCreate}
          className="inline-flex items-center px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus className="w-4 h-4 mr-1" /> Novo Evento
        </button>
        {eventoSelecionado && (
          <button
            type="button"
            onClick={onDeleteEvento}
            disabled={!allowDelete}
            className="inline-flex items-center px-3 py-1.5 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4 mr-1" /> Deletar
          </button>
        )}
      </div>
    </div>
  );
}
