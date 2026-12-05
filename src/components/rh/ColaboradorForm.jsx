import React from "react";
import useCadastroRecordState from "@/components/cadastros/useCadastroRecordState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { z } from "zod";
import FormWrapper from "@/components/common/FormWrapper";
import CadastroEntitySelect from "@/components/cadastros/CadastroEntitySelect";
import { Save, User, Trash2, Power, PowerOff } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

/**
 * V21.1.2: Colaborador Form - Adaptado para Window Mode
 * Suporte para Dialog (fallback) e Window Mode (multitarefa)
 */
function ColaboradorForm({ colaborador: colaboradorProp, item, data, onSubmit, onSave, onClose, windowMode = false }) {
  const colaborador = colaboradorProp || item || data || null;
  const onCloseNorm = onClose || onSave;
  // Sync form when editing existing record
  const [_syncKey, _setSyncKey] = React.useState(colaborador?.id || 'new');
  const { carimbarContexto, grupoAtual, empresaAtual, contexto } = useContextoVisual();
  const { hasFieldPermission, isAdmin } = usePermissions();
  const podeEditarCodigoLegado = isAdmin() || hasFieldPermission('Cadastros', 'Pessoas', 'Colaborador', 'codigo_vendedor_legado', 'editar');
  const [formData, setFormData] = useCadastroRecordState(colaborador || {
    nome_completo: '',
    codigo_vendedor_legado: '',
    cpf: '',
    email: '',
    telefone: '',
    data_nascimento: '',
    data_admissao: '',
    cargo: '',
    departamento: '',
    salario: 0,
    tipo_contrato: 'CLT',
    status: 'Ativo',
    endereco: '',
    banco: '',
    agencia: '',
    conta: '',
    pode_apontar_producao: false,
    pode_dirigir: false,
    cnh_numero: '',
    cnh_categoria: '',
    cnh_validade: '',
    aso_validade: ''
  }, JSON.stringify([colaborador?.id ?? null, colaborador?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));

  const schema = z.object({
    nome_completo: z.string().min(3, 'Nome é obrigatório'),
    cpf: z.string().min(11, 'CPF é obrigatório'),
    data_admissao: z.string().min(4, 'Data de admissão é obrigatória'),
    cargo: z.string().min(2, 'Cargo é obrigatório'),
    departamento: z.string().min(2, 'Departamento é obrigatório'),
  });

  const handleSubmit = async () => {
    const payload = { ...formData };
    if (!podeEditarCodigoLegado) delete payload.codigo_vendedor_legado;
    onSubmit(carimbarContexto(payload, 'empresa_alocada_id'));
  };

  const handleExcluir = () => {
    if (!window.confirm(`Tem certeza que deseja excluir o colaborador "${formData.nome_completo}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    if (onSubmit) {
      onSubmit({ ...carimbarContexto(formData, 'empresa_alocada_id'), _action: 'delete' });
    }
  };

  const handleAlternarStatus = () => {
    const novoStatus = formData.status === 'Ativo' ? 'Desligado' : 'Ativo';
    setFormData({ ...formData, status: novoStatus });
  };

  const content = (
    <FormWrapper schema={schema} defaultValues={formData} onSubmit={handleSubmit} externalData={formData} className={`w-full h-full space-y-6 ${windowMode ? 'p-6 overflow-auto' : ''}`}>
      <div className="space-y-4">
        <Card className="bg-white/60 backdrop-blur-md border-white/40 shadow-md rounded-sm">
          <CardContent className="p-6 space-y-4">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <User className="w-5 h-5 text-pink-600" />
              Dados Pessoais
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="colaborador-nome-completo">Nome Completo *</Label>
                <Input id="colaborador-nome-completo"
                  value={formData.nome_completo}
                  onChange={(e) => setFormData({ ...formData, nome_completo: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="colaborador-cpf">CPF *</Label>
                <Input id="colaborador-cpf"
                  value={formData.cpf}
                  onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                  placeholder="000.000.000-00"
                  required
                />
              </div>

              <div>
                <Label htmlFor="colaborador-data-de-nascimento">Data de Nascimento</Label>
                <Input id="colaborador-data-de-nascimento"
                  type="date"
                  value={formData.data_nascimento}
                  onChange={(e) => setFormData({ ...formData, data_nascimento: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="colaborador-email">Email</Label>
                <Input id="colaborador-email"
                  type="email" autoComplete="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="colaborador-telefone">Telefone</Label>
                <Input id="colaborador-telefone"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/60 backdrop-blur-md border-white/40 shadow-md rounded-sm">
          <CardContent className="p-6 space-y-4">
            <h3 className="font-bold text-lg">Vínculo Empregatício</h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="colaborador-codigo-de-vendedor-no-erp-antigo">Codigo de vendedor no ERP antigo</Label>
                <Input id="colaborador-codigo-de-vendedor-no-erp-antigo"
                  value={formData.codigo_vendedor_legado || ''}
                  onChange={(e) => setFormData({ ...formData, codigo_vendedor_legado: e.target.value.replace(/[^A-Za-z0-9._/-]/g, '').slice(0, 64) })}
                  maxLength={64}
                  placeholder="Ex: VEND-01"
                  disabled={!podeEditarCodigoLegado}
                  data-permission="Cadastros.Pessoas.Colaborador.codigo_vendedor_legado.editar"
                  data-action="editar-codigo-legado-vendedor"
                  data-sensitive
                />
              </div>

              <div>
                <Label htmlFor="colaborador-data-de-admissao">Data de Admissão *</Label>
                <Input id="colaborador-data-de-admissao"
                  type="date"
                  value={formData.data_admissao}
                  onChange={(e) => setFormData({ ...formData, data_admissao: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="colaborador-tipo-de-contrato">Tipo de Contrato</Label>
                <Select value={formData.tipo_contrato} onValueChange={(v) => setFormData({ ...formData, tipo_contrato: v })}>
                  <SelectTrigger id="colaborador-tipo-de-contrato">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CLT">CLT</SelectItem>
                    <SelectItem value="PJ">PJ</SelectItem>
                    <SelectItem value="Estágio">Estágio</SelectItem>
                    <SelectItem value="Temporário">Temporário</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Cargo * (Cadastros Gerais)</Label>
                <CadastroEntitySelect
                  entityName="Cargo"
                  valueId={formData.cargo_id}
                  fallbackLabel={formData.cargo}
                  placeholder="Selecione o cargo oficial…"
                  labelFields={["nome_cargo", "nome", "descricao"]}
                  onSelect={({ id, label }) => setFormData({ ...formData, cargo_id: id || '', cargo: label })}
                />
              </div>

              <div>
                <Label>Departamento * (Cadastros Gerais)</Label>
                <CadastroEntitySelect
                  entityName="Departamento"
                  valueId={formData.departamento_id}
                  fallbackLabel={formData.departamento}
                  placeholder="Selecione o departamento oficial…"
                  labelFields={["nome", "descricao"]}
                  onSelect={({ id, label }) => setFormData({ ...formData, departamento_id: id || '', departamento: label })}
                />
              </div>

              <div>
                <Label>Turno (Cadastros Gerais)</Label>
                <CadastroEntitySelect
                  entityName="Turno"
                  valueId={formData.turno_id}
                  fallbackLabel={formData.turno_nome}
                  placeholder="Selecione o turno oficial…"
                  labelFields={["nome_turno", "nome", "descricao"]}
                  onSelect={({ id, label }) => setFormData({ ...formData, turno_id: id || '', turno_nome: label })}
                />
              </div>

              <div>
                <Label htmlFor="colaborador-salario">Salário</Label>
                <Input id="colaborador-salario"
                  type="number" inputMode="decimal"
                  step="0.01"
                  value={formData.salario}
                  onChange={(e) => setFormData({ ...formData, salario: parseFloat(e.target.value) || 0 })}
                />
              </div>

              <div>
                <Label htmlFor="colaborador-status">Status</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                  <SelectTrigger id="colaborador-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Ativo">Ativo</SelectItem>
                    <SelectItem value="Férias">Férias</SelectItem>
                    <SelectItem value="Afastado">Afastado</SelectItem>
                    <SelectItem value="Desligado">Desligado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div>
                <Label className="text-base font-semibold">Pode Apontar Produção?</Label>
                <p className="text-xs text-slate-500">Acesso ao módulo de apontamento</p>
              </div>
              <Switch
                checked={formData.pode_apontar_producao}
                onCheckedChange={(v) => setFormData({ ...formData, pode_apontar_producao: v })}
                aria-label="Pode Apontar Produção?" />
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div>
                <Label className="text-base font-semibold">Pode Dirigir Veículos?</Label>
                <p className="text-xs text-slate-500">Habilitação para conduzir</p>
              </div>
              <Switch
                checked={formData.pode_dirigir}
                onCheckedChange={(v) => setFormData({ ...formData, pode_dirigir: v })}
                aria-label="Pode Dirigir Veículos?" />
            </div>

            {formData.pode_dirigir && (
              <div className="grid grid-cols-3 gap-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div>
                  <Label htmlFor="colaborador-numero-cnh">Número CNH</Label>
                  <Input id="colaborador-numero-cnh"
                    value={formData.cnh_numero}
                    onChange={(e) => setFormData({ ...formData, cnh_numero: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="colaborador-categoria-cnh">Categoria CNH</Label>
                  <Input id="colaborador-categoria-cnh"
                    value={formData.cnh_categoria}
                    onChange={(e) => setFormData({ ...formData, cnh_categoria: e.target.value })}
                    placeholder="B, C, D, E"
                  />
                </div>
                <div>
                  <Label htmlFor="colaborador-validade-cnh">Validade CNH</Label>
                  <Input id="colaborador-validade-cnh"
                    type="date"
                    value={formData.cnh_validade}
                    onChange={(e) => setFormData({ ...formData, cnh_validade: e.target.value })}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 pt-4 border-t sticky bottom-0 bg-white/80 backdrop-blur">
          {colaborador && (
            <>
              <Button
                type="button"
                variant="outline"
                data-permission="RH.Colaborador.alterarStatus"
                data-sensitive
                onClick={handleAlternarStatus}
                className={formData.status === 'Ativo' ? 'border-orange-300 text-orange-700' : 'border-green-300 text-green-700'}
              >
                {formData.status === 'Ativo' ? (
                  <>
                    <PowerOff className="w-4 h-4 mr-2" />
                    Desligar
                  </>
                ) : (
                  <>
                    <Power className="w-4 h-4 mr-2" />
                    Reativar
                  </>
                )}
              </Button>
              <Button
                                type="button"
                                variant="destructive"
                                data-permission="RH.Colaborador.excluir"
                                data-sensitive
                                onClick={handleExcluir}
                              >
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir
              </Button>
            </>
          )}
          <Button type="submit" data-permission="RH.Colaborador.salvar" data-sensitive className="bg-pink-600 hover:bg-pink-700">
            <Save className="w-4 h-4 mr-2" />
            {colaborador ? 'Atualizar' : 'Criar'} Colaborador
          </Button>
        </div>
      </div>
    </FormWrapper>
  );

  if (windowMode) {
    return <div className="w-full h-full bg-white">{content}</div>;
  }

  return content;
}

export default React.memo(ColaboradorForm);
