import React from "react";
import { useFormasPagamento } from "@/components/lib/useFormasPagamento";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Aba Pagamento: dados bancários e PIX.
 */
export default function RepresentanteTabPagamento({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { formasPagamento = [], bancos = [], isLoading: loadingFormas } = useFormasPagamento();
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const bancarios = formData.dados_bancarios || {};
  const listaFormas = Array.isArray(formasPagamento) ? formasPagamento : [];
  const listaBancos = Array.isArray(bancos) ? bancos : [];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium mb-1">Forma de Pagamento Preferencial</label>
        <select
          disabled={!allowEditar}
          value={formData.forma_pagamento_comissao || ""}
          onChange={(e) => setFormData?.({ ...formData, forma_pagamento_comissao: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          {loadingFormas && <option value="">Carregando...</option>}
          {!loadingFormas && listaFormas.length === 0 && (
            <option value="">Nenhuma forma cadastrada</option>
          )}
          {listaFormas.map((f) => (
            <option key={f.id} value={f.descricao || f.tipo}>
              {f.descricao || f.tipo}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Tipo de Chave PIX</label>
        <select
          disabled={!allowEditar}
          value={bancarios.tipo_pix || "CPF"}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              dados_bancarios: { ...bancarios, tipo_pix: e.target.value },
            })
          }
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="CPF">CPF</option>
          <option value="CNPJ">CNPJ</option>
          <option value="E-mail">E-mail</option>
          <option value="Telefone">Telefone</option>
          <option value="Aleatória">Aleatória</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className="block text-xs font-medium mb-1">Chave PIX</label>
        <input
          type="text"
          data-testid="input-rep-pix-chave"
          disabled={!allowEditar}
          value={bancarios.pix_chave || ""}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              dados_bancarios: { ...bancarios, pix_chave: e.target.value },
            })
          }
          placeholder="Digite a chave PIX"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Banco</label>
        <select
          disabled={!allowEditar}
          value={bancarios.banco || ""}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              dados_bancarios: { ...bancarios, banco: e.target.value },
            })
          }
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="">Selecione o banco</option>
          {listaBancos.map((b) => {
            const label = b.codigo_banco
              ? `${b.codigo_banco} - ${b.nome_banco || b.nome}`
              : b.nome_banco || b.nome;
            return (
              <option key={b.id} value={label}>
                {label}
              </option>
            );
          })}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Agência</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={bancarios.agencia || ""}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              dados_bancarios: { ...bancarios, agencia: e.target.value },
            })
          }
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Conta</label>
        <input
          type="text"
          disabled={!allowEditar}
          value={bancarios.conta || ""}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              dados_bancarios: { ...bancarios, conta: e.target.value },
            })
          }
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Tipo de Conta</label>
        <select
          disabled={!allowEditar}
          value={bancarios.tipo_conta || "Corrente"}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              dados_bancarios: { ...bancarios, tipo_conta: e.target.value },
            })
          }
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Corrente">Corrente</option>
          <option value="Poupança">Poupança</option>
        </select>
      </div>
    </div>
  );
}
