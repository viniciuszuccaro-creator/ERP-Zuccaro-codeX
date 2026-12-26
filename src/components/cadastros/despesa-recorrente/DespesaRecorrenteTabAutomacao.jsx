import React from "react";
import usePermissions from "@/components/lib/usePermissions";

export default function DespesaRecorrenteTabAutomacao({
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <label htmlFor="dr-gerar-auto" className="block text-sm font-medium text-slate-700">
            Gerar Automaticamente
          </label>
          <p className="text-xs text-slate-500">Criar títulos automaticamente</p>
        </div>
        <input
          id="dr-gerar-auto"
          type="checkbox"
          checked={!!formData.gerar_automaticamente}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ gerar_automaticamente: e.target.checked })}
        />
      </div>

      {formData.gerar_automaticamente && (
        <>
          <div>
            <label htmlFor="dr-antecedencia" className="block text-sm font-medium text-slate-700 mb-1">
              Antecedência (Dias)
            </label>
            <input
              id="dr-antecedencia"
              type="number"
              min="0"
              value={formData.antecedencia_dias ?? 5}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({
                  antecedencia_dias: Math.max(0, parseInt(e.target.value, 10) || 0),
                })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
            <p className="text-xs text-slate-500 mt-1">
              Quantos dias antes do vencimento gerar o título
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="dr-notificar" className="block text-sm font-medium text-slate-700">
                Notificar na Criação
              </label>
              <p className="text-xs text-slate-500">Enviar notificação ao criar título</p>
            </div>
            <input
              id="dr-notificar"
              type="checkbox"
              checked={!!formData.notificar_criacao}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ notificar_criacao: e.target.checked })}
            />
          </div>
        </>
      )}

      <div className="flex items-center justify-between">
        <div>
          <label htmlFor="dr-ativa" className="block text-sm font-medium text-slate-700">
            Configuração Ativa
          </label>
          <p className="text-xs text-slate-500">Ativar/desativar esta despesa recorrente</p>
        </div>
        <input
          id="dr-ativa"
          type="checkbox"
          checked={!!formData.ativa}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ ativa: e.target.checked })}
        />
      </div>
    </div>
  );
}
