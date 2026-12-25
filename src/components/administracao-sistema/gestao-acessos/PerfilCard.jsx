import React from "react";
import { Shield, Edit, Trash2, CheckCircle, XCircle } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function PerfilCard({
  perfil = {},
  usuariosCount = 0,
  onEdit,
  onDelete,
  canEdit,
  canDelete,
}) {
  const { canEdit: rbacEdit, canDelete: rbacDelete, isLoading: permLoading } = usePermissions();

  const allowEdit =
    typeof canEdit === "boolean"
      ? canEdit
      : !permLoading && rbacEdit("Administracao", "Acessos");
  const allowDelete =
    typeof canDelete === "boolean"
      ? canDelete
      : !permLoading && rbacDelete("Administracao", "Acessos");

  const permissionsCount = Object.values(perfil.permissoes || {}).reduce(
    (s, m) => s + Object.values(m || {}).reduce((ss, sec) => ss + (sec?.length || 0), 0),
    0
  );

  return (
    <div className="rounded-lg border border-slate-200 bg-white hover:shadow-md transition-all overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-200 p-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm text-slate-800">{perfil.nome_perfil}</p>
              <div className="flex gap-1 flex-wrap mt-1">
                <span className="rounded border border-slate-300 px-2 py-0.5 text-xs text-slate-700">
                  {perfil.nivel_perfil}
                </span>
                {permissionsCount > 0 && (
                  <span className="rounded bg-blue-100 text-blue-700 px-2 py-0.5 text-xs font-medium">
                    {permissionsCount} permissões
                  </span>
                )}
              </div>
            </div>
          </div>
          {perfil.ativo !== false ? (
            <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />
          )}
        </div>
      </div>

      <div className="p-3">
        {perfil.descricao && (
          <p className="text-xs text-slate-600 mb-2">{perfil.descricao}</p>
        )}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="rounded bg-purple-100 text-purple-700 px-2 py-0.5 text-xs font-medium">
            {usuariosCount} usuários
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              className="inline-flex items-center h-7 px-2 rounded border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              disabled={!allowEdit}
              onClick={onEdit}
            >
              <Edit className="w-3 h-3 mr-1" />
              Editar
            </button>
            <button
              type="button"
              className="inline-flex items-center h-7 px-2 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-50"
              disabled={!allowDelete || usuariosCount > 0}
              onClick={onDelete}
              title={usuariosCount > 0 ? "Não pode deletar perfil em uso" : ""}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
