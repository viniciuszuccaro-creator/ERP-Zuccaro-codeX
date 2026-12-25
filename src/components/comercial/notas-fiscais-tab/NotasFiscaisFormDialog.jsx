import React from 'react';
import { Plus } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';

export function parseValorMonetarioNF(raw) {
  const txt = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(txt)) return null;
  const n = Number(txt);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const INPUT_CLS = 'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm';
const LABEL_CLS = 'block text-xs font-medium text-slate-700 mb-1';

/**
 * Dialog de criação/edição rápida de Nota Fiscal.
 * Fail-closed: bloqueia gatilho e submit sem permissão explícita.
 */
export default function NotasFiscaisFormDialog({
  isDialogOpen = false,
  setIsDialogOpen,
  selectedNF = null,
  formData = {},
  setFormData,
  handleSubmit,
  resetForm,
  createMutation,
  updateMutation,
  podeCriar: podeCriarProp,
  podeEditar: podeEditarProp,
}) {
  const { hasPermission, canCreate, canEdit, isLoading } = usePermissions();

  const podeCriarHook =
    !isLoading &&
    Boolean(
      hasPermission('Fiscal', 'nfe', 'criar') ||
        hasPermission('Fiscal', 'NotaFiscal', 'criar') ||
        canCreate('Fiscal', 'nfe')
    );
  const podeEditarHook =
    !isLoading &&
    Boolean(
      hasPermission('Fiscal', 'nfe', 'editar') ||
        hasPermission('Fiscal', 'NotaFiscal', 'editar') ||
        canEdit('Fiscal', 'nfe')
    );

  const podeCriar = podeCriarProp !== undefined ? Boolean(podeCriarProp) : podeCriarHook;
  const podeEditar = podeEditarProp !== undefined ? Boolean(podeEditarProp) : podeEditarHook;
  const podeSubmeter = selectedNF ? podeEditar : podeCriar;
  const pendente = Boolean(createMutation?.isPending || updateMutation?.isPending);

  const handleFechar = () => {
    setIsDialogOpen?.(false);
    resetForm?.();
  };

  return (
    <>
      <button
        type="button"
        data-testid="btn-abrir-nf-rapido"
        disabled={!podeCriar}
        onClick={() => {
          if (!podeCriar) return;
          setIsDialogOpen?.(true);
        }}
        className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus className="w-4 h-4 mr-2" /> Nova NF-e (Rápido)
      </button>

      {isDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="nf-form-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-semibold">
              {selectedNF ? 'Editar' : 'Nova'} Nota Fiscal
            </h2>

            <form
              onSubmit={(e) => {
                if (!podeSubmeter) {
                  e.preventDefault();
                  return;
                }
                handleSubmit?.(e);
              }}
              className="space-y-4"
            >
              <div>
                <label className={LABEL_CLS} htmlFor="nf-tipo">Tipo *</label>
                <select
                  id="nf-tipo"
                  data-testid="select-nf-form-tipo"
                  value={formData.tipo || 'NF-e (Saída)'}
                  onChange={(e) => setFormData?.({ ...formData, tipo: e.target.value })}
                  className={INPUT_CLS}
                >
                  <option value="NF-e (Saída)">NF-e (Saída)</option>
                  <option value="NF-e (Entrada)">NF-e (Entrada)</option>
                  <option value="NFS-e">NFS-e</option>
                  <option value="CT-e">CT-e</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLS} htmlFor="nf-cliente">Cliente/Fornecedor *</label>
                <input
                  id="nf-cliente"
                  className={INPUT_CLS}
                  value={formData.cliente_fornecedor || ''}
                  onChange={(e) => setFormData?.({ ...formData, cliente_fornecedor: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLS} htmlFor="nf-numero">Número *</label>
                  <input
                    id="nf-numero"
                    className={INPUT_CLS}
                    value={formData.numero || ''}
                    onChange={(e) => setFormData?.({ ...formData, numero: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLS} htmlFor="nf-serie">Série *</label>
                  <input
                    id="nf-serie"
                    className={INPUT_CLS}
                    value={formData.serie || ''}
                    onChange={(e) => setFormData?.({ ...formData, serie: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLS} htmlFor="nf-data">Data de Emissão *</label>
                  <input
                    id="nf-data"
                    type="date"
                    className={INPUT_CLS}
                    value={formData.data_emissao || ''}
                    onChange={(e) => setFormData?.({ ...formData, data_emissao: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLS} htmlFor="nf-vprod">Valor Produtos *</label>
                  <input
                    id="nf-vprod"
                    type="number"
                    step="0.01"
                    min="0"
                    className={INPUT_CLS}
                    value={formData.valor_produtos ?? 0}
                    onChange={(e) => {
                      const val = parseValorMonetarioNF(e.target.value);
                      if (val === null) return;
                      setFormData?.({ ...formData, valor_produtos: val });
                    }}
                    required
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLS} htmlFor="nf-vtotal">Valor Total *</label>
                <input
                  id="nf-vtotal"
                  type="number"
                  step="0.01"
                  min="0"
                  className={INPUT_CLS}
                  value={formData.valor_total ?? 0}
                  onChange={(e) => {
                    const val = parseValorMonetarioNF(e.target.value);
                    if (val === null) return;
                    setFormData?.({ ...formData, valor_total: val });
                  }}
                  required
                />
              </div>

              <div>
                <label className={LABEL_CLS} htmlFor="nf-obs">Observações</label>
                <textarea
                  id="nf-obs"
                  className={INPUT_CLS}
                  value={formData.observacoes || ''}
                  onChange={(e) => setFormData?.({ ...formData, observacoes: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  data-testid="btn-cancelar-nf-form"
                  onClick={handleFechar}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-testid="btn-submit-nf-form"
                  disabled={!podeSubmeter || pendente}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {selectedNF ? 'Atualizar' : 'Criar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
