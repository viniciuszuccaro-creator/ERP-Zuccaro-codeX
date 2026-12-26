import React from "react";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value) || 0);
}

export default function DespesaRecorrenteTabGeral({
  formData = {},
  setFormData,
  tiposDespesa = [],
  empresas = [],
  fornecedores = [],
  centrosCusto = [],
  planoContas = [],
  centrosResultado = [],
  formasPagamento = [],
  podeEditar,
}) {
  const { canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading &&
        (canCreate("Financeiro", "DespesaRecorrente") ||
          canEdit("Financeiro", "DespesaRecorrente"));

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="dr-tipo-despesa" className="block text-sm font-medium text-slate-700 mb-1">
          Tipo de Despesa *
        </label>
        <select
          id="dr-tipo-despesa"
          value={formData.tipo_despesa_id || ""}
          disabled={!canEditForm}
          required
          onChange={(e) => {
            const v = e.target.value;
            const tipo = tiposDespesa.find((td) => td.id === v);
            updateForm({
              tipo_despesa_id: v,
              tipo_despesa_nome: tipo?.nome || "",
              categoria: tipo?.categoria || "",
              conta_contabil_id: tipo?.conta_contabil_padrao_id || "",
              conta_contabil_nome: tipo?.conta_contabil_padrao_nome || "",
              centro_resultado_id: tipo?.centro_resultado_padrao_id || "",
              centro_resultado_nome: tipo?.centro_resultado_padrao_nome || "",
            });
          }}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          <option value="">Selecione um tipo...</option>
          {tiposDespesa.map((td) => (
            <option key={td.id} value={td.id}>
              {td.nome} ({td.categoria})
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500 mt-1">
          A categoria e contas contábeis serão herdadas do Tipo de Despesa
        </p>
      </div>

      <div>
        <label htmlFor="dr-descricao" className="block text-sm font-medium text-slate-700 mb-1">
          Descrição da Despesa *
        </label>
        <input
          id="dr-descricao"
          type="text"
          value={formData.descricao || ""}
          disabled={!canEditForm}
          required
          onChange={(e) => updateForm({ descricao: e.target.value })}
          placeholder="Ex: Aluguel Loja Centro"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div>
        <label htmlFor="dr-empresa" className="block text-sm font-medium text-slate-700 mb-1">
          Empresa Proprietária *
        </label>
        <select
          id="dr-empresa"
          value={formData.empresa_id || ""}
          disabled={!canEditForm}
          required={!formData.rateio_automatico}
          onChange={(e) => updateForm({ empresa_id: e.target.value, origem: "empresa" })}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          <option value="">Selecione a empresa...</option>
          {empresas.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.nome_fantasia || emp.razao_social}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-500 mt-1">
          Se usar rateio automático, selecione a empresa-mãe do grupo
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-fornecedor" className="block text-sm font-medium text-slate-700 mb-1">
            Fornecedor
          </label>
          <select
            id="dr-fornecedor"
            value={formData.fornecedor_id || ""}
            disabled={!canEditForm}
            onChange={(e) => {
              const v = e.target.value;
              const f = fornecedores.find((item) => item.id === v);
              updateForm({
                fornecedor_id: v,
                fornecedor_nome: f?.nome || f?.nome_fantasia || "",
              });
            }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Selecione...</option>
            {fornecedores.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome || f.nome_fantasia}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dr-centro-custo" className="block text-sm font-medium text-slate-700 mb-1">
            Centro de Custo
          </label>
          <select
            id="dr-centro-custo"
            value={formData.centro_custo_id || ""}
            disabled={!canEditForm}
            onChange={(e) => {
              const v = e.target.value;
              const cc = centrosCusto.find((c) => c.id === v);
              updateForm({
                centro_custo_id: v,
                centro_custo_nome: cc?.descricao || cc?.nome || "",
              });
            }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Selecione...</option>
            {centrosCusto.map((cc) => (
              <option key={cc.id} value={cc.id}>
                {cc.descricao || cc.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-conta-contabil" className="block text-sm font-medium text-slate-700 mb-1">
            Conta Contábil (Opcional)
          </label>
          <select
            id="dr-conta-contabil"
            value={formData.conta_contabil_id || ""}
            disabled={!canEditForm}
            onChange={(e) => {
              const v = e.target.value;
              const c = planoContas.find((pc) => pc.id === v);
              updateForm({ conta_contabil_id: v, conta_contabil_nome: c?.nome || "" });
            }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Herda do Tipo ou selecione...</option>
            {planoContas.map((pc) => (
              <option key={pc.id} value={pc.id}>
                {pc.codigo} - {pc.nome}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500 mt-1">
            Deixe vazio para usar a conta contábil padrão do Tipo de Despesa
          </p>
        </div>

        <div>
          <label htmlFor="dr-centro-resultado" className="block text-sm font-medium text-slate-700 mb-1">
            Centro de Resultado (Opcional)
          </label>
          <select
            id="dr-centro-resultado"
            value={formData.centro_resultado_id || ""}
            disabled={!canEditForm}
            onChange={(e) => {
              const v = e.target.value;
              const cr = centrosResultado.find((c) => c.id === v);
              updateForm({ centro_resultado_id: v, centro_resultado_nome: cr?.nome || "" });
            }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Herda do Tipo ou selecione...</option>
            {centrosResultado.map((cr) => (
              <option key={cr.id} value={cr.id}>
                {cr.codigo} - {cr.nome}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500 mt-1">
            Deixe vazio para usar o centro de resultado padrão do Tipo de Despesa
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="dr-valor-base" className="block text-sm font-medium text-slate-700 mb-1">
            Valor Base * ({formatBRL(formData.valor_base)})
          </label>
          <input
            id="dr-valor-base"
            type="number"
            min="0"
            step="0.01"
            value={formData.valor_base ?? 0}
            disabled={!canEditForm}
            required
            onChange={(e) =>
              updateForm({ valor_base: Math.max(0, parseFloat(e.target.value) || 0) })
            }
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div>
          <label htmlFor="dr-forma-pagamento" className="block text-sm font-medium text-slate-700 mb-1">
            Forma de Pagamento Padrão
          </label>
          <select
            id="dr-forma-pagamento"
            value={formData.forma_pagamento_id || ""}
            disabled={!canEditForm}
            onChange={(e) => {
              const v = e.target.value;
              const fp = formasPagamento.find((item) => item.id === v);
              updateForm({
                forma_pagamento_id: v,
                forma_pagamento_nome: fp?.descricao || fp?.nome || "",
              });
            }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Selecione...</option>
            {formasPagamento.map((fp) => (
              <option key={fp.id} value={fp.id}>
                {fp.descricao || fp.nome}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
