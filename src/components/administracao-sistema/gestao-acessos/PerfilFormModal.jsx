import React, { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, CheckCircle, RefreshCw, CheckSquare, Info } from "lucide-react";
import { ACOES, ESTRUTURA_SISTEMA, NIVEIS_PERFIL } from "./permissionsConfig";
import {
  togglePermissaoState,
  toggleSecaoPermissoesState,
  toggleModuloPermissoesState,
  toggleGlobalPermissoesState,
} from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";
import PermissoesAccordion from "./PermissoesAccordion";
import { toast } from "sonner";

export default function PerfilFormModal({
  perfilAberto,
  formPerfil,
  setFormPerfil,
  onClose,
  onSubmit,
  isSaving = false,
  canManage = true,
}) {
  const fieldPrefix = useId();
  const [modulosExpandidos, setModulosExpandidos] = useState([]);

  const contarPermissoesTotal = () =>
    Object.values(formPerfil.permissoes || {}).reduce(
      (t, m) => t + Object.values(m || {}).reduce((s, sec) => s + (sec?.length || 0), 0),
      0
    );

  const togglePermissao = (modulo, secao, acao) => {
    if (!canManage) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil((prev) => ({
      ...prev,
      permissoes: togglePermissaoState({ permissoes: prev.permissoes, modulo, secao, acao }),
    }));
  };

  const toggleSecao = (modulo, secao) => {
    if (!canManage) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil((prev) => ({
      ...prev,
      permissoes: toggleSecaoPermissoesState({ permissoes: prev.permissoes, modulo, secao, acoes: ACOES }),
    }));
  };

  const toggleModulo = (modulo) => {
    if (!canManage) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil((prev) => ({
      ...prev,
      permissoes: toggleModuloPermissoesState({ permissoes: prev.permissoes, modulo, estruturaSistema: ESTRUTURA_SISTEMA, acoes: ACOES }),
    }));
  };

  const selecionarTudoGlobal = () => {
    if (!canManage) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil((prev) => ({
      ...prev,
      permissoes: toggleGlobalPermissoesState({ permissoes: prev.permissoes, estruturaSistema: ESTRUTURA_SISTEMA, acoes: ACOES }),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSaving) return;
    if (!canManage) {
      toast.error("Sem permissão para salvar este perfil.");
      return;
    }
    if (!formPerfil.nome_perfil) {
      toast.error("Nome é obrigatório");
      return;
    }
    onSubmit(formPerfil);
  };

  if (!perfilAberto) return null;

  return (
    <div className="fixed inset-2 sm:inset-4 z-[9999999] bg-white shadow-2xl flex flex-col rounded-xl border overflow-hidden">
      <div className="bg-blue-50 border-b p-4 flex items-center justify-between sticky top-0">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold">
            {perfilAberto.novo ? "Novo Perfil" : `Editar: ${perfilAberto.nome_perfil}`}
          </h3>
          {contarPermissoesTotal() > 0 && (
            <Badge className="bg-blue-600 text-white">
              {contarPermissoesTotal()} perm.
            </Badge>
          )}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}
          data-action="RBAC.Perfil.fechar"
        >
          ✕
        </Button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs" htmlFor={`${fieldPrefix}-nome`}>Nome *</Label>
              <Input id={`${fieldPrefix}-nome`}
                value={formPerfil.nome_perfil}
                onChange={(e) =>
                  setFormPerfil({ ...formPerfil, nome_perfil: e.target.value })
                }
                placeholder="Ex: Vendedor"
                className="mt-1"
                required
                disabled={!canManage}
              />
            </div>
            <div>
              <Label className="text-xs" htmlFor={`${fieldPrefix}-nivel`}>Nível</Label>
              <Select
                value={formPerfil.nivel_perfil}
                onValueChange={(v) =>
                  setFormPerfil({ ...formPerfil, nivel_perfil: v })
                }
              >
                <SelectTrigger id={`${fieldPrefix}-nivel`} className="mt-1" disabled={!canManage}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NIVEIS_PERFIL.map((n) => (
                    <SelectItem key={n.id} value={n.nome}>
                      {n.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs" htmlFor={`${fieldPrefix}-ativo`}>Status</Label>
              <div className="flex items-center gap-2 mt-2">
                <Switch
                  id={`${fieldPrefix}-ativo`}
                  aria-label="Perfil ativo"
                  checked={formPerfil.ativo}
                  disabled={!canManage}
                  onCheckedChange={(v) =>
                    setFormPerfil({ ...formPerfil, ativo: v })
                  }
                />
                <span className="text-sm">
                  {formPerfil.ativo ? "Ativo" : "Inativo"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <Label className="text-xs" htmlFor={`${fieldPrefix}-descricao`}>Descrição</Label>
            <Textarea id={`${fieldPrefix}-descricao`}
              value={formPerfil.descricao}
              onChange={(e) =>
                setFormPerfil({ ...formPerfil, descricao: e.target.value })
              }
              placeholder="Responsabilidades do perfil"
              className="mt-1"
              rows={2}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="font-bold">Permissões Granulares</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canManage}
                onClick={selecionarTudoGlobal}
                data-action="RBAC.Permissoes.tudoNada"
              >
                <CheckSquare className="w-3 h-3 mr-1" />
                Tudo/Nada
              </Button>
            </div>
            <Alert className="mb-3 border-blue-200 bg-blue-50 py-2">
              <Info className="w-3 h-3 text-blue-600" />
              <AlertDescription className="text-xs text-blue-800">
                {contarPermissoesTotal()} permissões selecionadas em{" "}
                {Object.keys(formPerfil.permissoes || {}).filter(
                  (m) =>
                    Object.values(formPerfil.permissoes[m] || {}).some(
                      (s) => s?.length > 0
                    )
                ).length}{" "}
                módulos
              </AlertDescription>
            </Alert>

            <PermissoesAccordion
              formPermissoes={formPerfil.permissoes || {}}
              onTogglePermissao={togglePermissao}
              onToggleSecao={toggleSecao}
              onToggleModulo={toggleModulo}
              modulosExpandidos={modulosExpandidos}
              onModulosExpandidosChange={setModulosExpandidos}
              disabled={!canManage}
            />
          </div>

          <div className="flex justify-between items-center pt-3 border-t">
            <Badge className="bg-slate-100 text-slate-700 text-xs">
              {contarPermissoesTotal()} perm. •{" "}
              {Object.keys(formPerfil.permissoes || {}).length} módulos
            </Badge>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                data-action="RBAC.Perfil.cancelar"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSaving || !formPerfil.nome_perfil || !canManage}
                className="bg-blue-600 hover:bg-blue-700"
                data-action="RBAC.Perfil.salvar"
                data-sensitive="true"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Salvar
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
