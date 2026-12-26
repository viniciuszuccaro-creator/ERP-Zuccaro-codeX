import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Award } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Aba Comissão: tipo, percentual, cashback, simulação.
 */
export default function RepresentanteTabComissao({
  formData = {},
  setFormData,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const tipoComissao = formData.tipo_comissao || "Percentual";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label className="block text-xs font-medium mb-1">Tipo de Comissão *</label>
        <select
          disabled={!allowEditar}
          value={tipoComissao}
          onChange={(e) => setFormData?.({ ...formData, tipo_comissao: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Percentual">Percentual sobre venda</option>
          <option value="Valor Fixo por Venda">Valor fixo por venda</option>
          <option value="Cashback Percentual">Cashback % (Construtor/Arquiteto)</option>
          <option value="Cashback Fixo">Cashback fixo por venda</option>
          <option value="Misto">Misto (% + fixo)</option>
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Status do Contrato</label>
        <select
          disabled={!allowEditar}
          value={formData.status || "Ativo"}
          onChange={(e) => setFormData?.({ ...formData, status: e.target.value })}
          className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        >
          <option value="Ativo">Ativo</option>
          <option value="Inativo">Inativo</option>
          <option value="Suspenso">Suspenso</option>
        </select>
      </div>

      {(tipoComissao === "Percentual" ||
        tipoComissao === "Misto" ||
        tipoComissao === "Cashback Percentual") && (
        <div>
          <label className="block text-xs font-medium mb-1">Percentual de Comissão (%)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            disabled={!allowEditar}
            value={formData.percentual_comissao ?? 0}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                percentual_comissao: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      )}

      {(tipoComissao === "Valor Fixo por Venda" ||
        tipoComissao === "Misto" ||
        tipoComissao === "Cashback Fixo") && (
        <div>
          <label className="block text-xs font-medium mb-1">Valor Fixo por Venda (R$)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            disabled={!allowEditar}
            value={formData.valor_fixo_comissao ?? 0}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                valor_fixo_comissao: Math.max(0, parseFloat(e.target.value) || 0),
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      )}

      {tipoComissao.includes("Cashback") && (
        <div>
          <label className="block text-xs font-medium mb-1">Cashback Adicional (%)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            disabled={!allowEditar}
            value={formData.percentual_cashback ?? 0}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                percentual_cashback: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)),
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
          <p className="text-xs text-slate-500 mt-1">Cashback cumulativo com comissão</p>
        </div>
      )}

      <div>
        <label className="block text-xs font-medium mb-1">Limite Mensal de Comissão (R$)</label>
        <input
          type="number"
          step="0.01"
          min="0"
          disabled={!allowEditar}
          value={formData.limite_mensal_comissao ?? 0}
          onChange={(e) =>
            setFormData?.({
              ...formData,
              limite_mensal_comissao: Math.max(0, parseFloat(e.target.value) || 0),
            })
          }
          placeholder="0 = sem limite"
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
        <p className="text-xs text-slate-500 mt-1">0 = sem limite</p>
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Vigência do Contrato - Início</label>
        <input
          type="date"
          disabled={!allowEditar}
          value={formData.data_inicio_contrato || ""}
          onChange={(e) => setFormData?.({ ...formData, data_inicio_contrato: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">Vigência do Contrato - Fim</label>
        <input
          type="date"
          disabled={!allowEditar}
          value={formData.data_fim_contrato || ""}
          onChange={(e) => setFormData?.({ ...formData, data_fim_contrato: e.target.value })}
          className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
        />
      </div>

      <div className="sm:col-span-2">
        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
          <CardContent className="p-4">
            <h4 className="font-semibold text-purple-900 mb-2 flex items-center gap-2">
              <Award className="w-4 h-4" />
              Simulação de Comissão
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              {[10000, 50000, 100000].map((v) => (
                <div key={v}>
                  <p className="text-xs text-slate-600">Venda de {formatBRL(v)}</p>
                  <p className="text-lg font-bold text-purple-600">
                    {formatBRL(
                      (v * Number(formData.percentual_comissao || 0)) / 100 +
                        Number(formData.valor_fixo_comissao || 0)
                    )}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
