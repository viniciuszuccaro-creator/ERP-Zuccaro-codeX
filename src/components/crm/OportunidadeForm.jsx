import React, { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Save, Target, TrendingUp } from "lucide-react";
import { z } from "zod";
import FormWrapper from "@/components/common/FormWrapper";
import { Badge } from "@/components/ui/badge";
import useContextoVisual from "@/components/lib/useContextoVisual";
import useCadastroFormScopeGuard from "@/components/cadastros/hooks/useCadastroFormScopeGuard";
import { createCrmFormSubmissionGate } from "./crmFormSubmission";

/**
 * V21.1.2: Oportunidade Form - Adaptado para Window Mode
 */
export default function OportunidadeForm({ oportunidade, onSubmit, windowMode = false }) {
  const { grupoAtual, empresaAtual } = useContextoVisual();
  const scopeGuard = useCadastroFormScopeGuard(grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id, empresaAtual?.id || null);
  const submissionGate = useRef(null);
  if (!submissionGate.current) submissionGate.current = createCrmFormSubmissionGate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [formData, setFormData] = useState(oportunidade || {
    titulo: '',
    descricao: '',
    cliente_nome: '',
    cliente_email: '',
    cliente_telefone: '',
    origem: 'Site',
    responsavel: '',
    etapa: 'Prospecção',
    valor_estimado: 0,
    probabilidade: 50,
    temperatura: 'Morno',
    data_abertura: new Date().toISOString().split('T')[0],
    data_previsao: '',
    produtos_interesse: [],
    necessidades: '',
    orcamento_cliente: 0,
    proxima_acao: '',
    data_proxima_acao: '',
    observacoes: '',
    status: 'Aberto'
  });

  const schema = z.object({
    titulo: z.string().min(1, 'Título é obrigatório'),
    cliente_nome: z.string().min(1, 'Cliente é obrigatório'),
  });

  const handleSubmit = async (payload) => {
    setSubmitError('');
    try {
      return await submissionGate.current.run({payload,submit:onSubmit,
        assertCurrent:scopeGuard.assertCurrent,onPending:setSubmitting});
    } catch (error) {
      setSubmitError(error?.message || 'Falha ao salvar oportunidade.');
    }
  };

  const content = (
    <FormWrapper schema={schema} defaultValues={formData} onSubmit={handleSubmit} externalData={formData} className={`space-y-6 w-full h-full ${windowMode ? 'p-6 h-full overflow-auto' : ''}`}>
      <Card>
        <CardContent className="p-6 space-y-4">
          <h3 className="font-bold text-lg flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-600" />
            Dados da Oportunidade
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="oportunidade-titulo">Título *</Label>
              <Input id="oportunidade-titulo"
                value={formData.titulo}
                onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                required
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="oportunidade-descricao">Descrição</Label>
              <Textarea id="oportunidade-descricao"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                rows={2}
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-cliente">Cliente *</Label>
              <Input id="oportunidade-cliente"
                value={formData.cliente_nome}
                onChange={(e) => setFormData({ ...formData, cliente_nome: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-email-do-cliente">Email do Cliente</Label>
              <Input id="oportunidade-email-do-cliente"
                type="email" autoComplete="email"
                value={formData.cliente_email}
                onChange={(e) => setFormData({ ...formData, cliente_email: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-telefone">Telefone</Label>
              <Input id="oportunidade-telefone"
                value={formData.cliente_telefone}
                onChange={(e) => setFormData({ ...formData, cliente_telefone: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-origem">Origem</Label>
              <Select value={formData.origem} onValueChange={(v) => setFormData({ ...formData, origem: v })}>
                <SelectTrigger id="oportunidade-origem">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Indicação">Indicação</SelectItem>
                  <SelectItem value="Site">Site</SelectItem>
                  <SelectItem value="Telefone">Telefone</SelectItem>
                  <SelectItem value="E-mail">E-mail</SelectItem>
                  <SelectItem value="Visita">Visita</SelectItem>
                  <SelectItem value="Evento">Evento</SelectItem>
                  <SelectItem value="Rede Social">Rede Social</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="oportunidade-responsavel">Responsável</Label>
              <Input id="oportunidade-responsavel"
                value={formData.responsavel}
                onChange={(e) => setFormData({ ...formData, responsavel: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-etapa-do-funil">Etapa do Funil</Label>
              <Select value={formData.etapa} onValueChange={(v) => setFormData({ ...formData, etapa: v })}>
                <SelectTrigger id="oportunidade-etapa-do-funil">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Prospecção">Prospecção</SelectItem>
                  <SelectItem value="Contato Inicial">Contato Inicial</SelectItem>
                  <SelectItem value="Qualificação">Qualificação</SelectItem>
                  <SelectItem value="Proposta">Proposta</SelectItem>
                  <SelectItem value="Negociação">Negociação</SelectItem>
                  <SelectItem value="Fechamento">Fechamento</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="oportunidade-valor-estimado-r">Valor Estimado (R$)</Label>
              <Input id="oportunidade-valor-estimado-r"
                type="number" inputMode="decimal"
                step="0.01"
                value={formData.valor_estimado}
                onChange={(e) => setFormData({ ...formData, valor_estimado: parseFloat(e.target.value) || 0 })}
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-probabilidade">Probabilidade (%)</Label>
              <Input id="oportunidade-probabilidade"
                type="number" inputMode="decimal"
                min="0"
                max="100"
                value={formData.probabilidade}
                onChange={(e) => setFormData({ ...formData, probabilidade: parseInt(e.target.value) || 0 })}
              />
            </div>

            <div>
              <Label htmlFor="oportunidade-temperatura">Temperatura</Label>
              <Select value={formData.temperatura} onValueChange={(v) => setFormData({ ...formData, temperatura: v })}>
                <SelectTrigger id="oportunidade-temperatura">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Frio">Frio</SelectItem>
                  <SelectItem value="Morno">Morno</SelectItem>
                  <SelectItem value="Quente">Quente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="oportunidade-previsao-de-fechamento">Previsão de Fechamento</Label>
              <Input id="oportunidade-previsao-de-fechamento"
                type="date"
                value={formData.data_previsao}
                onChange={(e) => setFormData({ ...formData, data_previsao: e.target.value })}
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="oportunidade-necessidades-do-cliente">Necessidades do Cliente</Label>
              <Textarea id="oportunidade-necessidades-do-cliente"
                value={formData.necessidades}
                onChange={(e) => setFormData({ ...formData, necessidades: e.target.value })}
                rows={3}
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="oportunidade-observacoes">Observações</Label>
              <Textarea id="oportunidade-observacoes"
                value={formData.observacoes}
                onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                rows={2}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 pt-4 border-t sticky bottom-0 bg-white">
        {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
        <Button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700">
          <Save className="w-4 h-4 mr-2" />
          {submitting ? 'Salvando…' : `${oportunidade ? 'Atualizar' : 'Criar'} Oportunidade`}
        </Button>
      </div>
    </FormWrapper>
  );

  if (windowMode) {
    return <div className="w-full h-full bg-white">{content}</div>;
  }

  return content;
}
