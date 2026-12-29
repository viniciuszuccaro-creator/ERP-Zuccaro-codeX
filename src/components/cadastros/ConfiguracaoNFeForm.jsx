import React, { useState } from "react";
import { Label } from "@/components/ui/label";
import useCadastroRecordState from './useCadastroRecordState';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Save, Upload } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/components/lib/UserContext";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { requireAutomacaoHumanConfirm } from "@/components/lib/automacaoAvancadaPolicy";

export default function ConfiguracaoNFeForm(props) {
  const { user } = useUser();
  const contexto = useContextoVisual();
  const { groupId, empresaId } = contexto.contextoCanonico;
  const config = props.config || props.item || props.data || props.initialData || props.defaultValues || null;
  const escopoCompativel = [props.groupId, props.scope?.group_id, config?.group_id, config?.grupo_id]
    .every(id => id == null || id === groupId)
    && [props.empresaId, config?.empresa_id]
      .every(id => id == null || id === empresaId)
    && (!props.scope || props.scope.empresa_id === empresaId);

  if (!user?.id || contexto.isLoading || !contexto.contextoValido || !empresaId || !escopoCompativel) {
    return <p role="status">Abra a configuração de NF-e no contexto da empresa emitente.</p>;
  }

  return <ConfiguracaoNFeNoContexto
    key={JSON.stringify([user.id, groupId, empresaId, config?.id ?? null])}
    config={config}
    contexto={contexto}
    groupId={groupId}
    empresaId={empresaId}
    onSubmit={props.onSubmit}
    isSubmitting={props.isSubmitting}
    windowMode={props.windowMode}
  />;
}

