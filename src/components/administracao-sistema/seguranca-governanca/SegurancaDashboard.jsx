import React from "react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import DashboardSeguranca from "@/components/sistema/DashboardSeguranca";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { Button } from "@/components/ui/button";
import { readScopedAuditLogs } from "@/components/auditoria/auditReadScope";
import { perfilNoEscopo, usuarioNoEscopo } from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";
import usePermissions from "@/components/lib/usePermissions";

export default function SegurancaDashboard() {
  const { createInContext, contexto, empresasDoGrupo = [], empresaAtual, grupoAtual } = useContextoVisual();
  const { isAdmin, hasPermission, user } = usePermissions();
  const canView =
    isAdmin() ||
    hasPermission("Sistema", "Seguranca", "visualizar") ||
    hasPermission("Sistema", "Segurança", "visualizar");
  const grupoAtivoId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id;
  const empresaAtivaId = contexto === "grupo" ? null : empresaAtual?.id;
  const contextoValido = Boolean(grupoAtivoId && (contexto === "grupo" || empresaAtivaId));
  const podeConsultar = canView && contextoValido && !isHttpBackendMode;

  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["seguranca-dashboard-real", user?.id, grupoAtivoId, empresaAtivaId, contexto],
    enabled: podeConsultar,
    queryFn: async () => {
      const scope = { contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds: empresasDoGrupo.map(empresa => empresa.id) };
      const grupo = { group_id: grupoAtivoId };
      const auditScope = empresaAtivaId ? { ...grupo, empresa_id: empresaAtivaId } : grupo;
      const [usuariosRaw, perfisRaw, auditoriaAcessos] = await Promise.all([
        base44.entities.User.filter(grupo, "-updated_date", 500),
        base44.entities.PerfilAcesso.filter(grupo, "-updated_date", 500),
        readScopedAuditLogs((...args) => base44.entities.AuditLog.filter(...args), auditScope, "-data_hora", 100),
      ]);
      if (!Array.isArray(usuariosRaw) || !Array.isArray(perfisRaw) || usuariosRaw.length >= 500 || perfisRaw.length >= 500) {
        throw new Error("Consulta incompleta do painel de segurança.");
      }
      const usuarios = usuariosRaw.filter(usuario => usuarioNoEscopo({ usuario, ...scope }));
      const perfis = perfisRaw.filter(perfil => perfilNoEscopo({ perfil, ...scope }));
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
    if (isHttpBackendMode || !contextoValido) return;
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
      empresa_id: empresaAtivaId || null,
      dados_novos: {
        contexto: contexto || "indefinido",
        escopo: empresaAtivaId || grupoAtivoId,
        permissao: "Sistema.Seguranca.visualizar",
      },
    }).catch(() => console.warn("[SegurancaDashboard] Falha ao registrar visualização."));
  }, [canView, contexto, contextoValido, createInContext, empresaAtivaId, grupoAtivoId]);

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

  if (isHttpBackendMode) return <p role="status">A API ainda não disponibiliza os indicadores deste painel de segurança.</p>;
  if (isError) return (
    <div className="space-y-2">
      <p role="alert">Não foi possível confirmar os indicadores de segurança.</p>
      <Button type="button" variant="outline" disabled={isFetching} onClick={() => void refetch()}>
        Tentar novamente
      </Button>
    </div>
  );
  if (!data) return <p role="status">Carregando indicadores de segurança…</p>;

  return (
    <div className="w-full h-full" data-permission="Sistema.Seguranca.visualizar">
      <DashboardSeguranca
        estatisticas={data.estatisticas}
        perfis={data.perfis}
        usuarios={data.usuarios}
        auditoriaAcessos={data.auditoriaAcessos}
      />
    </div>
  );
}
