import React from "react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import { Star } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

function formatDataSP(valor) {
  if (!valor) return "-";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

/** Sub-componente: Aba Dados Gerais do Fornecedor */
export default function FornecedorTabDadosGerais({
  formData = {},
  setFormData,
  fornecedor,
  handleDadosCNPJ,
  handleDadosRNTRC,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const cnpjDigits = String(formData.cnpj || "").replace(/\D/g, "");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2">
        <label htmlFor="nome" className="block text-xs font-medium mb-1">
          Nome / Razão Social *
        </label>
        <input
          id="nome"
          type="text"
          disabled={!allowEditar}
          value={formData.nome || ""}
          onChange={(e) => setFormData?.({ ...formData, nome: e.target.value })}
          required
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="razao_social" className="block text-xs font-medium mb-1">
          Razão Social
        </label>
        <input
          id="razao_social"
          type="text"
          disabled={!allowEditar}
          value={formData.razao_social || ""}
          onChange={(e) => setFormData?.({ ...formData, razao_social: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="nome_fantasia" className="block text-xs font-medium mb-1">
          Nome Fantasia
        </label>
        <input
          id="nome_fantasia"
          type="text"
          disabled={!allowEditar}
          value={formData.nome_fantasia || ""}
          onChange={(e) => setFormData?.({ ...formData, nome_fantasia: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="cnpj" className="block text-xs font-medium mb-1">
          CNPJ
        </label>
        <input
          id="cnpj"
          type="text"
          disabled={!allowEditar}
          value={formData.cnpj || ""}
          onChange={(e) => setFormData?.({ ...formData, cnpj: e.target.value })}
          placeholder="00.000.000/0000-00"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <span className="block text-xs font-medium mb-1">&nbsp;</span>
        <BotaoBuscaAutomatica
          tipo="cnpj"
          valor={formData.cnpj || ""}
          onDadosEncontrados={handleDadosCNPJ}
          disabled={!allowEditar || cnpjDigits.length < 14}
        />
      </div>
      <div>
        <label htmlFor="inscricao_estadual" className="block text-xs font-medium mb-1">
          Inscrição Estadual
        </label>
        <input
          id="inscricao_estadual"
          type="text"
          disabled={!allowEditar}
          value={formData.inscricao_estadual || ""}
          onChange={(e) => setFormData?.({ ...formData, inscricao_estadual: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="categoria" className="block text-xs font-medium mb-1">
          Categoria *
        </label>
        <select
          id="categoria"
          disabled={!allowEditar}
          value={formData.categoria || "Matéria Prima"}
          onChange={(e) => setFormData?.({ ...formData, categoria: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Matéria Prima">Matéria Prima</option>
          <option value="Equipamentos">Equipamentos</option>
          <option value="Serviços">Serviços</option>
          <option value="Transporte">Transporte</option>
          <option value="Tecnologia">Tecnologia</option>
          <option value="Outros">Outros</option>
        </select>
      </div>
      {formData.categoria === "Transporte" && (
        <>
          <div>
            <label htmlFor="rntrc" className="block text-xs font-medium mb-1">
              RNTRC (ANTT)
            </label>
            <input
              id="rntrc"
              type="text"
              disabled={!allowEditar}
              value={formData.rntrc || ""}
              onChange={(e) => setFormData?.({ ...formData, rntrc: e.target.value })}
              placeholder="00000000"
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <span className="block text-xs font-medium mb-1">&nbsp;</span>
            <BotaoBuscaAutomatica
              tipo="rntrc"
              valor={formData.rntrc || ""}
              onDadosEncontrados={handleDadosRNTRC}
              disabled={!allowEditar || !formData.rntrc}
            />
          </div>
        </>
      )}
      <div>
        <label htmlFor="prazo_entrega_padrao" className="block text-xs font-medium mb-1">
          Prazo Entrega Padrão (dias)
        </label>
        <input
          id="prazo_entrega_padrao"
          type="number"
          min="0"
          disabled={!allowEditar}
          value={formData.prazo_entrega_padrao ?? 0}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              prazo_entrega_padrao: Math.max(0, parseFloat(e.target.value) || 0),
            })
          }
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
      <div>
        <label htmlFor="status_fornecedor" className="block text-xs font-medium mb-1">
          Status do Fornecedor
        </label>
        <select
          id="status_fornecedor"
          disabled={!allowEditar}
          value={formData.status_fornecedor || "Em Análise"}
          onChange={(e) => setFormData?.({ ...formData, status_fornecedor: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Em Análise">Em Análise</option>
          <option value="Ativo">Ativo</option>
          <option value="Bloqueado">Bloqueado</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>
      <div>
        <label htmlFor="status" className="block text-xs font-medium mb-1">
          Status
        </label>
        <select
          id="status"
          disabled={!allowEditar}
          value={formData.status || "Ativo"}
          onChange={(e) => setFormData?.({ ...formData, status: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Ativo">Ativo</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>
      {fornecedor?.id && (
        <div className="sm:col-span-2 pt-4 border-t">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-slate-600">Última Compra</p>
              <p className="font-semibold">{formatDataSP(formData.ultima_compra)}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Total de Compras</p>
              <p className="font-semibold">{formData.quantidade_compras || 0}</p>
            </div>
            <div>
              <p className="text-sm text-slate-600">Nota Média</p>
              <div className="flex items-center gap-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= (formData.nota_media || 0)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold">{Number(formData.nota_media || 0).toFixed(1)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
