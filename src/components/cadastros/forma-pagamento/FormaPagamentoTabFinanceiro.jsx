import React from "react";
import { Percent } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function FormaPagamentoTabFinanceiro({
  formData = {},
  setFormData,
  podeSalvar,
}) {
  const { hasPermission, canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeSalvar === "boolean"
      ? podeSalvar
      : !permLoading &&
        (hasPermission?.("Cadastros.FormaPagamento.criar") ||
          hasPermission?.("Cadastros.FormaPagamento.editar") ||
          canCreate?.("Cadastros", "FormaPagamento") ||
          canEdit?.("Cadastros", "FormaPagamento"));

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <label htmlFor="fp-aceita-desconto" className="text-sm font-semibold text-slate-800">
              Permite Desconto
            </label>
            <input
              id="fp-aceita-desconto"
              type="checkbox"
              checked={!!formData.aceita_desconto}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ aceita_desconto: e.target.checked })}
            />
          </div>
          {formData.aceita_desconto && (
            <div>
              <label htmlFor="fp-pct-desconto" className="block text-xs font-medium text-slate-700">
                % Desconto Padrão
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  id="fp-pct-desconto"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={formData.percentual_desconto_padrao ?? 0}
                  disabled={!canEditForm}
                  onChange={(e) =>
                    updateForm({
                      percentual_desconto_padrao: Math.min(
                        100,
                        Math.max(0, parseFloat(e.target.value) || 0)
                      ),
                    })
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
                />
                <Percent className="w-4 h-4 text-green-600" />
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <label htmlFor="fp-aplicar-acrescimo" className="text-sm font-semibold text-slate-800">
              Aplicar Acréscimo
            </label>
            <input
              id="fp-aplicar-acrescimo"
              type="checkbox"
              checked={!!formData.aplicar_acrescimo}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ aplicar_acrescimo: e.target.checked })}
            />
          </div>
          {formData.aplicar_acrescimo && (
            <div>
              <label htmlFor="fp-pct-acrescimo" className="block text-xs font-medium text-slate-700">
                % Acréscimo Padrão (Taxa)
              </label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  id="fp-pct-acrescimo"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={formData.percentual_acrescimo_padrao ?? 0}
                  disabled={!canEditForm}
                  onChange={(e) =>
                    updateForm({
                      percentual_acrescimo_padrao: Math.min(
                        100,
                        Math.max(0, parseFloat(e.target.value) || 0)
                      ),
                    })
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
                />
                <Percent className="w-4 h-4 text-orange-600" />
              </div>
            </div>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="fp-prazo-comp" className="block text-sm font-medium text-slate-700 mb-1">
          Prazo de Compensação (dias)
        </label>
        <input
          id="fp-prazo-comp"
          type="number"
          min="0"
          value={formData.prazo_compensacao_dias ?? 0}
          disabled={!canEditForm}
          onChange={(e) =>
            updateForm({
              prazo_compensacao_dias: Math.max(0, parseInt(e.target.value, 10) || 0),
            })
          }
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
        <p className="text-xs text-slate-500 mt-1">Dias até o dinheiro entrar na conta</p>
      </div>
    </div>
  );
}
