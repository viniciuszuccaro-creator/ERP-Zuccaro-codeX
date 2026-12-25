import React from "react";
import usePermissions from "@/components/lib/usePermissions";
import { TIPOS_PAGAMENTO, ICONES } from "./useFormaPagamentoForm";

export default function FormaPagamentoTabGeral({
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
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor="fp-codigo" className="block text-sm font-medium text-slate-700 mb-1">
          Código *
        </label>
        <input
          id="fp-codigo"
          type="text"
          value={formData.codigo || ""}
          disabled={!canEditForm}
          required
          onChange={(e) => updateForm({ codigo: e.target.value })}
          placeholder="Ex: FP001"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div>
        <label htmlFor="fp-descricao" className="block text-sm font-medium text-slate-700 mb-1">
          Descrição *
        </label>
        <input
          id="fp-descricao"
          type="text"
          value={formData.descricao || ""}
          disabled={!canEditForm}
          required
          onChange={(e) => updateForm({ descricao: e.target.value })}
          placeholder="Ex: PIX"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div>
        <label htmlFor="fp-tipo" className="block text-sm font-medium text-slate-700 mb-1">
          Tipo Base *
        </label>
        <select
          id="fp-tipo"
          value={formData.tipo || "Dinheiro"}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ tipo: e.target.value })}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          {TIPOS_PAGAMENTO.map((tipo) => (
            <option key={tipo} value={tipo}>
              {tipo}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="fp-icone" className="block text-sm font-medium text-slate-700 mb-1">
          Ícone
        </label>
        <select
          id="fp-icone"
          value={formData.icone || "💵"}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ icone: e.target.value })}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          {ICONES.map(({ icon, label }) => (
            <option key={icon} value={icon}>
              {icon} {label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="fp-cor" className="block text-sm font-medium text-slate-700 mb-1">
          Cor (Hex)
        </label>
        <input
          id="fp-cor"
          type="text"
          value={formData.cor || "#10b981"}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ cor: e.target.value })}
          placeholder="#10b981"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div>
        <label htmlFor="fp-ordem" className="block text-sm font-medium text-slate-700 mb-1">
          Ordem Exibição
        </label>
        <input
          id="fp-ordem"
          type="number"
          min="0"
          value={formData.ordem_exibicao ?? 0}
          disabled={!canEditForm}
          onChange={(e) =>
            updateForm({ ordem_exibicao: Math.max(0, parseInt(e.target.value, 10) || 0) })
          }
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div className="flex items-center gap-2 pt-2">
        <input
          id="fp-ativa"
          type="checkbox"
          checked={!!formData.ativa}
          disabled={!canEditForm}
          data-sensitive="true"
          onChange={(e) => updateForm({ ativa: e.target.checked })}
        />
        <label htmlFor="fp-ativa" className="text-sm font-medium text-slate-700">
          Ativa
        </label>
      </div>
    </div>
  );
}
