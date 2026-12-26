import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Check } from "lucide-react";
import BuscaCEP from "@/components/comercial/BuscaCEP";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Dialog com formulário de endereço (novo/editar)
 */
export default function EnderecoFormDialog({
  dialogAberto = false,
  setDialogAberto,
  enderecoEditando = null,
  novoEndereco = {},
  setNovoEndereco,
  handleSalvarEndereco,
  resetForm,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const set = (field) => (e) => setNovoEndereco?.((prev) => ({ ...prev, [field]: e.target.value }));
  const setNum = (field) => (e) =>
    setNovoEndereco?.((prev) => ({ ...prev, [field]: parseFloat(e.target.value) || null }));

  return (
    <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto z-[9999]">
        <DialogHeader>
          <DialogTitle>{enderecoEditando !== null ? "Editar" : "Novo"} Endereço</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Apelido do Endereço *</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.apelido || ""}
                onChange={set("apelido")}
                placeholder="Ex: Matriz, Filial Centro, Obra SP"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Tipo de Endereço</label>
              <select
                disabled={!allowEditar}
                value={novoEndereco.tipo_endereco || "Entrega"}
                onChange={(e) =>
                  setNovoEndereco?.({ ...novoEndereco, tipo_endereco: e.target.value })
                }
                className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              >
                <option value="Entrega">Entrega</option>
                <option value="Cobrança">Cobrança</option>
                <option value="Matriz">Matriz</option>
                <option value="Obra">Obra</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
          </div>

          <BuscaCEP
            enderecoAtual={novoEndereco}
            onEnderecoEncontrado={(endereco) => {
              setNovoEndereco?.({
                ...novoEndereco,
                cep: endereco.cep || novoEndereco.cep,
                logradouro: endereco.logradouro || novoEndereco.logradouro,
                bairro: endereco.bairro || novoEndereco.bairro,
                cidade: endereco.cidade || novoEndereco.cidade,
                estado: endereco.estado || novoEndereco.estado,
                complemento: endereco.complemento || novoEndereco.complemento,
                latitude: endereco.latitude !== undefined ? endereco.latitude : novoEndereco.latitude,
                longitude:
                  endereco.longitude !== undefined ? endereco.longitude : novoEndereco.longitude,
                mapa_url: endereco.mapa_url || novoEndereco.mapa_url,
              });
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium mb-1">Logradouro *</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.logradouro || ""}
                onChange={set("logradouro")}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Número *</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.numero || ""}
                onChange={set("numero")}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Bairro</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.bairro || ""}
                onChange={set("bairro")}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Cidade</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.cidade || ""}
                onChange={set("cidade")}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Estado</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.estado || ""}
                onChange={set("estado")}
                maxLength={2}
                placeholder="SP"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Complemento</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={novoEndereco.complemento || ""}
              onChange={set("complemento")}
              placeholder="Apto, Sala, Bloco..."
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Latitude (GPS)</label>
              <input
                type="number"
                step="0.000001"
                disabled={!allowEditar}
                value={novoEndereco.latitude || ""}
                onChange={setNum("latitude")}
                placeholder="-23.550520"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Longitude (GPS)</label>
              <input
                type="number"
                step="0.000001"
                disabled={!allowEditar}
                value={novoEndereco.longitude || ""}
                onChange={setNum("longitude")}
                placeholder="-46.633308"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Link do Google Maps</label>
            <input
              type="url"
              disabled={!allowEditar}
              value={novoEndereco.mapa_url || ""}
              onChange={set("mapa_url")}
              placeholder="https://www.google.com/maps/..."
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
            <p className="text-xs text-slate-500 mt-1">
              Cole o link direto do Google Maps ou deixe em branco para gerar automaticamente
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Horário Início Recebimento</label>
              <input
                type="time"
                disabled={!allowEditar}
                value={novoEndereco.horario_inicio || ""}
                onChange={set("horario_inicio")}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Horário Fim Recebimento</label>
              <input
                type="time"
                disabled={!allowEditar}
                value={novoEndereco.horario_fim || ""}
                onChange={set("horario_fim")}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Contato no Local</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.contato_nome || ""}
                onChange={set("contato_nome")}
                placeholder="Nome de quem recebe"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Telefone do Contato</label>
              <input
                type="text"
                disabled={!allowEditar}
                value={novoEndereco.contato_telefone || ""}
                onChange={set("contato_telefone")}
                placeholder="(11) 99999-9999"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Observações</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={novoEndereco.observacoes || ""}
              onChange={set("observacoes")}
              placeholder="Instruções especiais de entrega..."
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>

          <label className="flex items-center gap-2 p-3 bg-green-50 rounded border cursor-pointer">
            <input
              type="checkbox"
              disabled={!allowEditar}
              checked={Boolean(novoEndereco.principal)}
              onChange={(e) =>
                setNovoEndereco?.({ ...novoEndereco, principal: e.target.checked })
              }
              className="w-4 h-4"
            />
            <span className="text-sm font-normal">Marcar como endereço principal</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => {
                setDialogAberto?.(false);
                resetForm?.();
              }}
              className="h-9 px-3 rounded-md border border-slate-300 bg-white text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              data-testid="btn-salvar-endereco-cliente"
              disabled={!allowEditar}
              onClick={handleSalvarEndereco}
              className="h-9 px-4 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium flex items-center disabled:opacity-50"
            >
              <Check className="w-4 h-4 mr-2" />
              Salvar
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
