import React from "react";
import useCadastroRecordState from './useCadastroRecordState';
import { useQuery } from "@tanstack/react-query";
import useCadastroFormScopeGuard from './hooks/useCadastroFormScopeGuard';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import BuscaCEP from "../comercial/BuscaCEP";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";

const sanitizeText = (value, max = 255) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const sanitizeEndereco = (endereco = {}) => Object.fromEntries(Object.entries(endereco || {}).map(([key, value]) => [key, sanitizeText(value, 180)]));
const sanitizeCoordinate = (value) => {
  if (value == null || String(value).trim() === "") return null;
  const coordinate = Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
};
const sanitizeGeo = (geo = {}) => ({
  latitude: sanitizeCoordinate(geo?.latitude),
  longitude: sanitizeCoordinate(geo?.longitude),
  google_maps_url: sanitizeText(geo?.google_maps_url, 500)
});

export default function CentroOperacaoForm({ centro, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || centro;
  const { canCreate, canEdit, user } = usePermissions();
  const { empresaAtual, grupoAtual, contexto, contextoCanonico, contextoValido: contextoAutorizado, filterInContext } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const { isCurrent } = useCadastroFormScopeGuard(contextoCanonico?.groupId, contextoCanonico?.empresaId);
  const contextoValido = contextoAutorizado && isCurrent();
  const podeCriar = canCreate("Cadastros", "CentroOperacao") || canCreate("Logistica", "CentroOperacao") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "CentroOperacao") || canEdit("Logistica", "CentroOperacao") || canEdit("Cadastros", null);
  const podeSalvar = dadosIniciais?.id ? podeEditar : podeCriar;
  const [formData, setFormData] = useCadastroRecordState({
    nome_centro: '',
    tipo: 'CD',
    endereco: {},
    geolocalizacao: {},
    permite_estoque: true,
    ativo: true,
    ...dadosIniciais
  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));

  const podeConsultarResponsaveis = contextoValido && podeSalvar && Boolean(user?.id);
  const { data: colaboradores = [] } = useQuery({
    queryKey: ['colaboradores-centro-operacao', contextoCanonico?.scopeType, contextoCanonico?.groupId, contextoCanonico?.empresaId, user?.id],
    queryFn: () => filterInContext('Colaborador', contextoCanonico.scopeType === 'empresa' ? { empresa_alocada_id: contextoCanonico.empresaId } : {}, 'nome_completo', 200),
    enabled: podeConsultarResponsaveis,
  });

  const handleCEPFound = (endereco) => {
    if (!podeSalvar || !contextoValido || !isCurrent()) return;
    const enderecoLimpo = sanitizeEndereco(endereco);
    const busca = [enderecoLimpo.logradouro, enderecoLimpo.numero, enderecoLimpo.cidade, enderecoLimpo.estado, enderecoLimpo.cep]
      .filter(Boolean).join(", ");
    setFormData(prev => ({
      ...prev,
      endereco: enderecoLimpo,
      geolocalizacao: {
        latitude: null,
        longitude: null,
        google_maps_url: busca ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(busca) : ""
      }
    }));
  };
  const { latitude, longitude } = sanitizeGeo(formData.geolocalizacao);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!podeSalvar) {
      toast.error(dadosIniciais?.id ? 'Sem permissão para editar centro de operacao.' : 'Sem permissão para criar centro de operacao.');
      return;
    }
    if (!contextoValido || !isCurrent()) {
      toast.error('Reabra o cadastro no grupo ou empresa ativos antes de salvar.');
      return;
    }
    const payload = {
      ...formData,
      nome_centro: sanitizeText(formData.nome_centro, 180),
      nome: sanitizeText(formData.nome_centro, 180),
      tipo: sanitizeText(formData.tipo, 40),
      responsavel_id: sanitizeText(formData.responsavel_id, 80),
      responsavel_nome: sanitizeText(formData.responsavel_nome, 180),
      observacoes: sanitizeText(formData.observacoes, 1000),
      endereco: sanitizeEndereco(formData.endereco),
      geolocalizacao: sanitizeGeo(formData.geolocalizacao),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id
    };
    if (!payload.nome_centro || !payload.tipo) {
      toast.error('Preencha nome e tipo do centro');
      return;
    }
    onSubmit(payload);
  };

  if (!contextoValido) {
    return <p role="status">Selecione um contexto autorizado e reabra o cadastro.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CadastroCodigoRegistroField
        idOnly
        hasId={Boolean(dadosIniciais?.id)}
        entityId={dadosIniciais?.id}
        action="id-tecnico-centro-operacao"
      />
      <div>
        <Label htmlFor="centrooperacao-nome-do-centro">Nome do Centro *</Label>
        <Input id="centrooperacao-nome-do-centro" value={formData.nome_centro} onChange={(e) => setFormData({ ...formData, nome_centro: e.target.value })} placeholder="Ex.: CD Guarulhos, Obra Cliente X…" disabled={!podeSalvar} data-permission="Cadastros.CentroOperacao.editar" data-action="editar-nome-centro-operacao" data-sensitive />
      </div>

      <div>
        <Label htmlFor="centrooperacao-tipo">Tipo *</Label>
        <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })} disabled={!podeSalvar}>
          <SelectTrigger data-permission="Cadastros.CentroOperacao.editar" data-action="selecionar-tipo-centro-operacao" data-sensitive id="centrooperacao-tipo"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="CD">Centro de Distribuicao</SelectItem>
            <SelectItem value="Obra">Obra (Temporario)</SelectItem>
            <SelectItem value="Loja">Loja/Filial</SelectItem>
            <SelectItem value="Deposito">Deposito</SelectItem>
            <SelectItem value="Fabrica">Fabrica</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="centrooperacao-responsavel">Responsavel</Label>
        <Select value={formData.responsavel_id} onValueChange={(value) => { const colab = colaboradores.find(c => c.id === value); setFormData({ ...formData, responsavel_id: value, responsavel_nome: colab?.nome_completo }); }} disabled={!podeSalvar || !contextoValido}>
          <SelectTrigger data-permission="Cadastros.CentroOperacao.editar" data-action="selecionar-responsavel-centro-operacao" data-sensitive id="centrooperacao-responsavel"><SelectValue placeholder="Selecione o responsavel" /></SelectTrigger>
          <SelectContent>
            {(podeConsultarResponsaveis ? colaboradores : []).map(c => (<SelectItem key={c.id} value={c.id}>{c.nome_completo}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>

      <BuscaCEP onEnderecoEncontrado={handleCEPFound} />

      {latitude !== null && longitude !== null && (
        <Card className="border-green-200 bg-green-50"><CardContent className="p-3"><div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-green-600" /><p className="text-sm"><strong>GPS:</strong> {latitude.toFixed(6)}, {longitude.toFixed(6)}</p></div></CardContent></Card>
      )}

      <div className="flex items-center space-x-2 p-3 border rounded-lg">
        <Checkbox checked={formData.permite_estoque} onCheckedChange={(checked) => setFormData({ ...formData, permite_estoque: checked })} disabled={!podeSalvar} data-permission="Cadastros.CentroOperacao.editar" data-action="alternar-estoque-centro-operacao" data-sensitive aria-label="Permite controle de estoque" />
        <Label>Permite controle de estoque</Label>
      </div>

      <div>
        <Label htmlFor="centrooperacao-observacoes">Observações</Label>
        <Textarea id="centrooperacao-observacoes" value={formData.observacoes || ''} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={3} disabled={!podeSalvar} data-permission="Cadastros.CentroOperacao.editar" data-action="editar-observacoes-centro-operacao" data-sensitive />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="submit" disabled={isSubmitting || !contextoValido || !podeSalvar} className="bg-blue-600 hover:bg-blue-700" data-permission="Cadastros.CentroOperacao.salvar" data-action="salvar-centro-operacao" data-sensitive>
          {isSubmitting ? 'Salvando...' : (dadosIniciais ? 'Salvar' : 'Criar Centro')}
        </Button>
      </div>
    </form>
  );
}
