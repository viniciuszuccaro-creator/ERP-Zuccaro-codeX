import React from "react";
import { CreditCard, Zap } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { gerarConfiguracaoParcelas as gerarPadrao } from "./useFormaPagamentoForm";

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value) || 0);
}

export default function FormaPagamentoTabParcelamento({
  formData = {},
  setFormData,
  handleMaxParcelasChange,
  atualizarParcelaIndividual,
  gerarConfiguracaoParcelas = gerarPadrao,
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

  const parcelasOrdenadas = [...(formData.configuracao_parcelas_cartao || [])].sort(
    (a, b) => a.numero_parcela - b.numero_parcela
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-200">
        <div>
          <label htmlFor="fp-permite-parc" className="text-sm font-semibold text-slate-800">
            Permite Parcelamento
          </label>
          <p className="text-xs text-slate-500">Habilitar pagamento em múltiplas parcelas</p>
        </div>
        <input
          id="fp-permite-parc"
          type="checkbox"
          checked={!!formData.permite_parcelamento}
          disabled={!canEditForm}
          onChange={(e) => {
            const checked = e.target.checked;
            setFormData?.((prev) => ({
              ...prev,
              permite_parcelamento: checked,
              configuracao_parcelas_cartao:
                checked && prev.tipo === "Cartão Crédito"
                  ? gerarConfiguracaoParcelas(prev.maximo_parcelas)
                  : prev.configuracao_parcelas_cartao,
            }));
          }}
        />
      </div>

      {formData.permite_parcelamento && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="fp-max-parc" className="block text-sm font-medium text-slate-700 mb-1">
                Máximo de Parcelas
              </label>
              <input
                id="fp-max-parc"
                type="number"
                min="2"
                max="36"
                value={formData.maximo_parcelas ?? 1}
                disabled={!canEditForm}
                onChange={(e) => handleMaxParcelasChange?.(parseInt(e.target.value, 10) || 1)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </div>

            {formData.tipo !== "Cartão Crédito" && (
              <>
                <div>
                  <label htmlFor="fp-intervalo-dias" className="block text-sm font-medium text-slate-700 mb-1">
                    Intervalo (dias)
                  </label>
                  <input
                    id="fp-intervalo-dias"
                    type="number"
                    min="7"
                    max="90"
                    value={formData.intervalo_parcelas_dias ?? 30}
                    disabled={!canEditForm}
                    onChange={(e) =>
                      setFormData?.((prev) => ({
                        ...prev,
                        intervalo_parcelas_dias: Math.min(
                          90,
                          Math.max(1, parseInt(e.target.value, 10) || 30)
                        ),
                      }))
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="fp-taxa-parcela" className="block text-sm font-medium text-slate-700 mb-1">
                    Taxa por Parcela (%)
                  </label>
                  <input
                    id="fp-taxa-parcela"
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={formData.taxa_por_parcela ?? 0}
                    disabled={!canEditForm}
                    onChange={(e) =>
                      setFormData?.((prev) => ({
                        ...prev,
                        taxa_por_parcela: Math.max(0, parseFloat(e.target.value) || 0),
                      }))
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
                  />
                </div>
              </>
            )}
          </div>

          {formData.tipo === "Cartão Crédito" && (
            <div className="rounded-lg border-2 border-blue-300 bg-blue-50">
              <div className="bg-blue-100 border-b border-blue-200 px-4 py-3">
                <div className="text-base font-semibold flex items-center gap-2 text-blue-900">
                  <CreditCard className="w-5 h-5" />
                  <span>Configuração Individual por Parcela - Cartão de Crédito</span>
                </div>
                <p className="text-xs text-blue-700 mt-1">
                  Configure dias de vencimento e taxa específica para cada parcela
                </p>
              </div>

              <div className="p-4">
                {!parcelasOrdenadas.length && (
                  <div className="text-center py-4">
                    <button
                      type="button"
                      disabled={!canEditForm}
                      onClick={() =>
                        setFormData?.((prev) => ({
                          ...prev,
                          configuracao_parcelas_cartao: gerarConfiguracaoParcelas(
                            prev.maximo_parcelas
                          ),
                        }))
                      }
                      className="inline-flex items-center px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Zap className="w-4 h-4 mr-2" />
                      Gerar Configuração Padrão
                    </button>
                  </div>
                )}

                {parcelasOrdenadas.length > 0 && (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {parcelasOrdenadas.map((parcela) => (
                      <div
                        key={parcela.numero_parcela}
                        className="p-4 bg-white rounded-lg border-2 border-blue-200"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <span className="bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded">
                            {parcela.numero_parcela}x
                          </span>
                          <p className="font-semibold text-slate-900">
                            Parcela {parcela.numero_parcela}
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Dias até vencimento
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="365"
                              value={parcela.dias_vencimento}
                              disabled={!canEditForm}
                              onChange={(e) =>
                                atualizarParcelaIndividual?.(
                                  parcela.numero_parcela,
                                  "dias_vencimento",
                                  e.target.value
                                )
                              }
                              placeholder="Ex: 30"
                              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
                            />
                            <p className="text-xs text-slate-500 mt-1">
                              Vence em: {parcela.dias_vencimento} dias
                            </p>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Taxa desta parcela (%)
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              max="20"
                              value={parcela.taxa_percentual}
                              disabled={!canEditForm}
                              onChange={(e) =>
                                atualizarParcelaIndividual?.(
                                  parcela.numero_parcela,
                                  "taxa_percentual",
                                  e.target.value
                                )
                              }
                              placeholder="Ex: 1.99"
                              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
                            />
                            <p className="text-xs text-slate-500 mt-1">
                              Taxa: {parcela.taxa_percentual}%
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {parcelasOrdenadas.length > 0 && (
                  <div className="mt-4 rounded-md border border-blue-300 bg-blue-50 p-3 text-xs text-blue-900">
                    <strong>Exemplo de uso:</strong> Compra de {formatBRL(1200)}
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {parcelasOrdenadas.slice(0, 6).map((p) => {
                        const valorParcela =
                          (1200 / p.numero_parcela) * (1 + p.taxa_percentual / 100);
                        const valorTotal = valorParcela * p.numero_parcela;
                        return (
                          <div key={p.numero_parcela}>
                            {p.numero_parcela}x de {formatBRL(valorParcela)} ={" "}
                            {formatBRL(valorTotal)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {formData.tipo !== "Cartão Crédito" && (
            <div className="rounded-md border border-purple-300 bg-purple-50 p-3 text-xs text-purple-900">
              <strong>Exemplo:</strong> Valor de {formatBRL(1200)} em{" "}
              {formData.maximo_parcelas}x ={" "}
              {formData.maximo_parcelas > 0
                ? `${formData.maximo_parcelas}x de ${formatBRL(1200 / formData.maximo_parcelas)}`
                : " -"}
              {formData.taxa_por_parcela > 0 &&
                ` + ${formData.taxa_por_parcela}% taxa/parcela`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
