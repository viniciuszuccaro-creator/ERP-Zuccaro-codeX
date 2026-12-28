import useCadastroRecordState from './useCadastroRecordState';
import React, { useState } from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FileText, Save } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";

export default function ParametroRecebimentoNFeForm({ parametro, onSubmit, windowMode = false }) {
  const { canCreate, canEdit } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || parametro?.group_id || null;
  const contextoValido = Boolean(groupId || empresaAtual?.id || parametro?.empresa_id);
  const podeCriar = canCreate("Cadastros", "ParametroRecebimentoNFe") || canCreate("Fiscal", "NF-e") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "ParametroRecebimentoNFe") || canEdit("Fiscal", "NF-e") || canEdit("Cadastros", null);
  const podeSalvar = parametro?.id ? podeEditar : podeCriar;
  const [formData, setFormData] = useCadastroRecordState(parametro || {
    sugerir_cadastro_automatico_produto: true,
    usar_ia_para_classificacao: true,
    vincular_produtos_fornecedor: true,
    exigir_conferencia_quantidade: true,
    exigir_conferencia_impostos: false,
    alertar_divergencia_preco: true,
    percentual_tolerancia_preco: 5,
    gerar_movimentacao_estoque_automatica: true,
    atualizar_custo_medio_automatico: true,
    exigir_foto_comprovante: false,
    ativo: true
  }, JSON.stringify([parametro?.id ?? null, parametro?.updated_at ?? parametro?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    if (!podeSalvar) {
      alert('Sem permissão para salvar parâmetros de recebimento de NF-e.');
      return;
    }
    onSubmit({
      ...formData,
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id,
    });
  };

  const containerClass = windowMode
    ? "w-full h-full overflow-auto bg-white p-6"
    : "space-y-6";

  return (
    <div className={containerClass} data-cadastro-visual="sky-param-nfe">
      {windowMode && (
        <div className="mb-6 pb-4 border-b bg-gradient-to-r from-sky-50 to-sky-100 rounded-t-lg px-3 -mx-1">
          <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900">
            <FileText className="w-6 h-6 text-sky-700" />
            {parametro?.id ? "Editar Recebimento NF-e" : "Parâmetros de Recebimento de NF-e"}
          </h2>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border-sky-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-700" />
              Parâmetros de Recebimento de NF-e
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm">Sugerir Cadastro Automático</Label>
                <Switch
                  checked={formData.sugerir_cadastro_automatico_produto}
                  onCheckedChange={(val) => setFormData({ ...formData, sugerir_cadastro_automatico_produto: val })}
                  aria-label="Sugerir Cadastro Automático" />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Usar IA para Classificação</Label>
                <Switch
                  checked={formData.usar_ia_para_classificacao}
                  onCheckedChange={(val) => setFormData({ ...formData, usar_ia_para_classificacao: val })}
                  aria-label="Usar IA para Classificação" />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Vincular Produtos Fornecedor</Label>
                <Switch
                  checked={formData.vincular_produtos_fornecedor}
                  onCheckedChange={(val) => setFormData({ ...formData, vincular_produtos_fornecedor: val })}
                  aria-label="Vincular Produtos Fornecedor" />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Exigir Conferência Quantidade</Label>
                <Switch
                  checked={formData.exigir_conferencia_quantidade}
                  onCheckedChange={(val) => setFormData({ ...formData, exigir_conferencia_quantidade: val })}
                  aria-label="Exigir Conferência Quantidade" />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Alertar Divergência Preço</Label>
                <Switch
                  checked={formData.alertar_divergencia_preco}
                  onCheckedChange={(val) => setFormData({ ...formData, alertar_divergencia_preco: val })}
                  aria-label="Alertar Divergência Preço" />
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-sm">Gerar Movimentação Automática</Label>
                <Switch
                  checked={formData.gerar_movimentacao_estoque_automatica}
                  onCheckedChange={(val) => setFormData({ ...formData, gerar_movimentacao_estoque_automatica: val })}
                  aria-label="Gerar Movimentação Automática" />
              </div>
            </div>

            <div>
              <Label htmlFor="parametrorecebimen-tolerancia-preco">% Tolerância Preço</Label>
              <Input id="parametrorecebimen-tolerancia-preco"
                type="number" inputMode="decimal"
                value={formData.percentual_tolerancia_preco}
                onChange={(e) => setFormData({ ...formData, percentual_tolerancia_preco: parseFloat(e.target.value) })}
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="submit" className="bg-sky-600 hover:bg-sky-700" disabled={!contextoValido || !podeSalvar} data-permission="Cadastros.ParametroRecebimentoNFe.salvar" data-action="salvar-parametros-recebimento-nfe" data-sensitive>
            <Save className="w-4 h-4 mr-2" />
            Salvar Parâmetros
          </Button>
        </div>
      </form>
    </div>
  );
}
