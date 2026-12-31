import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AuditTrailPanel from "@/components/auditoria/AuditTrailPanel";
import LogsAuditoria from "@/components/auditoria/LogsAuditoria";
import GlobalAuditLog from "@/components/sistema/GlobalAuditLog";
import usePermissions from "@/components/lib/usePermissions";

export function getLegacyAuditTab(value) {
  const tab = value?.trim().toLowerCase();
  return tab === "logs" || tab === "global" ? tab : null;
}

export default function AuditoriaLogsIndex() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = getLegacyAuditTab(searchParams.get("tab")) || getLegacyAuditTab(searchParams.get("auditoria")) || "painel";

  const handleTabChange = (next) => {
    const params = new URLSearchParams(window.location.search);
    params.set("tab", "auditoria");
    params.set("auditoria", next);
    setSearchParams(params, { replace: true });
  };

  const [entidade, setEntidade] = useState('todas');
  const { hasPermission, isLoading } = usePermissions();
  const canViewAudit =
    hasPermission('Sistema', 'Auditoria', 'visualizar') ||
    hasPermission('Sistema', 'Logs', 'visualizar');

  if (isLoading) return <p role="status">Carregando permissões de auditoria…</p>;

  if (!canViewAudit) {
    return <div className="p-4 text-sm text-slate-500">Acesso restrito.</div>;
  }

  return (
    <div className="w-full h-full flex flex-col" data-permission="Sistema.Auditoria.visualizar">
      <Tabs value={tab} onValueChange={handleTabChange} className="w-full h-full">
        <TabsList className="flex h-auto flex-wrap gap-2" aria-label="Abas de auditoria e logs">
          <TabsTrigger className="min-h-11 sm:min-h-0" value="painel" data-action="AuditoriaLogs.tab.painel" data-permission="Sistema.Auditoria.visualizar">Painel</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="logs" data-action="AuditoriaLogs.tab.logs" data-permission="Sistema.Auditoria.visualizar">Logs</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="global" data-action="AuditoriaLogs.tab.global" data-permission="Sistema.Auditoria.visualizar">Global</TabsTrigger>
        </TabsList>

        <TabsContent value="painel" className="mt-4 h-full">
          <Card className="w-full h-full">
            <CardContent className="p-4 space-y-3 h-full">
              <div className="flex items-center gap-2">
                <Select value={entidade} onValueChange={setEntidade}>
                  <SelectTrigger className="w-56" data-action="AuditoriaLogs.filtroEntidade" data-permission="Sistema.Auditoria.visualizar" aria-label="Entidade">
                    <SelectValue placeholder="Entidade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as entidades</SelectItem>
                    <SelectItem value="Pedido">Pedido</SelectItem>
                    <SelectItem value="ContaPagar">Conta Pagar</SelectItem>
                    <SelectItem value="ContaReceber">Conta Receber</SelectItem>
                    <SelectItem value="Produto">Produto</SelectItem>
                    <SelectItem value="MovimentacaoEstoque">Movimentação Estoque</SelectItem>
                    <SelectItem value="PerfilAcesso">Perfil de Acesso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full h-[60vh]">
                <AuditTrailPanel limit={100} entidade={entidade === 'todas' ? null : entidade} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <LogsAuditoria />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="global" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <GlobalAuditLog />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
