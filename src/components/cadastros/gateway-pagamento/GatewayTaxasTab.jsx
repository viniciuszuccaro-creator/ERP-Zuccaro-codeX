import React from "react";
import usePermissions from "@/components/lib/usePermissions";

const TAXA_FIELDS = [
  { key: "taxa_boleto_fixa", label: "Taxa Boleto (Fixa em R$)" },
  { key: "taxa_pix_percentual", label: "Taxa PIX (%)" },
  { key: "taxa_cartao_debito_percentual", label: "Taxa Cartão Débito (%)" },
  { key: "taxa_cartao_credito_percentual", label: "Taxa Cartão Crédito (%)" },
];

export default function GatewayTaxasTab({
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
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {TAXA_FIELDS.map(({ key, label }) => (
        <div key={key}>
          <label className="block text-xs font-medium mb-1">{label}</label>
          <input
            type="number"
            step="0.01"
            min="0"
            data-testid={`input-gateway-${key}`}
            disabled={!allowEditar}
            value={formData.taxas_gateway?.[key] ?? 0}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                taxas_gateway: {
                  ...(formData.taxas_gateway || {}),
                  [key]: Math.max(0, parseFloat(e.target.value) || 0),
                },
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      ))}
    </div>
  );
}
