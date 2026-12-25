import React from "react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import usePermissions from "@/components/lib/usePermissions";

/** Sub-componente: Aba Contato e Endereço do Fornecedor */
export default function FornecedorTabContato({
  formData = {},
  setFormData,
  handleDadosCEP,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const cepDigits = String(formData.cep || "").replace(/\D/g, "");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor="email" className="block text-xs font-medium mb-1">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          disabled={!allowEditar}
          value={formData.email || ""}
          onChange={(e) => setFormData?.({ ...formData, email: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="telefone" className="block text-xs font-medium mb-1">
          Telefone
        </label>
        <input
          id="telefone"
          type="text"
          disabled={!allowEditar}
          value={formData.telefone || ""}
          onChange={(e) => setFormData?.({ ...formData, telefone: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contato_responsavel" className="block text-xs font-medium mb-1">
          Contato Responsável
        </label>
        <input
          id="contato_responsavel"
          type="text"
          disabled={!allowEditar}
          value={formData.contato_responsavel || ""}
          onChange={(e) => setFormData?.({ ...formData, contato_responsavel: e.target.value })}
          placeholder="Nome do responsável"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="cep" className="block text-xs font-medium mb-1">
          CEP
        </label>
        <input
          id="cep"
          type="text"
          disabled={!allowEditar}
          value={formData.cep || ""}
          onChange={(e) => setFormData?.({ ...formData, cep: e.target.value })}
          placeholder="00000-000"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <span className="block text-xs font-medium mb-1">&nbsp;</span>
        <BotaoBuscaAutomatica
          tipo="cep"
          valor={formData.cep || ""}
          onDadosEncontrados={handleDadosCEP}
          disabled={!allowEditar || cepDigits.length < 8}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="endereco" className="block text-xs font-medium mb-1">
          Endereço Completo
        </label>
        <input
          id="endereco"
          type="text"
          disabled={!allowEditar}
          value={formData.endereco || ""}
          onChange={(e) => setFormData?.({ ...formData, endereco: e.target.value })}
          placeholder="Rua, Número, Bairro"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="cidade" className="block text-xs font-medium mb-1">
          Cidade
        </label>
        <input
          id="cidade"
          type="text"
          disabled={!allowEditar}
          value={formData.cidade || ""}
          onChange={(e) => setFormData?.({ ...formData, cidade: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="estado" className="block text-xs font-medium mb-1">
          Estado
        </label>
        <input
          id="estado"
          type="text"
          disabled={!allowEditar}
          value={formData.estado || ""}
          onChange={(e) => setFormData?.({ ...formData, estado: e.target.value })}
          maxLength={2}
          placeholder="SP"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
    </div>
  );
}
