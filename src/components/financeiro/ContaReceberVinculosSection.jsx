import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ContaReceberVinculosSection({ formData, setFormData, pedidos = [], centrosCusto = [], planosContas = [] }) {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="contarecebervinc-pedido-vinculado">Pedido Vinculado</Label>
        <Select value={formData.pedido_id} onValueChange={(v) => setFormData({ ...formData, pedido_id: v })}>
          <SelectTrigger id="contarecebervinc-pedido-vinculado">
            <SelectValue placeholder="Nenhum pedido vinculado…" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={null}>Nenhum</SelectItem>
            {pedidos.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.numero_pedido} - {p.cliente_nome} - R$ {p.valor_total?.toFixed(2)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="contarecebervinc-centro-de-custo">Centro de Custo *</Label>
        <Select
          value={formData.centro_custo_id}
          onValueChange={(v) => {
            const cc = centrosCusto.find((c) => c.id === v);
            setFormData({ ...formData, centro_custo_id: v, centro_custo: cc?.nome || "" });
          }}
        >
          <SelectTrigger id="contarecebervinc-centro-de-custo">
            <SelectValue placeholder="Selecione…" />
          </SelectTrigger>
          <SelectContent>
            {centrosCusto.map((cc) => (
              <SelectItem key={cc.id} value={cc.id}>
                {cc.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="contarecebervinc-plano-de-contas">Plano de Contas *</Label>
        <Select value={formData.plano_contas_id} onValueChange={(v) => setFormData({ ...formData, plano_contas_id: v })}>
          <SelectTrigger id="contarecebervinc-plano-de-contas">
            <SelectValue placeholder="Selecione…" />
          </SelectTrigger>
          <SelectContent>
            {planosContas.map((pc) => (
              <SelectItem key={pc.id} value={pc.id}>
                {pc.codigo || pc.id} - {pc.descricao || pc.nome}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="contarecebervincul-projeto-obra">Projeto/Obra</Label>
        <Input id="contarecebervincul-projeto-obra"
          value={formData.projeto_obra}
          onChange={(e) => setFormData({ ...formData, projeto_obra: e.target.value })}
          placeholder="Nome do projeto ou obra…"
        />
      </div>
    </div>
  );
}