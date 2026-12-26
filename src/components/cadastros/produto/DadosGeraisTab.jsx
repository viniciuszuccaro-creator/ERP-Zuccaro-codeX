import React from "react";
import { Loader2, Sparkles, Package, Upload, Calculator, CheckCircle2 } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

const TIPOS_ITEM = [
  "Revenda",
  "Matéria-Prima Produção",
  "Produto Acabado",
  "Consumo Interno",
  "Serviço",
];

const TIPOS_ACO = ["CA-25", "CA-50", "CA-60"];

export default function DadosGeraisTab({
  formData = {},
  setFormData,
  produto,
  setores = [],
  grupos = [],
  marcas = [],
  iaSugestao,
  modoManual = false,
  processandoIA = false,
  analisarDescricaoIA,
  aplicarSugestaoIA,
  gerarImagemIA,
  uploadingFoto = false,
  handleUploadFoto,
  calculoConversao,
  podeCriar,
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm = produto?.id
    ? typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && canEdit("Cadastros", "Produto")
    : typeof podeCriar === "boolean"
    ? podeCriar
    : !permLoading && canCreate("Cadastros", "Produto");

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-purple-200 bg-white shadow-sm p-4 space-y-4">
        <h3 className="font-bold flex items-center gap-2 text-purple-900">
          <Package className="w-5 h-5" />
          Identificação do Produto
        </h3>

        <div>
          <label htmlFor="prod-descricao" className="block text-sm font-medium text-slate-700 mb-1">
            Descrição do Produto *
          </label>
          <div className="flex gap-2">
            <input
              id="prod-descricao"
              type="text"
              value={formData.descricao || ""}
              disabled={!canEditForm}
              required
              onChange={(e) => updateForm({ descricao: e.target.value })}
              placeholder="Ex: Vergalhão 8mm 12m CA-50"
              className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
            <button
              type="button"
              onClick={() => analisarDescricaoIA?.(formData.descricao)}
              disabled={!canEditForm || processandoIA || modoManual}
              className="inline-flex items-center px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              title="Analisar descrição com IA"
            >
              {processandoIA ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            IA preenche automaticamente NCM, peso e unidades
          </p>
        </div>

        {iaSugestao && !modoManual && (
          <div className="rounded-md border border-purple-300 bg-purple-100 p-3">
            <div className="flex justify-between items-start gap-2">
              <div>
                <p className="font-semibold text-sm text-purple-900 mb-1">IA Classificou:</p>
                <p className="text-xs text-purple-800">{iaSugestao.explicacao}</p>
                {iaSugestao.confianca && (
                  <span className="inline-block mt-2 rounded bg-purple-600 text-white text-xs px-2 py-0.5">
                    Confiança: {iaSugestao.confianca}%
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={aplicarSugestaoIA}
                disabled={!canEditForm}
                className="px-3 py-1.5 rounded-md bg-purple-600 text-white text-xs font-medium hover:bg-purple-700 disabled:opacity-50"
              >
                Aplicar Tudo
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prod-setor" className="block text-sm font-medium text-slate-700 mb-1">
              Setor de Atividade *
            </label>
            <select
              id="prod-setor"
              value={formData.setor_atividade_id || ""}
              disabled={!canEditForm}
              onChange={(e) => {
                const v = e.target.value;
                const setor = setores.find((s) => s.id === v);
                updateForm({
                  setor_atividade_id: v,
                  setor_atividade_nome: setor?.nome || "",
                });
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="">Selecione...</option>
              {setores
                .filter((s) => s.ativo !== false)
                .map((setor) => (
                  <option key={setor.id} value={setor.id}>
                    {setor.nome}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor="prod-grupo" className="block text-sm font-medium text-slate-700 mb-1">
              Grupo de Produto *
            </label>
            <select
              id="prod-grupo"
              value={formData.grupo_produto_id || ""}
              disabled={!canEditForm}
              onChange={(e) => {
                const v = e.target.value;
                const grupo = grupos.find((g) => g.id === v);
                setFormData?.((prev) => ({
                  ...prev,
                  grupo_produto_id: v,
                  grupo_produto_nome: grupo?.nome_grupo || "",
                  ncm: grupo?.ncm_padrao || prev.ncm,
                  margem_minima_percentual:
                    grupo?.margem_sugerida ?? prev.margem_minima_percentual,
                }));
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="">Selecione...</option>
              {grupos
                .filter((g) => g.ativo !== false)
                .map((grupo) => (
                  <option key={grupo.id} value={grupo.id}>
                    {grupo.nome_grupo} ({grupo.codigo})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label htmlFor="prod-marca" className="block text-sm font-medium text-slate-700 mb-1">
              Marca *
            </label>
            <select
              id="prod-marca"
              value={formData.marca_id || ""}
              disabled={!canEditForm}
              onChange={(e) => {
                const v = e.target.value;
                const marca = marcas.find((m) => m.id === v);
                updateForm({
                  marca_id: v,
                  marca_nome: marca?.nome_marca || "",
                });
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              <option value="">Selecione...</option>
              {marcas
                .filter((m) => m.ativo !== false)
                .map((marca) => (
                  <option key={marca.id} value={marca.id}>
                    {marca.nome_marca}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {formData.setor_atividade_nome &&
          formData.grupo_produto_nome &&
          formData.marca_nome && (
            <div className="rounded-md border border-green-300 bg-green-100 p-3 flex items-center gap-2 text-sm text-green-900">
              <CheckCircle2 className="w-4 h-4 text-green-700" />
              <span>
                <strong>Classificação Completa:</strong> {formData.setor_atividade_nome} →{" "}
                {formData.grupo_produto_nome} → {formData.marca_nome}
              </span>
            </div>
          )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prod-codigo" className="block text-sm font-medium text-slate-700 mb-1">
              Código/SKU *
            </label>
            <input
              id="prod-codigo"
              type="text"
              value={formData.codigo || ""}
              disabled={!canEditForm}
              required
              onChange={(e) => updateForm({ codigo: e.target.value })}
              placeholder="0001"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
            <p className="text-xs text-slate-500 mt-1">
              {produto ? "Código do produto" : `Próximo: ${formData.codigo || ""}`}
            </p>
          </div>

          <div>
            <label htmlFor="prod-ean" className="block text-sm font-medium text-slate-700 mb-1">
              Código de Barras
            </label>
            <input
              id="prod-ean"
              type="text"
              value={formData.codigo_barras || ""}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ codigo_barras: e.target.value })}
              placeholder="7891234567890"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prod-tipo-item" className="block text-sm font-medium text-slate-700 mb-1">
              Tipo de Item
            </label>
            <select
              id="prod-tipo-item"
              value={formData.tipo_item || "Revenda"}
              disabled={!canEditForm}
              onChange={(e) => updateForm({ tipo_item: e.target.value })}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {TIPOS_ITEM.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-slate-700 mb-1">Foto do Produto</span>
          <div className="flex items-center gap-4">
            {formData.foto_produto_url && (
              <img
                src={formData.foto_produto_url}
                alt="Produto"
                className="w-20 h-20 object-cover rounded border"
              />
            )}
            <div className="flex-1 flex gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadFoto}
                disabled={!canEditForm || uploadingFoto}
                className="hidden"
                id="foto-upload"
              />
              <label
                htmlFor="foto-upload"
                className={`flex-1 inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50 ${
                  !canEditForm || uploadingFoto ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                {uploadingFoto ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                {formData.foto_produto_url ? "Alterar" : "Upload"}
              </label>
              {!modoManual && (
                <button
                  type="button"
                  onClick={gerarImagemIA}
                  disabled={!canEditForm || uploadingFoto}
                  className="inline-flex items-center px-3 py-2 rounded-md bg-purple-600 text-white text-xs font-medium hover:bg-purple-700 disabled:opacity-50"
                >
                  {uploadingFoto ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300">
        <div>
          <label htmlFor="prod-eh-bitola" className="text-base font-semibold text-slate-800">
            É uma Bitola de Aço?
          </label>
          <p className="text-xs text-slate-500">
            Habilita campos específicos e conversão PÇ ↔ KG ↔ MT
          </p>
        </div>
        <input
          id="prod-eh-bitola"
          type="checkbox"
          checked={!!formData.eh_bitola}
          disabled={!canEditForm}
          onChange={(e) => {
            const checked = e.target.checked;
            setFormData?.((prev) => ({
              ...prev,
              eh_bitola: checked,
              ...(checked
                ? { unidade_principal: "KG", unidades_secundarias: ["PÇ", "KG", "MT"] }
                : {}),
            }));
          }}
        />
      </div>

      {formData.eh_bitola && (
        <div className="rounded-lg border border-blue-300 bg-white shadow-sm p-4 space-y-4">
          <h3 className="font-bold text-blue-900">Especificações da Bitola</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-diametro" className="block text-sm font-medium text-slate-700 mb-1">
                Diâmetro (mm) *
              </label>
              <input
                id="prod-diametro"
                type="number"
                min="0"
                step="0.1"
                value={formData.bitola_diametro_mm ?? 0}
                disabled={!canEditForm}
                onChange={(e) =>
                  updateForm({
                    bitola_diametro_mm: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                placeholder="8.0"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prod-peso-teorico" className="block text-sm font-medium text-slate-700 mb-1">
                Peso Teórico (kg/m) *
              </label>
              <input
                id="prod-peso-teorico"
                type="number"
                min="0"
                step="0.001"
                value={formData.peso_teorico_kg_m ?? 0}
                disabled={!canEditForm}
                onChange={(e) =>
                  updateForm({
                    peso_teorico_kg_m: Math.max(0, parseFloat(e.target.value) || 0),
                  })
                }
                placeholder="0.395"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            <div>
              <label htmlFor="prod-tipo-aco" className="block text-sm font-medium text-slate-700 mb-1">
                Tipo de Aço
              </label>
              <select
                id="prod-tipo-aco"
                value={formData.tipo_aco || "CA-50"}
                disabled={!canEditForm}
                onChange={(e) => updateForm({ tipo_aco: e.target.value })}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                {TIPOS_ACO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="prod-comp-barra" className="block text-sm font-medium text-slate-700 mb-1">
                Comprimento Padrão da Barra (metros)
              </label>
              <input
                id="prod-comp-barra"
                type="number"
                min="0"
                step="0.1"
                value={formData.comprimento_barra_padrao_m ?? 12}
                disabled={!canEditForm}
                onChange={(e) =>
                  updateForm({
                    comprimento_barra_padrao_m: Math.max(0, parseFloat(e.target.value) || 12),
                  })
                }
                placeholder="12"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>
          </div>

          {calculoConversao && (
            <div className="rounded-md border border-green-300 bg-green-50 p-3">
              <div className="flex items-center gap-2 font-semibold text-sm text-green-900 mb-2">
                <Calculator className="w-4 h-4 text-green-700" />
                <span>Conversões Calculadas:</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-green-800">
                <p>
                  • 1 PÇ = <strong>{(Number(calculoConversao.kg_por_peca) || 0).toFixed(2)} KG</strong>
                </p>
                <p>
                  • 1 MT = <strong>{(Number(calculoConversao.kg_por_metro) || 0).toFixed(3)} KG</strong>
                </p>
                <p>
                  • 1 TON = <strong>{(Number(calculoConversao.peca_por_ton) || 0).toFixed(1)} PÇ</strong>
                </p>
                <p>
                  • 1 PÇ = <strong>{Number(calculoConversao.metros_por_peca) || 0} MT</strong>
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
