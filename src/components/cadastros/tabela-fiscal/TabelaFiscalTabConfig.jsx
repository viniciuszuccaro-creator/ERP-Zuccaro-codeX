import React from "react";
import usePermissions from "@/components/lib/usePermissions";

const REGIMES = ["Simples Nacional", "Lucro Presumido", "Lucro Real"];
const CENARIOS = [
  "Venda Consumidor Final",
  "Venda para Revenda",
  "Venda Industrialização",
  "Devolução",
  "Remessa",
  "Transferência",
  "Compra Nacional",
  "Importação",
];
const DESTINOS = ["Dentro do Estado", "Fora do Estado", "Exterior"];
const TIPOS_CLIENTE = [
  "Pessoa Física",
  "Pessoa Jurídica",
  "Contribuinte ICMS",
  "Não Contribuinte",
];

export default function TabelaFiscalTabConfig({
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

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="tf-nome-regra" className="block text-sm font-medium text-slate-700 mb-1">
          Nome da Regra *
        </label>
        <input
          id="tf-nome-regra"
          type="text"
          value={formData.nome_regra || ""}
          disabled={!canEditForm}
          required
          onChange={(e) => updateForm({ nome_regra: e.target.value })}
          placeholder="Ex: Venda Simples Nacional - Dentro do Estado"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tf-regime" className="block text-sm font-medium text-slate-700 mb-1">
            Regime Tributário *
          </label>
          <select
            id="tf-regime"
            value={formData.regime_tributario || "Simples Nacional"}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ regime_tributario: e.target.value })}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            {REGIMES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tf-cenario" className="block text-sm font-medium text-slate-700 mb-1">
            Cenário de Operação *
          </label>
          <select
            id="tf-cenario"
            value={formData.cenario_operacao || "Venda Consumidor Final"}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ cenario_operacao: e.target.value })}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            {CENARIOS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="tf-ncm" className="block text-sm font-medium text-slate-700 mb-1">
            NCM
          </label>
          <input
            id="tf-ncm"
            type="text"
            value={formData.ncm || ""}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ ncm: e.target.value })}
            placeholder="Ex: 72142000"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div>
          <label htmlFor="tf-cfop" className="block text-sm font-medium text-slate-700 mb-1">
            CFOP *
          </label>
          <input
            id="tf-cfop"
            type="text"
            value={formData.cfop || ""}
            disabled={!canEditForm}
            required
            onChange={(e) => updateForm({ cfop: e.target.value })}
            placeholder="Ex: 5102"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div>
          <label htmlFor="tf-destino" className="block text-sm font-medium text-slate-700 mb-1">
            Destino
          </label>
          <select
            id="tf-destino"
            value={formData.destino_operacao || "Dentro do Estado"}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ destino_operacao: e.target.value })}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            {DESTINOS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="tf-tipo-cliente" className="block text-sm font-medium text-slate-700 mb-1">
          Tipo de Cliente
        </label>
        <select
          id="tf-tipo-cliente"
          value={formData.tipo_cliente || "Pessoa Física"}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ tipo_cliente: e.target.value })}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        >
          {TIPOS_CLIENTE.map((tc) => (
            <option key={tc} value={tc}>
              {tc}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
