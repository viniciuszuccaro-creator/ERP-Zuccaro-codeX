import React from "react";
import { CheckCircle2 } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

const UNIDADES_PRINCIPAIS = [
  { value: "UN", label: "Unidade (UN)" },
  { value: "PÇ", label: "Peça (PÇ)" },
  { value: "KG", label: "Quilograma (KG)" },
  { value: "MT", label: "Metro (MT)" },
  { value: "TON", label: "Tonelada (TON)" },
];

const UNIDADES_HABILITADAS = ["UN", "PÇ", "KG", "MT", "TON", "CX", "BARRA"];

export default function ConversoesTab({
  formData = {},
  setFormData,
  toggleUnidadeSecundaria,
  calculoConversao,
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (canCreate("Cadastros", "Produto") || canEdit("Cadastros", "Produto"));

  return (
    <div className="rounded-lg border border-indigo-300 bg-white shadow-sm p-4 space-y-4">
      <h3 className="font-bold text-indigo-900">Unidades e Conversões</h3>

      <div className="rounded-md border border-indigo-300 bg-indigo-50 p-3 text-sm text-indigo-900">
        <strong>REGRA MESTRE:</strong> As unidades selecionadas aqui estarão disponíveis em Vendas, Compras e Movimentações
      </div>

      <div>
        <label htmlFor="prod-unidade-principal" className="block text-sm font-medium text-slate-700 mb-1">
          Unidade Principal (Relatórios) *
        </label>
        <select
          id="prod-unidade-principal"
          value={formData.unidade_principal || "KG"}
          disabled={!canEditForm}
          onChange={(e) => {
            const v = e.target.value;
            setFormData?.((prev) => ({ ...prev, unidade_principal: v, unidade_medida: v }));
          }}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          {UNIDADES_PRINCIPAIS.map((u) => (
            <option key={u.value} value={u.value}>
              {u.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1">
          Unidades Habilitadas (Multi-Select) *
        </span>
        <div className="flex flex-wrap gap-2 p-3 border border-slate-200 rounded-lg bg-white">
          {UNIDADES_HABILITADAS.map((unidade) => {
            const selected = (formData.unidades_secundarias || []).includes(unidade);
            return (
              <button
                key={unidade}
                type="button"
                disabled={!canEditForm}
                onClick={() => toggleUnidadeSecundaria?.(unidade)}
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition-colors disabled:opacity-50 ${
                  selected
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                }`}
              >
                {selected && <CheckCircle2 className="w-3 h-3 mr-1" />}
                {unidade}
              </button>
            );
          })}
        </div>
      </div>

      {calculoConversao && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <h4 className="font-semibold text-sm text-green-900 mb-3">Fatores de Conversão</h4>
          <div className="grid grid-cols-2 gap-3 text-xs text-green-900">
            <p>1 PÇ = {(Number(calculoConversao.kg_por_peca) || 0).toFixed(2)} KG</p>
            <p>1 MT = {(Number(calculoConversao.kg_por_metro) || 0).toFixed(3)} KG</p>
            <p>1 TON = {(Number(calculoConversao.peca_por_ton) || 0).toFixed(1)} PÇ</p>
            <p>1 PÇ = {Number(calculoConversao.metros_por_peca) || 0} MT</p>
          </div>
        </div>
      )}
    </div>
  );
}
