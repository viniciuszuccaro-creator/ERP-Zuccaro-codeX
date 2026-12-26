import React from "react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import usePermissions from "@/components/lib/usePermissions";

export default function TransportadoraFormContato({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const cepDigits = String(formData.cep || "").replace(/\D/g, "");

  return (
    <>
      <div>
        <label className="block text-xs font-medium mb-1">CEP</label>
        <input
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
          onDadosEncontrados={(dados) =>
            setFormData?.((prev) => ({
              ...prev,
              endereco: dados.logradouro || prev.endereco,
              cidade: dados.cidade || prev.cidade,
              estado: dados.uf || prev.estado,
            }))
          }
          disabled={!allowEditar || cepDigits.length < 8}
        />
      </div>
      <div className="col-span-2">
        <label className="block text-xs font-medium mb-1">Endereço</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.endereco || ""}
          onChange={(e) => setFormData?.({ ...formData, endereco: e.target.value })}
          placeholder="Rua, Número, Bairro"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Cidade</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.cidade || ""}
          onChange={(e) => setFormData?.({ ...formData, cidade: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Estado</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.estado || ""}
          onChange={(e) => setFormData?.({ ...formData, estado: e.target.value })}
          maxLength={2}
          placeholder="SP"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Email</label>
        <input
          type="email"
          disabled={!allowEditar}
          value={formData.email || ""}
          onChange={(e) => setFormData?.({ ...formData, email: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Telefone</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.telefone || ""}
          onChange={(e) => setFormData?.({ ...formData, telefone: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">WhatsApp</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.whatsapp || ""}
          onChange={(e) => setFormData?.({ ...formData, whatsapp: e.target.value })}
          placeholder="(00) 00000-0000"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Contato Responsável</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.contato_responsavel || ""}
          onChange={(e) => setFormData?.({ ...formData, contato_responsavel: e.target.value })}
          placeholder="Nome do responsável"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Prazo Entrega Padrão (dias)</label>
        <input
          type="number"
          min="0"
          disabled={!allowEditar}
          value={formData.prazo_entrega_padrao ?? 0}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              prazo_entrega_padrao: Math.max(0, parseInt(e.target.value, 10) || 0),
            })
          }
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
    </>
  );
}
