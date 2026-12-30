import React from "react";
import { useQuery } from "@tanstack/react-query";
import DashboardSeguranca from "@/components/sistema/DashboardSeguranca";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { usuarioNoEscopo } from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";

export default function SegurancaDashboard() {
  const { filterInContext, createInContext, contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, empresasDoGrupo = [] } = useContextoVisual();
  const { user, hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const canView = hasPermission("Sistema", "Segurança", "visualizar");
  const { groupId: grupoAtivoId, empresaId: empresaAtivaId, scopeType: contexto } = contextoCanonico;
  const scopeKey = JSON.stringify([user?.id, grupoAtivoId, empresaAtivaId, contexto]);
  const contextoValido = contextoVisualValido && !carregandoContexto && !carregandoPermissoes && Boolean(user?.id);

  const { data, isPending, isError } = useQuery({
    queryKey: ["seguranca-dashboard-real", scopeKey],
    enabled: canView && contextoValido,
    queryFn: async () => {
      const [usuariosRaw, perfis, auditoriaAcessos] = await Promise.all([
        filterInContext("User", {}, "-updated_date", 500),
        filterInContext("PerfilAcesso", {}, "-updated_date", 500),
        filterInContext("AuditLog", {}, "-data_hora", 100),
      ]);
      const empresasGrupoIds = empresasDoGrupo.map((empresa) => empresa.id);
      const usuarios = usuariosRaw.filter((usuario) => usuarioNoEscopo({ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }));
      const usuariosComPerfil = usuarios.filter((usuario) => usuario.perfil_acesso_id).length;
      return {
        usuarios,
        perfis,
        auditoriaAcessos,
        estatisticas: {
          cobertura: usuarios.length ? Math.round((usuariosComPerfil / usuarios.length) * 100) : 0,
          totalUsuarios: usuarios.length,
          conflitosTotal: auditoriaAcessos.filter((item) => String(item?.acao || item?.descricao || "").toLowerCase().includes("conflito")).length,
        },
      };
    },
  });

  React.useEffect(() => {
    const acao = canView ? "visualizar_dashboard_seguranca" : "bloqueio_dashboard_seguranca";
    if (!contextoValido) return;
    void createInContext("AuditLog", {
      acao,
      entidade: "DashboardSeguranca",
      descricao: canView
        ? "Visualizacao do dashboard de seguranca contextual"
        : "Bloqueio de acesso ao dashboard de seguranca por RBAC",
      severidade: canView ? "info" : "warning",
      sucesso: canView,
      group_id: grupoAtivoId,
      grupo_id: grupoAtivoId,
      empresa_id: empresaAtivaId,
      dados_novos: {
        contexto: contexto || "indefinido",
        escopo: scopeKey,
        permissao: "Sistema.Seguranca.visualizar",
      },
    }).catch(() => {});
  }, [canView, contexto, contextoValido, createInContext, empresaAtivaId, grupoAtivoId, scopeKey]);

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto de segurança…</p>;

  if (!canView) {
    return <div className="w-full h-full p-4 text-sm text-slate-500">Acesso restrito.</div>;
  }

  if (!contextoValido) {
    return (
      <div className="w-full h-full p-4 text-sm text-slate-500" data-context-required="true">
        Selecione Grupo ou Empresa para visualizar o dashboard de seguranca.
      </div>
    );
  }

  if (isError) return <p role="alert">Não foi possível carregar os indicadores de segurança.</p>;
  if (isPending) return <p role="status">Carregando indicadores de segurança…</p>;

  return (
    <div className="w-full h-full" data-permission="Sistema.Seguranca.visualizar">
      <DashboardSeguranca
        estatisticas={data?.estatisticas || { cobertura: 0, totalUsuarios: 0, conflitosTotal: 0 }}
        perfis={data?.perfis || []}
        usuarios={data?.usuarios || []}
        auditoriaAcessos={data?.auditoriaAcessos || []}
      />
    </div>
  );
}
