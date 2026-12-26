import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContextoVisual } from "@/components/lib/useContextoVisual";

export default function EntregaTransporte({ formData, setFormData }) {
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const contextoKey = `${grupoAtual?.id || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}`;

  const { data: tiposFrete = [], isLoading: loadingTipos } = useQuery({
    queryKey: ['entrega-tipos-frete', contextoKey],
    queryFn: () => filterInContext('TipoFrete', {}, 'nome', 50),
  });

  const { data: transportadoras = [], isLoading: loadingTransp } = useQuery({
    queryKey: ['entrega-transportadoras', contextoKey],
    queryFn: () => filterInContext('Transportadora', {}, '-updated_date', 100),
  });

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-slate-900 border-b pb-2">Transporte</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Tipo de Frete</Label>
          <Select value={formData.tipo_frete || ""} onValueChange={(v) => setFormData({ ...formData, tipo_frete: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {loadingTipos && <SelectItem value="_loading" disabled>Carregando...</SelectItem>}
              {!loadingTipos && tiposFrete.length === 0 && <SelectItem value="_empty" disabled>Nenhum tipo cadastrado</SelectItem>}
              {tiposFrete.map((t) => (
                <SelectItem key={t.id} value={t.nome || t.codigo || t.descricao}>{t.nome || t.codigo || t.descricao}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Transportadora</Label>
          <Select
            value={formData.transportadora_id || formData.transportadora || ""}
            onValueChange={(v) => {
              const t = transportadoras.find((x) => x.id === v);
              setFormData({ ...formData, transportadora_id: v, transportadora: t?.nome_fantasia || t?.razao_social || t?.nome || "" });
            }}
          >
            <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>
              {loadingTransp && <SelectItem value="_loading" disabled>Carregando...</SelectItem>}
              {!loadingTransp && transportadoras.length === 0 && <SelectItem value="_empty" disabled>Nenhuma transportadora</SelectItem>}
              {transportadoras.map((t) => (
                <SelectItem key={t.id} value={t.id}>{t.nome_fantasia || t.razao_social || t.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><Label>Motorista</Label><Input value={formData.motorista || ""} onChange={(e) => setFormData({ ...formData, motorista: e.target.value })} /></div>
        <div><Label>Telefone Motorista</Label><Input value={formData.motorista_telefone || ""} onChange={(e) => setFormData({ ...formData, motorista_telefone: e.target.value })} /></div>
        <div><Label>Placa</Label><Input value={formData.placa || ""} onChange={(e) => setFormData({ ...formData, placa: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div><Label>Volumes</Label><Input type="number" min="1" value={formData.volumes ?? 1} onChange={(e) => setFormData({ ...formData, volumes: parseInt(e.target.value, 10) || 1 })} /></div>
        <div><Label>Peso (kg)</Label><Input type="number" step="0.01" value={formData.peso_total_kg ?? 0} onChange={(e) => setFormData({ ...formData, peso_total_kg: parseFloat(e.target.value) || 0 })} /></div>
        <div><Label>Valor Frete</Label><Input type="number" step="0.01" value={formData.valor_frete ?? 0} onChange={(e) => setFormData({ ...formData, valor_frete: parseFloat(e.target.value) || 0 })} /></div>
      </div>
      <div>
        <Label>Código de Rastreamento</Label>
        <Input
          value={formData.codigo_rastreamento || ""}
          onChange={(e) => setFormData({ ...formData, codigo_rastreamento: e.target.value })}
          placeholder="Será preenchido pela integração com transportadora"
        />
      </div>
    </div>
  );
}
