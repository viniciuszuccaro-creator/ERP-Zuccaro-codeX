import React from "react";
import usePermissions from "@/components/lib/usePermissions";

const LIMITE_FIELDS = [
  { key: "valor_minimo", label: "Valor Mínimo Transação (R$)" },
  { key: "valor_maximo", label: "Valor Máximo Transação (R$)" },
  { key: "limite_diario", label: "Limite Diário (R$)" },
  { key: "limite_mensal", label: "Limite Mensal (R$)" },
];

export default function GatewayConfigTab({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {LIMITE_FIELDS.map(({ key, label }) => (
          <div key={key}>
            <label className="block text-xs font-medium mb-1">{label}</label>
            <input
              type="number"
              step="0.01"
              min="0"
              data-testid={`input-gateway-${key}`}
              disabled={!allowEditar}
              value={formData.limites_transacao?.[key] ?? 0}
              onChange={(e) =>
                setFormData?.({
                  ...formData,
                  limites_transacao: {
                    ...(formData.limites_transacao || {}),
                    [key]: Math.max(0, parseFloat(e.target.value) || 0),
                  },
                })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
        ))}
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Observações</label>
        <textarea
          disabled={!allowEditar}
          value={formData.observacoes || ""}
          onChange={(e) => setFormData?.({ ...formData, observacoes: e.target.value })}
          placeholder="Informações adicionais sobre este gateway..."
          rows={3}
          className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
    </div>
  );
}
