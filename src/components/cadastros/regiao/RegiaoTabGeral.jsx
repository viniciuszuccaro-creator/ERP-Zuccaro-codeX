import React from "react";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2 } from "lucide-react";
import { ESTADOS_BRASIL, DEFAULT_FORM } from "./regiaoConstants";
import usePermissions from "@/components/lib/usePermissions";

export default function RegiaoTabGeral({
  formData = DEFAULT_FORM,
  setFormData,
  novaCidade = { cidade: "", estado: "", cep_inicial: "", cep_final: "" },
  setNovaCidade,
  adicionarCidade,
  removerCidade,
  toggleEstado,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const estados = Array.isArray(formData.estados_abrangidos) ? formData.estados_abrangidos : [];
  const cidades = Array.isArray(formData.cidades_abrangidas) ? formData.cidades_abrangidas : [];

  return (
    <div className="space-y-4 mt-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="nome_regiao" className="block text-xs font-medium mb-1">
            Nome da Região *
          </label>
          <input
            id="nome_regiao"
            type="text"
            disabled={!allowEditar}
            value={formData.nome_regiao || ""}
            onChange={(e) => setFormData?.({ ...formData, nome_regiao: e.target.value })}
            placeholder="Ex: Grande São Paulo"
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label htmlFor="codigo_regiao" className="block text-xs font-medium mb-1">
            Código
          </label>
          <input
            id="codigo_regiao"
            type="text"
            disabled={!allowEditar}
            value={formData.codigo_regiao || ""}
            onChange={(e) => setFormData?.({ ...formData, codigo_regiao: e.target.value })}
            placeholder="Ex: GSP"
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tipo_regiao" className="block text-xs font-medium mb-1">
            Tipo de Região
          </label>
          <select
            id="tipo_regiao"
            disabled={!allowEditar}
            value={formData.tipo_regiao || "Personalizada"}
            onChange={(e) => setFormData?.({ ...formData, tipo_regiao: e.target.value })}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="Macro Região">Macro Região</option>
            <option value="Estado">Estado</option>
            <option value="Região Metropolitana">Região Metropolitana</option>
            <option value="Microrregião">Microrregião</option>
            <option value="Personalizada">Personalizada</option>
          </select>
        </div>
        <div>
          <label htmlFor="cor_identificacao" className="block text-xs font-medium mb-1">
            Cor de Identificação
          </label>
          <div className="flex gap-2">
            <input
              id="cor_identificacao"
              type="color"
              disabled={!allowEditar}
              value={formData.cor_identificacao || "#3B82F6"}
              onChange={(e) => setFormData?.({ ...formData, cor_identificacao: e.target.value })}
              className="w-20 h-9 rounded-md border border-slate-300 bg-white disabled:opacity-50"
            />
            <input
              type="text"
              disabled={!allowEditar}
              value={formData.cor_identificacao || ""}
              onChange={(e) => setFormData?.({ ...formData, cor_identificacao: e.target.value })}
              placeholder="#3B82F6"
              className="flex-1 h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium mb-1">Estados Abrangidos</span>
        <div className="border rounded-lg p-3 max-h-40 overflow-y-auto">
          <div className="grid grid-cols-7 gap-2">
            {ESTADOS_BRASIL.map((estado) => (
              <Badge
                key={estado}
                variant={estados.includes(estado) ? "default" : "outline"}
                className="cursor-pointer justify-center"
                onClick={() => allowEditar && toggleEstado?.(estado)}
              >
                {estado}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div>
        <span className="block text-xs font-medium mb-1">Cidades Específicas</span>
        <div className="border rounded-lg p-3 space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input
              type="text"
              disabled={!allowEditar}
              placeholder="Cidade"
              value={novaCidade.cidade || ""}
              onChange={(e) => setNovaCidade?.({ ...novaCidade, cidade: e.target.value })}
              className="h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
            <select
              disabled={!allowEditar}
              value={novaCidade.estado || ""}
              onChange={(e) => setNovaCidade?.({ ...novaCidade, estado: e.target.value })}
              className="h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            >
              <option value="">UF</option>
              {ESTADOS_BRASIL.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </select>
            <input
              type="text"
              disabled={!allowEditar}
              placeholder="CEP Inicial"
              value={novaCidade.cep_inicial || ""}
              onChange={(e) => setNovaCidade?.({ ...novaCidade, cep_inicial: e.target.value })}
              className="h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
            <input
              type="text"
              disabled={!allowEditar}
              placeholder="CEP Final"
              value={novaCidade.cep_final || ""}
              onChange={(e) => setNovaCidade?.({ ...novaCidade, cep_final: e.target.value })}
              className="h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
            <button
              type="button"
              data-testid="btn-adicionar-cidade-regiao"
              disabled={!allowEditar}
              onClick={adicionarCidade}
              className="h-9 px-3 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm flex items-center justify-center disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {cidades.length > 0 && (
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {cidades.map((cidade, index) => (
                <div key={index} className="flex items-center justify-between bg-slate-50 p-2 rounded">
                  <span className="text-sm">
                    {cidade.cidade} - {cidade.estado}
                    {cidade.cep_inicial && ` (${cidade.cep_inicial} - ${cidade.cep_final})`}
                  </span>
                  <button
                    type="button"
                    disabled={!allowEditar}
                    onClick={() => removerCidade?.(index)}
                    className="p-1 rounded hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="descricao" className="block text-xs font-medium mb-1">
          Descrição
        </label>
        <textarea
          id="descricao"
          disabled={!allowEditar}
          value={formData.descricao || ""}
          onChange={(e) => setFormData?.({ ...formData, descricao: e.target.value })}
          rows={3}
          className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
    </div>
  );
}
