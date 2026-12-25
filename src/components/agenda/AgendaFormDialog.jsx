import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { toast } from "sonner";

const TIPOS_EVENTO = [
  "Reunião",
  "Ligação",
  "Visita",
  "Tarefa",
  "Follow-up",
  "Evento",
  "Lembrete",
];

const STATUS_EVENTO = [
  "Agendado",
  "Confirmado",
  "Em Andamento",
  "Concluído",
  "Cancelado",
  "Adiado",
];

const PRIORIDADES = ["Baixa", "Normal", "Alta", "Urgente"];

function getTodaySaoPaulo() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

export default function AgendaFormDialog({
  open = false,
  onOpenChange,
  evento,
  clientes = [],
  onSave,
  isLoading = false,
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (evento?.id ? canEdit("Agenda", "Evento") : canCreate("Agenda", "Evento"));

  const [form, setForm] = useState({
    titulo: "",
    descricao: "",
    tipo: "Reunião",
    data_inicio: getTodaySaoPaulo(),
    hora_inicio: "09:00",
    data_fim: getTodaySaoPaulo(),
    hora_fim: "10:00",
    dia_inteiro: false,
    local: "",
    cliente_nome: "",
    status: "Agendado",
    prioridade: "Normal",
    lembrete: true,
    tempo_lembrete: 30,
    link_reuniao: "",
    observacoes: "",
    cor: "#3b82f6",
  });

  useEffect(() => {
    if (!open) return;
    if (evento?.id || evento?.titulo) {
      const dataInicio = evento.data_inicio ? new Date(evento.data_inicio) : new Date();
      const dataFim = evento.data_fim ? new Date(evento.data_fim) : dataInicio;
      const validIni = !Number.isNaN(dataInicio.getTime());
      const validFim = !Number.isNaN(dataFim.getTime());
      setForm({
        ...evento,
        data_inicio: validIni
          ? dataInicio.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
          : getTodaySaoPaulo(),
        hora_inicio: validIni ? dataInicio.toTimeString().slice(0, 5) : "09:00",
        data_fim: validFim
          ? dataFim.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
          : getTodaySaoPaulo(),
        hora_fim: validFim ? dataFim.toTimeString().slice(0, 5) : "10:00",
      });
    } else {
      const hoje = getTodaySaoPaulo();
      setForm((prev) => ({
        ...prev,
        data_inicio: hoje,
        data_fim: hoje,
        hora_inicio: "09:00",
        hora_fim: "10:00",
      }));
    }
  }, [evento?.id, open]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!canEditForm) {
      toast.error("Sem permissão para salvar evento.");
      return;
    }
    if (!String(form.titulo || "").trim()) {
      toast.error("Preencha o título do evento.");
      return;
    }
    try {
      await onSave?.(form);
      onOpenChange?.(false);
    } catch (err) {
      toast.error(err?.message || "Erro ao salvar evento.");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">
            {evento?.id ? "Editar Evento" : "Novo Evento"}
          </h2>
          <button
            type="button"
            onClick={() => onOpenChange?.(false)}
            className="p-1 rounded hover:bg-slate-100 text-slate-500"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ag-titulo" className="block text-sm font-medium text-slate-700 mb-1">
                Título
              </label>
              <input
                id="ag-titulo"
                type="text"
                value={form.titulo || ""}
                disabled={!canEditForm}
                onChange={(e) => handleChange("titulo", e.target.value)}
                placeholder="Ex: Reunião com cliente"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="ag-tipo" className="block text-sm font-medium text-slate-700 mb-1">
                Tipo
              </label>
              <select
                id="ag-tipo"
                value={form.tipo || "Reunião"}
                disabled={!canEditForm}
                onChange={(e) => handleChange("tipo", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                {TIPOS_EVENTO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label htmlFor="ag-dt-ini" className="block text-xs font-medium text-slate-700 mb-1">
                Data Início
              </label>
              <input
                id="ag-dt-ini"
                type="date"
                value={form.data_inicio || ""}
                disabled={!canEditForm}
                onChange={(e) => handleChange("data_inicio", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="ag-hr-ini" className="block text-xs font-medium text-slate-700 mb-1">
                Hora Início
              </label>
              <input
                id="ag-hr-ini"
                type="time"
                value={form.hora_inicio || ""}
                disabled={!canEditForm || form.dia_inteiro}
                onChange={(e) => handleChange("hora_inicio", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="ag-dt-fim" className="block text-xs font-medium text-slate-700 mb-1">
                Data Fim
              </label>
              <input
                id="ag-dt-fim"
                type="date"
                value={form.data_fim || ""}
                disabled={!canEditForm}
                onChange={(e) => handleChange("data_fim", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="ag-hr-fim" className="block text-xs font-medium text-slate-700 mb-1">
                Hora Fim
              </label>
              <input
                id="ag-hr-fim"
                type="time"
                value={form.hora_fim || ""}
                disabled={!canEditForm || form.dia_inteiro}
                onChange={(e) => handleChange("hora_fim", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm disabled:bg-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              id="ag-dia-inteiro"
              type="checkbox"
              checked={!!form.dia_inteiro}
              disabled={!canEditForm}
              onChange={(e) => handleChange("dia_inteiro", e.target.checked)}
            />
            <label htmlFor="ag-dia-inteiro" className="text-sm font-medium text-slate-700">
              Evento de dia inteiro
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ag-local" className="block text-sm font-medium text-slate-700 mb-1">
                Local
              </label>
              <input
                id="ag-local"
                type="text"
                value={form.local || ""}
                disabled={!canEditForm}
                onChange={(e) => handleChange("local", e.target.value)}
                placeholder="Ex: Sala de Reunião A"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="ag-cliente" className="block text-sm font-medium text-slate-700 mb-1">
                Cliente
              </label>
              <select
                id="ag-cliente"
                value={form.cliente_nome || ""}
                disabled={!canEditForm}
                onChange={(e) => handleChange("cliente_nome", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                <option value="">Selecione um cliente</option>
                {clientes.map((c) => {
                  const nome = c.nome_fantasia || c.razao_social;
                  return (
                    <option key={c.id} value={nome}>
                      {nome}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ag-status" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="ag-status"
                value={form.status || "Agendado"}
                disabled={!canEditForm}
                onChange={(e) => handleChange("status", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                {STATUS_EVENTO.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ag-prioridade" className="block text-sm font-medium text-slate-700 mb-1">
                Prioridade
              </label>
              <select
                id="ag-prioridade"
                value={form.prioridade || "Normal"}
                disabled={!canEditForm}
                onChange={(e) => handleChange("prioridade", e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                {PRIORIDADES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ag-descricao" className="block text-sm font-medium text-slate-700 mb-1">
              Descrição
            </label>
            <textarea
              id="ag-descricao"
              value={form.descricao || ""}
              disabled={!canEditForm}
              onChange={(e) => handleChange("descricao", e.target.value)}
              placeholder="Detalhes do evento..."
              rows={3}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <input
                id="ag-lembrete"
                type="checkbox"
                checked={!!form.lembrete}
                disabled={!canEditForm}
                onChange={(e) => handleChange("lembrete", e.target.checked)}
              />
              <label htmlFor="ag-lembrete" className="text-sm font-medium text-slate-700">
                Lembrete ativo
              </label>
            </div>
            {form.lembrete && (
              <div className="flex items-center gap-2">
                <label htmlFor="ag-tempo" className="text-sm text-slate-700">
                  Minutos antes:
                </label>
                <input
                  id="ag-tempo"
                  type="number"
                  min="0"
                  value={form.tempo_lembrete ?? 30}
                  disabled={!canEditForm}
                  onChange={(e) =>
                    handleChange(
                      "tempo_lembrete",
                      Math.max(0, parseInt(e.target.value, 10) || 0)
                    )
                  }
                  className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm disabled:bg-slate-100"
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="ag-link" className="block text-sm font-medium text-slate-700 mb-1">
              Link de Reunião (Meet, Zoom, etc)
            </label>
            <input
              id="ag-link"
              type="text"
              value={form.link_reuniao || ""}
              disabled={!canEditForm}
              onChange={(e) => handleChange("link_reuniao", e.target.value)}
              placeholder="https://..."
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => onOpenChange?.(false)}
              className="px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading || !canEditForm}
              className="px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
