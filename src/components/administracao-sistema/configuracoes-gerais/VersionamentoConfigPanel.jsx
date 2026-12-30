import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";

export default function VersionamentoConfigPanel() {
  const { contexto, empresaAtual, grupoAtual, filterInContext, updateInContext, createInContext } = useContextoVisual();
  const { user } = useUser();
  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const queryClient = useQueryClient();
  const scopeId = empresaAtual?.id || grupoAtual?.id || 'sem-contexto';
  const contextoValido = scopeId !== 'sem-contexto';
  const podeConsultar = !carregandoPermissoes && Boolean(user?.id) && hasPermission("Sistema", "Configurações", "visualizar");
  const podeRestaurarConfig = podeConsultar && hasPermission("Sistema", "Configurações", "editar");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit-config', scopeId, contexto, user?.id],
    queryFn: async () => {
      const recent = await filterInContext('AuditLog', { entidade: 'ConfiguracaoSistema' }, '-data_hora', 100);
      return recent.filter((log) => log.entidade === 'ConfiguracaoSistema' || log.entity_name === 'ConfiguracaoSistema');
    },
    enabled: podeConsultar && contextoValido,
    staleTime: 30000
  });

  const restoreMutation = useMutation({
    mutationFn: async (log) => {
      const registroId = log?.registro_id;
      if (!contextoValido) {
        throw new Error('Selecione um grupo ou empresa antes de restaurar configuracoes.');
      }
      if (!podeRestaurarConfig) {
        throw new Error('Sem permissão para restaurar configuracoes.');
      }
      if (!registroId) {
        throw new Error('Historico sem registro vinculado para restaurar.');
      }
      const registroHistorico = logs.find((item) => item.id === log.id && item.registro_id === registroId);
      if (!registroHistorico) {
        throw new Error('Histórico fora do contexto ativo.');
      }
      const snapshot = registroHistorico.dados_anteriores || registroHistorico.dados_antigos;
      if (!snapshot) {
        throw new Error('Historico sem snapshot restauravel.');
      }
      const payload = { ...snapshot };
      delete payload.id; delete payload.created_date; delete payload.updated_date; delete payload.created_by;
      delete payload.group_id; delete payload.grupo_id; delete payload.empresa_id;
      const result = await updateInContext('ConfiguracaoSistema', registroId, payload);
      await createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'Usuário local',
        usuario_id: user?.id || null,
        empresa_id: empresaAtual?.id || null,
        group_id: grupoAtual?.id || null,
        acao: 'Restauracao Configuracao',
        modulo: 'Configuracoes',
        entidade: 'ConfiguracaoSistema',
        registro_id: registroId,
        descricao: `Restauracao de configuracao pelo historico: ${payload.chave || registroId}`,
        dados_antigos: registroHistorico,
        dados_novos: result || payload,
        data_hora: new Date().toISOString()
      });
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit-config'] });
      queryClient.invalidateQueries({ queryKey: ['cfg-sistema-grupo'] });
      queryClient.invalidateQueries({ queryKey: ['cfg-sistema-empresa'] });
      toast.success('Configuração restaurada e auditada.');
    },
    onError: (error) => {
      toast.error(error?.message || 'Nao foi possivel restaurar a configuracao.');
    }
  });

  if (carregandoPermissoes) return <p role="status">Verificando permissões…</p>;
  if (!podeConsultar) return <p role="status">Seu perfil não pode consultar estas configurações.</p>;

  return (
    <div className="space-y-3">
      <div className="text-sm text-slate-600">
        Histórico recente de alterações (AuditLog) • Restaure para um snapshot anterior de forma auditada.
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="max-h-[520px] overflow-auto divide-y">
            {(logs || []).map((l) => (
              <div key={l.id} className="p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{l.descricao || 'Alteração em ConfiguracaoSistema'}</div>
                  <div className="text-xs text-slate-500 truncate">{new Date(l.data_hora || l.created_date).toLocaleString('pt-BR')} • Usuário: {l.usuario}</div>
                </div>
                <Badge variant="outline" className="text-xs">{l.acao}</Badge>
                <Button size="sm" variant="outline" onClick={() => restoreMutation.mutate(l)} disabled={restoreMutation.isPending || !contextoValido || !podeRestaurarConfig} data-action="ConfigVersionamento.restaurar" data-permission="Sistema.Configuracoes.editar" data-sensitive="true" data-context-required="group-or-company">
                  Restaurar
                </Button>
              </div>
            ))}
            {(!logs || logs.length === 0) && (
              <div className="p-3 text-sm text-slate-500">Sem histórico de alterações recentes.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
