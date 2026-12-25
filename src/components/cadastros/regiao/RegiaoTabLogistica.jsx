import React from "react";
import { DEFAULT_FORM } from "./regiaoConstants";
import usePermissions from "@/components/lib/usePermissions";

export default function RegiaoTabLogistica({
  formData = DEFAULT_FORM,
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const logistica = formData?.logistica || DEFAULT_FORM.logistica;
  const update = (field, value) =>
    setFormData?.({ ...formData, logistica: { ...logistica, [field]: value } });

  return (
    <div className="space-y-4 mt-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Prazo Entrega Padrão (dias)</label>
          <input
            type="number"
            min="0"
            disabled={!allowEditar}
            value={logistica.prazo_entrega_padrao_dias ?? 0}
            onChange={(e) =>
              update("prazo_entrega_padrao_dias", Math.max(0, parseFloat(e.target.value) || 0))
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Custo Frete Base (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={logistica.custo_frete_base ?? 0}
            onChange={(e) => update("custo_frete_base", Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>

      <div className="flex items-center justify-between p-3 border rounded-lg">
        <label htmlFor="permite_entrega_expressa" className="text-sm font-medium cursor-pointer">
          Permite Entrega Expressa
        </label>
        <input
          id="permite_entrega_expressa"
          type="checkbox"
          disabled={!allowEditar}
          checked={Boolean(logistica.permite_entrega_expressa)}
          onChange={(e) => update("permite_entrega_expressa", e.target.checked)}
        />
      </div>

      {logistica.permite_entrega_expressa && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Prazo Expressa (dias)</label>
            <input
              type="number"
              min="0"
              disabled={!allowEditar}
              value={logistica.prazo_entrega_expressa_dias ?? 0}
              onChange={(e) =>
                update("prazo_entrega_expressa_dias", Math.max(0, parseFloat(e.target.value) || 0))
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Acréscimo Expresso (%)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={!allowEditar}
              value={logistica.acrescimo_frete_expresso_percentual ?? 0}
              onChange={(e) =>
                update(
                  "acrescimo_frete_expresso_percentual",
                  Math.max(0, parseFloat(e.target.value) || 0)
                )
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Distância Centro Distribuição (km)</label>
          <input
            type="number"
            min="0"
            disabled={!allowEditar}
            value={logistica.distancia_centro_distribuicao_km ?? 0}
            onChange={(e) =>
              update("distancia_centro_distribuicao_km", Math.max(0, parseFloat(e.target.value) || 0))
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Dificuldade de Acesso</label>
          <select
            disabled={!allowEditar}
            value={logistica.dificuldade_acesso || "Fácil"}
            onChange={(e) => update("dificuldade_acesso", e.target.value)}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="Fácil">Fácil</option>
            <option value="Moderado">Moderado</option>
            <option value="Difícil">Difícil</option>
          </select>
        </div>
      </div>
    </div>
  );
}
