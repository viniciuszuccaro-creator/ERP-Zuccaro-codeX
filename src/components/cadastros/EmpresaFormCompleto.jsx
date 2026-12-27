import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import useCadastroRecordState from './useCadastroRecordState';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2, FileText, MapPin, Webhook, Sparkles, Upload, Calendar, Trash2, Power, PowerOff } from "lucide-react";
import { toast } from "sonner";
import BuscaCEP from "../comercial/BuscaCEP";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { hasCadastroEntityPermission } from "@/components/cadastros/cadastroEditLoadPolicy";

const sanitizeText = (value, max = 500) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const sanitizeCode = (value, max = 80) => String(value ?? "").replace(/[^0-9A-Za-z_.\-/\s]/g, "").slice(0, max).trim();
const sanitizeUrl = (value, max = 500) => String(value ?? "").replace(/[<>"']/g, "").slice(0, max).trim();
const toNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const sanitizeEndereco = (endereco = {}) => ({
  logradouro: sanitizeText(endereco.logradouro, 180),
  numero: sanitizeCode(endereco.numero, 30),
  complemento: sanitizeText(endereco.complemento, 120),
  bairro: sanitizeText(endereco.bairro, 120),
  cidade: sanitizeText(endereco.cidade, 120),
  estado: sanitizeCode(endereco.estado, 2),
  cep: sanitizeCode(endereco.cep, 12)
});

const EMPRESA_COMPLETO_DEFAULTS = {
  razao_social: '',
  nome_fantasia: '',
  cnpj: '',
  inscricao_estadual: '',
  regime_tributario: 'Simples Nacional',
  endereco: {},
  certificado_digital: {},
  configuracao_fiscal: {
    ambiente_nfe: 'Homologação',
    serie_nfe: '1',
    proximo_numero_nfe: 1,
    autoriza_emissao_producao: false
  },
  urls_webhook_padrao: {},
  status: 'Ativa',
};

function mergeEmpresaCompletoData(partial) {
  const src = partial && typeof partial === 'object' ? partial : {};
  return {
    ...EMPRESA_COMPLETO_DEFAULTS,
    ...src,
    endereco: { ...(src.endereco && typeof src.endereco === 'object' ? src.endereco : {}) },
    certificado_digital: { ...(src.certificado_digital && typeof src.certificado_digital === 'object' ? src.certificado_digital : {}) },
    configuracao_fiscal: {
      ...EMPRESA_COMPLETO_DEFAULTS.configuracao_fiscal,
      ...(src.configuracao_fiscal && typeof src.configuracao_fiscal === 'object' ? src.configuracao_fiscal : {}),
    },
    urls_webhook_padrao: { ...(src.urls_webhook_padrao && typeof src.urls_webhook_padrao === 'object' ? src.urls_webhook_padrao : {}) },
  };
}

/**
 * Formulário Completo de Empresa - V16.1
 * Com abas internas e IA Fiscal
 */
export default function EmpresaFormCompleto({
  empresa,
  item,
  data,
  initialData,
  defaultValues,
  onSubmit,
  isSubmitting,
  loadIncomplete = false,
  isLoadingRecord = false,
}) {
  const { canCreate, canEdit, canDelete, hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual } = useContextoVisual();
  const dadosIniciaisProps = empresa || item || data || initialData || defaultValues || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciaisProps?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciaisProps?.empresa_id || dadosIniciaisProps?.group_id);
  const permCheckers = { hasPermission, canCreate, canEdit, canDelete };
  const podeCriar = hasCadastroEntityPermission("Empresa", "criar", permCheckers);
  const podeEditar = hasCadastroEntityPermission("Empresa", "editar", permCheckers);
  const podeExcluir = hasCadastroEntityPermission("Empresa", "excluir", permCheckers);
  const saveBlocked = Boolean(isLoadingRecord || loadIncomplete);
  const [activeTab, setActiveTab] = useState('dados');
  const [formData, setFormData] = useCadastroRecordState(mergeEmpresaCompletoData(dadosIniciaisProps), JSON.stringify([
    dadosIniciaisProps?.id ?? null, dadosIniciaisProps?.updated_date ?? null,
    dadosIniciaisProps?.razao_social, dadosIniciaisProps?.cnpj, dadosIniciaisProps?.nome_fantasia,
    grupoAtual?.id ?? null, empresaAtual?.id ?? null,
  ]));

  const handleCEPFound = (endereco) => {
    setFormData({...formData, endereco});
    toast.success('✅ Endereço preenchido automaticamente');
  };

  const handleCertificadoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.pfx')) {
      toast.error('❌ Apenas arquivos .pfx são aceitos');
      return;
    }
    toast.info('📤 Fazendo upload do certificado...');
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setFormData({
      ...formData,
      certificado_digital: {
        ...formData.certificado_digital,
        arquivo_certificado: file_url,
        tipo: 'A1'
      }
    });
    toast.success('✅ Certificado enviado! A IA validará o CNPJ e a validade.');
  };

  const buildPayload = () => {
    const payload = {
      ...formData,
      id: formData.id || dadosIniciaisProps?.id,
      razao_social: sanitizeText(formData.razao_social, 180),
      nome_fantasia: sanitizeText(formData.nome_fantasia, 180),
      cnpj: sanitizeCode(formData.cnpj, 24),
      inscricao_estadual: sanitizeCode(formData.inscricao_estadual, 40),
      regime_tributario: sanitizeText(formData.regime_tributario, 80),
      endereco: sanitizeEndereco(formData.endereco),
      certificado_digital: {
        ...formData.certificado_digital,
        arquivo_certificado: sanitizeUrl(formData.certificado_digital?.arquivo_certificado, 500),
        tipo: sanitizeCode(formData.certificado_digital?.tipo || "A1", 20)
      },
      configuracao_fiscal: {
        ambiente_nfe: sanitizeText(formData.configuracao_fiscal?.ambiente_nfe, 80),
        serie_nfe: sanitizeCode(formData.configuracao_fiscal?.serie_nfe, 20),
        proximo_numero_nfe: toNumber(formData.configuracao_fiscal?.proximo_numero_nfe, 1),
        autoriza_emissao_producao: Boolean(formData.configuracao_fiscal?.autoriza_emissao_producao)
      },
      urls_webhook_padrao: {
        pagamento_recebido: sanitizeUrl(formData.urls_webhook_padrao?.pagamento_recebido, 500),
        nfe_emitida: sanitizeUrl(formData.urls_webhook_padrao?.nfe_emitida, 500)
      },
      status: sanitizeText(formData.status || "Ativa", 40),
      // Preferir group_id do registro carregado; tenant master não carimba empresa do contexto (#228).
      group_id: dadosIniciaisProps?.group_id || formData.group_id || groupId,
      grupo_id: dadosIniciaisProps?.grupo_id || dadosIniciaisProps?.group_id || formData.grupo_id || formData.group_id || groupId,
    };
    if (dadosIniciaisProps?.empresa_id != null && dadosIniciaisProps.empresa_id !== '') {
      payload.empresa_id = dadosIniciaisProps.empresa_id;
    } else {
      delete payload.empresa_id;
    }
    return payload;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (saveBlocked) {
      toast.error('Aguarde o carregamento completo do registro antes de salvar.');
      return;
    }
    const editando = Boolean(dadosIniciaisProps?.id);
    if (editando && !podeEditar) {
      toast.error('Seu perfil não permite editar empresas.');
      return;
    }
    if (!editando && !podeCriar) {
      toast.error('Seu perfil não permite criar empresas.');
      return;
    }
    if (!contextoValido) {
      toast.error('Selecione um grupo ou empresa antes de salvar a empresa.');
      return;
    }
    const payload = buildPayload();
    if (!payload.razao_social || !payload.cnpj) {
      toast.error('Preencha Razão Social e CNPJ');
      return;
    }
    onSubmit(payload);
  };

  const handleExcluir = () => {
    if (!podeExcluir) {
      toast.error('Seu perfil não permite excluir empresas.');
      return;
    }
    if (!contextoValido) {
      toast.error('Selecione um grupo ou empresa antes de excluir a empresa.');
      return;
    }
    if (!window.confirm(`Tem certeza que deseja excluir a empresa "${formData.razao_social}"? Esta acao nao pode ser desfeita.`)) return;
    if (onSubmit) onSubmit({ ...buildPayload(), _action: 'delete' });
  };

  const handleAlternarStatus = () => {
    if (!podeEditar) {
      toast.error('Seu perfil não permite alterar status de empresas.');
      return;
    }
    setFormData({ ...formData, status: formData.status === 'Ativa' ? 'Inativa' : 'Ativa' });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-4 w-full" aria-label="Abas do cadastro de empresa">
          <TabsTrigger value="dados"><Building2 className="w-4 h-4 mr-2" />Dados</TabsTrigger>
          <TabsTrigger value="fiscal"><FileText className="w-4 h-4 mr-2" />Fiscal</TabsTrigger>
          <TabsTrigger value="endereco"><MapPin className="w-4 h-4 mr-2" />Endereço</TabsTrigger>
          <TabsTrigger value="webhooks"><Webhook className="w-4 h-4 mr-2" />Webhooks</TabsTrigger>
        </TabsList>

        <TabsContent value="dados" className="space-y-4">
          {dadosIniciaisProps?.id && (
            <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <span className="font-medium">ID do cadastro (somente leitura): </span>
              <code className="break-all select-text">{dadosIniciaisProps.id}</code>
            </div>
          )}
          <div>
            <Label htmlFor="empresa-razao-social">Razão Social *</Label>
            <Input id="empresa-razao-social" value={formData.razao_social} onChange={(e) => setFormData({...formData, razao_social: e.target.value})} />
          </div>
          <div>
            <Label htmlFor="empresa-nome-fantasia">Nome Fantasia</Label>
            <Input id="empresa-nome-fantasia" value={formData.nome_fantasia} onChange={(e) => setFormData({...formData, nome_fantasia: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="empresa-cnpj">CNPJ *</Label>
              <Input id="empresa-cnpj" value={formData.cnpj} onChange={(e) => setFormData({...formData, cnpj: e.target.value})} placeholder="00.000.000/0000-00…" />
            </div>
            <div>
              <Label htmlFor="empresa-inscricao-estadual">Inscrição Estadual</Label>
              <Input id="empresa-inscricao-estadual" value={formData.inscricao_estadual} onChange={(e) => setFormData({...formData, inscricao_estadual: e.target.value})} />
            </div>
          </div>
          <div>
            <Label htmlFor="empresaform-regime-tributario">Regime Tributário</Label>
            <Select value={formData.regime_tributario} onValueChange={(value) => setFormData({...formData, regime_tributario: value})}>
              <SelectTrigger id="empresaform-regime-tributario"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Simples Nacional">Simples Nacional</SelectItem>
                <SelectItem value="Lucro Presumido">Lucro Presumido</SelectItem>
                <SelectItem value="Lucro Real">Lucro Real</SelectItem>
                <SelectItem value="MEI">MEI</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Card className="border-purple-200 bg-purple-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-sm font-semibold text-purple-900">🤖 IA de Otimização Tributária</p>
                  <p className="text-xs text-purple-700">Digite o faturamento anual para a IA sugerir o melhor regime</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fiscal" className="space-y-4">
          <div>
            <Label htmlFor="empresaform-ambiente-nf-e">Ambiente NF-e</Label>
            <Select value={formData.configuracao_fiscal?.ambiente_nfe} onValueChange={(value) => setFormData({...formData, configuracao_fiscal: {...formData.configuracao_fiscal, ambiente_nfe: value}})}>
              <SelectTrigger id="empresaform-ambiente-nf-e"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Homologação">Homologação (Testes)</SelectItem>
                <SelectItem value="Produção">Produção (Real)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(formData.configuracao_fiscal?.autoriza_emissao_producao)}
              onChange={(e) => setFormData({
                ...formData,
                configuracao_fiscal: {
                  ...formData.configuracao_fiscal,
                  autoriza_emissao_producao: e.target.checked,
                },
              })}
            />
            Autorizar emissao em producao
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="empresa-serie-nf-e">Série NF-e</Label>
              <Input id="empresa-serie-nf-e" value={formData.configuracao_fiscal?.serie_nfe} onChange={(e) => setFormData({...formData, configuracao_fiscal: {...formData.configuracao_fiscal, serie_nfe: e.target.value}})} />
            </div>
            <div>
              <Label htmlFor="empresa-proximo-numero">Próximo Número</Label>
              <Input id="empresa-proximo-numero" type="number" inputMode="numeric" value={formData.configuracao_fiscal?.proximo_numero_nfe} onChange={(e) => setFormData({...formData, configuracao_fiscal: {...formData.configuracao_fiscal, proximo_numero_nfe: Number(e.target.value)}})} />
            </div>
          </div>
          <div>
            <Label>Certificado Digital (.pfx)</Label>
            <div className="border-2 border-dashed rounded-lg p-6 text-center">
              <Upload className="w-8 h-8 mx-auto mb-2 text-slate-400" />
              <input type="file" accept=".pfx" onChange={handleCertificadoUpload} className="hidden" id="upload-cert" />
              <label htmlFor="upload-cert" className="cursor-pointer">
                <Button type="button" variant="outline" size="sm">Selecionar Certificado</Button>
              </label>
              {formData.certificado_digital?.arquivo_certificado && <p className="text-xs text-green-600 mt-2">✅ Certificado enviado</p>}
            </div>
          </div>
          {formData.certificado_digital?.data_validade && (
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <p className="text-sm"><strong>Validade:</strong> {new Date(formData.certificado_digital.data_validade).toLocaleDateString('pt-BR')}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="endereco" className="space-y-4">
          <BuscaCEP onEnderecoEncontrado={handleCEPFound} />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="empresa-logradouro">Logradouro</Label>
              <Input id="empresa-logradouro" value={formData.endereco?.logradouro || ''} onChange={(e) => setFormData({...formData, endereco: {...formData.endereco, logradouro: e.target.value}})} />
            </div>
            <div>
              <Label htmlFor="empresa-numero">Número</Label>
              <Input id="empresa-numero" value={formData.endereco?.numero || ''} onChange={(e) => setFormData({...formData, endereco: {...formData.endereco, numero: e.target.value}})} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><Label htmlFor="empresa-cidade">Cidade</Label><Input id="empresa-cidade" value={formData.endereco?.cidade || ''} disabled /></div>
            <div><Label htmlFor="empresa-estado">Estado</Label><Input id="empresa-estado" value={formData.endereco?.estado || ''} disabled /></div>
            <div><Label htmlFor="empresa-cep">CEP</Label><Input id="empresa-cep" value={formData.endereco?.cep || ''} disabled /></div>
          </div>
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-4">
          <div>
            <Label htmlFor="empresa-webhook-pagamento-recebido">Webhook: Pagamento Recebido</Label>
            <Input id="empresa-webhook-pagamento-recebido" value={formData.urls_webhook_padrao?.pagamento_recebido || ''} onChange={(e) => setFormData({...formData, urls_webhook_padrao: {...formData.urls_webhook_padrao, pagamento_recebido: e.target.value}})} placeholder="https://api.seusite.com/webhook/pagamento" />
          </div>
          <div>
            <Label htmlFor="empresa-webhook-nf-e-emitida">Webhook: NF-e Emitida</Label>
            <Input id="empresa-webhook-nf-e-emitida" value={formData.urls_webhook_padrao?.nfe_emitida || ''} onChange={(e) => setFormData({...formData, urls_webhook_padrao: {...formData.urls_webhook_padrao, nfe_emitida: e.target.value}})} placeholder="https://api.seusite.com/webhook/nfe" />
          </div>
          <Card className="border-slate-200 bg-slate-50">
            <CardContent className="p-3">
              <p className="text-xs text-slate-600">💡 Os webhooks serão chamados automaticamente quando os eventos ocorrerem</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-3 pt-4 border-t">
        {dadosIniciaisProps?.id && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleAlternarStatus}
              disabled={!podeEditar || !contextoValido}
              data-permission="Cadastros.Empresa.alterarStatus"
              data-sensitive
              className={formData.status === 'Ativa' ? 'border-orange-300 text-orange-700' : 'border-green-300 text-green-700'}
            >
              {formData.status === 'Ativa' ? <><PowerOff className="w-4 h-4 mr-2" />Inativar</> : <><Power className="w-4 h-4 mr-2" />Ativar</>}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleExcluir}
              disabled={!podeExcluir || !contextoValido}
              data-permission="Cadastros.Empresa.excluir"
              data-sensitive
            ><Trash2 className="w-4 h-4 mr-2" />Excluir</Button>
          </>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || saveBlocked || !contextoValido || (dadosIniciaisProps?.id ? !podeEditar : !podeCriar)}
          data-permission="Cadastros.Empresa.salvar"
          data-sensitive
          className="bg-blue-600 hover:bg-blue-700"
        >
          {isSubmitting ? 'Salvando...' : (empresa ? 'Salvar Alterações' : 'Criar Empresa')}
        </Button>
      </div>
    </form>
  );
}
