import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Workflow } from 'lucide-react';
import { toast } from 'sonner';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';

const automacoesPadrao = [
  {
    nome: 'Boas-vindas Fora Horário',
    trigger: 'mensagem_fora_horario',
    acao: 'enviar_mensagem_automatica',
    ativo: true,
    parametros: { horario_comercial: false }
  },
  {
    nome: 'Alerta Insatisfação',
    trigger: 'sentimento_negativo',
    acao: 'notificar_supervisor',
    ativo: true,
    parametros: { sentimento: ['Negativo', 'Frustrado'] }
  },
  {
    nome: 'Timeout Inatividade',
    trigger: 'inatividade_30min',
    acao: 'fechar_conversa',
    ativo: true,
    parametros: { minutos_inativo: 30 }
  },
  {
    nome: 'Follow-up Automático',
    trigger: 'conversa_resolvida',
    acao: 'enviar_pesquisa_satisfacao',
    ativo: true,
    parametros: { status: 'Resolvida' }
  }
];

/**
 * V21.6 - AUTOMAÇÕES E FLUXOS
 * Configurar ações automáticas baseadas em triggers
 * ✅ Suporte multi-empresa
 * ✅ Layout responsivo w-full h-full
 */
export default function AutomacaoFluxos({ canalConfig }) {
  const { contextoCanonico, contextoValido, updateInContext } = useContextoVisual();
  const { user } = useUser();
  const { hasPermission } = usePermissions();
  const queryClient = useQueryClient();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const contextKey = JSON.stringify([user?.id ?? null, groupId, empresaId, scopeType]);
  const canViewAutomacao = hasPermission('Sistema', 'Integracoes', 'visualizar') ||
    hasPermission('CRM', 'Atendimento', 'visualizar');
  const canEditAutomacao = hasPermission('Sistema', 'Integracoes', 'editar') ||
    hasPermission('CRM', 'Atendimento', 'editar');
  const [rascunho, setRascunho] = useState(null);
  const salvas = canalConfig?.acoes_automaticas;
  const regrasValidas = salvas == null || (Array.isArray(salvas)
    && salvas.every(acao => acao && typeof acao === 'object' && !Array.isArray(acao)));
  const automacoes = rascunho ?? (regrasValidas ? salvas ?? automacoesPadrao.map(({ nome, ...acao }) => acao) : []);
  const podeSalvar = Boolean(canalConfig?.id && user?.id && contextoValido
    && canViewAutomacao && canEditAutomacao && regrasValidas);

  const salvarMutation = useMutation({
    mutationFn: async () => {
      if (!podeSalvar) throw new Error('Configuração de automação indisponível para edição.');
      await updateInContext('ConfiguracaoCanal', canalConfig.id, {
        acoes_automaticas: automacoes,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['config-canais', contextKey] });
      setRascunho(null);
      toast.success('Automações salvas!');
    },
    onError: () => toast.error('Não foi possível salvar as automações do canal.'),
  });

  return (
    <Card className="w-full h-full" data-permission="Sistema.Integracoes.editar" data-context-required="group-or-company">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Workflow className="w-5 h-5 text-purple-600" />
          Automações e Fluxos
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!regrasValidas && <p role="status" className="text-sm text-slate-600">As regras salvas precisam ser revisadas antes de editar.</p>}
        {regrasValidas && automacoes.length === 0 && <p role="status" className="text-sm text-slate-600">Nenhuma automação configurada.</p>}
        {automacoes.map((auto, idx) => {
          const nome = auto.nome || automacoesPadrao.find(acao => acao.trigger === auto.trigger)?.nome || auto.trigger || 'Automação';
          return (
            <div key={idx} className="p-4 border-2 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex-1">
                  <p className="font-semibold text-sm">{nome}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className="text-xs">
                      {auto.trigger}
                    </Badge>
                    <span className="text-xs text-slate-600">→ {auto.acao}</span>
                  </div>
                </div>
                <Switch
                  checked={auto.ativo === true}
                  disabled={!podeSalvar || salvarMutation.isPending}
                  data-action="AutomacaoFluxos.toggleAutomacao"
                  data-permission="Sistema.Integracoes.editar"
                  data-context-required="group-or-company"
                  onCheckedChange={(checked) => {
                    if (!podeSalvar) return;
                    setRascunho((previous) => (previous ?? automacoes).map((acao, index) =>
                      index === idx ? { ...acao, ativo: checked } : acao
                    ));
                  }}
                  aria-label={nome}
                />
              </div>
            </div>
          );
        })}

        <Button onClick={() => salvarMutation.mutate()} disabled={!podeSalvar || salvarMutation.isPending} className="w-full bg-purple-600 hover:bg-purple-700" data-action="AutomacaoFluxos.salvar" data-permission="Sistema.Integracoes.editar" data-context-required="group-or-company" data-sensitive="true">
          <Workflow className="w-4 h-4 mr-2" />
          Salvar Automações
        </Button>
      </CardContent>
    </Card>
  );
}
