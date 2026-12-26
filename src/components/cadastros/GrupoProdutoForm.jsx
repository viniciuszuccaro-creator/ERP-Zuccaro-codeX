import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loader2, Package, Trash2, Power, PowerOff } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";
import { isHttpBackendMode } from "@/api/base44Client";

// Match the HTTP guard's exact entity section without global fallbacks.
function hasGrupoProdutoHttpAction(user, action) {
  const cadastros = user?.permissoes?.Cadastros;
  if (!cadastros || typeof cadastros !== 'object' || Array.isArray(cadastros)) return false;
  const matches = (node) => Array.isArray(node)
    ? node.some((value) => String(value).trim().toLowerCase() === action)
    : Boolean(node && typeof node === 'object' && Object.values(node).some(matches));
  return Object.hasOwn(cadastros, 'grupo_produto') && matches(cadastros.grupo_produto);
}

/**
 * V21.1.2 - WINDOW MODE READY
 */
export default function GrupoProdutoForm({ grupo, grupoProduto, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false, closeSelf }) {
  const dadosIniciais = item || data || initialData || defaultValues || grupoProduto || grupo;
  const { hasPermission, user, isLoading } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const podeAcao = (action) => isHttpBackendMode
    ? !isLoading && hasGrupoProdutoHttpAction(user, action)
    : hasPermission?.(`Cadastros.GrupoProduto.${action}`) || hasPermission?.(`Cadastros.Produto.${action}`);
  const podeCriar = podeAcao("criar");
  const podeEditar = podeAcao("editar");
  const podeExcluir = podeAcao(isHttpBackendMode ? "inativar" : "excluir");
    const emptyFormData = {
    nome_grupo: '',
    codigo: '',
    natureza: 'Revenda',
    ncm_padrao: '',
    margem_sugerida: 0,
    ativo: true
  };
  const [formData, setFormData] = useState(dadosIniciais || emptyFormData);

  const { boundId: grupoProdutoBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm: emptyFormData,
    mapToForm: (record) => record || emptyFormData,
  });
  const podeSalvar = grupoProdutoBoundId ? podeEditar : podeCriar;
  const podeAlterarStatus = podeSalvar && (!isHttpBackendMode || (!!grupoProdutoBoundId && contextoValido && !isSubmitting));
  const podeInativarRegistro = podeExcluir && (!isHttpBackendMode || (!!grupoProdutoBoundId && contextoValido && !isSubmitting));
  const camposBloqueados = isHttpBackendMode && (!podeSalvar || !contextoValido || isSubmitting);
  const permissao = (http, legacy) => isHttpBackendMode ? `Cadastros.grupo_produto.${http}` : `Cadastros.GrupoProduto.${legacy ?? http}`;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!formData.nome_grupo || !formData.natureza) {
      alert('Preencha os campos obrigatórios');
      return;
    }
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    if (!podeSalvar) {
      alert('Sem permissão para salvar grupo de produto.');
      return;
    }
    onSubmit({
      ...formData,
      ...(grupoProdutoBoundId ? { id: grupoProdutoBoundId } : {}),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id,
      nome: formData.nome_grupo
    });
    if (typeof closeSelf === 'function') closeSelf();
  };

  const handleExcluir = () => {
    if (!podeInativarRegistro) {
      alert('Sem permissão para excluir grupo de produto.');
      return;
    }
    const mensagem = isHttpBackendMode
      ? `Inativar o grupo "${formData.nome_grupo}"?`
      : `Tem certeza que deseja excluir o grupo "${formData.nome_grupo}"? Esta ação não pode ser desfeita.`;
    if (!window.confirm(mensagem)) {
      return;
    }
    if (onSubmit) {
      onSubmit({ ...formData, ...(isHttpBackendMode ? { id: grupoProdutoBoundId } : {}), _action: 'delete' });
    if (typeof closeSelf === 'function') closeSelf();
    }
  };

  const handleAlternarStatus = () => {
    if (!podeAlterarStatus) return;
    const novoStatus = !formData.ativo;
    setFormData({ ...formData, ativo: novoStatus });
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CadastroCodigoRegistroField
        hasId={Boolean(grupoProdutoBoundId)}
        entityId={grupoProdutoBoundId}
        value={formData.codigo}
        action="codigo-registro-grupo-produto"
      />
      <div>
        <Label htmlFor="grupoproduto-nome-do-grupo">Nome do Grupo *</Label>
        <Input id="grupoproduto-nome-do-grupo"
          value={formData.nome_grupo}
          disabled={camposBloqueados}
          onChange={(e) => setFormData({...formData, nome_grupo: e.target.value})}
          placeholder="Ex: Ferragens, Bitolas, Materiais Elétricos"
          data-action="editar-nome-grupo-produto"
        />
      </div>

      <div>
        <Label htmlFor="grupoproduto-natureza">Natureza *</Label>
        <Select value={formData.natureza} disabled={camposBloqueados} onValueChange={(v) => setFormData({...formData, natureza: v})}>
          <SelectTrigger data-action="selecionar-natureza-grupo-produto" id="grupoproduto-natureza">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Revenda">Revenda</SelectItem>
            <SelectItem value="Produção">Produção</SelectItem>
            <SelectItem value="Consumo">Consumo</SelectItem>
            <SelectItem value="Serviço">Serviço</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="grupoproduto-ncm-padrao">NCM Padrão</Label>
          <Input id="grupoproduto-ncm-padrao"
            value={formData.ncm_padrao}
            disabled={camposBloqueados}
            onChange={(e) => setFormData({...formData, ncm_padrao: e.target.value})}
            placeholder="Ex: 7213.10.00"
            data-action="editar-ncm-padrao-grupo-produto"
          />
        </div>
        <div>
          <Label htmlFor="grupoproduto-margem-sugerida">Margem Sugerida (%)</Label>
          <Input id="grupoproduto-margem-sugerida"
            type="number" inputMode="decimal"
            step="0.01"
            value={formData.margem_sugerida ?? ''}
            disabled={camposBloqueados}
            onChange={(e) => setFormData({...formData, margem_sugerida: e.target.value === '' ? null : e.target.valueAsNumber})}
            data-action="editar-margem-grupo-produto"
          />
        </div>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <Label>Grupo Ativo</Label>
        <Switch
          checked={formData.ativo}
          onCheckedChange={(v) => { if (podeAlterarStatus) setFormData({...formData, ativo: v}); }}
          disabled={!podeAlterarStatus}
          data-permission={permissao("editar", "alterarStatus")}
          data-action="alternar-status-grupo-produto"
          data-sensitive="true"
          aria-label="Grupo Ativo" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        {dadosIniciais && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleAlternarStatus}
              disabled={!podeAlterarStatus}
              data-permission={permissao("editar", "alterarStatus")}
              data-action={formData.ativo ? "inativar-grupo-produto" : "ativar-grupo-produto"}
              data-sensitive="true"
              className={formData.ativo ? 'border-orange-300 text-orange-700' : 'border-green-300 text-green-700'}
            >
              {formData.ativo ? (
                <><PowerOff className="w-4 h-4 mr-2" />Inativar</>
              ) : (
                <><Power className="w-4 h-4 mr-2" />Ativar</>
              )}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleExcluir}
              disabled={!podeInativarRegistro}
              data-permission={permissao("inativar", "excluir")}
              data-action="excluir-grupo-produto"
              data-sensitive="true"
            >
              <Trash2 className="w-4 h-4 mr-2" />{isHttpBackendMode ? 'Inativar registro' : 'Excluir'}
            </Button>
          </>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || !contextoValido || !podeSalvar}
          data-permission={permissao(grupoProdutoBoundId ? "editar" : "criar")}
          data-action="salvar-grupo-produto"
          data-sensitive="true"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {dadosIniciais ? 'Atualizar' : 'Criar Grupo'}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col bg-white">
        <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <Package className="w-6 h-6 text-sky-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {grupoProdutoBoundId ? 'Editar Grupo de Produto' : 'Novo Grupo de Produto'}
            </h2>
            {grupoProdutoBoundId ? (
              <p className="text-xs text-slate-500">
                ID técnico: <span className="font-mono">{String(grupoProdutoBoundId)}</span>
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6">{formContent}</div>
      </div>
    );
  }

  return formContent;
}
