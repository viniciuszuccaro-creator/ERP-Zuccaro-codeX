import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, Truck } from "lucide-react";
import { z } from "zod";
import FormWrapper from "@/components/common/FormWrapper";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";
import { toast } from "sonner";

/**
 * V21.1.2 - WINDOW MODE READY
 */
export default function VeiculoForm({ veiculo, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || veiculo;
  const { hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const podeCriar = hasPermission?.("Cadastros.Veiculo.criar") || hasPermission?.("Logistica.Veiculo.criar");
  const podeEditar = hasPermission?.("Cadastros.Veiculo.editar") || hasPermission?.("Logistica.Veiculo.editar");
    const emptyFormData = {
    placa: '',
    modelo: '',
    tipo_veiculo: 'Caminhão Toco',
    ano_fabricacao: new Date().getFullYear(),
    capacidade_kg: 0,
    capacidade_m3: 0,
    tipo_combustivel: 'Diesel',
    consumo_medio_km_l: 0,
    km_atual: 0,
    periodicidade_revisao_km: 10000,
    rastreador_instalado: false,
    status: 'Disponível',
    proprio: true
  };
  const [formData, setFormData] = React.useState(dadosIniciais || emptyFormData);

  const { boundId: veiculoBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm: emptyFormData,
    mapToForm: (record) => record || emptyFormData,
  });
  const podeSalvar = veiculoBoundId ? podeEditar : podeCriar;

  const schema = z.object({
    placa: z.string().min(3, 'Placa é obrigatória'),
    tipo_veiculo: z.string().min(1, 'Tipo é obrigatório')
  });

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!contextoValido) {
      toast.error("Selecione um grupo ou empresa antes de salvar.");
      return;
    }
    if (!podeSalvar) {
      toast.error("Sem permissão para salvar veículo.");
      return;
    }
    onSubmit({
      ...formData,
      ...(veiculoBoundId ? { id: veiculoBoundId } : {}),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id
    });
  };

  const formContent = (
    <FormWrapper schema={schema} defaultValues={formData} onSubmit={handleSubmit} externalData={formData} className="space-y-4">
      <CadastroCodigoRegistroField
        hasId={Boolean(dadosIniciais?.id || veiculo?.id)}
        entityId={dadosIniciais?.id || veiculo?.id}
        value={formData.codigo}
        action="codigo-registro-veiculo"
      />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="veiculo-placa">Placa *</Label>
          <Input id="veiculo-placa"
            value={formData.placa}
            onChange={(e) => setFormData({...formData, placa: e.target.value.toUpperCase()})}
            placeholder="ABC-1234"
            maxLength={8}
          />
        </div>

        <div>
          <Label htmlFor="veiculo-modelo">Modelo *</Label>
          <Input id="veiculo-modelo"
            value={formData.modelo}
            onChange={(e) => setFormData({...formData, modelo: e.target.value})}
            placeholder="Ex: VW 24.280 Constellation"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="veiculo-tipo-de-veiculo">Tipo de Veículo *</Label>
          <Select value={formData.tipo_veiculo} onValueChange={(v) => setFormData({...formData, tipo_veiculo: v})}>
            <SelectTrigger id="veiculo-tipo-de-veiculo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Caminhão Toco">Caminhão Toco</SelectItem>
              <SelectItem value="Caminhão Truck">Caminhão Truck</SelectItem>
              <SelectItem value="Caminhonete">Caminhonete</SelectItem>
              <SelectItem value="Van">Van</SelectItem>
              <SelectItem value="Carro">Carro</SelectItem>
              <SelectItem value="Moto">Moto</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="veiculo-ano-fabricacao">Ano Fabricação</Label>
          <Input id="veiculo-ano-fabricacao"
            type="number" inputMode="numeric"
            value={formData.ano_fabricacao}
            onChange={(e) => setFormData({...formData, ano_fabricacao: parseInt(e.target.value) || new Date().getFullYear()})}
            placeholder="2024"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="veiculo-capacidade-kg">Capacidade (kg)</Label>
          <Input id="veiculo-capacidade-kg"
            type="number" inputMode="decimal"
            value={formData.capacidade_kg}
            onChange={(e) => setFormData({...formData, capacidade_kg: parseFloat(e.target.value) || 0})}
            placeholder="5000"
          />
        </div>

        <div>
          <Label htmlFor="veiculo-volume-m3">Volume (m³)</Label>
          <Input id="veiculo-volume-m3"
            type="number" inputMode="decimal"
            step="0.1"
            value={formData.capacidade_m3}
            onChange={(e) => setFormData({...formData, capacidade_m3: parseFloat(e.target.value) || 0})}
            placeholder="15.0"
          />
        </div>

        <div>
          <Label htmlFor="veiculo-consumo-km-l">Consumo (km/l)</Label>
          <Input id="veiculo-consumo-km-l"
            type="number" inputMode="decimal"
            step="0.1"
            value={formData.consumo_medio_km_l}
            onChange={(e) => setFormData({...formData, consumo_medio_km_l: parseFloat(e.target.value) || 0})}
            placeholder="5.5"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="veiculo-km-atual">KM Atual</Label>
          <Input id="veiculo-km-atual"
            type="number" inputMode="numeric"
            value={formData.km_atual}
            onChange={(e) => setFormData({...formData, km_atual: parseInt(e.target.value) || 0})}
            placeholder="120000"
          />
        </div>

        <div>
          <Label htmlFor="veiculo-revisao-a-cada-km">Revisão a Cada (km)</Label>
          <Input id="veiculo-revisao-a-cada-km"
            type="number" inputMode="numeric"
            value={formData.periodicidade_revisao_km}
            onChange={(e) => setFormData({...formData, periodicidade_revisao_km: parseInt(e.target.value) || 10000})}
            placeholder="10000"
          />
        </div>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <div>
          <Label>Rastreador GPS Instalado</Label>
          <p className="text-xs text-slate-500">Para rastreamento em tempo real</p>
        </div>
        <Switch
          checked={formData.rastreador_instalado}
          onCheckedChange={(v) => setFormData({...formData, rastreador_instalado: v})}
          disabled={!podeSalvar}
          data-permission="Cadastros.Veiculo.editar"
          data-sensitive="true"
          aria-label="Rastreador GPS Instalado" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button
          type="submit"
          disabled={isSubmitting || !contextoValido || !podeSalvar}
          data-permission="Cadastros.Veiculo.salvar"
          data-sensitive="true"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {dadosIniciais ? 'Atualizar Veículo' : 'Cadastrar Veículo'}
        </Button>
      </div>
    </FormWrapper>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full overflow-auto bg-white p-6">
        <div className="mb-4 flex items-center gap-3 p-4 -mx-6 -mt-6 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <Truck className="w-6 h-6 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">
            {dadosIniciais ? 'Editar Veículo' : 'Novo Veículo'}
          </h2>
        </div>
        {formContent}
      </div>
    );
  }

  return formContent;
}
