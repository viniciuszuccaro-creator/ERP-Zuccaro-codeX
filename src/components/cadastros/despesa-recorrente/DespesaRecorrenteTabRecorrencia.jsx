import React from "react";
import usePermissions from "@/components/lib/usePermissions";
import { MESES_ANO } from "./useDespesaRecorrenteForm";

const PERIODICIDADES = [
  "Semanal",
  "Quinzenal",
  "Mensal",
  "Bimestral",
  "Trimestral",
  "Semestral",
  "Anual",
];

const INDICES_AJUSTE = ["Nenhum", "IPCA", "IGP-M", "INPC", "CDI"];

export default function DespesaRecorrenteTabRecorrencia({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (canCreate("Financeiro", "DespesaRecorrente") ||
          canEdit("Financeiro", "DespesaRecorrente"));

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  const mesesSelecionados = Array.isArray(formData.meses_aplicacao)
    ? formData.meses_aplicacao
    : [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-periodicidade" className="block text-sm font-medium text-slate-700 mb-1">
            Periodicidade *
          </label>
          <select
            id="dr-periodicidade"
            value={formData.periodicidade || "Mensal"}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ periodicidade: e.target.value })}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            {PERIODICIDADES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dr-dia-vencimento" className="block text-sm font-medium text-slate-700 mb-1">
            Dia do Vencimento
          </label>
          <input
            id="dr-dia-vencimento"
            type="number"
            min="1"
            max="31"
            value={formData.dia_vencimento ?? 5}
            disabled={!canEditForm}
            onChange={(e) =>
              updateForm({
                dia_vencimento: Math.min(31, Math.max(1, parseInt(e.target.value, 10) || 1)),
              })
            }
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-data-inicio" className="block text-sm font-medium text-slate-700 mb-1">
            Data Início *
          </label>
          <input
            id="dr-data-inicio"
            type="date"
            value={formData.data_inicio || ""}
            disabled={!canEditForm}
            required
            onChange={(e) => updateForm({ data_inicio: e.target.value })}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div>
          <label htmlFor="dr-data-fim" className="block text-sm font-medium text-slate-700 mb-1">
            Data Fim (Opcional)
          </label>
          <input
            id="dr-data-fim"
            type="date"
            value={formData.data_fim || ""}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ data_fim: e.target.value })}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-2">Meses de Aplicação</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {MESES_ANO.map((mes) => {
            const checked = mesesSelecionados.includes(mes.value);
            return (
              <label key={mes.value} className="flex items-center space-x-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!canEditForm}
                  onChange={(e) => {
                    const isChecked = e.target.checked;
                    setFormData?.((prev) => {
                      const current = Array.isArray(prev.meses_aplicacao)
                        ? prev.meses_aplicacao
                        : [];
                      const novos = isChecked
                        ? Array.from(new Set([...current, mes.value])).sort((a, b) => a - b)
                        : current.filter((m) => m !== mes.value);
                      return { ...prev, meses_aplicacao: novos };
                    });
                  }}
                />
                <span>{mes.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <label htmlFor="dr-ajuste-inflacao" className="block text-sm font-medium text-slate-700">
            Ajustar por Inflação
          </label>
          <p className="text-xs text-slate-500">Aplicar reajuste anual automático</p>
        </div>
        <input
          id="dr-ajuste-inflacao"
          type="checkbox"
          checked={!!formData.ajuste_inflacao}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ ajuste_inflacao: e.target.checked })}
        />
      </div>

      {formData.ajuste_inflacao && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="dr-indice-ajuste" className="block text-sm font-medium text-slate-700 mb-1">
              Índice de Ajuste
            </label>
            <select
              id="dr-indice-ajuste"
              value={formData.indice_ajuste || "Nenhum"}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ indice_ajuste: e.target.value })}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {INDICES_AJUSTE.map((indice) => (
                <option key={indice} value={indice}>
                  {indice}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dr-percentual-ajuste" className="block text-sm font-medium text-slate-700 mb-1">
              % Ajuste Anual Previsto
            </label>
            <input
              id="dr-percentual-ajuste"
              type="number"
              min="0"
              step="0.01"
              value={formData.percentual_ajuste_anual ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({
                  percentual_ajuste_anual: Math.max(0, parseFloat(e.target.value) || 0),
                })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
