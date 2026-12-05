import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, Award, Trash2, Power, PowerOff } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";

/**
 * V21.1.2 - WINDOW MODE READY
 * Reopen canônico (#353): useCadastroReopenOnIdentity — anti-wipe em troca de
 * registro/updated_date/Grupo-Empresa; código/ID vinculados ao boundId.
 */
export default function MarcaForm({ marca, item, data, initialData, defaultValues, onSubmit, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || marca;
  const { hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const podeCriar = hasPermission?.("Cadastros.Marca.criar") || hasPermission?.("Cadastros.Produto.criar");
  const podeEditar = hasPermission?.("Cadastros.Marca.editar") || hasPermission?.("Cadastros.Produto.editar");
  const podeExcluir = hasPermission?.("Cadastros.Marca.excluir") || hasPermission?.("Cadastros.Produto.excluir");
  const emptyFormData = {
    nome_marca: '',
    descricao: '',
    cnpj: '',
    pais_origem: 'Brasil',
    site: '',
    categoria: 'Aço',
    ativo: true
  };
  const [formData, setFormData] = useState(dadosIniciais || emptyFormData);

  const { boundId: marcaBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm: emptyFormData,
    mapToForm: (record) => record || emptyFormData,
  });
  const podeSalvar = marcaBoundId ? podeEditar : podeCriar;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!formData.nome_marca) {
      alert('Preencha o nome da marca');
      return;
    }
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    if (!podeSalvar) {
      alert('Sem permissão para salvar marca.');
      return;
    }
    onSubmit({
      ...formData,
      ...(marcaBoundId ? { id: marcaBoundId } : {}),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id,
      nome: formData.nome_marca
    });
  };

  const handleExcluir = () => {
    if (!podeExcluir) {
      alert('Sem permissão para excluir marca.');
      return;
    }
    if (!window.confirm(`Tem certeza que deseja excluir a marca "${formData.nome_marca}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    if (onSubmit) {
      onSubmit({ ...formData, ...(marcaBoundId ? { id: marcaBoundId } : {}), _action: 'delete' });
    }
  };

  const handleAlternarStatus = () => {
    const novoStatus = !formData.ativo;
    setFormData({ ...formData, ativo: novoStatus });
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CadastroCodigoRegistroField
        hasId={Boolean(marcaBoundId)}
        entityId={marcaBoundId}
        value={formData.codigo}
        action="codigo-registro-marca"
      />
      <div>
        <Label htmlFor="marca-nome-da-marca">Nome da Marca *</Label>
        <Input id="marca-nome-da-marca"
          value={formData.nome_marca}
          onChange={(e) => setFormData({...formData, nome_marca: e.target.value})}
          placeholder="Ex: Gerdau, ArcelorMittal"
          data-action="editar-nome-marca"
        />
      </div>

      <div>
        <Label htmlFor="marca-descricao">Descrição</Label>
        <Textarea id="marca-descricao"
          value={formData.descricao}
          onChange={(e) => setFormData({...formData, descricao: e.target.value})}
          rows={2}
          data-action="editar-descricao-marca"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="marca-cnpj">CNPJ</Label>
          <Input id="marca-cnpj"
            value={formData.cnpj}
            onChange={(e) => setFormData({...formData, cnpj: e.target.value})}
            data-action="editar-cnpj-marca"
          />
        </div>
        <div>
          <Label htmlFor="marca-pais-de-origem">País de Origem</Label>
          <Input id="marca-pais-de-origem"
            value={formData.pais_origem}
            onChange={(e) => setFormData({...formData, pais_origem: e.target.value})}
            data-action="editar-pais-origem-marca"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="marca-site">Site</Label>
          <Input
            id="marca-site"
            type="url"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            value={formData.site}
            onChange={(e) => setFormData({...formData, site: e.target.value})}
            placeholder="https://…"
            data-action="editar-site-marca"
          />
        </div>
        <div>
          <Label htmlFor="marca-categoria">Categoria</Label>
          <Select value={formData.categoria} onValueChange={(v) => setFormData({...formData, categoria: v})}>
            <SelectTrigger data-action="selecionar-categoria-marca" id="marca-categoria">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Aço">Aço</SelectItem>
              <SelectItem value="Ferramentas">Ferramentas</SelectItem>
              <SelectItem value="EPIs">EPIs</SelectItem>
              <SelectItem value="Elétricos">Elétricos</SelectItem>
              <SelectItem value="Hidráulica">Hidráulica</SelectItem>
              <SelectItem value="Outro">Outro</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <Label>Marca Ativa</Label>
        <Switch
          checked={formData.ativo}
          onCheckedChange={(v) => setFormData({...formData, ativo: v})}
          disabled={!podeSalvar}
          data-permission="Cadastros.Marca.alterarStatus"
          data-action="alternar-status-marca"
          data-sensitive="true"
          aria-label="Marca Ativa" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        {marcaBoundId && (
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleAlternarStatus}
              disabled={!podeSalvar}
              data-permission="Cadastros.Marca.alterarStatus"
              data-action={formData.ativo ? "inativar-marca" : "ativar-marca"}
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
              disabled={!podeExcluir}
              data-permission="Cadastros.Marca.excluir"
              data-action="excluir-marca"
              data-sensitive="true"
            >
              <Trash2 className="w-4 h-4 mr-2" />Excluir
            </Button>
          </>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || !contextoValido || !podeSalvar}
          data-permission={marcaBoundId ? "Cadastros.Marca.editar" : "Cadastros.Marca.criar"}
          data-action="salvar-marca"
          data-sensitive="true"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {marcaBoundId ? 'Atualizar' : 'Criar Marca'}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col bg-white">
        <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <Award className="w-6 h-6 text-sky-600" />
          <h2 className="text-lg font-bold text-slate-900">{marcaBoundId ? 'Editar Marca' : 'Nova Marca'}</h2>
        </div>
        <div className="flex-1 overflow-auto p-6">{formContent}</div>
      </div>
    );
  }

  return formContent;
}
