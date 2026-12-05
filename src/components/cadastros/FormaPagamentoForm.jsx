import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, CreditCard, Trash2, Power, PowerOff } from "lucide-react";
import { z } from "zod";
import FormWrapper from "@/components/common/FormWrapper";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";

const sanitizeText = (value, max = 500) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const toNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const toInteger = (value, fallback = 0) => Number.isFinite(Number(value)) ? parseInt(value, 10) : fallback;

/**
 * V21.1.2 - WINDOW MODE READY
 */
export default function FormaPagamentoForm({ forma, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || forma;
  const { canCreate, canEdit, canDelete } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const podeCriar = canCreate("Cadastros", "FormaPagamento") || canCreate("Financeiro", "FormaPagamento") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "FormaPagamento") || canEdit("Financeiro", "FormaPagamento") || canEdit("Cadastros", null);
  const podeExcluir = canDelete("Cadastros", "FormaPagamento") || canDelete("Financeiro", "FormaPagamento") || canDelete("Cadastros", null);
    const emptyFormData = {
    codigo: "",
    descricao: "",
    tipo: "Dinheiro",
    ativa: true,
    aceita_desconto: true,
    percentual_desconto_padrao: 0,
    aplicar_acrescimo: false,
    percentual_acrescimo_padrao: 0,
    prazo_compensacao_dias: 0,
    gerar_cobranca_online: false,
    permite_parcelamento: false,
    maximo_parcelas: 1,
    intervalo_parcelas_dias: 30
  };
  const [formData, setFormData] = useState(dadosIniciais || emptyFormData);
  const { boundId: formaBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm: emptyFormData,
    mapToForm: (record) => record || emptyFormData,
  });
  const podeSalvar = formaBoundId ? podeEditar : podeCriar;

  const schema = z.object({
    descricao: z.string().min(1, "Descricao e obrigatoria"),
    tipo: z.string().min(1, "Tipo e obrigatorio")
  });

  const buildPayload = (extra = {}) => {
    const codigoReservado = sanitizeText(formData.codigo, 80);
    return {
      ...formData,
      ...(formaBoundId ? { id: formaBoundId } : {}),
      ...extra,
      descricao: sanitizeText(formData.descricao, 180),
      nome: sanitizeText(formData.descricao, 180),
      tipo: sanitizeText(formData.tipo, 80),
      percentual_desconto_padrao: toNumber(formData.percentual_desconto_padrao, 0),
      percentual_acrescimo_padrao: toNumber(formData.percentual_acrescimo_padrao, 0),
      prazo_compensacao_dias: toInteger(formData.prazo_compensacao_dias, 0),
      maximo_parcelas: toInteger(formData.maximo_parcelas, 1),
      intervalo_parcelas_dias: toInteger(formData.intervalo_parcelas_dias, 30),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id,
      ...(codigoReservado ? { codigo: codigoReservado } : {}),
    };
  };

  const handleSubmit = async () => {
    if (!podeSalvar) {
      alert(formaBoundId ? "Sem permissao para editar formas de pagamento." : "Sem permissao para criar formas de pagamento.");
      return;
    }
    if (!contextoValido) {
      alert("Selecione um grupo ou empresa antes de salvar.");
      return;
    }
    const payload = buildPayload();
    if (!payload.descricao || !payload.tipo) {
      alert("Descrição e tipo são obrigatórios.");
      return;
    }
    onSubmit(payload);
  };

  const handleExcluir = () => {
    if (!podeExcluir) {
      alert("Sem permissão para excluir formas de pagamento.");
      return;
    }
    if (!window.confirm(`Tem certeza que deseja excluir a forma de pagamento "${sanitizeText(formData.descricao, 180)}"? Esta acao nao pode ser desfeita.`)) {
      return;
    }
    if (onSubmit) {
      onSubmit(buildPayload({ _action: "delete" }));
    }
  };

  const handleAlternarStatus = () => {
    if (!podeEditar) {
      alert("Sem permissão para alterar status da forma de pagamento.");
      return;
    }
    const novoStatus = !formData.ativa;
    setFormData({ ...formData, ativa: novoStatus });
  };

  const formContent = (
    <FormWrapper schema={schema} defaultValues={formData} onSubmit={handleSubmit} externalData={formData} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="formapagamento-descricao">Descrição *</Label>
          <Input id="formapagamento-descricao" value={formData.descricao} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} placeholder="Ex.: PIX, Boleto 30 dias…" disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.editar" data-action="editar-descricao-forma-pagamento" data-sensitive />
        </div>

      <CadastroCodigoRegistroField
        hasId={Boolean(formaBoundId)}
        entityId={formaBoundId}
        value={formData.codigo}
        action="codigo-registro-forma-pagamento"
      />
      </div>

      <div>
        <Label htmlFor="formapagamento-tipo-de-pagamento">Tipo de Pagamento *</Label>
        <Select value={formData.tipo} onValueChange={(v) => setFormData({ ...formData, tipo: v })} disabled={!podeSalvar}>
          <SelectTrigger data-permission="Cadastros.FormaPagamento.editar" data-action="selecionar-tipo-forma-pagamento" data-sensitive id="formapagamento-tipo-de-pagamento">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Dinheiro">Dinheiro</SelectItem>
            <SelectItem value="PIX">PIX</SelectItem>
            <SelectItem value="Boleto">Boleto</SelectItem>
            <SelectItem value="Cartao Credito">Cartao Credito</SelectItem>
            <SelectItem value="Cartao Debito">Cartao Debito</SelectItem>
            <SelectItem value="Transferencia">Transferencia</SelectItem>
            <SelectItem value="Cheque">Cheque</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="formapagamento-prazo-compensacao-dias">Prazo Compensação (dias)</Label>
          <Input id="formapagamento-prazo-compensacao-dias" type="number" inputMode="numeric" value={formData.prazo_compensacao_dias} onChange={(e) => setFormData({ ...formData, prazo_compensacao_dias: parseInt(e.target.value, 10) || 0 })} placeholder="0" disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.editar" data-action="editar-prazo-compensacao" data-sensitive />
        </div>

        <div>
          <Label htmlFor="formapagamento-desconto-padrao">Desconto Padrao (%)</Label>
          <Input id="formapagamento-desconto-padrao" type="number" inputMode="decimal" step="0.01" value={formData.percentual_desconto_padrao} onChange={(e) => setFormData({ ...formData, percentual_desconto_padrao: parseFloat(e.target.value) || 0 })} placeholder="0.00" disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.editar" data-action="editar-desconto-padrao" data-sensitive />
        </div>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <div>
          <Label>Permite Parcelamento</Label>
          <p className="text-xs text-slate-500">Habilita parcelamento nesta forma</p>
        </div>
        <Switch checked={formData.permite_parcelamento} onCheckedChange={(v) => setFormData({ ...formData, permite_parcelamento: v })} disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.editar" data-action="alternar-parcelamento" data-sensitive aria-label="Permite Parcelamento" />
      </div>

      {formData.permite_parcelamento && (
        <div className="grid grid-cols-2 gap-4 p-4 bg-sky-50 rounded border">
          <div>
            <Label htmlFor="formapagamento-maximo-de-parcelas">Maximo de Parcelas</Label>
            <Input id="formapagamento-maximo-de-parcelas" type="number" inputMode="numeric" value={formData.maximo_parcelas} onChange={(e) => setFormData({ ...formData, maximo_parcelas: parseInt(e.target.value, 10) || 1 })} placeholder="12" disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.editar" data-action="editar-maximo-parcelas" data-sensitive />
          </div>

          <div>
            <Label htmlFor="formapagamento-intervalo-dias">Intervalo (dias)</Label>
            <Input id="formapagamento-intervalo-dias" type="number" inputMode="numeric" value={formData.intervalo_parcelas_dias} onChange={(e) => setFormData({ ...formData, intervalo_parcelas_dias: parseInt(e.target.value, 10) || 30 })} placeholder="30" disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.editar" data-action="editar-intervalo-parcelas" data-sensitive />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <Label>Forma Ativa</Label>
        <Switch checked={formData.ativa} onCheckedChange={(v) => setFormData({ ...formData, ativa: v })} disabled={!podeSalvar} data-permission="Cadastros.FormaPagamento.alterarStatus" data-action="alternar-forma-ativa" data-sensitive aria-label="Forma Ativa" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        {dadosIniciais && (
          <>
            <Button type="button" variant="outline" onClick={handleAlternarStatus} disabled={!podeEditar} data-permission="Cadastros.FormaPagamento.alterarStatus" data-sensitive className={formData.ativa ? "border-orange-300 text-orange-700" : "border-green-300 text-green-700"}>
              {formData.ativa ? (
                <><PowerOff className="w-4 h-4 mr-2" />Inativar</>
              ) : (
                <><Power className="w-4 h-4 mr-2" />Ativar</>
              )}
            </Button>
            <Button type="button" variant="destructive" onClick={handleExcluir} disabled={!podeExcluir} data-permission="Cadastros.FormaPagamento.excluir" data-sensitive>
              <Trash2 className="w-4 h-4 mr-2" />Excluir
            </Button>
          </>
        )}
        <Button type="submit" disabled={isSubmitting || !podeSalvar} data-permission="Cadastros.FormaPagamento.salvar" data-sensitive>
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {dadosIniciais ? "Atualizar" : "Criar Forma de Pagamento"}
        </Button>
      </div>
    </FormWrapper>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col bg-white">
        <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <CreditCard className="w-6 h-6 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">{dadosIniciais ? "Editar Forma de Pagamento" : "Nova Forma de Pagamento"}</h2>
        </div>
        <div className="flex-1 overflow-auto p-6">{formContent}</div>
      </div>
    );
  }

  return formContent;
}
