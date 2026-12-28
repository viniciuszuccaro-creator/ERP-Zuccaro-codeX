import React, { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, Landmark } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";

/**
 * V21.1.2 - WINDOW MODE READY
 */
export default function BancoForm({ banco, item, data, initialData, defaultValues, onSubmit, onSave, onClose, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || banco;
  const { canCreate, canEdit } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const podeCriar = canCreate("Cadastros", "Banco") || canCreate("Financeiro", "Banco") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "Banco") || canEdit("Financeiro", "Banco") || canEdit("Cadastros", null);
  const emptyFormData = {
    nome_banco: '',
    codigo_banco: '',
    agencia: '',
    agencia_digito: '',
    conta: '',
    conta_digito: '',
    tipo_conta: 'Corrente',
    titular: '',
    cpf_cnpj_titular: '',
    saldo_inicial: 0,
    saldo_atual: 0,
    limite_especial: 0,
    principal: false,
    chave_pix: '',
    tipo_chave_pix: 'CNPJ',
    ativo: true
  };
  const [formData, setFormData] = useState(dadosIniciais || emptyFormData);

  const { boundId: bancoBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm: emptyFormData,
    mapToForm: (record) => record || emptyFormData,
  });
  const podeSalvar = bancoBoundId ? podeEditar : podeCriar;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (bancoBoundId && !podeEditar) {
      alert("Sem permissão para editar bancos.");
      return;
    }
    if (!bancoBoundId && !podeCriar) {
      alert("Sem permissão para criar bancos.");
      return;
    }
    if (!formData.nome_banco || !formData.agencia || !formData.conta) {
      alert('Preencha os campos obrigatórios');
      return;
    }
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    // Injeta 'nome' para compatibilidade com o Visualizador Universal
    const payload = {
      ...formData,
      ...(bancoBoundId ? { id: bancoBoundId } : {}),
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id,
      nome: formData.nome_banco
    };
    if (onSubmit) {
      onSubmit(payload);
    } else {
      if (onSave) onSave();
      if (onClose) onClose();
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CadastroCodigoRegistroField
        hasId={Boolean(bancoBoundId)}
        entityId={bancoBoundId}
        value={formData.codigo ?? dadosIniciais?.codigo}
        action="codigo-registro-banco"
      />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="banco-nome-do-banco">Nome do Banco *</Label>
          <Input id="banco-nome-do-banco"
            value={formData.nome_banco}
            onChange={(e) => setFormData({...formData, nome_banco: e.target.value})}
            placeholder="Ex: Banco do Brasil"
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-nome-banco"
            data-sensitive
          />
        </div>

        <div>
          <Label htmlFor="banco-codigo-do-banco">Código do Banco</Label>
          <Input id="banco-codigo-do-banco"
            value={formData.codigo_banco}
            onChange={(e) => setFormData({...formData, codigo_banco: e.target.value})}
            placeholder="001, 033, 237"
            maxLength={3}
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-codigo-banco"
            data-sensitive
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="banco-agencia">Agência *</Label>
          <Input id="banco-agencia"
            value={formData.agencia}
            onChange={(e) => setFormData({...formData, agencia: e.target.value})}
            placeholder="1234"
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-agencia-banco"
            data-sensitive
          />
        </div>

        <div>
          <Label htmlFor="banco-digito-agencia">Dígito Agência</Label>
          <Input id="banco-digito-agencia"
            value={formData.agencia_digito}
            onChange={(e) => setFormData({...formData, agencia_digito: e.target.value})}
            placeholder="5"
            maxLength={1}
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-digito-agencia-banco"
            data-sensitive
          />
        </div>

        <div>
          <Label htmlFor="banco-tipo-de-conta">Tipo de Conta</Label>
          <Select value={formData.tipo_conta} onValueChange={(v) => setFormData({...formData, tipo_conta: v})}>
            <SelectTrigger disabled={!podeSalvar} data-permission="Financeiro.Banco.editar" data-action="selecionar-tipo-conta-banco" data-sensitive id="banco-tipo-de-conta">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Corrente">Corrente</SelectItem>
              <SelectItem value="Poupança">Poupança</SelectItem>
              <SelectItem value="Investimento">Investimento</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="banco-conta">Conta *</Label>
          <Input id="banco-conta"
            value={formData.conta}
            onChange={(e) => setFormData({...formData, conta: e.target.value})}
            placeholder="12345-6"
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-conta-banco"
            data-sensitive
          />
        </div>

        <div>
          <Label htmlFor="banco-digito-conta">Dígito Conta</Label>
          <Input id="banco-digito-conta"
            value={formData.conta_digito}
            onChange={(e) => setFormData({...formData, conta_digito: e.target.value})}
            placeholder="7"
            maxLength={2}
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-digito-conta-banco"
            data-sensitive
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="banco-chave-pix">Chave PIX</Label>
          <Input id="banco-chave-pix"
            value={formData.chave_pix}
            onChange={(e) => setFormData({...formData, chave_pix: e.target.value})}
            placeholder="00.000.000/0001-00"
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-chave-pix-banco"
            data-sensitive
          />
        </div>

        <div>
          <Label htmlFor="banco-tipo-chave-pix">Tipo Chave PIX</Label>
          <Select value={formData.tipo_chave_pix} onValueChange={(v) => setFormData({...formData, tipo_chave_pix: v})}>
            <SelectTrigger disabled={!podeSalvar} data-permission="Financeiro.Banco.editar" data-action="selecionar-tipo-chave-pix-banco" data-sensitive id="banco-tipo-chave-pix">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="CPF">CPF</SelectItem>
              <SelectItem value="CNPJ">CNPJ</SelectItem>
              <SelectItem value="Email">Email</SelectItem>
              <SelectItem value="Telefone">Telefone</SelectItem>
              <SelectItem value="Aleatória">Chave Aleatória</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="banco-saldo-inicial">Saldo Inicial</Label>
          <Input id="banco-saldo-inicial"
            type="number" inputMode="decimal"
            step="0.01"
            value={formData.saldo_inicial}
            onChange={(e) => setFormData({...formData, saldo_inicial: parseFloat(e.target.value) || 0})}
            placeholder="0.00"
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-saldo-inicial-banco"
            data-sensitive
          />
        </div>

        <div>
          <Label htmlFor="banco-limite-especial">Limite Especial</Label>
          <Input id="banco-limite-especial"
            type="number" inputMode="decimal"
            step="0.01"
            value={formData.limite_especial}
            onChange={(e) => setFormData({...formData, limite_especial: parseFloat(e.target.value) || 0})}
            placeholder="0.00"
            disabled={!podeSalvar}
            data-permission="Financeiro.Banco.editar"
            data-action="editar-limite-especial-banco"
            data-sensitive
          />
        </div>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <div>
          <Label>Conta Principal</Label>
          <p className="text-xs text-slate-500">Conta padrão para operações</p>
        </div>
        <Switch
          checked={formData.principal}
          onCheckedChange={(v) => setFormData({...formData, principal: v})}
          disabled={!podeSalvar}
          data-permission="Financeiro.Banco.editar"
          data-action="alternar-conta-principal-banco"
          data-sensitive
          aria-label="Conta Principal" />
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <Label>Conta Ativa</Label>
        <Switch
          checked={formData.ativo}
          onCheckedChange={(v) => setFormData({...formData, ativo: v})}
          disabled={!podeSalvar}
          data-permission="Financeiro.Banco.alterarStatus"
          data-action="alternar-status-banco"
          data-sensitive
          aria-label="Conta Ativa" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button
          type="submit"
          disabled={isSubmitting || !contextoValido || !podeSalvar}
          data-permission="Cadastros.Banco.salvar"
          data-action="salvar-banco"
          data-sensitive
        >
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {dadosIniciais ? 'Atualizar Banco' : 'Criar Banco'}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col">
        <div className="flex items-center gap-3 p-4 border-b bg-gradient-to-r from-sky-50 to-sky-100">
          <Landmark className="w-6 h-6 text-sky-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {bancoBoundId ? 'Editar Banco' : 'Novo Banco'}
            </h2>
            {bancoBoundId ? (
              <p className="text-xs text-slate-500">
                ID técnico: <span className="font-mono">{String(bancoBoundId)}</span>
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6 bg-white">{formContent}</div>
      </div>
    );
  }

  return formContent;
}
