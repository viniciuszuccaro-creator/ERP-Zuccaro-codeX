import React, { useState } from "react";
import { Shield, CheckCircle, RefreshCw, CheckSquare, Info } from "lucide-react";
import { ACOES, ESTRUTURA_SISTEMA, NIVEIS_PERFIL } from "./permissionsConfig";
import PermissoesAccordion from "./PermissoesAccordion";
import usePermissions from "@/components/lib/usePermissions";
import { toast } from "sonner";

export default function PerfilFormModal({
  perfilAberto,
  formPerfil = {},
  setFormPerfil,
  onClose,
  onSubmit,
  isSaving = false,
  canManage,
}) {
  const [modulosExpandidos, setModulosExpandidos] = useState([]);
  const { hasPermission, canEdit, isLoading: permLoading } = usePermissions();

  const canManageForm =
    typeof canManage === "boolean"
      ? canManage
      : !permLoading &&
        (hasPermission?.("Administracao.Acessos.editar") ||
          canEdit?.("Administracao", "Acessos"));

  const contarPermissoesTotal = () =>
    Object.values(formPerfil.permissoes || {}).reduce(
      (t, m) =>
        t + Object.values(m || {}).reduce((s, sec) => s + (sec?.length || 0), 0),
      0
    );

  const togglePermissao = (modulo, secao, acao) => {
    if (!canManageForm) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil?.((prev) => {
      const novasPerms = { ...(prev.permissoes || {}) };
      if (!novasPerms[modulo]) novasPerms[modulo] = {};
      if (!novasPerms[modulo][secao]) novasPerms[modulo][secao] = [];
      const existe = novasPerms[modulo][secao].includes(acao);
      novasPerms[modulo] = {
        ...novasPerms[modulo],
        [secao]: existe
          ? novasPerms[modulo][secao].filter((a) => a !== acao)
          : [...novasPerms[modulo][secao], acao],
      };
      return { ...prev, permissoes: novasPerms };
    });
  };

  const toggleSecao = (modulo, secao) => {
    if (!canManageForm) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil?.((prev) => {
      const novasPerms = { ...(prev.permissoes || {}) };
      const modPerms = { ...(novasPerms[modulo] || {}) };
      const todasAcoes = ACOES.map((a) => a.id);
      const temTodas = todasAcoes.every((a) => modPerms[secao]?.includes(a));
      modPerms[secao] = temTodas ? [] : [...todasAcoes];
      novasPerms[modulo] = modPerms;
      return { ...prev, permissoes: novasPerms };
    });
  };

  const toggleModulo = (modulo) => {
    if (!canManageForm) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil?.((prev) => {
      const novasPerms = { ...(prev.permissoes || {}) };
      const todasAcoes = ACOES.map((a) => a.id);
      const secoes = Object.keys(ESTRUTURA_SISTEMA[modulo]?.secoes || {});
      const tudoMarcado = secoes.every((s) =>
        todasAcoes.every((a) => novasPerms[modulo]?.[s]?.includes(a))
      );
      novasPerms[modulo] = {};
      secoes.forEach((s) => {
        novasPerms[modulo][s] = tudoMarcado ? [] : [...todasAcoes];
      });
      return { ...prev, permissoes: novasPerms };
    });
  };

  const selecionarTudoGlobal = () => {
    if (!canManageForm) {
      toast.error("Sem permissão para alterar permissões deste perfil.");
      return;
    }
    setFormPerfil?.((prev) => {
      const todasAcoes = ACOES.map((a) => a.id);
      const algumVazio = Object.keys(ESTRUTURA_SISTEMA).some((m) =>
        Object.keys(ESTRUTURA_SISTEMA[m].secoes).some(
          (s) =>
            !prev.permissoes?.[m]?.[s] ||
            prev.permissoes[m][s].length < todasAcoes.length
        )
      );
      const novasPerms = {};
      Object.keys(ESTRUTURA_SISTEMA).forEach((m) => {
        novasPerms[m] = {};
        Object.keys(ESTRUTURA_SISTEMA[m].secoes).forEach((s) => {
          novasPerms[m][s] = algumVazio ? [...todasAcoes] : [];
        });
      });
      return { ...prev, permissoes: novasPerms };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canManageForm) {
      toast.error("Sem permissão para salvar perfil.");
      return;
    }
    if (!String(formPerfil.nome_perfil || "").trim()) {
      toast.error("Nome é obrigatório");
      return;
    }
    onSubmit?.(formPerfil);
  };

  if (!perfilAberto) return null;

  return (
    <div className="fixed inset-2 sm:inset-4 z-[9999999] bg-white shadow-2xl flex flex-col rounded-xl border border-slate-200 overflow-hidden">
      <div className="bg-blue-50 border-b border-slate-200 p-4 flex items-center justify-between sticky top-0">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-800">
            {perfilAberto.novo ? "Novo Perfil" : `Editar: ${perfilAberto.nome_perfil}`}
          </h3>
          {contarPermissoesTotal() > 0 && (
            <span className="rounded bg-blue-600 text-white text-xs font-medium px-2 py-0.5">
              {contarPermissoesTotal()} perm.
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          data-action="RBAC.Perfil.fechar"
          className="px-2 py-1 rounded hover:bg-slate-200 text-slate-600 text-sm"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="rbac-nome" className="block text-xs font-medium text-slate-700">
                Nome *
              </label>
              <input
                id="rbac-nome"
                type="text"
                value={formPerfil.nome_perfil || ""}
                onChange={(e) =>
                  setFormPerfil?.((prev) => ({ ...prev, nome_perfil: e.target.value }))
                }
                placeholder="Ex: Vendedor"
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
                required
                disabled={!canManageForm}
              />
            </div>

            <div>
              <label htmlFor="rbac-nivel" className="block text-xs font-medium text-slate-700">
                Nível
              </label>
              <select
                id="rbac-nivel"
                value={formPerfil.nivel_perfil || "Operacional"}
                disabled={!canManageForm}
                onChange={(e) =>
                  setFormPerfil?.((prev) => ({ ...prev, nivel_perfil: e.target.value }))
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
              >
                {NIVEIS_PERFIL.map((n) => (
                  <option key={n.id} value={n.nome}>
                    {n.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">Status</span>
              <div className="flex items-center gap-2 mt-2">
                <input
                  id="rbac-ativo"
                  type="checkbox"
                  checked={formPerfil.ativo !== false}
                  disabled={!canManageForm}
                  onChange={(e) =>
                    setFormPerfil?.((prev) => ({ ...prev, ativo: e.target.checked }))
                  }
                />
                <label htmlFor="rbac-ativo" className="text-sm text-slate-700">
                  {formPerfil.ativo !== false ? "Ativo" : "Inativo"}
                </label>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="rbac-desc" className="block text-xs font-medium text-slate-700">
              Descrição
            </label>
            <textarea
              id="rbac-desc"
              value={formPerfil.descricao || ""}
              disabled={!canManageForm}
              onChange={(e) =>
                setFormPerfil?.((prev) => ({ ...prev, descricao: e.target.value }))
              }
              placeholder="Responsabilidades do perfil"
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              rows={2}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-slate-800">Permissões Granulares</span>
              <button
                type="button"
                disabled={!canManageForm}
                onClick={selecionarTudoGlobal}
                data-action="RBAC.Permissoes.tudoNada"
                className="inline-flex items-center px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <CheckSquare className="w-3 h-3 mr-1" />
                Tudo/Nada
              </button>
            </div>

            <div className="mb-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 flex items-center gap-2 text-xs text-blue-800">
              <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {contarPermissoesTotal()} permissões selecionadas em{" "}
                {
                  Object.keys(formPerfil.permissoes || {}).filter((m) =>
                    Object.values(formPerfil.permissoes[m] || {}).some((s) => s?.length > 0)
                  ).length
                }{" "}
                módulos
              </span>
            </div>

            <PermissoesAccordion
              formPermissoes={formPerfil.permissoes || {}}
              onTogglePermissao={togglePermissao}
              onToggleSecao={toggleSecao}
              onToggleModulo={toggleModulo}
              modulosExpandidos={modulosExpandidos}
              onModulosExpandidosChange={setModulosExpandidos}
              disabled={!canManageForm}
            />
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-slate-200">
            <span className="rounded bg-slate-100 text-slate-700 px-2 py-1 text-xs">
              {contarPermissoesTotal()} perm. •{" "}
              {Object.keys(formPerfil.permissoes || {}).length} módulos
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                data-action="RBAC.Perfil.cancelar"
                className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving || !formPerfil.nome_perfil || !canManageForm}
                className="inline-flex items-center px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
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
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
