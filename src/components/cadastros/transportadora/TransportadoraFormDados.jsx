import React from "react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import usePermissions from "@/components/lib/usePermissions";

export default function TransportadoraFormDados({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const cnpjDigits = String(formData.cnpj || "").replace(/\D/g, "");

  return (
    <>
      <div className="col-span-2">
        <label className="block text-xs font-medium mb-1">Razão Social *</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.razao_social || ""}
          onChange={(e) => setFormData?.({ ...formData, razao_social: e.target.value })}
          required
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Nome Fantasia</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.nome_fantasia || ""}
          onChange={(e) => setFormData?.({ ...formData, nome_fantasia: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">CNPJ *</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.cnpj || ""}
          onChange={(e) => setFormData?.({ ...formData, cnpj: e.target.value })}
          required
          placeholder="00.000.000/0000-00"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <span className="block text-xs font-medium mb-1">&nbsp;</span>
        <BotaoBuscaAutomatica
          tipo="cnpj"
          valor={formData.cnpj || ""}
          onDadosEncontrados={(dados) =>
            setFormData?.((prev) => ({
              ...prev,
              razao_social: dados.razao_social || prev.razao_social,
              nome_fantasia: dados.nome_fantasia || prev.nome_fantasia,
              inscricao_estadual: dados.inscricao_estadual || prev.inscricao_estadual,
              endereco: dados.endereco_completo?.logradouro
                ? `${dados.endereco_completo.logradouro}, ${dados.endereco_completo.numero || "S/N"}`
                : prev.endereco,
              cidade: dados.endereco_completo?.cidade || prev.cidade,
              estado: dados.endereco_completo?.uf || prev.estado,
              cep: dados.endereco_completo?.cep || prev.cep,
              email: dados.email || prev.email,
              telefone: dados.telefone || prev.telefone,
            }))
          }
          disabled={!allowEditar || cnpjDigits.length < 14}
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Inscrição Estadual</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.inscricao_estadual || ""}
          onChange={(e) => setFormData?.({ ...formData, inscricao_estadual: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">RNTRC (ANTT)</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.rntrc || ""}
          onChange={(e) => setFormData?.({ ...formData, rntrc: e.target.value })}
          placeholder="Registro Nacional"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
    </>
  );
}
