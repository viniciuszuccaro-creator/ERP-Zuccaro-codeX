import React, { useState } from 'react';
import { base44, isHttpBackendMode } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Bell, 
  Mail, 
  MessageCircle, 
  CheckCircle2, 
  XCircle,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { REGRAS_PADRAO } from './MotorNotificacoes';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

const cloneRegrasPadrao = () => JSON.parse(JSON.stringify(REGRAS_PADRAO));

export default function ConfiguracaoNotificacoes({ empresaId, grupoId }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [salvando, setSalvando] = useState(false);
  const [regras, setRegras] = useState(cloneRegrasPadrao);
  const { empresaAtual, grupoAtual, estaNoGrupo, createInContext, updateInContext } = useContextoVisual();
  const { isAdmin, hasPermission, user } = usePermissions();
  const grupoAtivoId = grupoId || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaAtivaId = estaNoGrupo ? null : empresaId || empresaAtual?.id || null;
  const scopeId = empresaAtivaId || grupoAtivoId || 'sem-contexto';
  const scope = empresaAtivaId ? { empresa_id: empresaAtivaId, group_id: grupoAtivoId } : grupoAtivoId ? { group_id: grupoAtivoId } : {};
  const chave = `notificacoes_${scopeId}`;
  const contextoValido = Boolean(grupoAtivoId && (estaNoGrupo || empresaAtivaId));
  const podeEditarNotificacoes = isAdmin() || hasPermission('Sistema', 'Notificacoes', 'editar') || hasPermission('Sistema', 'Notificações', 'editar') || hasPermission('Sistema', 'Configuracoes', 'editar') || hasPermission('Sistema', 'Configurações', 'editar');
  const podeVerNotificacoes = isAdmin() || hasPermission('Sistema', 'Notificacoes', 'visualizar') || hasPermission('Sistema', 'Notificações', 'visualizar') || hasPermission('Sistema', 'Configuracoes', 'visualizar') || hasPermission('Sistema', 'Configurações', 'visualizar') || podeEditarNotificacoes;

  const queryKey = ['config-notificacoes', scopeId, grupoAtivoId, user?.id ?? null];
  const gravacao = React.useRef(null);
  const contextoGravacao = React.useRef(null);
  React.useLayoutEffect(() => {
    contextoGravacao.current = Symbol();
    gravacao.current = null;
    setSalvando(false);
    return () => { contextoGravacao.current = null; };
  }, [user?.id, grupoAtivoId, empresaAtivaId, podeEditarNotificacoes, podeVerNotificacoes]);
  const noEscopo = record => record?.chave === chave && record.group_id === grupoAtivoId
    && (record.empresa_id || null) === empresaAtivaId;

  const { data: config, isSuccess, isError, isFetching, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const existentes = await base44.entities.ConfiguracaoSistema.filter({ chave, ...scope }, '-updated_date', 20);
      if (!Array.isArray(existentes) || existentes.length >= 20) throw new Error("Consulta de notificações incompleta.");
      const registros = existentes.filter(noEscopo);
      if (registros.length > 1) throw new Error("Há mais de uma configuração no mesmo escopo.");
      return registros[0] || null;
    },
    enabled: contextoValido && podeVerNotificacoes && !isHttpBackendMode,
  });

  React.useEffect(() => {
    const regrasSalvas = config?.configuracoes_sistema?.regras;
    setRegras(regrasSalvas ? { ...cloneRegrasPadrao(), ...regrasSalvas } : cloneRegrasPadrao());
  }, [config, chave]);

  const toggleRegra = (id) => {
    setRegras(prev => {
      const novasRegras = { ...prev };
      novasRegras[id] = {
        ...novasRegras[id],
        ativo: !novasRegras[id].ativo
      };
      return novasRegras;
    });
  };

  const toggleCanal = (id, canal) => {
    setRegras(prev => {
      const novasRegras = { ...prev };
      const canaisAtuais = novasRegras[id].canais;
      const novosCanais = canaisAtuais.includes(canal)
        ? canaisAtuais.filter(c => c !== canal)
        : [...canaisAtuais, canal];
      
      novasRegras[id] = {
        ...novasRegras[id],
        canais: novosCanais
      };
      return novasRegras;
    });
  };

  const handleSalvar = async () => {
    if (!contextoValido || isHttpBackendMode || !isSuccess) {
      toast({
        title: 'Selecione um grupo ou empresa',
        description: 'As regras de notificacao precisam de um contexto para salvar.',
        variant: 'destructive'
      });
      return;
    }
    if (!podeEditarNotificacoes) {
      toast({
        title: 'Sem permissão',
        description: 'Você não tem permissão para editar notificacoes.',
        variant: 'destructive'
      });
      return;
    }

    const contextoInicial = contextoGravacao.current;
    if (!contextoInicial || gravacao.current) return;
    gravacao.current = contextoInicial;
    setSalvando(true);
    try {
      const payload = {
        chave,
        categoria: 'Integracoes',
        ...scope,
        configuracoes_sistema: {
          regras: regras,
          ativo: true,
          ultima_atualizacao: new Date().toISOString()
        }
      };
      const result = config?.id
        ? await updateInContext('ConfiguracaoSistema', config.id, payload)
        : await createInContext('ConfiguracaoSistema', payload);

      if (!result?.id || !noEscopo(result)) throw new Error("Gravação não confirmada no escopo atual.");
      if (contextoGravacao.current !== contextoInicial) return;
      try {
        const me = await base44.auth.me();
        if (contextoGravacao.current !== contextoInicial) return;
        await createInContext('AuditLog', {
          usuario: me?.full_name || me?.email || 'Usuario',
          usuario_id: me?.id || null,
          acao: config?.id ? 'Edicao' : 'Criacao',
          modulo: 'Notificacoes',
          entidade: 'ConfiguracaoSistema',
          registro_id: result?.id || config?.id || null,
          empresa_id: empresaAtivaId || null,
          group_id: grupoAtivoId || null,
          descricao: 'Regras de notificacao atualizadas',
          dados_novos: { chave, total_regras: Object.keys(regras).length },
          sucesso: true,
          data_hora: new Date().toISOString()
        });
      } catch (error) {
        console.warn('Falha ao auditar configuracao de notificacoes:', error);
      }

      await queryClient.invalidateQueries({ queryKey, exact: true });
      if (contextoGravacao.current !== contextoInicial) return;
      
      toast({
        title: '✅ Configurações Salvas!',
        description: 'Regras de notificação atualizadas com sucesso'
      });
    } catch {
      if (contextoGravacao.current !== contextoInicial) return;
      toast({
        title: '❌ Erro ao salvar',
        description: 'Não foi possível confirmar a gravação das regras de notificação.',
        variant: 'destructive'
      });
    } finally {
      if (gravacao.current === contextoInicial) {
        gravacao.current = null;
        setSalvando(false);
      }
    }
  };

  const handleRestaurarPadroes = () => {
    if (gravacao.current) return;
    if (!contextoValido) {
      toast({
        title: 'Selecione um grupo ou empresa',
        description: 'As regras precisam de um contexto antes de restaurar padroes.',
        variant: 'destructive'
      });
      return;
    }
    if (!podeEditarNotificacoes) {
      toast({
        title: 'Sem permissão',
        description: 'Você não tem permissão para restaurar padroes.',
        variant: 'destructive'
      });
      return;
    }

    setRegras(cloneRegrasPadrao());
  };

  const agruparPorModulo = () => {
    const grupos = {};
    Object.values(regras).forEach(regra => {
      if (!grupos[regra.modulo]) {
        grupos[regra.modulo] = [];
      }
      grupos[regra.modulo].push(regra);
    });
    return grupos;
  };

  const gruposRegras = agruparPorModulo();

  const getPrioridadeColor = (prioridade) => {
    const cores = {
      'Baixa': 'bg-blue-100 text-blue-700',
      'Normal': 'bg-slate-100 text-slate-700',
      'Alta': 'bg-orange-100 text-orange-700',
      'Urgente': 'bg-red-100 text-red-700'
    };
    return cores[prioridade] || 'bg-slate-100 text-slate-700';
  };

  if (!contextoValido) {
    return (
      <div className="w-full p-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-sm">
        Selecione grupo ou empresa para configurar notificacoes automaticas.
      </div>
    );
  }

  if (!podeVerNotificacoes) {
    return (
      <div className="w-full p-4 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-sm">
        Sem permissão para visualizar configuracao de notificacoes.
      </div>
    );
  }

  if (isHttpBackendMode) return <p role="status">A API ainda não disponibiliza as regras de notificações deste contexto.</p>;
  if (isError) return (
    <div className="space-y-2">
      <p role="alert">Não foi possível consultar as regras de notificações.</p>
      <Button type="button" variant="outline" disabled={isFetching} onClick={() => void refetch()}>Tentar novamente</Button>
    </div>
  );
  if (!isSuccess) return <p role="status">Carregando regras de notificações…</p>;

  return (
    <div className="space-y-6">
      <Alert className="border-blue-300 bg-blue-50">
        <Bell className="w-5 h-5 text-blue-600" />
        <AlertDescription>
          <p className="font-semibold text-blue-900 mb-1">
            🔔 Sistema de Notificações Automáticas
          </p>
          <p className="text-sm text-blue-800">
            Configure regras para envio automático de <strong>Email</strong> e <strong>WhatsApp</strong> 
            baseado em eventos do sistema.
          </p>
        </AlertDescription>
      </Alert>

      <div className="grid md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total de Regras</p>
                <p className="text-2xl font-bold text-slate-900">
                  {Object.keys(regras).length}
                </p>
              </div>
              <Bell className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Regras Ativas</p>
                <p className="text-2xl font-bold text-green-600">
                  {Object.values(regras).filter(r => r.ativo).length}
                </p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Com Email</p>
                <p className="text-2xl font-bold text-blue-600">
                  {Object.values(regras).filter(r => r.canais.includes('email')).length}
                </p>
              </div>
              <Mail className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Com WhatsApp</p>
                <p className="text-2xl font-bold text-emerald-600">
                  {Object.values(regras).filter(r => r.canais.includes('whatsapp')).length}
                </p>
              </div>
              <MessageCircle className="w-8 h-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {Object.entries(gruposRegras).map(([modulo, regrasModulo]) => (
        <Card key={modulo} className="border-0 shadow-md">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="text-base">{modulo}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {regrasModulo.map((regra) => (
                <div key={regra.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Switch
                          checked={regra.ativo}
                          onCheckedChange={() => toggleRegra(regra.id)}
                          disabled={salvando || !contextoValido || !podeEditarNotificacoes}
                          data-action={`Notificacoes.${regra.id}.ativo`}
                          aria-label={regra.nome}
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{regra.nome}</p>
                          <p className="text-sm text-slate-600">{regra.descricao}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <Badge className={getPrioridadeColor(regra.prioridade)}>
                          {regra.prioridade}
                        </Badge>
                        
                        <div className="flex items-center gap-1 ml-4">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleCanal(regra.id, 'email')}
                            disabled={salvando || !contextoValido || !podeEditarNotificacoes}
                            className={`h-auto flex items-center gap-1 px-3 py-1 rounded-full text-xs transition-colors ${
                              regra.canais.includes('email')
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                            data-action={`Notificacoes.${regra.id}.canal.email`}
                          >
                            <Mail className="w-3 h-3" />
                            Email
                          </Button>
                          
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleCanal(regra.id, 'whatsapp')}
                            disabled={salvando || !contextoValido || !podeEditarNotificacoes}
                            className={`h-auto flex items-center gap-1 px-3 py-1 rounded-full text-xs transition-colors ${
                              regra.canais.includes('whatsapp')
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                            data-action={`Notificacoes.${regra.id}.canal.whatsapp`}
                          >
                            <MessageCircle className="w-3 h-3" />
                            WhatsApp
                          </Button>
                          
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleCanal(regra.id, 'sistema')}
                            disabled={salvando || !contextoValido || !podeEditarNotificacoes}
                            className={`h-auto flex items-center gap-1 px-3 py-1 rounded-full text-xs transition-colors ${
                              regra.canais.includes('sistema')
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                            data-action={`Notificacoes.${regra.id}.canal.sistema`}
                          >
                            <Bell className="w-3 h-3" />
                            Sistema
                          </Button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {regra.ativo ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={handleRestaurarPadroes} disabled={salvando || !contextoValido || !podeEditarNotificacoes} data-action="Notificacoes.restaurarPadroes" data-permission="Sistema.Notificacoes.editar" data-sensitive="true">
          Restaurar Padrões
        </Button>
        <Button
          onClick={handleSalvar}
          disabled={salvando || !contextoValido || !podeEditarNotificacoes}
          className="bg-blue-600 hover:bg-blue-700"
          data-action="Notificacoes.Configuracao.salvar"
          data-permission="Sistema.Notificacoes.editar"
          data-sensitive="true"
        >
          {salvando ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Salvando...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Salvar Configurações
            </>
          )}
        </Button>
      </div>

      <Card className="border-0 shadow-md">
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-blue-600" />
            Como Funcionam as Notificações
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div>
              <p className="font-semibold text-slate-900 mb-2">🎯 Gatilhos Automáticos</p>
              <p className="text-sm text-slate-600">
                As notificações são disparadas automaticamente quando eventos ocorrem no sistema.
              </p>
            </div>

            <div>
              <p className="font-semibold text-slate-900 mb-2">📨 Canais Disponíveis</p>
              <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                <li><strong>Email:</strong> Envia email formatado com templates profissionais</li>
                <li><strong>WhatsApp:</strong> Envia mensagem via WhatsApp Business</li>
                <li><strong>Sistema:</strong> Cria notificação no painel de notificações</li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-slate-900 mb-2">⚙️ Pré-requisitos</p>
              <ul className="text-sm text-slate-600 space-y-1 list-disc list-inside">
                <li>Configure Email em: Integrações → Status Integrações</li>
                <li>Configure WhatsApp em: Integrações → WhatsApp Business</li>
                <li>Cliente deve ter email/telefone cadastrado</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
