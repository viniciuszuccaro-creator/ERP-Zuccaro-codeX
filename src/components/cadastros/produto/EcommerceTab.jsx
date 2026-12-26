import React from "react";
import { Loader2, Sparkles } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function EcommerceTab({
  formData = {},
  setFormData,
  modoManual = false,
  gerarDescricaoSEO,
  gerandoDescricaoSEO = false,
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (canCreate("Cadastros", "Produto") || canEdit("Cadastros", "Produto"));

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-purple-200 bg-white shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-purple-900">Canais de Venda</h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200">
            <div>
              <label htmlFor="prod-exibir-site" className="text-base font-semibold text-slate-800">
                Exibir no Site
              </label>
              <p className="text-xs text-slate-500">Produto aparecerá no catálogo web</p>
            </div>
            <input
              id="prod-exibir-site"
              type="checkbox"
              checked={!!formData.exibir_no_site}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ exibir_no_site: e.target.checked })}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200">
            <div>
              <label htmlFor="prod-exibir-mkt" className="text-base font-semibold text-slate-800">
                Sincronizar Marketplace
              </label>
              <p className="text-xs text-slate-500">Mercado Livre, Shopee</p>
            </div>
            <input
              id="prod-exibir-mkt"
              type="checkbox"
              checked={!!formData.exibir_no_marketplace}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ exibir_no_marketplace: e.target.checked })}
            />
          </div>
        </div>
      </div>

      {(formData.exibir_no_site || formData.exibir_no_marketplace) && (
        <div className="rounded-lg border border-green-200 bg-white shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-green-900">Descrição SEO</h3>
            <button
              type="button"
              onClick={gerarDescricaoSEO}
              disabled={!canEditForm || gerandoDescricaoSEO || modoManual}
              className="inline-flex items-center px-3 py-1.5 rounded-md bg-green-600 text-white text-xs font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {gerandoDescricaoSEO ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              Gerar com IA
            </button>
          </div>

          <textarea
            value={formData.descricao_seo || ""}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ descricao_seo: e.target.value })}
            placeholder="Descrição detalhada para SEO..."
            rows={4}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />

          <div>
            <label htmlFor="prod-slug" className="block text-sm font-medium text-slate-700 mb-1">
              URL Amigável (Slug)
            </label>
            <input
              id="prod-slug"
              type="text"
              value={formData.slug_site || ""}
              disabled={!canEditForm}
              onChange={(e) =>
                updateForm({
                  slug_site: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                })
              }
              placeholder="vergalhao-8mm-ca50"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
