import React from "react";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import { useToast } from "@/components/ui/use-toast";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Aba Dados Gerais: tipo de pessoa, contato, endereço, regiões.
 */
export default function RepresentanteTabDadosGerais({
  formData = {},
  setFormData,
  regioes = [],
  handleDadosCNPJ,
  handleDadosCEP,
  podeEditar,
}) {
  const { toast } = useToast();
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const listaRegioes = Array.isArray(regioes) ? regioes : [];
  const end = formData.endereco || {};
  const cnpjDigits = String(formData.cnpj || "").replace(/\D/g, "");
  const cpfDigits = String(formData.cpf || "").replace(/\D/g, "");
  const cepDigits = String(end.cep || "").replace(/\D/g, "");

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium mb-1">Tipo de Pessoa *</label>
        <select
          disabled={!allowEditar}
          value={formData.tipo_pessoa || "Pessoa Física"}
          onChange={(e) => setFormData?.({ ...formData, tipo_pessoa: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Pessoa Física">Pessoa Física</option>
          <option value="Pessoa Jurídica">Pessoa Jurídica</option>
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Tipo de Representante *</label>
        <select
          disabled={!allowEditar}
          value={formData.tipo_representante || "Representante Comercial"}
          onChange={(e) => setFormData?.({ ...formData, tipo_representante: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Representante Comercial">Representante Comercial</option>
          <option value="Construtor">Construtor</option>
          <option value="Arquiteto">Arquiteto</option>
          <option value="Engenheiro">Engenheiro</option>
          <option value="Influenciador">Influenciador</option>
          <option value="Parceiro">Parceiro</option>
          <option value="Outro">Outro</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className="block text-xs font-medium mb-1">Nome / Razão Social *</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={formData.nome || ""}
          onChange={(e) => setFormData?.({ ...formData, nome: e.target.value })}
          required
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>

      {formData.tipo_pessoa === "Pessoa Jurídica" && (
        <>
          <div>
            <label className="block text-xs font-medium mb-1">Razão Social</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={formData.razao_social || ""}
              onChange={(e) => setFormData?.({ ...formData, razao_social: e.target.value })}
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">CNPJ</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={formData.cnpj || ""}
              onChange={(e) => setFormData?.({ ...formData, cnpj: e.target.value })}
              placeholder="00.000.000/0000-00"
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div className="sm:col-span-2">
            <BotaoBuscaAutomatica
              tipo="cnpj"
              valor={formData.cnpj || ""}
              onDadosEncontrados={handleDadosCNPJ}
              disabled={!allowEditar || cnpjDigits.length < 14}
            />
          </div>
        </>
      )}

      {formData.tipo_pessoa !== "Pessoa Jurídica" && (
        <>
          <div>
            <label className="block text-xs font-medium mb-1">CPF</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={formData.cpf || ""}
              onChange={(e) => setFormData?.({ ...formData, cpf: e.target.value })}
              placeholder="000.000.000-00"
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <span className="block text-xs font-medium mb-1">&nbsp;</span>
            <BotaoBuscaAutomatica
              tipo="cpf"
              valor={formData.cpf || ""}
              onDadosEncontrados={(dados) => {
                if (dados.valido) {
                  setFormData?.({ ...formData, cpf: dados.formatado });
                  toast({ title: "CPF validado!" });
                }
              }}
              disabled={!allowEditar || cpfDigits.length < 11}
            />
          </div>
        </>
      )}

      {(formData.tipo_representante === "Arquiteto" ||
        formData.tipo_representante === "Engenheiro") && (
        <>
          <div>
            <label className="block text-xs font-medium mb-1">CREA / CAU</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={formData.crea_cau || ""}
              onChange={(e) => setFormData?.({ ...formData, crea_cau: e.target.value })}
              placeholder="Número do registro profissional"
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Registro Profissional</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={formData.registro_profissional || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, registro_profissional: e.target.value })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
        </>
      )}

      <div>
        <label className="block text-xs font-medium mb-1">E-mail</label>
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
      <div className="sm:col-span-2">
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

      <div className="sm:col-span-2 pt-4 border-t">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <MapPin className="w-4 h-4" />
          Endereço
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">CEP</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={end.cep || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, endereco: { ...end, cep: e.target.value } })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <span className="block text-xs font-medium mb-1">&nbsp;</span>
            <BotaoBuscaAutomatica
              tipo="cep"
              valor={end.cep || ""}
              onDadosEncontrados={handleDadosCEP}
              disabled={!allowEditar || cepDigits.length < 8}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">Logradouro</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={end.logradouro || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, endereco: { ...end, logradouro: e.target.value } })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Número</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={end.numero || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, endereco: { ...end, numero: e.target.value } })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Bairro</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={end.bairro || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, endereco: { ...end, bairro: e.target.value } })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Cidade</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={end.cidade || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, endereco: { ...end, cidade: e.target.value } })
              }
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">UF</label>
            <input
              type="text"
              disabled={!allowEditar}
              value={end.estado || ""}
              onChange={(e) =>
                setFormData?.({ ...formData, endereco: { ...end, estado: e.target.value } })
              }
              maxLength={2}
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
        </div>
      </div>

      <div className="sm:col-span-2">
        <span className="block text-xs font-medium mb-1">Regiões de Atendimento</span>
        <div className="flex flex-wrap gap-2 mt-2">
          {listaRegioes
            .filter((r) => r.ativo)
            .map((regiao) => {
              const atual = Array.isArray(formData.regioes_atendimento)
                ? formData.regioes_atendimento
                : [];
              const selecionada = atual.includes(regiao.id);
              return (
                <Badge
                  key={regiao.id}
                  variant={selecionada ? "default" : "outline"}
                  className={`cursor-pointer ${selecionada ? "bg-purple-600" : ""}`}
                  onClick={() => {
                    if (!allowEditar) return;
                    setFormData?.({
                      ...formData,
                      regioes_atendimento: selecionada
                        ? atual.filter((id) => id !== regiao.id)
                        : [...atual, regiao.id],
                    });
                  }}
                >
                  {regiao.nome_regiao}
                </Badge>
              );
            })}
        </div>
      </div>

      <div className="sm:col-span-2">
        <label className="block text-xs font-medium mb-1">Observações</label>
        <textarea
          disabled={!allowEditar}
          value={formData.observacoes || ""}
          onChange={(e) => setFormData?.({ ...formData, observacoes: e.target.value })}
          rows={3}
          className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>
    </div>
  );
}
