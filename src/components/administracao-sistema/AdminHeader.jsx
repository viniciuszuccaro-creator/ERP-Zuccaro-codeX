import React from "react";
import { Settings, Building2, Users, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";

export function resolveAdminPerfilLabel({ user, perfilAcesso, isLoading = false }) {
  if (isLoading) return "Carregando perfil…";
  const confirmed = perfilAcesso?.nome_perfil
    || perfilAcesso?.nome
    || user?.perfil_acesso_nome
    || user?.perfil_nome
    || (user?.role === 'admin' ? 'Administrador' : null);
  return confirmed ? String(confirmed) : "Perfil indisponível";
}

export default function AdminHeader() {
  const { empresaAtual, grupoAtual, estaNoGrupo } = useContextoVisual();
  const { user } = useUser();
  const { perfilAcesso, isLoading: loadingPerfil } = usePermissions();

  const grupoLabel = grupoAtual?.nome_do_grupo || "Grupo não selecionado";
  const empresaLabel = empresaAtual?.nome_fantasia || empresaAtual?.razao_social || "Empresa não selecionada";
  const contextoIncompleto = estaNoGrupo ? !grupoAtual?.id : !empresaAtual?.id;
  const contextoEfetivo = contextoIncompleto
    ? "Contexto incompleto"
    : estaNoGrupo ? "Grupo (Visão Consolidada)" : "Empresa (Operação Direta)";
  const contextoColor = estaNoGrupo
    ? "bg-purple-50 text-purple-800 border-purple-200"
    : "bg-sky-50 text-sky-800 border-sky-200";
  const perfilLabel = resolveAdminPerfilLabel({ user, perfilAcesso, isLoading: loadingPerfil });
  const isAdminConfirmed = perfilLabel === 'Administrador';

  return (
    <header className="px-4 md:px-6 py-4 border-b border-sky-200/80 bg-white/90 backdrop-blur-sm sticky top-0 z-10" data-block="admin-header-contexto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-sky-600 to-blue-700 rounded-xl flex items-center justify-center shadow">
            <Settings className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-900 leading-tight">
              Administração do Sistema
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Parâmetros por empresa • contexto efetivo: <strong className="text-sky-900">{contextoEfetivo}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="bg-white text-slate-700 border-sky-200 flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium" data-testid="admin-grupo-badge">
            <Users className="w-3 h-3 text-sky-700" />
            Grupo: {grupoLabel}
          </Badge>

          <Badge variant="outline" className={`${contextoColor} flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium`} data-testid="admin-empresa-badge">
            <Building2 className="w-3 h-3" />
            {estaNoGrupo ? (contextoIncompleto ? "Consolidado indisponível" : "Consolidado") : `Empresa: ${empresaLabel}`}
          </Badge>

          <Badge
            variant="outline"
            className={`${isAdminConfirmed ? 'bg-purple-50 text-purple-800 border-purple-200' : 'bg-sky-50 text-sky-800 border-sky-200'} flex items-center gap-1.5 px-2.5 py-1 text-xs`}
            data-testid="admin-perfil-badge"
          >
            <Shield className="w-3 h-3" />
            {perfilLabel}
          </Badge>
        </div>
      </div>

      {(contextoIncompleto || estaNoGrupo) && (
        <div
          className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          role="status"
          data-testid="admin-contexto-bloqueado"
        >
          {contextoIncompleto && estaNoGrupo
            ? "Selecione um grupo para abrir a visão consolidada."
            : "Selecione uma empresa para carregar e editar os parâmetros dela."}
        </div>
      )}
    </header>
  );
}
