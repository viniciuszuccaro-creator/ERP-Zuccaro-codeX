import React from "react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import usePermissions from "@/components/lib/usePermissions";

export default function ClienteEnderecoSection({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const updateEndereco = (field, value) => {
    setFormData?.((prev) => ({
      ...prev,
      endereco_principal: { ...(prev?.endereco_principal || {}), [field]: value },
    }));
  };

  const end = formData.endereco_principal || {};
  const cepDigits = String(end.cep || "").replace(/\D/g, "");

  return (
    <div className="col-span-2 pt-4 border-t">
      <h3 className="font-semibold mb-3">Endereço Principal</h3>
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label htmlFor="cep" className="block text-xs font-medium mb-1">
            CEP
          </label>
          <input
            id="cep"
            type="text"
            disabled={!allowEditar}
            value={end.cep || ""}
            onChange={(e) => updateEndereco("cep", e.target.value)}
            placeholder="00000-000"
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <span className="block text-xs font-medium mb-1">&nbsp;</span>
          <BotaoBuscaAutomatica
            tipo="cep"
            valor={end.cep || ""}
            onDadosEncontrados={(dados) =>
              setFormData?.((prev) => ({
                ...prev,
                endereco_principal: {
                  ...(prev?.endereco_principal || {}),
                  logradouro: dados.logradouro || "",
                  bairro: dados.bairro || "",
                  cidade: dados.cidade || "",
                  estado: dados.uf || "",
                  latitude: dados.latitude || null,
                  longitude: dados.longitude || null,
                  mapa_url:
                    dados.latitude && dados.longitude
                      ? `https://www.google.com/maps?q=${dados.latitude},${dados.longitude}`
                      : "",
                },
              }))
            }
            disabled={!allowEditar || cepDigits.length < 8}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="logradouro" className="block text-xs font-medium mb-1">
            Logradouro
          </label>
          <input
            id="logradouro"
            type="text"
            disabled={!allowEditar}
            value={end.logradouro || ""}
            onChange={(e) => updateEndereco("logradouro", e.target.value)}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label htmlFor="numero" className="block text-xs font-medium mb-1">
            Número
          </label>
          <input
            id="numero"
            type="text"
            disabled={!allowEditar}
            value={end.numero || ""}
            onChange={(e) => updateEndereco("numero", e.target.value)}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label htmlFor="bairro" className="block text-xs font-medium mb-1">
            Bairro
          </label>
          <input
            id="bairro"
            type="text"
            disabled={!allowEditar}
            value={end.bairro || ""}
            onChange={(e) => updateEndereco("bairro", e.target.value)}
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
            value={end.cidade || ""}
            onChange={(e) => updateEndereco("cidade", e.target.value)}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
        <div>
          <label htmlFor="estado" className="block text-xs font-medium mb-1">
            UF
          </label>
          <input
            id="estado"
            type="text"
            disabled={!allowEditar}
            value={end.estado || ""}
            onChange={(e) => updateEndereco("estado", e.target.value)}
            maxLength={2}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>
    </div>
  );
}
