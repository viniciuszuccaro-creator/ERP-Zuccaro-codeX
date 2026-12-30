import React from 'react';
import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';
import { useWindow } from '@/components/lib/useWindow';
import { useToast } from '@/components/ui/use-toast';
import useIntegrationConfigSave from './useIntegrationConfigSave';
import usePermissions from '@/components/lib/usePermissions';
import ConfiguracaoNFeForm from '@/components/cadastros/ConfiguracaoNFeForm';
import ConfiguracaoBoletosForm from '@/components/cadastros/ConfiguracaoBoletosForm';
import ConfiguracaoWhatsAppForm from '@/components/cadastros/ConfiguracaoWhatsAppForm';

// Component helper para botões de configuração
export default function IntegrationConfigButtons({ integracao, empresaId, groupId, onAudit }) {
  const { openWindow } = useWindow();
  const bindSave = useIntegrationConfigSave();
  const { toast } = useToast();
  const { hasPermission } = usePermissions();
  const scope = empresaId ? { empresa_id: empresaId, group_id: groupId || null } : groupId ? { group_id: groupId } : {};
  const contextoValido = !!groupId;
  const podeExecutar = hasPermission('Sistema', 'Integracoes', 'executar') || hasPermission('Sistema', 'Integrações', 'executar');
  const podeCriar = hasPermission('Sistema', 'Integracoes', 'criar') || hasPermission('Sistema', 'Integrações', 'criar');
  const podeEditar = hasPermission('Sistema', 'Integracoes', 'editar') || hasPermission('Sistema', 'Integrações', 'editar');

  const handleConfigurar = async () => {
    if (!contextoValido || (!podeCriar && !podeEditar)) {
      toast({ title: 'Acesso negado', description: 'Selecione um contexto válido e confirme sua permissão.', variant: 'destructive' });
      void onAudit({ acao: 'Bloqueio Configuracao', integracao: integracao.id, sucesso: false });
      return;
    }

    const entityMap = {
      'nfe': { 
        form: ConfiguracaoNFeForm,
        key: 'integracao_nfe',
        title: '⚙️ Configurar NF-e'
      },
      'boleto': { 
        form: ConfiguracaoBoletosForm,
        key: 'integracao_boletos',
        title: '⚙️ Configurar Boletos & PIX'
      },
      'whatsapp': { 
        form: ConfiguracaoWhatsAppForm,
        key: 'integracao_whatsapp',
        title: '⚙️ Configurar WhatsApp Business'
      }
    };

    const cfg = entityMap[integracao.id];
    if (!cfg) return;

    const configWindow = bindSave({
      key: cfg.key, expectedGroupId: groupId, expectedEmpresaId: empresaId,
      onAudit: event => onAudit({ ...event, integracao: integracao.id }),
    });

    const configProps = cfg.key === 'integracao_nfe'
      ? { onSubmit: configWindow.submit }
      : await configWindow.load();
    if (!configProps) return;
    openWindow(cfg.form, {
      windowMode: true,
      ...configProps,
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
