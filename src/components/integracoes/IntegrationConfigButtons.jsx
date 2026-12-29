import React from 'react';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';
import { useWindow } from '@/components/lib/useWindow';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import ConfiguracaoNFeForm from '@/components/cadastros/ConfiguracaoNFeForm';
import ConfiguracaoBoletosForm from '@/components/cadastros/ConfiguracaoBoletosForm';
import ConfiguracaoWhatsAppForm from '@/components/cadastros/ConfiguracaoWhatsAppForm';

// Component helper para botões de configuração
export default function IntegrationConfigButtons({ integracao, empresaId, groupId, onAudit }) {
  const { openWindow } = useWindow();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { contextoCanonico, contextoValido: escopoValido, isLoading, filterInContext, createInContext, updateInContext } = useContextoVisual();
  const { user } = useUser();
  const { isAdmin, hasPermission } = usePermissions();
  const scopeId = empresaId || groupId || null;
  const scope = empresaId ? { empresa_id: empresaId, group_id: groupId || null } : groupId ? { group_id: groupId } : {};
  const contextoValido = Boolean(user?.id && escopoValido && !isLoading && groupId
    && contextoCanonico.groupId === groupId
    && (contextoCanonico.empresaId || null) === (empresaId || null));
  const podeExecutar = isAdmin() || hasPermission('Sistema', 'Integracoes', 'executar') || hasPermission('Sistema', 'Integrações', 'executar');
  const podeCriar = isAdmin() || hasPermission('Sistema', 'Integracoes', 'criar') || hasPermission('Sistema', 'Integrações', 'criar');
  const podeEditar = isAdmin() || hasPermission('Sistema', 'Integracoes', 'editar') || hasPermission('Sistema', 'Integrações', 'editar');

  const janelaAtiva = React.useRef(null);
  const permissoesAtuais = React.useRef({ podeCriar, podeEditar });
  React.useLayoutEffect(() => {
    permissoesAtuais.current = { podeCriar, podeEditar };
  }, [podeCriar, podeEditar]);
  React.useLayoutEffect(() => {
    janelaAtiva.current = contextoValido ? Symbol() : null;
    return () => { janelaAtiva.current = null; };
  }, [contextoValido, user?.id, groupId, empresaId]);

  const handleConfigurar = () => {
    if (!contextoValido || (!podeCriar && !podeEditar)) {
      toast({ title: 'Acesso negado', description: 'Selecione um contexto válido e confirme sua permissão.', variant: 'destructive' });
      void onAudit({ acao: 'Bloqueio Configuracao', integracao: integracao.id, sucesso: false });
      return;
    }

    const entityMap = {
      'nfe': { 
        form: ConfiguracaoNFeForm,
        key: 'integracao_nfe',
        queryKey: 'configs-integracoes',
        title: '⚙️ Configurar NF-e'
      },
      'boleto': { 
        form: ConfiguracaoBoletosForm,
        key: 'integracao_boletos',
        queryKey: 'configs-integracoes',
        title: '⚙️ Configurar Boletos & PIX'
      },
      'whatsapp': { 
        form: ConfiguracaoWhatsAppForm,
        key: 'integracao_whatsapp',
        queryKey: 'configs-integracoes',
        title: '⚙️ Configurar WhatsApp Business'
      }
    };

    const cfg = entityMap[integracao.id];
    if (!cfg) return;

    const contextoAbertura = janelaAtiva.current;
    const continuaNoContexto = () => contextoAbertura && janelaAtiva.current === contextoAbertura;
    const avisarMudancaDeContexto = () => toast({
      title: 'Contexto alterado',
      description: 'Reabra a configuração no contexto ativo.',
      variant: 'destructive',
    });

    const handleSubmit = async (data) => {
      try {
        if (!continuaNoContexto()) {
          avisarMudancaDeContexto();
          return;
        }
        const chave = `integracoes_${scopeId}`;
        const existentes = await filterInContext('ConfiguracaoSistema', { chave, ...scope }, undefined, 1);
        if (!continuaNoContexto()) {
          avisarMudancaDeContexto();
          return;
        }
        const operacao = existentes?.length ? 'editar' : 'criar';
        const permitido = operacao === 'editar' ? permissoesAtuais.current.podeEditar : permissoesAtuais.current.podeCriar;
        if (!permitido) {
          toast({ title: 'Acesso negado', description: `Seu perfil não permite ${operacao} esta integração.`, variant: 'destructive' });
          await onAudit({ acao: 'Bloqueio por permissão', integracao: integracao.id, sucesso: false, operacao });
          return;
        }
        const payload = { chave, categoria: 'Integracoes', ...scope, [cfg.key]: data };
        if (existentes?.length) {
          await updateInContext('ConfiguracaoSistema', existentes[0].id, payload);
        } else {
          await createInContext('ConfiguracaoSistema', payload);
        }
        if (!continuaNoContexto()) return;
        await onAudit({ acao: 'Configuracao salva', integracao: integracao.id, sucesso: true, operacao });
        toast({ title: operacao === 'editar' ? 'Integração atualizada!' : 'Integração criada!' });
        queryClient.invalidateQueries({ queryKey: [cfg.queryKey] });
        queryClient.invalidateQueries({ queryKey: ['status-integracoes', groupId || null, empresaId || null] });
      } catch (error) {
        if (!continuaNoContexto()) return;
        console.warn('[StatusIntegracoes] Falha ao salvar configuracao:', error);
        await onAudit({ acao: 'Erro ao salvar configuracao', integracao: integracao.id, sucesso: false });
        toast({ title: 'Erro ao salvar integração.', variant: 'destructive' });
      }
    };

    openWindow(cfg.form, { 
      windowMode: true,
      onSubmit: handleSubmit,
      empresaId: empresaId || null,
      groupId: groupId || null,
      scope,
    }, {
      title: cfg.title,
      width: 1000,
      height: 700
    });
  };

  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant="outline"
        onClick={integracao.onVerificar}
        disabled={integracao.verificando || !contextoValido || !podeExecutar}
        className="flex-1"
        data-action={`IntegracoesStatus.${integracao.id}.verificar`}
        data-permission="Sistema.Integracoes.executar"
        data-context-required="group-or-company"
        data-sensitive="true"
      >
        {integracao.verificando ? 'Verificando...' : 'Verificar'}
      </Button>
      <Button
        size="sm"
        onClick={handleConfigurar}
        disabled={!contextoValido || (!podeCriar && !podeEditar)}
        className="flex-1"
        data-action={`IntegracoesStatus.${integracao.id}.configurar`}
        data-permission="Sistema.Integracoes.criar|Sistema.Integracoes.editar"
        data-context-required="group-or-company"
        data-sensitive="true"
      >
        <Settings className="w-4 h-4 mr-1" />
        Configurar
      </Button>
    </div>
  );
}