function ConfiguracaoNFeNoContexto({ config, contexto, onSubmit, isSubmitting, windowMode = false, empresaId, groupId }) {
  const { toast } = useToast();
  const { filterInContext, createInContext, updateInContext } = contexto;
  const ativo = React.useRef(false);
  React.useLayoutEffect(() => {
    ativo.current = true;
    return () => { ativo.current = false; };
  }, []);
  const { canCreate, canEdit, hasPermission } = usePermissions();
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const [formData, setFormData] = useCadastroRecordState(config || {
    provedor: "eNotas",
    api_url: "",
    api_key: "",
    certificado_digital_url: "",
    senha_certificado: "",
    ambiente: "Homologação",
    serie_nfe: "1",
    proximo_numero: 1,
    emitir_automatico: false,
    enviar_email_automatico: true,
    ativo: true,
    autoriza_emissao_producao: false,
    observacoes: ""
  }, JSON.stringify([config?.id ?? null, config?.updated_at ?? config?.updated_date ?? null, groupId, empresaId]));
  const scope = { empresa_id: empresaId, group_id: groupId };
  const contextoValido = Boolean(empresaId && groupId);
  const salvando = !!isSubmitting || localSubmitting;
  const podeSalvar = config?.id
    ? (canEdit("Fiscal", "ConfiguracaoNFe") || canEdit("Fiscal", "NF-e") || canEdit("Fiscal", "NotaFiscal"))
    : (canCreate("Fiscal", "ConfiguracaoNFe") || canCreate("Fiscal", "NF-e") || canCreate("Fiscal", "NotaFiscal"));
  const podeAutorizarProducao = hasPermission("Fiscal", "ConfiguracaoNFe", "configurar")
    || hasPermission("Fiscal", "NF-e", "configurar")
    || hasPermission("Fiscal", "NotaFiscal", "configurar")
    || podeSalvar;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contextoValido || !ativo.current) {
      toast({ title: "Selecione a empresa emitente antes de salvar NF-e.", variant: "destructive" });
      return;
    }
    if (!podeSalvar) {
      toast({ title: "Seu perfil não permite salvar configuração de NF-e.", variant: "destructive" });
      return;
    }
    if (formData.autoriza_emissao_producao && !podeAutorizarProducao) {
      toast({ title: "Sem permissão para autorizar emissão em produção.", variant: "destructive" });
      return;
    }

    const payload = { ...formData, nome: formData.nome || (formData.provedor + ' - ' + formData.ambiente), ...scope };

    if (onSubmit) {
      await onSubmit(payload);
      return;
    }

    setLocalSubmitting(true);
    try {
      const existentes = config?.id
        ? []
        : await filterInContext('ConfiguracaoNFe', { nome: payload.nome, ...scope }, undefined, 1);
      if (!ativo.current) return;
      const result = config?.id
        ? await updateInContext('ConfiguracaoNFe', config.id, payload)
        : existentes?.[0]?.id
          ? await updateInContext('ConfiguracaoNFe', existentes[0].id, { ...existentes[0], ...payload })
          : await createInContext('ConfiguracaoNFe', payload);

      if (ativo.current) toast({ title: "Configuração NF-e salva!" });
    } catch (error) {
      toast({ title: "Erro ao salvar NF-e", description: String(error?.message || error), variant: "destructive" });
    } finally {
      setLocalSubmitting(false);
    }
  };

  const form = (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600" />
            Configuração NF-e
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="configuracaonfe-provedor">Provedor *</Label>
              <Select value={formData.provedor} disabled={!contextoValido || salvando} onValueChange={(val) => setFormData({ ...formData, provedor: val })}>
                <SelectTrigger id="configuracaonfe-provedor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="eNotas">eNotas</SelectItem>
                  <SelectItem value="NFe.io">NFe.io</SelectItem>
                  <SelectItem value="Focus NFe">Focus NFe</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="configuracaonfe-ambiente">Ambiente</Label>
              <Select value={formData.ambiente} disabled={!contextoValido || salvando} onValueChange={(val) => setFormData({ ...formData, ambiente: val })}>
                <SelectTrigger id="configuracaonfe-ambiente">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Homologação">Homologação</SelectItem>
                  <SelectItem value="Produção">Produção</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="configuracaonfe-url-da-api">URL da API</Label>
            <Input id="configuracaonfe-url-da-api"
              value={formData.api_url}
              onChange={(e) => setFormData({ ...formData, api_url: e.target.value })}
              placeholder="https://api.enotas.com.br"
              disabled={!contextoValido || salvando}
            />
          </div>

          <div>
            <Label htmlFor="configuracaonfe-api-key">API Key *</Label>
            <Input id="configuracaonfe-api-key"
              type="password" autoComplete="off"
              value={formData.api_key}
              onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
              placeholder="Insira a chave da API"
              disabled={!contextoValido || salvando}
            />
          </div>

          <div>
            <Label htmlFor="configuracaonfe-senha-do-certificado-digital">Senha do Certificado Digital</Label>
            <Input id="configuracaonfe-senha-do-certificado-digital"
              type="password" autoComplete="off"
              value={formData.senha_certificado}
              onChange={(e) => setFormData({ ...formData, senha_certificado: e.target.value })}
              placeholder="Senha do certificado A1"
              disabled={!contextoValido || salvando}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="configuracaonfe-serie-nf-e">Série NF-e</Label>
              <Input id="configuracaonfe-serie-nf-e"
                value={formData.serie_nfe}
                onChange={(e) => setFormData({ ...formData, serie_nfe: e.target.value })}
                placeholder="1"
                disabled={!contextoValido || salvando}
              />
            </div>
            <div>
              <Label htmlFor="configuracaonfe-proximo-numero">Próximo Número</Label>
              <Input id="configuracaonfe-proximo-numero"
                type="number" inputMode="numeric"
                value={formData.proximo_numero}
                onChange={(e) => setFormData({ ...formData, proximo_numero: e.target.value === "" ? "" : parseInt(e.target.value, 10) || 1 })}
                disabled={!contextoValido || salvando}
              />
            </div>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
              <div>
                <Label>Emitir Automaticamente após Faturamento</Label>
                <p className="text-xs text-slate-500 mt-1">
                  Só dispara NF-e no pedido se esta flag estiver ativa na empresa.
                </p>
              </div>
              <Switch
                checked={formData.emitir_automatico}
                onCheckedChange={(val) => {
                  if (val && !requireAutomacaoHumanConfirm(
                    'Ativar emissao automatica de NF-e ao aprovar/faturar pedido? Acao fiscal critica.',
                  )) {
                    return;
                  }
                  setFormData({ ...formData, emitir_automatico: val });
                }}
                disabled={!contextoValido || salvando}
                aria-label="Emitir Automaticamente após Faturamento"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
              <Label>Enviar Email com DANFE Automaticamente</Label>
              <Switch
                checked={formData.enviar_email_automatico}
                onCheckedChange={(val) => setFormData({ ...formData, enviar_email_automatico: val })}
                disabled={!contextoValido || salvando}
                aria-label="Enviar Email com DANFE Automaticamente" />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
              <Label>Autorizar emissão em produção</Label>
              <Switch
                checked={Boolean(formData.autoriza_emissao_producao)}
                onCheckedChange={(val) => {
                  if (val && !requireAutomacaoHumanConfirm(
                    'Autorizar emissao de NF-e em PRODUCAO? Confirme somente com certificado e provedor validos.',
                  )) {
                    return;
                  }
                  setFormData({ ...formData, autoriza_emissao_producao: val });
                }}
                disabled={!contextoValido || salvando || !podeAutorizarProducao}
                aria-label="Autorizar emissão em produção" />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
              <Label>Configuração Ativa</Label>
              <Switch
                checked={formData.ativo}
                onCheckedChange={(val) => setFormData({ ...formData, ativo: val })}
                disabled={!contextoValido || salvando}
                aria-label="Configuração Ativa" />
            </div>
          </div>

          <div>
            <Label htmlFor="configuracaonfe-observacoes">Observações</Label>
            <Textarea id="configuracaonfe-observacoes"
              value={formData.observacoes}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              rows={2}
              disabled={!contextoValido || salvando}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={salvando || !contextoValido || !podeSalvar} data-action="Fiscal.NFe.salvar">
          <Save className="w-4 h-4 mr-2" />
          {salvando ? 'Salvando...' : config ? 'Atualizar' : 'Criar'}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full overflow-auto bg-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b">
            <FileText className="w-8 h-8 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">
              {config ? 'Editar Configuração NF-e' : 'Nova Configuração NF-e'}
            </h2>
          </div>
          {form}
        </div>
      </div>
    );
  }

  return form;
}
