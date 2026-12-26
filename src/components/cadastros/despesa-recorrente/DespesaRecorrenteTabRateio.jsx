import React from "react";
import usePermissions from "@/components/lib/usePermissions";

export default function DespesaRecorrenteTabRateio({
  formData = {},
  setFormData,
  empresas = [],
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (canCreate("Financeiro", "DespesaRecorrente") ||
          canEdit("Financeiro", "DespesaRecorrente"));

  const empresasRateio = Array.isArray(formData.empresas_rateio)
    ? formData.empresas_rateio
    : [];

  const totalRateado = empresasRateio.reduce(
    (acc, item) => acc + (Number(item?.percentual) || 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <label htmlFor="dr-rateio-auto" className="block text-sm font-medium text-slate-700">
            Rateio Automático entre Empresas
          </label>
          <p className="text-xs text-slate-500">Distribuir despesa entre filiais</p>
        </div>
        <input
          id="dr-rateio-auto"
          type="checkbox"
          checked={!!formData.rateio_automatico}
          disabled={!canEditForm}
          onChange={(e) =>
            setFormData?.((prev) => ({ ...prev, rateio_automatico: e.target.checked }))
          }
        />
      </div>

      {formData.rateio_automatico && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Empresas para Rateio</span>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded ${
                Math.abs(totalRateado - 100) < 0.01
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              Total: {totalRateado.toFixed(2)}%
            </span>
          </div>

          {empresas.map((empresa) => {
            const rateio = empresasRateio.find((item) => item.empresa_id === empresa.id);
            const nomeEmpresa = empresa.nome_fantasia || empresa.razao_social || empresa.id;
            return (
              <div
                key={empresa.id}
                className="flex items-center gap-3 p-2 border border-slate-200 rounded"
              >
                <input
                  type="checkbox"
                  aria-label={`Ratear para ${nomeEmpresa}`}
                  checked={!!rateio}
                  disabled={!canEditForm}
                  onChange={(e) => {
                    const isChecked = e.target.checked;
                    setFormData?.((prev) => {
                      const atual = Array.isArray(prev.empresas_rateio)
                        ? prev.empresas_rateio
                        : [];
                      if (isChecked) {
                        if (atual.some((item) => item.empresa_id === empresa.id)) {
                          return prev;
                        }
                        return {
                          ...prev,
                          empresas_rateio: [
                            ...atual,
                            {
                              empresa_id: empresa.id,
                              empresa_nome: nomeEmpresa,
                              percentual: 0,
                            },
                          ],
                        };
                      }
                      return {
                        ...prev,
                        empresas_rateio: atual.filter((item) => item.empresa_id !== empresa.id),
                      };
                    });
                  }}
                />
                <span className="flex-1 text-sm text-slate-700">{nomeEmpresa}</span>
                {rateio && (
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    placeholder="%"
                    aria-label={`Percentual ${nomeEmpresa}`}
                    disabled={!canEditForm}
                    className="w-24 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm disabled:bg-slate-100"
                    value={rateio.percentual ?? 0}
                    onChange={(e) => {
                      const pct = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                      setFormData?.((prev) => ({
                        ...prev,
                        empresas_rateio: (Array.isArray(prev.empresas_rateio)
                          ? prev.empresas_rateio
                          : []
                        ).map((er) =>
                          er.empresa_id === empresa.id ? { ...er, percentual: pct } : er
                        ),
                      }));
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
