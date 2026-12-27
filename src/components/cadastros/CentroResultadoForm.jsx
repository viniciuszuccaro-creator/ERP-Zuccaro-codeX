import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Target } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import CadastroCodigoRegistroField from '@/components/cadastros/CadastroCodigoRegistroField';
import useCadastroReopenOnIdentity from '@/components/cadastros/useCadastroReopenOnIdentity';

const sanitizeText = (value, max = 255) => String(value ?? '').replace(/[<>]/g, '').slice(0, max).trim();
const sanitizeCode = (value) => String(value ?? '').replace(/[^0-9A-Za-z._-]/g, '').slice(0, 40).trim().toUpperCase();

const EMPTY_CENTRO = {
  codigo: '',
  nome: '',
  descricao: '',
  ativo: true,
  empresa_id: '',
  group_id: '',
};

const mapCentroResultadoToForm = (record, defaults = {}) => {
  if (!record) {
    return {
      ...EMPTY_CENTRO,
      empresa_id: defaults.empresa_id || '',
      group_id: defaults.group_id || '',
    };
  }
  return {
    ...EMPTY_CENTRO,
    ...record,
    codigo: record.codigo == null ? '' : String(record.codigo),
    nome: record.nome == null ? '' : String(record.nome),
    descricao: record.descricao == null ? '' : String(record.descricao),
    ativo: record.ativo !== false,
  };
};

/**
 * Reopen canônico (#353): useCadastroReopenOnIdentity — updated_at|updated_date,
 * preservação de nome/código/descrição; remove useEffect wipe por id.
 */
export default function CentroResultadoForm({
  centro, centroResultado, item, data, initialData, defaultValues,
  onSubmit, onSave, onClose, windowMode = false,
}) {
  const dadosIniciais = item || data || initialData || defaultValues || centroResultado || centro;
  const { canCreate, canEdit } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const emptyForm = mapCentroResultadoToForm(null, {
    empresa_id: empresaAtual?.id || '',
    group_id: groupId || '',
  });
  const [formData, setFormData] = useState(() => mapCentroResultadoToForm(dadosIniciais, emptyForm));

  const { boundId: centroBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm,
    mapToForm: (record) => mapCentroResultadoToForm(record, emptyForm),
  });

  const podeCriar = canCreate('Cadastros', 'CentroResultado') || canCreate('Financeiro', 'CentroResultado') || canCreate('Cadastros', null);
  const podeEditar = canEdit('Cadastros', 'CentroResultado') || canEdit('Financeiro', 'CentroResultado') || canEdit('Cadastros', null);
  const podeSalvar = centroBoundId ? podeEditar : podeCriar;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!podeSalvar) {
      alert(centroBoundId ? 'Sem permissão para editar centros de resultado.' : 'Sem permissão para criar centros de resultado.');
      return;
    }
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    const codigoReservado = sanitizeCode(formData.codigo);
    const payload = {
      ...formData,
      ...(centroBoundId ? { id: centroBoundId } : {}),
      nome: sanitizeText(formData.nome, 180),
      descricao: sanitizeText(formData.descricao, 1000),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === 'empresa' ? empresaAtual?.id : formData.empresa_id,
      ...(codigoReservado ? { codigo: codigoReservado } : {}),
    };
    if (!payload.nome) {
      alert('Preencha o nome.');
      return;
    }
    if (onSubmit) onSubmit(payload);
    else {
      if (onSave) onSave(payload);
      if (onClose) onClose();
    }
  };

  const content = (
    <form onSubmit={handleSubmit} className="space-y-4 p-4">
      <CadastroCodigoRegistroField
        hasId={Boolean(centroBoundId)}
        entityId={centroBoundId}
        value={formData.codigo}
        action="codigo-registro-centro-resultado"
      />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="centroresultado-nome">Nome *</Label>
          <Input id="centroresultado-nome" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} required disabled={!podeSalvar} data-permission="Cadastros.CentroResultado.editar" data-action="editar-nome-centro-resultado" data-sensitive />
        </div>
      </div>

      <div>
        <Label htmlFor="centroresultado-descricao">Descrição</Label>
        <Textarea id="centroresultado-descricao" value={formData.descricao || ''} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} rows={2} disabled={!podeSalvar} data-permission="Cadastros.CentroResultado.editar" data-action="editar-descricao-centro-resultado" data-sensitive />
      </div>

      <div className="flex items-center justify-between p-3 border border-sky-100 rounded bg-sky-50/50">
        <Label className="font-semibold">Centro Ativo</Label>
        <Switch checked={!!formData.ativo} onCheckedChange={(v) => setFormData({ ...formData, ativo: v })} disabled={!podeSalvar} data-permission="Cadastros.CentroResultado.alterarStatus" data-action="alternar-status-centro-resultado" data-sensitive aria-label="Centro Ativo" />
      </div>

      <Button type="submit" className="w-full bg-sky-600 hover:bg-sky-700" disabled={!contextoValido || !podeSalvar} data-permission="Cadastros.CentroResultado.salvar" data-action="salvar-centro-resultado" data-sensitive>
        {centroBoundId ? 'Atualizar' : 'Criar Centro de Resultado'}
      </Button>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col">
        <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <Target className="w-6 h-6 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">{centroBoundId ? 'Editar Centro' : 'Novo Centro de Resultado'}</h2>
        </div>
        <div className="flex-1 overflow-auto">{content}</div>
      </div>
    );
  }
  return content;
}
