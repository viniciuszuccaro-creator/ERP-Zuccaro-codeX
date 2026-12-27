import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { ShieldAlert } from "lucide-react";

export default function ComercialTab({ formData, setFormData }) {
  if (!formData) return null;
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="comercial-tabela-de-preco">Tabela de Preço *</Label>
          <Select
            value={formData.condicao_comercial?.tabela_preco_nome || ""}
            onValueChange={(value) =>
              setFormData((prev) => ({
                ...prev,
                condicao_comercial: { ...prev.condicao_comercial, tabela_preco_nome: value },
              }))
            }
          >
            <SelectTrigger id="comercial-tabela-de-preco"><SelectValue placeholder="Selecione…" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Tabela Padrão">Tabela Padrão</SelectItem>
              <SelectItem value="Tabela VIP">Tabela VIP</SelectItem>
              <SelectItem value="Tabela Atacado">Tabela Atacado</SelectItem>
              <SelectItem value="Tabela Governo">Tabela Governo</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="comercial-desconto-adicional">Desconto Adicional (%)</Label>
          <Input id="comercial-desconto-adicional"
            type="number" inputMode="decimal"
            step="0.01"
            value={formData.condicao_comercial?.percentual_desconto || 0}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                condicao_comercial: {
                  ...prev.condicao_comercial,
                  percentual_desconto: parseFloat(e.target.value) || 0,
                },
              }))
            }
          />
        </div>

        <div>
          <Label htmlFor="comercial-vigencia-do-desconto-ate">Vigência do Desconto Até</Label>
          <Input id="comercial-vigencia-do-desconto-ate"
            type="date"
            value={formData.condicao_comercial?.vigencia_desconto_ate || ""}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                condicao_comercial: { ...prev.condicao_comercial, vigencia_desconto_ate: e.target.value },
              }))
            }
          />
          <p className="text-xs text-slate-500 mt-1">⚠️ Alerta será enviado 30 dias antes do vencimento</p>
        </div>

        <div>
          <Label htmlFor="comercial-condicao-de-pagamento">Condição de Pagamento *</Label>
          <Select
            value={formData.condicao_comercial?.condicao_pagamento || "À Vista"}
            onValueChange={(value) =>
              setFormData((prev) => ({
                ...prev,
                condicao_comercial: { ...prev.condicao_comercial, condicao_pagamento: value },
              }))
            }
          >
            <SelectTrigger id="comercial-condicao-de-pagamento"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="À Vista">À Vista</SelectItem>
              <SelectItem value="7 dias">7 dias</SelectItem>
              <SelectItem value="15 dias">15 dias</SelectItem>
              <SelectItem value="30 dias">30 dias</SelectItem>
              <SelectItem value="45 dias">45 dias</SelectItem>
              <SelectItem value="60 dias">60 dias</SelectItem>
              <SelectItem value="Parcelado">Parcelado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="comercial-dia-vencimento-preferencial-1-31">Dia Vencimento Preferencial (1-31)</Label>
          <Input id="comercial-dia-vencimento-preferencial-1-31"
            type="number" inputMode="numeric"
            min="1"
            max="31"
            value={formData.condicao_comercial?.dia_vencimento_preferencial || 10}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                condicao_comercial: {
                  ...prev.condicao_comercial,
                  dia_vencimento_preferencial: parseInt(e.target.value) || 10,
                },
              }))
            }
          />
        </div>

        <div>
          <Label htmlFor="comercial-limite-de-credito-r">Limite de Crédito (R$)</Label>
          <Input id="comercial-limite-de-credito-r"
            type="number" inputMode="decimal"
            step="0.01"
            value={formData.condicao_comercial?.limite_credito || 0}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                condicao_comercial: {
                  ...prev.condicao_comercial,
                  limite_credito: parseFloat(e.target.value) || 0,
                },
              }))
            }
            disabled={formData.condicao_comercial?.condicao_pagamento === "À Vista"}
          />
          {formData.condicao_comercial?.condicao_pagamento === "À Vista" && (
            <p className="text-xs text-amber-600 mt-1">⚠️ Limite de crédito é R$ 0,00 para pagamento À Vista</p>
          )}
        </div>

        <div>
          <Label htmlFor="comercial-vendedor-responsavel">Vendedor Responsável *</Label>
          <Input id="comercial-vendedor-responsavel"
            value={formData.vendedor_responsavel}
            onChange={(e) => setFormData((prev) => ({ ...prev, vendedor_responsavel: e.target.value }))}
            required
          />
        </div>
      </div>

      {(formData.condicao_comercial?.limite_credito || 0) > 0 && (
        <Card className="p-4 bg-blue-50">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900">Aprovação de Limite de Crédito</h4>
              <p className="text-sm text-blue-700 mt-1">
                Limite de crédito superior a R$ 0,00 requer aprovação do Gerente Financeiro. O sistema registrará automaticamente quem e quando aprovou.
              </p>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}