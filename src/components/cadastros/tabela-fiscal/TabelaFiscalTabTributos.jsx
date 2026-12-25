import React from "react";
import usePermissions from "@/components/lib/usePermissions";

export default function TabelaFiscalTabTributos({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { hasPermission, canCreate, canEdit, isLoading: permLoading } = usePermissions();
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

  const parseNonNegativeFloat = (val) => Math.max(0, parseFloat(val) || 0);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 space-y-3">
        <h3 className="text-sm font-semibold text-slate-800">ICMS</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tf-icms-cst" className="block text-xs font-medium text-slate-700 mb-1">
              CST/CSOSN
            </label>
            <input
              id="tf-icms-cst"
              type="text"
              value={formData.icms_cst_csosn || ""}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ icms_cst_csosn: e.target.value })}
              placeholder="Ex: 102"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor="tf-icms-aliq" className="block text-xs font-medium text-slate-700 mb-1">
              Alíquota (%)
            </label>
            <input
              id="tf-icms-aliq"
              type="number"
              min="0"
              step="0.01"
              value={formData.icms_aliquota ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ icms_aliquota: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tf-icms-red" className="block text-xs font-medium text-slate-700 mb-1">
              Redução Base (%)
            </label>
            <input
              id="tf-icms-red"
              type="number"
              min="0"
              step="0.01"
              value={formData.icms_reducao_base ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ icms_reducao_base: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor="tf-icms-mva" className="block text-xs font-medium text-slate-700 mb-1">
              MVA ST (%)
            </label>
            <input
              id="tf-icms-mva"
              type="number"
              min="0"
              step="0.01"
              value={formData.icms_st_mva ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ icms_st_mva: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">PIS</h3>
          <div>
            <label htmlFor="tf-pis-cst" className="block text-xs font-medium text-slate-700 mb-1">
              CST
            </label>
            <input
              id="tf-pis-cst"
              type="text"
              value={formData.pis_cst || ""}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ pis_cst: e.target.value })}
              placeholder="Ex: 01"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor="tf-pis-aliq" className="block text-xs font-medium text-slate-700 mb-1">
              Alíquota (%)
            </label>
            <input
              id="tf-pis-aliq"
              type="number"
              min="0"
              step="0.01"
              value={formData.pis_aliquota ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ pis_aliquota: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="rounded-lg border border-purple-200 bg-purple-50 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">COFINS</h3>
          <div>
            <label htmlFor="tf-cofins-cst" className="block text-xs font-medium text-slate-700 mb-1">
              CST
            </label>
            <input
              id="tf-cofins-cst"
              type="text"
              value={formData.cofins_cst || ""}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ cofins_cst: e.target.value })}
              placeholder="Ex: 01"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor="tf-cofins-aliq" className="block text-xs font-medium text-slate-700 mb-1">
              Alíquota (%)
            </label>
            <input
              id="tf-cofins-aliq"
              type="number"
              min="0"
              step="0.01"
              value={formData.cofins_aliquota ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ cofins_aliquota: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">IPI</h3>
          <div>
            <label htmlFor="tf-ipi-cst" className="block text-xs font-medium text-slate-700 mb-1">
              CST
            </label>
            <input
              id="tf-ipi-cst"
              type="text"
              value={formData.ipi_cst || ""}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ ipi_cst: e.target.value })}
              placeholder="Ex: 53"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor="tf-ipi-aliq" className="block text-xs font-medium text-slate-700 mb-1">
              Alíquota (%)
            </label>
            <input
              id="tf-ipi-aliq"
              type="number"
              min="0"
              step="0.01"
              value={formData.ipi_aliquota ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ ipi_aliquota: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800">Outros</h3>
          <div>
            <label htmlFor="tf-fcp-aliq" className="block text-xs font-medium text-slate-700 mb-1">
              FCP (%)
            </label>
            <input
              id="tf-fcp-aliq"
              type="number"
              min="0"
              step="0.01"
              value={formData.fcp_aliquota ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ fcp_aliquota: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor="tf-difal-aliq" className="block text-xs font-medium text-slate-700 mb-1">
              DIFAL (%)
            </label>
            <input
              id="tf-difal-aliq"
              type="number"
              min="0"
              step="0.01"
              value={formData.diferencial_aliquota ?? 0}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({ diferencial_aliquota: parseNonNegativeFloat(e.target.value) })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
