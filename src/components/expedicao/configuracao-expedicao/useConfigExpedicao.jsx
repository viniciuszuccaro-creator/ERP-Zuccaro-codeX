import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useToast } from '@/components/ui/use-toast';

const TRANSPORTADORA_DEFAULT = {
  provider: 'Nenhum',
  api_url: '',
  api_token: '',
  calcular_frete_auto: false,
  enviar_rastreamento_auto: false,
};

const WHATSAPP_DEFAULT = {
  provider: 'Nenhum',
  api_url: '',
  api_token: '',
  enviar_auto: false,
  modelo_saida: 'Seu pedido {{numero_pedido}} saiu para entrega. Previsão: {{data_prevista}}.',
  modelo_entregue: 'Seu pedido {{numero_pedido}} foi entregue. Obrigado!',
  modelo_frustrada: 'Tentativa de entrega do pedido {{numero_pedido}} não concluída. Motivo: {{motivo}}',
};

const EMAIL_DEFAULT = {
  enviar_auto: false,
  assunto_saida: 'Seu pedido saiu para entrega',
  assunto_entregue: 'Pedido entregue',
  corpo_saida: '',
  corpo_entregue: '',
};

export function sanitizarConfigExpedicaoAuditoria(dados) {
  if (!dados || typeof dados !== 'object') return null;
  return {
    chave: dados.chave,
    categoria: dados.categoria,
    empresa_id: dados.empresa_id,
    group_id: dados.group_id,
    integracao_transportadoras: {
      ...(dados.integracao_transportadoras || {}),
      api_token: dados.integracao_transportadoras?.api_token ? '[REDACTED]' : '',
    },
    integracao_whatsapp: {
      ...(dados.integracao_whatsapp || {}),
      api_token: dados.integracao_whatsapp?.api_token ? '[REDACTED]' : '',
    },
    configuracoes_email: dados.configuracoes_email || {},
  };
}

/**
 * Gerencia estado, queries e mutations das configurações de expedição.
 * RBAC fail-closed, escopo Grupo/Empresa e auditoria sem segredos.
 */
export function useConfigExpedicao({ empresaId: empresaIdProp } = {}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { filterInContext, createInContext, updateInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { canEdit, hasPermission, isLoading: loadingPerms, user } = usePermissions();

  const ctxEmpresaId = empresaIdProp || empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const contextoValido = Boolean(ctxEmpresaId || groupId);

  const podeEditar =
    !loadingPerms &&
    Boolean(
      canEdit('Expedição') ||
        canEdit('Expedicao') ||
        hasPermission('Expedição', 'configuracoes', 'configurar')
    );

  const { data: config = null } = useQuery({
    queryKey: ['config-expedicao', groupId, ctxEmpresaId],
    queryFn: async () => {
      const configs = await filterInContext(
        'ConfiguracaoSistema',
        { chave: `expedicao_${ctxEmpresaId}`, categoria: 'Integracoes' },
        '-updated_date',
        1
      );
      return Array.isArray(configs) ? configs[0] || null : null;
    },
    enabled: Boolean(ctxEmpresaId && podeEditar),
  });

  const [configTransportadora, setConfigTransportadora] = useState(TRANSPORTADORA_DEFAULT);
  const [configWhatsApp, setConfigWhatsApp] = useState(WHATSAPP_DEFAULT);
  const [configEmail, setConfigEmail] = useState(EMAIL_DEFAULT);

  useEffect(() => {
    if (!config) return;
    if (config.integracao_transportadoras) {
      setConfigTransportadora({ ...TRANSPORTADORA_DEFAULT, ...config.integracao_transportadoras });
    }
    if (config.integracao_whatsapp) {
      setConfigWhatsApp({ ...WHATSAPP_DEFAULT, ...config.integracao_whatsapp });
    }
    if (config.configuracoes_email) {
      setConfigEmail({ ...EMAIL_DEFAULT, ...config.configuracoes_email });
    }
  }, [config]);

  const salvarMutation = useMutation({
    mutationFn: async () => {
      if (!podeEditar) {
        throw new Error('Sem permissão para alterar configurações de expedição.');
      }
      if (!contextoValido || !ctxEmpresaId) {
        throw new Error('Selecione uma empresa antes de salvar.');
      }
      const dadosConfig = {
        chave: `expedicao_${ctxEmpresaId}`,
        categoria: 'Integracoes',
        empresa_id: ctxEmpresaId,
        group_id: groupId,
        integracao_transportadoras: configTransportadora,
        integracao_whatsapp: configWhatsApp,
        configuracoes_email: configEmail,
      };
      const result = config?.id
        ? await updateInContext('ConfiguracaoSistema', config.id, dadosConfig)
        : await createInContext('ConfiguracaoSistema', dadosConfig);

      try {
        await createInContext('AuditLog', {
          acao: config?.id ? 'Edição' : 'Criação',
          modulo: 'Expedição',
          entidade: 'ConfiguracaoSistema',
          registro_id: result?.id || config?.id || null,
          descricao: 'Configurações de expedição salvas',
          dados_novos: sanitizarConfigExpedicaoAuditoria(dadosConfig),
          data_hora: new Date().toISOString(),
          usuario_email: user?.email || '',
        });
      } catch (auditErr) {
        console.error('[useConfigExpedicao] falha ao auditar:', auditErr);
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['config-expedicao', groupId, ctxEmpresaId] });
      toast({ title: 'Configurações salvas!' });
    },
    onError: (err) => {
      toast({
        title: 'Erro ao salvar configurações',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      });
    },
  });

  return {
    configTransportadora,
    setConfigTransportadora,
    configWhatsApp,
    setConfigWhatsApp,
    configEmail,
    setConfigEmail,
    salvarMutation,
    podeEditar,
  };
}
