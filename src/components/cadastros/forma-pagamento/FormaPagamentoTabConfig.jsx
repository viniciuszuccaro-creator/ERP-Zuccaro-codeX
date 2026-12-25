import React from "react";
import { Building2 } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function FormaPagamentoTabConfig({
  formData = {},
  setFormData,
  bancos = [],
  gateways = [],
  contextoAtual = "empresa",
  podeSalvar,
}) {
  const { hasPermission, canCreate, canEdit, isLoading: permLoading } = usePermissions();
  const canEditForm =
    typeof podeSalvar === "boolean"
      ? podeSalvar
      : !permLoading &&
        (hasPermission?.("Cadastros.FormaPagamento.criar") ||
          hasPermission?.("Cadastros.FormaPagamento.editar") ||
          canCreate?.("Cadastros", "FormaPagamento") ||
          canEdit?.("Cadastros", "FormaPagamento"));

  const updateForm = (patch) => {
    setFormData?.((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-purple-200 bg-purple-50 p-4">
        <div className="flex items-center gap-2 mb-1">
          <Building2 className="w-4 h-4 text-purple-600" />
          <span className="text-sm font-semibold text-slate-800">Escopo Multiempresa</span>
        </div>
        <p className="text-xs text-slate-600">
          Contexto: {contextoAtual === "grupo" ? "🏢 Grupo Empresarial" : "🏪 Empresa Individual"}
        </p>
      </div>

      <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div>
          <label htmlFor="fp-cobranca-online" className="text-sm font-semibold text-slate-800">
            Gerar Cobrança Online
          </label>
          <p className="text-xs text-slate-500">Requer integração com gateway (Boleto/PIX)</p>
        </div>
        <input
          id="fp-cobranca-online"
          type="checkbox"
          checked={!!formData.gerar_cobranca_online}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ gerar_cobranca_online: e.target.checked })}
        />
      </div>

      {formData.gerar_cobranca_online && (
        <>
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
            <div>
              <label htmlFor="fp-usa-gateway" className="text-sm font-semibold text-slate-800">
                Usar Gateway de Pagamento
              </label>
              <p className="text-xs text-slate-500">
                Processador externo (Pagar.me, Stripe) ao invés de banco direto
              </p>
            </div>
            <input
              id="fp-usa-gateway"
              type="checkbox"
              checked={!!formData.usa_gateway}
              disabled={!canEditForm}
              onChange={(e) => {
                const checked = e.target.checked;
                updateForm({
                  usa_gateway: checked,
                  banco_vinculado_id: checked ? "" : formData.banco_vinculado_id,
                  gateway_pagamento_id: checked ? formData.gateway_pagamento_id : "",
                });
              }}
            />
          </div>

          {formData.usa_gateway ? (
            <div>
              <label htmlFor="fp-gateway" className="block text-sm font-medium text-slate-700 mb-1">
                Gateway de Pagamento *
              </label>
              <select
                id="fp-gateway"
                value={formData.gateway_pagamento_id || ""}
                disabled={!canEditForm}
                onChange={(e) => {
                  const v = e.target.value;
                  const gateway = gateways.find((g) => g.id === v);
                  updateForm({
                    gateway_pagamento_id: v,
                    gateway_pagamento_nome: gateway?.nome || "",
                  });
                }}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              >
                <option value="">Selecione o gateway...</option>
                {gateways.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nome} ({g.provedor}) - {g.ambiente}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-1">
                Configure gateways em Cadastros → Financeiro → Gateways de Pagamento
              </p>
            </div>
          ) : (
            bancos.length > 0 && (
              <div>
                <label htmlFor="fp-banco" className="block text-sm font-medium text-slate-700 mb-1">
                  Banco Vinculado (Boleto/PIX Bancário)
                </label>
                <select
                  id="fp-banco"
                  value={formData.banco_vinculado_id || ""}
                  disabled={!canEditForm}
                  onChange={(e) => updateForm({ banco_vinculado_id: e.target.value })}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                >
                  <option value="">Selecione o banco...</option>
                  {bancos.map((banco) => (
                    <option key={banco.id} value={banco.id}>
                      {banco.nome_banco} - Ag: {banco.agencia} Conta: {banco.numero_conta}
                    </option>
                  ))}
                </select>
              </div>
            )
          )}
        </>
      )}

      <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border border-orange-200">
        <div>
          <label htmlFor="fp-integracao-obr" className="text-sm font-semibold text-slate-800">
            Integração Obrigatória
          </label>
          <p className="text-xs text-slate-500">Bloquear uso sem integração ativa</p>
        </div>
        <input
          id="fp-integracao-obr"
          type="checkbox"
          checked={!!formData.integracao_obrigatoria}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ integracao_obrigatoria: e.target.checked })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div>
            <label htmlFor="fp-pdv" className="text-sm font-semibold text-slate-800">
              Disponível no PDV
            </label>
            <p className="text-xs text-slate-500">Aparece no Caixa PDV</p>
          </div>
          <input
            id="fp-pdv"
            type="checkbox"
            checked={!!formData.disponivel_pdv}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ disponivel_pdv: e.target.checked })}
          />
        </div>

        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
          <div>
            <label htmlFor="fp-ecommerce" className="text-sm font-semibold text-slate-800">
              Disponível no E-commerce
            </label>
            <p className="text-xs text-slate-500">Aparece no Site/Portal</p>
          </div>
          <input
            id="fp-ecommerce"
            type="checkbox"
            checked={!!formData.disponivel_ecommerce}
            disabled={!canEditForm}
            onChange={(e) => updateForm({ disponivel_ecommerce: e.target.checked })}
          />
        </div>
      </div>

      <div>
        <label htmlFor="fp-observacoes" className="block text-sm font-medium text-slate-700 mb-1">
          Observações
        </label>
        <textarea
          id="fp-observacoes"
          value={formData.observacoes || ""}
          disabled={!canEditForm}
          onChange={(e) => updateForm({ observacoes: e.target.value })}
          placeholder="Observações sobre uso desta forma de pagamento..."
          rows={3}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
        />
      </div>
    </div>
  );
}
