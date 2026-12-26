import React from "react";
import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
import ClienteEnderecoSection from "./ClienteEnderecoSection";
import usePermissions from "@/components/lib/usePermissions";

export default function ClienteDadosGeraisTab({
  formData = {},
  setFormData,
  regioes = [],
  colaboradores = [],
  representantes = [],
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const listaRegioes = Array.isArray(regioes) ? regioes : [];
  const listaColab = Array.isArray(colaboradores) ? colaboradores : [];
  const listaRep = Array.isArray(representantes) ? representantes : [];
  const cnpjDigits = String(formData.cnpj || "").replace(/\D/g, "");
  const cpfDigits = String(formData.cpf || "").replace(/\D/g, "");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="tipo" className="block text-xs font-medium mb-1">
            Tipo de Pessoa *
          </label>
          <select
            id="tipo"
            disabled={!allowEditar}
            value={formData.tipo || "Pessoa Física"}
            onChange={(e) => setFormData?.({ ...formData, tipo: e.target.value })}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="Pessoa Física">Pessoa Física</option>
            <option value="Pessoa Jurídica">Pessoa Jurídica</option>
          </select>
        </div>

        <div>
          <label htmlFor="status" className="block text-xs font-medium mb-1">
            Situação *
          </label>
          <select
            id="status"
            disabled={!allowEditar}
            value={formData.status || "Prospect"}
            onChange={(e) => setFormData?.({ ...formData, status: e.target.value })}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="Prospect">Prospect</option>
            <option value="Ativo">Ativo</option>
            <option value="Inativo">Inativo</option>
            <option value="Bloqueado">Bloqueado</option>
          </select>
        </div>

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

        {formData.tipo === "Pessoa Jurídica" && (
          <>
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
                onDadosEncontrados={(dados) => {
                  setFormData?.((prev) => ({
                    ...prev,
                    nome: dados.razao_social || prev.nome,
                    razao_social: dados.razao_social || "",
                    nome_fantasia: dados.nome_fantasia || "",
                    inscricao_estadual: dados.inscricao_estadual || prev.inscricao_estadual,
                    inscricao_municipal: dados.inscricao_municipal || prev.inscricao_municipal,
                    cnae_principal: dados.cnae_principal || prev.cnae_principal,
                    ramo_atividade: dados.cnae_principal || prev.ramo_atividade,
                    status_fiscal_receita: dados.situacao_cadastral || "Não Verificado",
                    porte_empresa: dados.porte || prev.porte_empresa,
                    endereco_principal: {
                      ...(prev?.endereco_principal || {}),
                      cep: dados.endereco_completo?.cep || prev?.endereco_principal?.cep,
                      logradouro:
                        dados.endereco_completo?.logradouro || prev?.endereco_principal?.logradouro,
                      numero: dados.endereco_completo?.numero || prev?.endereco_principal?.numero,
                      bairro: dados.endereco_completo?.bairro || prev?.endereco_principal?.bairro,
                      cidade: dados.endereco_completo?.cidade || prev?.endereco_principal?.cidade,
                      estado: dados.endereco_completo?.uf || prev?.endereco_principal?.estado,
                      complemento:
                        dados.endereco_completo?.complemento || prev?.endereco_principal?.complemento,
                    },
                    configuracao_fiscal: {
                      ...(prev?.configuracao_fiscal || {}),
                      regime_tributario:
                        dados.porte === "MEI"
                          ? "MEI"
                          : ["ME", "EPP"].includes(dados.porte)
                          ? "Simples Nacional"
                          : prev?.configuracao_fiscal?.regime_tributario,
                    },
                  }));
                }}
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
              <label htmlFor="inscricao_municipal" className="block text-xs font-medium mb-1">
                Inscrição Municipal
              </label>
              <input
                id="inscricao_municipal"
                type="text"
                disabled={!allowEditar}
                value={formData.inscricao_municipal || ""}
                onChange={(e) => setFormData?.({ ...formData, inscricao_municipal: e.target.value })}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </>
        )}

        {formData.tipo !== "Pessoa Jurídica" && (
          <>
            <div>
              <label htmlFor="cpf" className="block text-xs font-medium mb-1">
                CPF
              </label>
              <input
                id="cpf"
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
                  }
                }}
                disabled={!allowEditar || cpfDigits.length < 11}
              />
            </div>

            <div>
              <label htmlFor="rg" className="block text-xs font-medium mb-1">
                RG
              </label>
              <input
                id="rg"
                type="text"
                disabled={!allowEditar}
                value={formData.rg || ""}
                onChange={(e) => setFormData?.({ ...formData, rg: e.target.value })}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
            </div>
          </>
        )}

        <ClienteEnderecoSection formData={formData} setFormData={setFormData} podeEditar={allowEditar} />

        <div>
          <label htmlFor="regiao_atendimento_id" className="block text-xs font-medium mb-1">
            Região de Atendimento
          </label>
          <select
            id="regiao_atendimento_id"
            disabled={!allowEditar}
            value={formData.regiao_atendimento_id || ""}
            onChange={(e) => {
              const value = e.target.value;
              const regiao = listaRegioes.find((r) => r.id === value);
              setFormData?.({
                ...formData,
                regiao_atendimento_id: value,
                regiao_atendimento_nome: regiao?.nome_regiao || "",
              });
            }}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="">Selecione a região</option>
            {listaRegioes
              .filter((r) => r.ativo)
              .map((regiao) => (
                <option key={regiao.id} value={regiao.id}>
                  {regiao.nome_regiao} {regiao.tipo_regiao ? `(${regiao.tipo_regiao})` : ""}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="vendedor_responsavel_id" className="block text-xs font-medium mb-1">
            Vendedor Responsável
          </label>
          <select
            id="vendedor_responsavel_id"
            disabled={!allowEditar}
            value={formData.vendedor_responsavel_id || ""}
            onChange={(e) => {
              const value = e.target.value;
              const vendedor = listaColab.find((c) => c.id === value);
              setFormData?.({
                ...formData,
                vendedor_responsavel_id: value,
                vendedor_responsavel: vendedor?.nome_completo || "",
              });
            }}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="">Selecione...</option>
            {listaColab
              .filter((c) => c.departamento === "Comercial")
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome_completo} - {c.cargo}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="indicador_id" className="block text-xs font-medium mb-1">
            Indicador (Comissão/Cashback)
          </label>
          <select
            id="indicador_id"
            disabled={!allowEditar}
            value={formData.indicador_id || ""}
            onChange={(e) => {
              const value = e.target.value;
              const indicador = listaRep.find((r) => r.id === value);
              setFormData?.({
                ...formData,
                indicador_id: value,
                indicador_nome: indicador?.nome || "",
                tipo_indicador: indicador?.tipo_representante || "",
                percentual_comissao_indicador: indicador?.percentual_comissao || 0,
              });
            }}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="">Nenhum indicador</option>
            {listaRep.map((rep) => (
              <option key={rep.id} value={rep.id}>
                {rep.nome}
              </option>
            ))}
          </select>
        </div>

        {(formData.status === "Inativo" || formData.status === "Bloqueado") && (
          <div className="sm:col-span-2">
            <label htmlFor="motivo_inatividade" className="block text-xs font-medium mb-1">
              Motivo de Inativação/Bloqueio *
            </label>
            <textarea
              id="motivo_inatividade"
              disabled={!allowEditar}
              value={formData.motivo_inatividade || ""}
              onChange={(e) => setFormData?.({ ...formData, motivo_inatividade: e.target.value })}
              rows={2}
              required
              className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
            />
          </div>
        )}

        <div className="sm:col-span-2">
          <label htmlFor="observacoes" className="block text-xs font-medium mb-1">
            Observações Internas
          </label>
          <textarea
            id="observacoes"
            disabled={!allowEditar}
            value={formData.observacoes || ""}
            onChange={(e) => setFormData?.({ ...formData, observacoes: e.target.value })}
            rows={3}
            className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>
    </div>
  );
}
