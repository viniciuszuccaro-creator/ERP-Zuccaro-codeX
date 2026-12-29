import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import ModuleLayout from "@/components/layout/ModuleLayout";
import ModuleContent from "@/components/layout/ModuleContent";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import ProtectedSection from "@/components/security/ProtectedSection";
import AdminHeader from "@/components/administracao-sistema/AdminHeader";
import AdminTabs from "@/components/administracao-sistema/AdminTabs";

// Mapa completo de alias de URL → aba interna
const TAB_MAP = {
  // Parâmetros Gerais
  gerais: 'gerais', parametros: 'gerais', 'parametros-gerais': 'gerais', geral: 'gerais',
  config: 'gerais', configuracoes: 'gerais', configurações: 'gerais', fiscal: 'gerais', notificacoes: 'gerais',
  // Integrações
  integracoes: 'integracoes', connectors: 'integracoes', apps: 'integracoes',
  'apps-externos': 'integracoes', integracao: 'integracoes', integração: 'integracoes',
  nfe: 'integracoes', boletos: 'integracoes', whatsapp: 'integracoes', maps: 'integracoes',
  marketplaces: 'integracoes', transportadoras: 'integracoes',
  // Acessos
  acessos: 'acessos', usuarios: 'acessos', 'controle-acesso': 'acessos', acesso: 'acessos',
  perfis: 'acessos', rbac: 'acessos', permissoes: 'acessos',
  // Segurança
  seguranca: 'seguranca', governanca: 'seguranca', segurança: 'seguranca',
  politicas: 'seguranca', jwt: 'seguranca', mfa: 'seguranca', sessoes: 'seguranca', senhas: 'seguranca',
  // IA
  ia: 'ia', tecnologia: 'ia', 'tecnologia-ia-parametros': 'ia',
  apis: 'ia', webhooks: 'ia', 'chatbot-intents': 'ia', otimizacao: 'ia', modelos: 'ia',
  // Auditoria
  auditoria: 'auditoria', logs: 'auditoria', trilha: 'auditoria', global: 'auditoria',
  // Ferramentas
  ferramenta: 'ferramentas', ferramentas: 'ferramentas', tool: 'ferramentas', tools: 'ferramentas',
  seed: 'ferramentas', utilitarios: 'ferramentas', utilitários: 'ferramentas',
};

export default function AdministracaoSistema() {
  const { isAdmin, hasPermission, isLoading } = usePermissions();
  const { user } = useUser();
  const { empresaAtual, grupoAtual, createInContext } = useContextoVisual();

  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const rawTab = (params.get("tab") || "gerais").toLowerCase().trim();
  const isRequestedTabValid = Object.hasOwn(TAB_MAP, rawTab);
  const initialTab = isRequestedTabValid ? TAB_MAP[rawTab] : 'gerais';
  const isAdminUser = isAdmin();
  const canViewSystem = isAdminUser || (!isLoading && hasPermission('Sistema', null, 'visualizar'));
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;

  const auditAdminPage = async (acao, detalhes = {}, sucesso = true) => {
    try {
      await createInContext('AuditLog', {
        acao,
        entidade: 'AdministracaoSistema',
        entidade_id: `admin-sistema-${initialTab}`,
        tipo: sucesso ? 'acesso' : 'seguranca',
        usuario_id: user?.id || user?.email || 'sistema',
        usuario_nome: user?.full_name || user?.name || user?.email || 'Sistema',
        detalhes: {
          tela: 'AdministracaoSistema',
          aba_inicial: initialTab,
          aba_solicitada: rawTab,
          groupId,
          empresaId,
          ...detalhes
        },
        sucesso,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.warn('[AdministracaoSistema] Falha ao registrar auditoria contextual:', error);
    }
  };

  useEffect(() => {
    if (isLoading) return;
    auditAdminPage(
      canViewSystem ? 'admin_sistema_aberto' : 'admin_sistema_bloqueado',
      {
        motivo: isAdminUser
          ? 'acesso_admin_autorizado'
          : (canViewSystem ? 'acesso_rbac_autorizado' : 'usuario_sem_permissao_sistema'),
        permissao: 'Sistema.visualizar'
      },
      canViewSystem
    );
  }, [isLoading, isAdminUser, canViewSystem, initialTab, rawTab, groupId, empresaId, user?.id, user?.email]);

  if (isLoading) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-600" role="status" aria-live="polite" aria-busy="true">
        Carregando permissões...
      </div>
    );
  }

  const content = (
    <ModuleLayout title="Administração do Sistema" subtitle="" actions={null}>
      <AdminHeader />
      <ModuleContent>
        <div className="p-4 md:p-6 w-full h-full">
          <AdminTabs
            initialTab={initialTab}
            requestedTab={rawTab}
            isRequestedTabValid={isRequestedTabValid}
            isAdmin={isAdmin}
            empresaAtual={empresaAtual}
            grupoAtual={grupoAtual}
          />
        </div>
      </ModuleContent>
    </ModuleLayout>
  );

  if (isAdminUser) return content;

  return (
    <ProtectedSection module="Sistema" section={null} action="visualizar">
      {content}
    </ProtectedSection>
  );
}
