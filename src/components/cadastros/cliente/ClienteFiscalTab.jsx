import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDataSP(valor) {
  if (!valor) return "-";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export default function ClienteFiscalTab({
  formData = {},
  setFormData,
  ultimaNF = [],
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(canEdit?.("Cadastros"));

  const listaNF = Array.isArray(ultimaNF) ? ultimaNF : [];
  const fiscal = formData.configuracao_fiscal || {};

  return (
    <div className="space-y-6">
      {listaNF.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900">Última Nota Fiscal Emitida</p>
                <p className="text-xs text-blue-700">
                  NF-e {listaNF[0].numero}/{listaNF[0].serie} - {formatDataSP(listaNF[0].data_emissao)}
                </p>
              </div>
              <Badge variant="outline" className="text-blue-700">
                {formatBRL(listaNF[0].valor_total)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="regime_tributario" className="block text-xs font-medium mb-1">
            Regime Tributário
          </label>
          <select
            id="regime_tributario"
            disabled={!allowEditar}
            value={fiscal.regime_tributario || "Simples Nacional"}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                configuracao_fiscal: {
                  ...fiscal,
                  regime_tributario: e.target.value,
                },
              })
            }
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="Simples Nacional">Simples Nacional</option>
            <option value="Lucro Presumido">Lucro Presumido</option>
            <option value="Lucro Real">Lucro Real</option>
            <option value="MEI">MEI</option>
          </select>
        </div>

        <div>
          <label htmlFor="cfop_padrao_venda" className="block text-xs font-medium mb-1">
            CFOP Padrão Vendas
          </label>
          <input
            id="cfop_padrao_venda"
            type="text"
            disabled={!allowEditar}
            value={fiscal.cfop_padrao_venda || "5102"}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                configuracao_fiscal: {
                  ...fiscal,
                  cfop_padrao_venda: e.target.value,
                },
              })
            }
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>

        <div>
          <label htmlFor="tipo_contribuinte" className="block text-xs font-medium mb-1">
            Tipo de Contribuinte
          </label>
          <select
            id="tipo_contribuinte"
            disabled={!allowEditar}
            value={fiscal.tipo_contribuinte || "1 - Contribuinte"}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                configuracao_fiscal: {
                  ...fiscal,
                  tipo_contribuinte: e.target.value,
                },
              })
            }
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          >
            <option value="1 - Contribuinte">1 - Contribuinte ICMS</option>
            <option value="2 - Isento">2 - Isento</option>
            <option value="9 - Não Contribuinte">9 - Não Contribuinte</option>
          </select>
        </div>

        <div className="flex items-center gap-4 pt-6">
          <label htmlFor="isento_icms" className="flex items-center gap-2 text-sm font-normal cursor-pointer">
            <input
              type="checkbox"
              id="isento_icms"
              disabled={!allowEditar}
              checked={Boolean(fiscal.isento_icms)}
              onChange={(e) =>
                setFormData?.({
                  ...formData,
                  configuracao_fiscal: {
                    ...fiscal,
                    isento_icms: e.target.checked,
                  },
                })
              }
              className="rounded"
            />
            Isento ICMS
          </label>

          <label htmlFor="isento_ipi" className="flex items-center gap-2 text-sm font-normal cursor-pointer">
            <input
              type="checkbox"
              id="isento_ipi"
              disabled={!allowEditar}
              checked={Boolean(fiscal.isento_ipi)}
              onChange={(e) =>
                setFormData?.({
                  ...formData,
                  configuracao_fiscal: {
                    ...fiscal,
                    isento_ipi: e.target.checked,
                  },
                })
              }
              className="rounded"
            />
            Isento IPI
          </label>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="observacoes_fiscais" className="block text-xs font-medium mb-1">
            Observações Fiscais
          </label>
          <textarea
            id="observacoes_fiscais"
            disabled={!allowEditar}
            value={fiscal.observacoes_fiscais || ""}
            onChange={(e) =>
              setFormData?.({
                ...formData,
                configuracao_fiscal: {
                  ...fiscal,
                  observacoes_fiscais: e.target.value,
                },
              })
            }
            rows={3}
            className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </div>
      </div>
    </div>
  );
}
