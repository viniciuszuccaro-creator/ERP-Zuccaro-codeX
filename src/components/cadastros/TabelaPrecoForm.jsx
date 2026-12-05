import useCadastroRecordState from './useCadastroRecordState';
import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, Tags } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";

const sanitizeText = (value, max = 255) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const sanitizeDate = (value) => sanitizeText(value, 20);
const sanitizeLegacyCode = (value) => sanitizeText(value, 64).replace(/[^A-Za-z0-9._/-]/g, '');

export default function TabelaPrecoForm({ tabela, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || tabela;
  const { canCreate, canEdit, hasFieldPermission, isAdmin } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const podeCriar = canCreate("Cadastros", "TabelaPreco") || canCreate("Comercial", "TabelaPreco") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "TabelaPreco") || canEdit("Comercial", "TabelaPreco") || canEdit("Cadastros", null);
  const podeSalvar = dadosIniciais?.id ? podeEditar : podeCriar;
  const podeEditarCodigoLegado = isAdmin() || hasFieldPermission('Cadastros', 'Produtos', 'TabelaPreco', 'codigo_tabela_legado', 'editar');
  const [formData, setFormData] = useCadastroRecordState(dadosIniciais || {
    nome: '',
    descricao: '',
    codigo_tabela_legado: '',
    tipo: 'Padrao',
    data_inicio: new Date().toISOString().split('T')[0],
    data_fim: '',
    ativo: true
  }, JSON.stringify([dadosIniciais?.id ?? null, dadosIniciais?.updated_at ?? dadosIniciais?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!podeSalvar) {
      alert(dadosIniciais?.id ? 'Sem permissao para editar tabela de preco.' : 'Sem permissao para criar tabela de preco.');
      return;
    }
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    const payload = {
      ...formData,
      nome: sanitizeText(formData.nome, 180),
      descricao: sanitizeText(formData.descricao, 500),
      codigo_tabela_legado: sanitizeLegacyCode(formData.codigo_tabela_legado),
      tipo: sanitizeText(formData.tipo, 40),
      data_inicio: sanitizeDate(formData.data_inicio),
      data_fim: sanitizeDate(formData.data_fim),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id
    };
    if (!podeEditarCodigoLegado) delete payload.codigo_tabela_legado;
    if (!payload.nome || !payload.tipo || !payload.data_inicio) {
      alert('Preencha os campos obrigatórios');
      return;
    }
    onSubmit(payload);
  };

  const content = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CadastroCodigoRegistroField
        hasId={Boolean(dadosIniciais?.id)}
        entityId={dadosIniciais?.id}
        value={dadosIniciais?.codigo ?? formData.codigo}
        action="codigo-registro-tabela-preco"
      />
      <div>
        <Label htmlFor="tabela-preco-nome">Nome da Tabela *</Label>
        <Input
          id="tabela-preco-nome"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={formData.nome}
          onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
          placeholder="Ex.: Atacado SP, Varejo Nacional…"
          disabled={!podeSalvar}
          data-permission="Cadastros.TabelaPreco.editar"
          data-action="editar-nome-tabela-preco"
          data-sensitive
        />
      </div>

      <div>
        <Label htmlFor="tabela-preco-descricao">Descricao</Label>
        <Input
          id="tabela-preco-descricao"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={formData.descricao}
          onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
          placeholder="Descrição interna…"
          disabled={!podeSalvar}
          data-permission="Cadastros.TabelaPreco.editar"
          data-action="editar-descricao-tabela-preco"
          data-sensitive
        />
      </div>

      <div>
        <Label htmlFor="tabela-preco-codigo-legado">Codigo da tabela no ERP antigo</Label>
        <Input
          id="tabela-preco-codigo-legado"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={formData.codigo_tabela_legado || ''}
          onChange={(e) => setFormData({ ...formData, codigo_tabela_legado: e.target.value })}
          maxLength={64}
          placeholder="Ex.: TAB-01…"
          disabled={!podeSalvar || !podeEditarCodigoLegado}
          data-permission="Cadastros.Produtos.TabelaPreco.codigo_tabela_legado.editar"
          data-action="editar-codigo-legado-tabela-preco"
          data-sensitive
        />
      </div>

      <div>
        <Label htmlFor="tabelapreco-tipo-de-tabela">Tipo de Tabela *</Label>
        <Select value={formData.tipo} onValueChange={(v) => setFormData({ ...formData, tipo: v })} disabled={!podeSalvar}>
          <SelectTrigger data-permission="Cadastros.TabelaPreco.editar" data-action="selecionar-tipo-tabela-preco" data-sensitive id="tabelapreco-tipo-de-tabela"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Padrao">Padrao</SelectItem>
            <SelectItem value="Atacado">Atacado</SelectItem>
            <SelectItem value="Varejo">Varejo</SelectItem>
            <SelectItem value="Especial">Especial</SelectItem>
            <SelectItem value="Promocional">Promocional</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="tabelapreco-data-inicio">Data Inicio *</Label>
          <Input id="tabelapreco-data-inicio" type="date" value={formData.data_inicio} onChange={(e) => setFormData({ ...formData, data_inicio: e.target.value })} disabled={!podeSalvar} data-permission="Cadastros.TabelaPreco.editar" data-action="editar-data-inicio-tabela-preco" data-sensitive />
        </div>
        <div>
          <Label htmlFor="tabelapreco-data-fim">Data Fim</Label>
          <Input id="tabelapreco-data-fim" type="date" value={formData.data_fim} onChange={(e) => setFormData({ ...formData, data_fim: e.target.value })} disabled={!podeSalvar} data-permission="Cadastros.TabelaPreco.editar" data-action="editar-data-fim-tabela-preco" data-sensitive />
        </div>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <Label>Tabela Ativa</Label>
        <Switch checked={formData.ativo} onCheckedChange={(v) => setFormData({ ...formData, ativo: v })} disabled={!podeSalvar} data-permission="Cadastros.TabelaPreco.alterarStatus" data-action="alternar-status-tabela-preco" data-sensitive aria-label="Tabela Ativa" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="submit" disabled={isSubmitting || !contextoValido || !podeSalvar} data-permission="Cadastros.TabelaPreco.salvar" data-action="salvar-tabela-preco" data-sensitive>
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {dadosIniciais ? 'Atualizar' : 'Criar Tabela'}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col bg-white">
        <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <Tags className="w-6 h-6 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">{dadosIniciais ? 'Editar Tabela de Preço' : 'Nova Tabela de Preço'}</h2>
        </div>
        <div className="flex-1 overflow-auto p-6">{content}</div>
      </div>
    );
  }
  return content;
}
