import React from "react";
import { Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

const ORIGENS = [
  "0 - Nacional",
  "1 - Estrangeira Importação Direta",
  "2 - Estrangeira Mercado Interno",
];

function formatDateTimeSP(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export default function TabelaFiscalTabValidacao({
  formData = {},
  setFormData,
  validandoIA = false,
  onValidarIA,
  podeUsarIA,
  podeEditar,
}) {
  const { hasPermission, canCreate, canEdit, isLoading: permLoading } = usePermissions();

  const canUseAI =
    typeof podeUsarIA === "boolean"
      ? podeUsarIA
      : !permLoading &&
        (hasPermission?.("Fiscal.TabelaFiscal.validarIA") ||
          hasPermission?.("Cadastros.TabelaFiscal.editar") ||
          canEdit?.("Fiscal", "TabelaFiscal"));

  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (hasPermission?.("Fiscal.TabelaFiscal.editar") ||
          hasPermission?.("Cadastros.TabelaFiscal.editar") ||
          canCreate?.("Fiscal", "TabelaFiscal") ||
          canEdit?.("Fiscal", "TabelaFiscal"));

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="px-4 pt-4 pb-2">
        <h3 className="text-sm font-semibold text-slate-800">Status de Validação IA</h3>
      </div>
      <div className="p-4 space-y-4">
        {formData.validado_ia ? (
          <div className="rounded-md border border-green-300 bg-green-50 p-3 flex items-start gap-2 text-sm text-green-900">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" />
            <div>
              <strong>Validado pela IA</strong>
              <p className="text-xs mt-1">Confiança: {formData.confianca_ia || 0}%</p>
              {formData.ultima_validacao_ia && (
                <p className="text-xs">
                  Última validação: {formatDateTimeSP(formData.ultima_validacao_ia)}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-md border border-orange-300 bg-orange-50 p-3 flex items-start gap-2 text-sm text-orange-900">
            <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5" />
            <span>
              Esta regra fiscal ainda não foi validada pela IA. Clique em &quot;Validar com IA&quot; para obter sugestões.
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onValidarIA}
          disabled={validandoIA || !canUseAI}
          data-sensitive="true"
          className="w-full inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {validandoIA ? "Validando com IA..." : "Validar com IA Fiscal"}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tf-prioridade" className="block text-xs font-medium text-slate-700 mb-1">
              Prioridade
            </label>
            <input
              id="tf-prioridade"
              type="number"
              min="0"
              value={formData.prioridade ?? 100}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ prioridade: Math.max(0, parseInt(e.target.value, 10) || 100) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
            <p className="text-xs text-slate-500 mt-1">Quanto maior, mais prioritária</p>
          </div>

          <div>
            <label htmlFor="tf-origem" className="block text-xs font-medium text-slate-700 mb-1">
              Origem da Mercadoria
            </label>
            <select
              id="tf-origem"
              value={formData.origem_mercadoria || "0 - Nacional"}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ origem_mercadoria: e.target.value })}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {ORIGENS.map((orig) => (
                <option key={orig} value={orig}>
                  {orig}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="tf-legislacao" className="block text-sm font-medium text-slate-700 mb-1">
            Legislação Base
          </label>
          <textarea
            id="tf-legislacao"
            value={formData.legislacao_base || ""}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ legislacao_base: e.target.value })}
            placeholder="Referência à legislação..."
            rows={2}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
