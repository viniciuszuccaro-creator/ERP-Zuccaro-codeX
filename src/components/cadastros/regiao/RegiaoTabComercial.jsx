import React from "react";
import { DEFAULT_FORM } from "./regiaoConstants";
import usePermissions from "@/components/lib/usePermissions";

export default function RegiaoTabComercial({
  formData = DEFAULT_FORM,
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const comercial = formData?.comercial || DEFAULT_FORM.comercial;
  const update = (field, value) =>
    setFormData?.({ ...formData, comercial: { ...comercial, [field]: value } });

  return (
    <div className="space-y-4 mt-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Meta de Vendas Mensal (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={comercial.meta_vendas_mensal ?? 0}
            onChange={(e) => update("meta_vendas_mensal", Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Comissão Extra (%)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={comercial.comissao_extra_percentual ?? 0}
            onChange={(e) =>
              update("comissao_extra_percentual", Math.max(0, parseFloat(e.target.value) || 0))
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Desconto Máximo (%)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={comercial.desconto_maximo_permitido_percentual ?? 0}
            onChange={(e) =>
              update(
                "desconto_maximo_permitido_percentual",
                Math.max(0, parseFloat(e.target.value) || 0)
              )
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Exige Aprovação Acima de (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={comercial.exige_aprovacao_acima_valor ?? 0}
            onChange={(e) =>
              update("exige_aprovacao_acima_valor", Math.max(0, parseFloat(e.target.value) || 0))
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Prioridade de Atendimento</label>
        <select
          disabled={!allowEditar}
          value={comercial.prioridade_atendimento || "Normal"}
          onChange={(e) => update("prioridade_atendimento", e.target.value)}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Baixa">Baixa</option>
          <option value="Normal">Normal</option>
          <option value="Alta">Alta</option>
          <option value="Urgente">Urgente</option>
        </select>
      </div>
    </div>
  );
}
