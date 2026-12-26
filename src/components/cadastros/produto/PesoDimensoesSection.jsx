import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";

const toNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;

export default function PesoDimensoesSection({ formData, setFormData }) {
  const { hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual } = useContextoVisual();
  const contextoValido = Boolean(empresaAtual?.id || grupoAtual?.id || formData?.empresa_id || formData?.group_id || formData?.grupo_id);
  const canEdit = contextoValido && hasPermission?.("Cadastros.Produto.editar");

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardContent className="p-4 space-y-4">
        <h3 className="font-bold text-orange-900">ðŸ“¦ Peso e DimensÃµes (LogÃ­stica)</h3>
        <Alert className="border-orange-300 bg-orange-100">
          <AlertDescription className="text-xs text-orange-900">
            <strong>Usado em:</strong> CÃ¡lculo de frete, cubagem, marketplace, Portal
          </AlertDescription>
        </Alert>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="pesodimensoes-peso-la-quido-kg">Peso LÃ­quido (kg)</Label>
            <Input id="pesodimensoes-peso-la-quido-kg"
              type="number" inputMode="decimal"
              step="0.001"
              value={formData.peso_liquido_kg}
              onChange={(e) => setFormData(prev => ({...prev, peso_liquido_kg: toNumber(e.target.value, 0)}))}
              disabled={!canEdit}
              data-permission="Cadastros.Produto.editar"
              data-action="editar-peso-liquido-produto"
              data-sensitive
            />
          </div>
          <div>
            <Label htmlFor="pesodimensoes-peso-bruto-kg">Peso Bruto (kg)</Label>
            <Input id="pesodimensoes-peso-bruto-kg"
              type="number" inputMode="decimal"
              step="0.001"
              value={formData.peso_bruto_kg}
              onChange={(e) => setFormData(prev => ({...prev, peso_bruto_kg: toNumber(e.target.value, 0)}))}
              disabled={!canEdit}
              data-permission="Cadastros.Produto.editar"
              data-action="editar-peso-bruto-produto"
              data-sensitive
            />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <Label htmlFor="pesodimensoes-altura-cm">Altura (cm)</Label>
            <Input id="pesodimensoes-altura-cm"
              type="number" inputMode="decimal"
              step="0.1"
              value={formData.altura_cm}
              onChange={(e) => setFormData(prev => ({...prev, altura_cm: toNumber(e.target.value, 0)}))}
              disabled={!canEdit}
              data-permission="Cadastros.Produto.editar"
              data-action="editar-altura-produto"
              data-sensitive
            />
          </div>
          <div>
            <Label htmlFor="pesodimensoes-largura-cm">Largura (cm)</Label>
            <Input id="pesodimensoes-largura-cm"
              type="number" inputMode="decimal"
              step="0.1"
              value={formData.largura_cm}
              onChange={(e) => setFormData(prev => ({...prev, largura_cm: toNumber(e.target.value, 0)}))}
              disabled={!canEdit}
              data-permission="Cadastros.Produto.editar"
              data-action="editar-largura-produto"
              data-sensitive
            />
          </div>
          <div>
            <Label htmlFor="pesodimensoes-comprimento-cm">Comprimento (cm)</Label>
            <Input id="pesodimensoes-comprimento-cm"
              type="number" inputMode="decimal"
              step="0.1"
              value={formData.comprimento_cm}
              onChange={(e) => setFormData(prev => ({...prev, comprimento_cm: toNumber(e.target.value, 0)}))}
              disabled={!canEdit}
              data-permission="Cadastros.Produto.editar"
              data-action="editar-comprimento-produto"
              data-sensitive
            />
          </div>
          <div>
            <Label htmlFor="pesodimensoes-volume-ma3">Volume (mÂ³)</Label>
            <Input id="pesodimensoes-volume-ma3"
              type="number" inputMode="decimal"
              value={formData.volume_m3?.toFixed(6) || 0}
              disabled
              className="bg-white"
              data-permission="Cadastros.Produto.visualizar"
              data-action="visualizar-volume-produto"
            />
          </div>
        </div>
        {formData.volume_m3 > 0 && (
          <Alert className="border-green-300 bg-green-50">
            <AlertDescription className="text-xs text-green-900">
              âœ… Cubagem: {formData.volume_m3.toFixed(6)} mÂ³
              {formData.peso_bruto_kg > 0 && ` â€¢ Peso taxado: ${Math.max(formData.peso_bruto_kg, formData.volume_m3 * 300).toFixed(2)} kg`}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
