import React from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import ContextoConfigBanner from "@/components/administracao-sistema/common/ContextoConfigBanner";
import HerancaConfigNotice from "@/components/administracao-sistema/common/HerancaConfigNotice";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import ProtectedSection from "@/components/security/ProtectedSection";
import ConfiguracaoBackup from "@/components/sistema/ConfiguracaoBackup";
import HistoricoBackups from "@/components/sistema/HistoricoBackups";
import ConfiguracaoNotificacoes from "@/components/sistema/ConfiguracaoNotificacoes";
import ConfiguracaoMonitoramento from "@/components/sistema/ConfiguracaoMonitoramento";
import MonitorAcessoRealtimeSection from "@/components/administracao-sistema/seguranca-governanca/MonitorAcessoRealtimeSection";
import PainelGovernancaSection from "@/components/administracao-sistema/seguranca-governanca/PainelGovernancaSection";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";

const SECOES_MONITORAMENTO = {
  monitoramento: [['Seguranca', 'Monitoramento'], ['Segurança', 'Monitoramento'], 'Monitoramento'],
  backup: [['Seguranca', 'Backup'], ['Segurança', 'Backup'], 'Backup'],
  notificacoes: ['Notificacoes', 'Notificações', 'Configuracoes', 'Configurações'],
  acesso: [['Seguranca', 'Monitoramento', 'AcessoRealtime'], ['Segurança', 'Monitoramento', 'AcessoRealtime'], 'AcessoRealtime'],
  governanca: [['Seguranca', 'Governanca'], ['Segurança', 'Governança'], 'Governanca'],
};

export default function MonitoramentoManutencaoIndex({ initialTab = "monitoramento" }) {
  const { empresaAtual, grupoAtual, estaNoGrupo, createInContext } = useContextoVisual();
  const { user } = useUser();
  const { isAdmin, hasPermission } = usePermissions();
  const [tab, setTab] = React.useState(initialTab);
  const grupoAtivoId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaAtivaId = estaNoGrupo ? null : empresaAtual?.id;
  const contextoValido = Boolean(grupoAtivoId && (estaNoGrupo || empresaAtivaId));
  const canViewTab = (next) => Object.hasOwn(SECOES_MONITORAMENTO, next)
    && (isAdmin() || SECOES_MONITORAMENTO[next].some(section => hasPermission('Sistema', section, 'visualizar')));
  const abaAtiva = canViewTab(tab) ? tab : Object.keys(SECOES_MONITORAMENTO).find(canViewTab);

  const registrarAuditoriaMonitoramento = (acao, next, sucesso = true, detalhe = null) => {
    try {
      void createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || "Usuário local",
        usuario_id: user?.id || null,
        empresa_id: empresaAtivaId || null,
        group_id: grupoAtivoId || null,
        grupo_id: grupoAtivoId || null,
        acao,
        modulo: "Monitoramento",
        entidade: "AdministracaoSistema",
        tipo_auditoria: sucesso ? "acesso" : "seguranca",
        descricao: detalhe || `Aba de monitoramento visualizada: ${next}`,
        sucesso,
        dados_novos: {
          aba: next,
          contexto_valido: contextoValido,
          permissao_visualizacao: canViewTab(next)
        },
        data_hora: new Date().toISOString(),
      }).catch((error) => console.warn("Falha ao auditar aba de monitoramento:", error));
    } catch (error) {
      console.warn("Falha ao auditar aba de monitoramento:", error);
    }
  };

  const handleTabChange = (next) => {
    if (!contextoValido || !canViewTab(next)) {
      registrarAuditoriaMonitoramento(
        "Monitoramento.aba_bloqueada",
        next,
        false,
        !contextoValido
          ? `Aba de monitoramento bloqueada sem contexto grupo/empresa: ${next}`
          : `Aba de monitoramento bloqueada sem permissão: ${next}`
      );
      return;
    }
    setTab(next);
    registrarAuditoriaMonitoramento("Visualizacao", next, true);
  };

  if (!contextoValido) return <p role="status">Selecione um grupo ou uma empresa vinculada ao grupo.</p>;
  if (!abaAtiva) return <p role="status">Acesso restrito ao monitoramento e à manutenção.</p>;

  return (
    <div className="w-full h-full flex flex-col" data-permission="Sistema.Monitoramento.visualizar" data-context-required="true">
      <Tabs key={JSON.stringify([user?.id, grupoAtivoId, empresaAtivaId, estaNoGrupo])} value={abaAtiva} onValueChange={handleTabChange} className="w-full h-full" data-context-required="true" data-permission="Sistema.Monitoramento.visualizar">
        <TabsList className="flex h-auto flex-wrap gap-2" aria-label="Abas de monitoramento e manutenção">
          <TabsTrigger className="min-h-11 sm:min-h-0" value="monitoramento" disabled={!contextoValido || !canViewTab("monitoramento")} data-action="Monitoramento.tab.monitoramento" data-permission="Sistema.Monitoramento.visualizar" data-context-required="true">Monitoramento</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="backup" disabled={!contextoValido || !canViewTab("backup")} data-action="Monitoramento.tab.backup" data-permission="Sistema.Backup.visualizar" data-context-required="true">Backup</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="notificacoes" disabled={!contextoValido || !canViewTab("notificacoes")} data-action="Monitoramento.tab.notificacoes" data-permission="Sistema.Notificacoes.visualizar" data-context-required="true">Notificações</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="acesso" disabled={!contextoValido || !canViewTab("acesso")} data-action="Monitoramento.tab.acesso" data-permission="Sistema.Seguranca.Monitoramento.AcessoRealtime.visualizar" data-context-required="true">Acesso em Tempo Real</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="governanca" disabled={!contextoValido || !canViewTab("governanca")} data-action="Monitoramento.tab.governanca" data-permission="Sistema.Seguranca.Governanca.visualizar" data-context-required="true">Governança</TabsTrigger>
        </TabsList>

        <TabsContent value="monitoramento" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <ContextoConfigBanner />
              <HerancaConfigNotice />
              <ProtectedSection module="Sistema" section={["Segurança","Monitoramento"]} action="visualizar">
                <ConfiguracaoMonitoramento empresaId={empresaAtual?.id} grupoId={grupoAtual?.id} />
              </ProtectedSection>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="backup" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <ContextoConfigBanner />
              <HerancaConfigNotice />
              <ProtectedSection module="Sistema" section={["Segurança","Backup"]} action="visualizar">
                <div className="w-full space-y-4">
                  <ConfiguracaoBackup empresaId={empresaAtual?.id} grupoId={grupoAtual?.id} />
                  <HistoricoBackups empresaId={empresaAtual?.id} grupoId={grupoAtual?.id || grupoAtivoId} />
                </div>
              </ProtectedSection>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notificacoes" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <ContextoConfigBanner />
              <HerancaConfigNotice />
              <ProtectedSection module="Sistema" section={["Configurações","Notificações"]} action="visualizar">
                <ConfiguracaoNotificacoes empresaId={empresaAtual?.id} grupoId={grupoAtual?.id || grupoAtivoId} />
              </ProtectedSection>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="acesso" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <ContextoConfigBanner />
              <HerancaConfigNotice />
              <ProtectedSection module="Sistema" section={["Segurança","Monitoramento","AcessoRealtime"]} action="visualizar">
                <MonitorAcessoRealtimeSection />
              </ProtectedSection>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="governanca" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <ContextoConfigBanner />
              <HerancaConfigNotice />
              <ProtectedSection module="Sistema" section={["Segurança","Governança"]} action="visualizar">
                <PainelGovernancaSection />
              </ProtectedSection>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
