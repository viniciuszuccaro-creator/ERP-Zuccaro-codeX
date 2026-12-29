import useCadastroRecordState from './useCadastroRecordState';
import React, { useRef } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, Save } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import useCadastroFormScopeGuard from "./hooks/useCadastroFormScopeGuard";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";

const sanitizeText = (value, max = 500) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const sanitizeSecret = (value) => String(value ?? "").replace(/[<>]/g, "").slice(0, 1200).trim();
const toNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const toInteger = (value, fallback = 0) => Number.isFinite(Number(value)) ? parseInt(value, 10) : fallback;

export default function ConfiguracaoBoletosForm({ config, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false, groupId: grupoSolicitado, empresaId: empresaSolicitada, scope }) {
  const dadosIniciais = item || data || initialData || defaultValues || config;
  const { canCreate, canEdit } = usePermissions();
  const { user } = useUser();
  const { contextoCanonico, contextoValido: escopoValido, isLoading } = useContextoVisual();
  const { groupId, empresaId } = contextoCanonico;
  const { isCurrent } = useCadastroFormScopeGuard(isLoading ? null : groupId, empresaId);
  const atorInicial = useRef(null);
  if (user?.id && escopoValido && !isLoading && !atorInicial.current) atorInicial.current = user.id;
  const contextoValido = Boolean(user?.id && atorInicial.current === user.id && escopoValido && !isLoading
    && [grupoSolicitado, scope?.group_id, dadosIniciais?.group_id, dadosIniciais?.grupo_id].every(id => id == null || id === groupId)
    && [empresaSolicitada, dadosIniciais?.empresa_id].every(id => id == null || id === empresaId)
    && (!scope || (scope.empresa_id || null) === (empresaId || null)));
  const podeCriar = canCreate("Cadastros", "ConfiguracaoBoletos") || canCreate("Sistema", "Boletos") || canCreate("Financeiro", "Boletos") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "ConfiguracaoBoletos") || canEdit("Sistema", "Boletos") || canEdit("Financeiro", "Boletos") || canEdit("Cadastros", null);
  const podeSalvar = dadosIniciais?.id ? podeEditar : podeCriar;
  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {
    provedor: "Asaas",
    api_url: "",
    api_key: "",
    wallet_id: "",
    ambiente: "Sandbox",
    gerar_boleto_automatico: false,
    gerar_pix_automatico: true,
    dias_vencimento_padrao: 3,
    multa_percentual: 2,
    juros_diario_percentual: 0.033,
    desconto_antecipacao_percentual: 0,
    enviar_email_cobranca: true,
    enviar_whatsapp_cobranca: true,
    webhook_url: "",
    ativo: true,
    observacoes: ""
  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, user?.id, groupId, empresaId]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!podeSalvar) {
      alert(dadosIniciais?.id ? "Sem permissão para editar configuracao de boletos." : "Sem permissão para criar configuracao de boletos.");
      return;
    }
    if (!contextoValido || !isCurrent()) {
      alert("Selecione um grupo ou empresa antes de salvar.");
      return;
    }

    const payload = {
      ...formData,
      provedor: sanitizeText(formData.provedor, 120),
      nome: sanitizeText(formData.provedor || "Configuracao Boletos e PIX", 180),
      api_url: sanitizeText(formData.api_url, 500),
      api_key: sanitizeSecret(formData.api_key),
      wallet_id: sanitizeText(formData.wallet_id, 180),
      ambiente: sanitizeText(formData.ambiente, 40),
      dias_vencimento_padrao: toInteger(formData.dias_vencimento_padrao, 3),
      multa_percentual: toNumber(formData.multa_percentual, 0),
      juros_diario_percentual: toNumber(formData.juros_diario_percentual, 0),
      desconto_antecipacao_percentual: toNumber(formData.desconto_antecipacao_percentual, 0),
      webhook_url: sanitizeText(formData.webhook_url, 500),
      observacoes: sanitizeText(formData.observacoes, 1000),
      group_id: groupId,
      empresa_id: empresaId || null
    };

    if (!payload.provedor || !payload.api_key) {
      alert("Provedor e API Key são obrigatórios.");
      return;
    }

    await onSubmit(payload);
  };

  if (!contextoValido || !isCurrent()) {
    return <p role="status">Reabra a configuração no grupo ou na empresa ativa.</p>;
  }

  const form = (
    <form onSubmit={handleSubmit} className="space-y-6">
      <CadastroCodigoRegistroField
            idOnly
            hasId={Boolean(dadosIniciais?.id)}
            entityId={dadosIniciais?.id}
            action="id-tecnico-configuracao-boletos"
          />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-green-600" />
            Configuração Boletos & PIX
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="configuracaobole-provedor">Provedor *</Label>
              <Select value={formData.provedor} onValueChange={(val) => setFormData({ ...formData, provedor: val })} disabled={!podeSalvar}>
                <SelectTrigger data-permission="Sistema.Boletos.editar" data-action="selecionar-provedor-boletos" data-sensitive id="configuracaobole-provedor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Asaas">Asaas</SelectItem>
                  <SelectItem value="Juno">Juno</SelectItem>
                  <SelectItem value="Mercado Pago">Mercado Pago</SelectItem>
                  <SelectItem value="PagSeguro">PagSeguro</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="configuracaobole-ambiente">Ambiente</Label>
              <Select value={formData.ambiente} onValueChange={(val) => setFormData({ ...formData, ambiente: val })} disabled={!podeSalvar}>
                <SelectTrigger data-permission="Sistema.Boletos.editar" data-action="selecionar-ambiente-boletos" data-sensitive id="configuracaobole-ambiente">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Sandbox">Sandbox (Testes)</SelectItem>
                  <SelectItem value="Producao">Produção</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="configuracaoboleto-url-da-api">URL da API</Label>
            <Input id="configuracaoboleto-url-da-api" value={formData.api_url} onChange={(e) => setFormData({ ...formData, api_url: e.target.value })} placeholder="https://www.asaas.com/api/v3…" disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-url-api-boletos" data-sensitive />
          </div>

          <div>
            <Label htmlFor="configuracaoboleto-api-key">API Key *</Label>
            <Input id="configuracaoboleto-api-key" type="password" autoComplete="off" value={formData.api_key} onChange={(e) => setFormData({ ...formData, api_key: e.target.value })} placeholder="Insira a chave da API…" disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-api-key-boletos" data-sensitive />
          </div>

          <div>
            <Label htmlFor="configuracaoboleto-wallet-id">Wallet ID</Label>
            <Input id="configuracaoboleto-wallet-id" value={formData.wallet_id} onChange={(e) => setFormData({ ...formData, wallet_id: e.target.value })} placeholder="ID da carteira (se aplicável)…" disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-wallet-boletos" data-sensitive />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><Label htmlFor="configuracaoboleto-dias-vencimento">Dias Vencimento</Label><Input id="configuracaoboleto-dias-vencimento" type="number" inputMode="numeric" value={formData.dias_vencimento_padrao} onChange={(e) => setFormData({ ...formData, dias_vencimento_padrao: parseInt(e.target.value, 10) })} disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-dias-vencimento" data-sensitive /></div>
            <div><Label htmlFor="configuracaoboleto-multa">Multa (%)</Label><Input id="configuracaoboleto-multa" type="number" inputMode="decimal" step="0.01" value={formData.multa_percentual} onChange={(e) => setFormData({ ...formData, multa_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-multa-boletos" data-sensitive /></div>
            <div><Label htmlFor="configuracaoboleto-juros-dia">Juros/Dia (%)</Label><Input id="configuracaoboleto-juros-dia" type="number" inputMode="decimal" step="0.001" value={formData.juros_diario_percentual} onChange={(e) => setFormData({ ...formData, juros_diario_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-juros-boletos" data-sensitive /></div>
            <div><Label htmlFor="configuracaoboleto-desc-antec">Desc. Antec. (%)</Label><Input id="configuracaoboleto-desc-antec" type="number" inputMode="decimal" step="0.01" value={formData.desconto_antecipacao_percentual} onChange={(e) => setFormData({ ...formData, desconto_antecipacao_percentual: parseFloat(e.target.value) })} disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-desconto-boletos" data-sensitive /></div>
          </div>

          <div>
            <Label htmlFor="configuracaoboleto-webhook-url">Webhook URL</Label>
            <Input id="configuracaoboleto-webhook-url" value={formData.webhook_url} onChange={(e) => setFormData({ ...formData, webhook_url: e.target.value })} placeholder="https://seusite.com/webhook/pagamentos…" disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-webhook-boletos" data-sensitive />
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded"><Label>Gerar Boleto Automaticamente</Label><Switch checked={formData.gerar_boleto_automatico} onCheckedChange={(val) => setFormData({ ...formData, gerar_boleto_automatico: val })} disabled={!podeSalvar} data-permission="Sistema.Boletos.alterarStatus" data-action="alternar-boleto-automatico" data-sensitive aria-label="Gerar Boleto Automaticamente" /></div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded"><Label>Gerar PIX Automaticamente</Label><Switch checked={formData.gerar_pix_automatico} onCheckedChange={(val) => setFormData({ ...formData, gerar_pix_automatico: val })} disabled={!podeSalvar} data-permission="Sistema.Boletos.alterarStatus" data-action="alternar-pix-automatico" data-sensitive aria-label="Gerar PIX Automaticamente" /></div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded"><Label>Enviar Email com Cobranca</Label><Switch checked={formData.enviar_email_cobranca} onCheckedChange={(val) => setFormData({ ...formData, enviar_email_cobranca: val })} disabled={!podeSalvar} data-permission="Sistema.Boletos.alterarStatus" data-action="alternar-email-cobranca" data-sensitive aria-label="Enviar Email com Cobranca" /></div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded"><Label>Enviar WhatsApp com Cobranca</Label><Switch checked={formData.enviar_whatsapp_cobranca} onCheckedChange={(val) => setFormData({ ...formData, enviar_whatsapp_cobranca: val })} disabled={!podeSalvar} data-permission="Sistema.Boletos.alterarStatus" data-action="alternar-whatsapp-cobranca" data-sensitive aria-label="Enviar WhatsApp com Cobranca" /></div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded"><Label>Configuração Ativa</Label><Switch checked={formData.ativo} onCheckedChange={(val) => setFormData({ ...formData, ativo: val })} disabled={!podeSalvar} data-permission="Sistema.Boletos.alterarStatus" data-action="alternar-configuracao-boletos" data-sensitive aria-label="Configuração Ativa" /></div>
          </div>

          <div>
            <Label htmlFor="configuracaoboleto-observacoes">Observações</Label>
            <Textarea id="configuracaoboleto-observacoes" value={formData.observacoes} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={2} disabled={!podeSalvar} data-permission="Sistema.Boletos.editar" data-action="editar-observacoes-boletos" data-sensitive />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="submit" className="bg-green-600 hover:bg-green-700" disabled={isSubmitting || !podeSalvar} data-permission="Sistema.Boletos.salvar" data-action="salvar-configuracao-boletos" data-sensitive>
          <Save className="w-4 h-4 mr-2" />
          {isSubmitting ? "Salvando..." : dadosIniciais ? "Atualizar" : "Criar"}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full overflow-auto bg-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b">
            <DollarSign className="w-8 h-8 text-green-600" />
            <h2 className="text-2xl font-bold text-slate-900">
              {dadosIniciais ? "Editar Configuração Boletos & PIX" : "Nova Configuração Boletos & PIX"}
            </h2>
          </div>
          {form}
        </div>
      </div>
    );
  }

  return form;
}
