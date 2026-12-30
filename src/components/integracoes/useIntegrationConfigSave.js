import { useLayoutEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/components/lib/UserContext';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { subscribeErpHttpContext } from '@/api/erpHttpSession';
import { loadIntegrationConfig, saveIntegrationConfig } from './integrationConfigSave';

export default function useIntegrationConfigSave() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useUser();
  const permissions = usePermissions();
  const {
    contextoCanonico, contextoValido, isLoading,
    filterInContext, updateInContext, createInContext,
  } = useContextoVisual();
  const { groupId, empresaId } = contextoCanonico;
  const ready = contextoValido && !isLoading && !permissions.isLoading && Boolean(user?.id);
  const identity = JSON.stringify([user?.id, groupId, empresaId, ready]);
  const version = useRef(0);
  const current = useRef({ identity, ready, permissions });
  current.current = { identity, ready, permissions };

  useLayoutEffect(() => {
    const invalidate = () => { version.current += 1; };
    const off = subscribeErpHttpContext(invalidate);
    return () => { invalidate(); off(); };
  }, [identity]);

  return ({ key, expectedGroupId, expectedEmpresaId, onAudit, activeOnly = false }) => {
    const openedVersion = version.current;
    const getAccess = () => {
      const active = current.current;
      if (!ready || active.identity !== identity || version.current !== openedVersion
        || expectedGroupId !== groupId || expectedEmpresaId !== empresaId) return null;
      const has = action => active.permissions.hasPermission('Sistema', 'Integracoes', action)
        || active.permissions.hasPermission('Sistema', 'Integrações', action);
      return { podeVisualizar: has('visualizar'), podeCriar: has('criar'), podeEditar: has('editar') };
    };
    let saving = false;
    const submit = async (data) => {
      if (saving) return;
      saving = true;
      try {
        const result = await saveIntegrationConfig({
          groupId, empresaId, key, data, activeOnly, getAccess, filterInContext, updateInContext, createInContext,
        });
        if (result.status === 'context') {
          toast({ title: 'Reabra a integração no contexto ativo.', variant: 'destructive' });
          return;
        }
        if (result.status === 'denied') {
          await onAudit({ acao: 'Bloqueio por permissão', sucesso: false, operacao: result.operacao });
          toast({ title: 'Acesso negado', description: `Seu perfil não permite ${result.operacao} esta integração.`, variant: 'destructive' });
          return;
        }
        queryClient.invalidateQueries({ queryKey: ['configs-integracoes'] });
        queryClient.invalidateQueries({ queryKey: ['cfg-integracoes'] });
        if (activeOnly) queryClient.invalidateQueries({ queryKey: ['configuracaoSistema'] });
        queryClient.invalidateQueries({ queryKey: ['status-integracoes', groupId, empresaId] });
        if (!getAccess()) return;
        await onAudit({ acao: 'Configuração salva', sucesso: true, operacao: result.operacao });
        const title = activeOnly
          ? (data.ativo ? 'Integração ativada!' : 'Integração desativada!')
          : (result.operacao === 'editar' ? 'Integração atualizada!' : 'Integração criada!');
        toast({ title });
      } catch {
        if (getAccess()) await onAudit({ acao: 'Erro ao salvar configuração', sucesso: false });
        toast({ title: 'Erro ao salvar integração.', variant: 'destructive' });
      } finally {
        saving = false;
      }
    };
    return {
      submit,
      async load() {
        try {
          const result = await loadIntegrationConfig({ groupId, empresaId, key, getAccess, filterInContext });
          if (result.status !== 'ready' || !getAccess()?.podeVisualizar) {
            toast({ title: 'Reabra a integração no contexto ativo.', variant: 'destructive' });
            return null;
          }
          const config = result.config;
          return {
            config,
            onSubmit: config
              ? ({ id, ...payload }) => submit(payload)
              : submit,
          };
        } catch {
          toast({ title: 'Falha ao carregar as configurações da integração.', variant: 'destructive' });
          return null;
        }
      },
    };
  };
}
