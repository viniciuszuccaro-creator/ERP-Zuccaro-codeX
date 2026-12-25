import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function ClienteFinanceiroTab({
  formData = {},
  setFormData,
  tabelasPreco = [],
  formasPagamento = [],
  calcularSituacaoCredito,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const situacao = typeof calcularSituacaoCredito === "function" ? calcularSituacaoCredito() : "OK";
  const condicao = formData.condicao_comercial || {};
  const listaTabelas = Array.isArray(tabelasPreco) ? tabelasPreco : [];
  const listaFormas = Array.isArray(formasPagamento) ? formasPagamento : [];

  return (
    <div className="space-y-6">
      <Card
        className={`border-2 ${
          situacao === "OK"
            ? "border-green-300 bg-green-50"
            : situacao === "Alerta"
            ? "border-orange-300 bg-orange-50"
            : "border-red-300 bg-red-50"
        }`}
      >
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <AlertCircle
              className={`w-6 h-6 ${
                situacao === "OK"
                  ? "text-green-600"
                  : situacao === "Alerta"
                  ? "text-orange-600"
                  : "text-red-600"
              }`}
            />
            <div>
              <p className="font-semibold">Situação de Crédito: {situacao}</p>
              <p className="text-sm text-slate-600">
                Utilizado: {formatBRL(condicao.limite_credito_utilizado)} de{" "}
                {formatBRL(condicao.limite_credito)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="limite_credito" className="block text-xs font-medium mb-1">
            Limite de Crédito (R$)
          </label>
          <input
            id="limite_credito"
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={condicao.limite_credito ?? 0}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                condicao_comercial: {
                  ...condicao,
                  limite_credito: Math.max(0, parseFloat(e.target.value) || 0),
                },
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>

        <div>
          <label htmlFor="limite_utilizado" className="block text-xs font-medium mb-1">
            Limite Utilizado (R$)
          </label>
          <input
            id="limite_utilizado"
            type="number"
            step="0.01"
            value={condicao.limite_credito_utilizado ?? 0}
            disabled
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-slate-100 disabled:opacity-70"
          />
          <p className="text-xs text-slate-500 mt-1">Calculado automaticamente</p>
        </div>

        <div>
          <label htmlFor="tabela_preco_id" className="block text-xs font-medium mb-1">
            Tabela de Preço
          </label>
          <select
            id="tabela_preco_id"
            disabled={!allowEditar}
            value={condicao.tabela_preco_id || ""}
            onChange={(e) => {
              const value = e.target.value;
              const tabela = listaTabelas.find((t) => t.id === value);
              setFormData?.({
                ...formData,
                condicao_comercial: {
                  ...condicao,
                  tabela_preco_id: value,
                  tabela_preco_nome: tabela?.nome || "",
                },
              });
            }}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="">Selecione...</option>
            {listaTabelas
              .filter((t) => t.ativo)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome} ({t.tipo})
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="forma_pagamento_padrao_id" className="block text-xs font-medium mb-1">
            Forma de Pagamento Padrão
          </label>
          <select
            id="forma_pagamento_padrao_id"
            disabled={!allowEditar}
            value={condicao.forma_pagamento_padrao_id || ""}
            onChange={(e) => {
              const value = e.target.value;
              const forma = listaFormas.find((f) => f.id === value);
              setFormData?.({
                ...formData,
                condicao_comercial: {
                  ...condicao,
                  forma_pagamento_padrao_id: value,
                  forma_pagamento_padrao_nome: forma?.descricao || "",
                },
              });
            }}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="">Selecione...</option>
            {listaFormas
              .filter((f) => f.ativa)
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.descricao}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label htmlFor="condicao_pagamento" className="block text-xs font-medium mb-1">
            Condição de Pagamento
          </label>
          <select
            id="condicao_pagamento"
            disabled={!allowEditar}
            value={condicao.condicao_pagamento || "À Vista"}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                condicao_comercial: {
                  ...condicao,
                  condicao_pagamento: e.target.value,
                },
              })
            }
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="À Vista">À Vista</option>
            <option value="7 dias">7 dias</option>
            <option value="15 dias">15 dias</option>
            <option value="30 dias">30 dias</option>
            <option value="45 dias">45 dias</option>
            <option value="60 dias">60 dias</option>
            <option value="Parcelado">Parcelado</option>
          </select>
        </div>

        <div>
          <label htmlFor="percentual_desconto" className="block text-xs font-medium mb-1">
            Desconto Padrão (%)
          </label>
          <input
            id="percentual_desconto"
            type="number"
            step="0.01"
            min="0"
            max="100"
            disabled={!allowEditar}
            value={condicao.percentual_desconto ?? 0}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                condicao_comercial: {
                  ...condicao,
                  percentual_desconto: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
                },
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>
    </div>
  );
}
