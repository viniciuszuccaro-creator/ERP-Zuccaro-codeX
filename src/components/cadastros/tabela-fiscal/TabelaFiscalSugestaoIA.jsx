import React from "react";
import { Sparkles } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function TabelaFiscalSugestaoIA({
  sugestaoIA,
  onAplicar,
  podeSalvar,
}) {
  const { hasPermission, canEdit, isLoading: permLoading } = usePermissions();
  const canSaveRule =
    typeof podeSalvar === "boolean"
      ? podeSalvar
      : !permLoading &&
        (hasPermission?.("Fiscal.TabelaFiscal.editar") ||
          hasPermission?.("Cadastros.TabelaFiscal.editar") ||
          canEdit?.("Fiscal", "TabelaFiscal"));

  if (!sugestaoIA) return null;

  return (
    <div className="rounded-lg border border-purple-300 bg-purple-50 p-4 text-sm text-slate-800">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 font-semibold text-purple-900">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span>Sugestão da IA Fiscal:</span>
          </div>
          {sugestaoIA.recomendacao && (
            <p className="mt-1 text-slate-700">{sugestaoIA.recomendacao}</p>
          )}
          {Array.isArray(sugestaoIA.alertas) && sugestaoIA.alertas.length > 0 && (
            <ul className="mt-2 space-y-1">
              {sugestaoIA.alertas.map((alerta, idx) => (
                <li key={idx} className="text-xs text-slate-700">
                  • {alerta}
                </li>
              ))}
            </ul>
          )}
          {sugestaoIA.legislacao && (
            <p className="text-xs mt-2 text-purple-700">
              <strong>Base Legal:</strong> {sugestaoIA.legislacao}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onAplicar}
          disabled={!canSaveRule}
          data-sensitive="true"
          className="px-3 py-1.5 rounded-md bg-purple-600 text-white text-xs font-medium hover:bg-purple-700 disabled:opacity-50"
        >
          Aplicar Sugestões
        </button>
      </div>
    </div>
  );
}
