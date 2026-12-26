import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function TransporteTab({ formData, setFormData }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="transporte-modalidade-de-frete">Modalidade de Frete</Label>
          <Select
            value={formData.transportadora?.modalidade_frete || "CIF"}
            onValueChange={(value) => setFormData({
              ...formData,
              transportadora: { ...formData.transportadora, modalidade_frete: value }
            })}
          >
            <SelectTrigger id="transporte-modalidade-de-frete">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CIF">CIF - Por conta do emitente</SelectItem>
              <SelectItem value="FOB">FOB - Por conta do destinatário</SelectItem>
              <SelectItem value="Sem Frete">Sem Frete</SelectItem>
              <SelectItem value="Próprio">Próprio</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="transporte-transportadora">Transportadora</Label>
          <Input id="transporte-transportadora"
            value={formData.transportadora?.nome || ""}
            onChange={(e) => setFormData({
              ...formData,
              transportadora: { ...formData.transportadora, nome: e.target.value }
            })}
            placeholder="Nome da transportadora"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="transporte-volumes">Volumes</Label>
          <Input id="transporte-volumes"
            type="number" inputMode="numeric"
            value={formData.transportadora?.volumes || 0}
            onChange={(e) => setFormData({
              ...formData,
              transportadora: { ...formData.transportadora, volumes: parseInt(e.target.value) || 0 }
            })}
          />
        </div>

        <div>
          <Label htmlFor="transporte-peso-bruto-kg">Peso Bruto (kg)</Label>
          <Input id="transporte-peso-bruto-kg"
            type="number" inputMode="decimal"
            step="0.001"
            value={formData.transportadora?.peso_bruto || 0}
            onChange={(e) => setFormData({
              ...formData,
              transportadora: { ...formData.transportadora, peso_bruto: parseFloat(e.target.value) || 0 }
            })}
          />
        </div>

        <div>
          <Label htmlFor="transporte-peso-liquido-kg">Peso Líquido (kg)</Label>
          <Input id="transporte-peso-liquido-kg"
            type="number" inputMode="decimal"
            step="0.001"
            value={formData.transportadora?.peso_liquido || 0}
            onChange={(e) => setFormData({
              ...formData,
              transportadora: { ...formData.transportadora, peso_liquido: parseFloat(e.target.value) || 0 }
            })}
          />
        </div>
      </div>
    </div>
  );
}