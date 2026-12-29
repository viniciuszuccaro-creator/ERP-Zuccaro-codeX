import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { base44, isHttpBackendMode } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Shield,
  Key,
  Clock,
  Smartphone,
  Lock,
  Save
} from 'lucide-react';
import { toast } from 'sonner';
import { selectScopedConfigRecord } from '@/components/lib/configPersistPolicy.js';
import { persistOperationalAudit } from '@/components/lib/uiAudit';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import JwtSecurityTab from './configuracao-seguranca/JwtSecurityTab';
import SessionsSecurityTab from './configuracao-seguranca/SessionsSecurityTab';
import MfaSecurityTab from './configuracao-seguranca/MfaSecurityTab';
import PasswordSecurityTab from './configuracao-seguranca/PasswordSecurityTab';

import { camposEditaveisSeguranca, mesmaRevisaoSeguranca, mesmosValoresSeguranca, normalizeSecurityConfig, validateSecurityConfig } from './configuracao-seguranca/configuracaoSegurancaPolicy';

/**
 * @typedef {ReturnType<typeof normalizeSecurityConfig>} SecurityConfig
 * @typedef {{ empresaId?: string | null, grupoId?: string | null }} ConfiguracaoSegurancaProps
 * @typedef {{ acao: string, descricao: string, dadosNovos?: unknown, dadosAnteriores?: unknown }} SecurityAuditOptions
 */

/**
 * Configuração de Segurança e Sessões
 */
/** @param {string | null} value */
export function getSecurityPolicyTab(value) {
  const tab = value?.trim().toLowerCase();
  return ['jwt', 'sessoes', 'mfa', 'senhas'].includes(tab) ? tab : null;
}

/** @param {ConfiguracaoSegurancaProps} props */
export default function ConfiguracaoSeguranca({ empresaId, grupoId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const policyTab = getSecurityPolicyTab(searchParams.get("tab"))
    || getSecurityPolicyTab(searchParams.get("politica")) || "jwt";
  const handlePolicyTabChange = (next) => {
    const params = new URLSearchParams(window.location.search);
    params.set("tab", "seguranca");
    params.set("segTab", "politicas");
    params.set("politica", next);
    setSearchParams(params, { replace: true });
  };
  const [salvando, setSalvando] = useState(false);
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, estaNoGrupo, createInContext, updateInContext } = useContextoVisual();
  const { isAdmin, hasPermission } = usePermissions();
  const { user } = useUser();
  const grupoAtivoId = grupoId || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || (() => {
    try { return localStorage.getItem('group_atual_id'); } catch { return null; }
  })();
  const empresaAtivaId = estaNoGrupo ? null : (empresaId || empresaAtual?.id || null);
  const scopeKey = [user?.id ?? null, grupoAtivoId, empresaAtivaId];
  const scope = { group_id: grupoAtivoId, ...(empresaAtivaId && { empresa_id: empresaAtivaId }) };
  const contextoValido = Boolean(grupoAtivoId && (estaNoGrupo || empresaAtivaId));
  const podeEditarSeguranca = isAdmin() || hasPermission('Sistema', 'Segurança', 'editar') || hasPermission('Sistema', 'Seguranca', 'editar');
  const controlesDesabilitados = salvando || !contextoValido || !podeEditarSeguranca;

  const contextoGravacao = React.useRef(null);
  const gravacaoEmCurso = React.useRef(false);
  React.useLayoutEffect(() => {
    contextoGravacao.current = Symbol();
    return () => { contextoGravacao.current = null; };
  }, [user?.id, grupoAtivoId, empresaAtivaId, podeEditarSeguranca, contextoValido]);


  /** @param {SecurityAuditOptions} options */
  const auditarSeguranca = async ({ acao, descricao, dadosNovos = null, dadosAnteriores = null }) => {
    try {
      await createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'Usuário local',
        usuario_id: user?.id || null,
        acao,
        modulo: 'Seguranca',
        entidade: 'ConfiguracaoSeguranca',
        empresa_id: empresaAtivaId || null,
        group_id: grupoAtivoId || null,
        descricao,
        dados_anteriores: dadosAnteriores,
        dados_novos: dadosNovos,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn('Falha ao auditar configuracao de seguranca:', error);
    }
  };

  const { data: config, isLoading, isSuccess, isError, refetch, isFetching } = useQuery({
    queryKey: ['config-seguranca', scopeKey],
    queryFn: async () => {
      const configs = await base44.entities.ConfiguracaoSeguranca.filter(scope);
      
      if (!Array.isArray(configs)) throw new Error("Resposta inválida da configuração de segurança.");
      const configEscopo = configs.find(item => item?.group_id === grupoAtivoId
        && (item.empresa_id || null) === empresaAtivaId);
      if (configEscopo) return normalizeSecurityConfig(configEscopo);
      
      // Config padrão
      return normalizeSecurityConfig({
        empresa_id: empresaAtivaId || null,
        group_id: grupoAtivoId || null,
        jwt_ativo: true,
        jwt_algoritmo: 'HS256',
        jwt_validade_access_minutos: 15,
        jwt_validade_refresh_dias: 30,
        jwt_rotacao_refresh: true,
        jwt_familia_tokens: true,
        jwt_revogar_familia_em_suspeita: true,
        sessao_unica: false,
        sessoes_simultaneas_max: 3,
        encerrar_sessoes_antigas_auto: true,
        timeout_inatividade_minutos: 60,
        timeout_absoluto_horas: 24,
        exigir_mfa: false,
        mfa_metodos_disponiveis: ['Email', 'WhatsApp'],
        mfa_validade_codigo_minutos: 5,
        mfa_exigir_novo_ip: true,
        mfa_exigir_novo_dispositivo: true,
        mfa_exigir_horario_incomum: false,
        tentativas_login_max: 5,
        bloqueio_tempo_minutos: 30,
        bloqueio_ip_suspeito: true,
        detectar_anomalias_ia: false,
        registrar_dispositivos: true,
        notificar_novo_dispositivo: true,
        notificar_novo_ip: true,
        politica_senha: {
          tamanho_minimo: 8,
          exigir_maiusculas: true,
          exigir_minusculas: true,
          exigir_numeros: true,
          exigir_especiais: false,
          trocar_senha_dias: 90,
          historico_senhas: 3
        }
      });
    },
    enabled: contextoValido && !isHttpBackendMode,
  });

  const [formData, setFormData] = useState(normalizeSecurityConfig(config || {}));

  React.useEffect(() => {
    if (config) {
      setFormData(normalizeSecurityConfig(config));
    }
  }, [config]);

  /** @param {SecurityConfig} data */
  const syncSecurityMirrorConfigs = async (data) => {
    /** @type {Array<[string, boolean]>} */
    const mirrorConfigs = [
      ['cc_exigir_mfa', data.exigir_mfa],
      ['seg_login_duplo_fator', data.exigir_mfa],
      ['cc_bloquear_ips_suspeitos', data.bloqueio_ip_suspeito],
      ['seg_bloquear_ip_suspeito', data.bloqueio_ip_suspeito],
      ['cc_ia_seguranca_ativa', data.detectar_anomalias_ia],
      ['seg_sessao_unica', data.sessao_unica],
      ['seg_notif_novo_dispositivo', data.notificar_novo_dispositivo],
      ['seg_auditoria_detalhada', true],
    ];

    const resultados = await Promise.allSettled(mirrorConfigs.map(async ([chave, ativa]) => {
      const resposta = await base44.functions.invoke('upsertConfig', {
        chave,
        data: { chave, categoria: 'Seguranca', ativa: Boolean(ativa), origem: 'ConfiguracaoSeguranca' },
        scope,
      });
      const registro = selectScopedConfigRecord([(resposta?.data ?? resposta)?.record], chave, {
        grupoId: grupoAtivoId, empresaId: empresaAtivaId, exact: true,
      });
      if (!registro?.id || registro.ativa !== Boolean(ativa)) {
        throw new Error('Parâmetro associado não confirmado.');
      }
    }));
    if (resultados.some(resultado => resultado.status === 'rejected')) {
      throw new Error('A sincronização das políticas de segurança ficou incompleta.');
    }
  };

  const salvarMutation = useMutation({
    /** @param {{ data: SecurityConfig, contextoInicial: symbol }} input */
    mutationFn: async ({ data, contextoInicial }) => {
      if (!contextoValido || isHttpBackendMode || !isSuccess || !podeEditarSeguranca) {
        throw new Error("A edição de segurança está indisponível no contexto atual.");
      }
      const conferirContexto = () => {
        if (contextoGravacao.current !== contextoInicial) {
          throw new Error("O contexto mudou durante a gravação da política de segurança.");
        }
      };
      conferirContexto();
      const clean = camposEditaveisSeguranca(data);
      const stamped = {
        ...clean,
        empresa_id: empresaAtivaId || null,
        group_id: grupoAtivoId || null,
        origem_configuracao: empresaAtivaId ? 'empresa' : 'grupo',
      };
      const atuais = await base44.entities.ConfiguracaoSeguranca.filter(scope);
      if (!Array.isArray(atuais)) throw new Error("Não foi possível conferir a política registrada.");
      const mesmasPoliticas = atuais.filter(item => item?.group_id === grupoAtivoId
        && (item.empresa_id || null) === empresaAtivaId);
      const before = mesmasPoliticas[0] || null;
      if (mesmasPoliticas.length > 1 || !mesmaRevisaoSeguranca(config, before)) {
        throw Object.assign(new Error("A política registrada mudou desde a consulta."), { code: "POLITICA_SEGURANCA_ALTERADA" });
      }
      conferirContexto();
      const result = config?.id
        ? await updateInContext('ConfiguracaoSeguranca', config.id, stamped)
        : await createInContext('ConfiguracaoSeguranca', stamped);
      if (!result?.id || result.group_id !== grupoAtivoId || (result.empresa_id || null) !== empresaAtivaId
          || !mesmosValoresSeguranca(stamped, result)) {
        throw new Error("A política gravada não foi confirmada no contexto atual.");
      }
      conferirContexto();
      await syncSecurityMirrorConfigs(stamped);
      conferirContexto();
      await persistOperationalAudit({
        acao: config?.id ? 'Edicao' : 'Criacao',
        modulo: 'Seguranca',
        entidade: 'ConfiguracaoSeguranca',
        registro_id: result.id,
        empresa_id: empresaAtivaId || null,
        group_id: grupoAtivoId || null,
        descricao: 'Configuracao de seguranca atualizada',
        dados_anteriores: before,
        dados_novos: stamped,
        sucesso: true,
      });
      return result;
    },
    onSuccess: (_resultado, { contextoInicial }) => {
      if (contextoGravacao.current === contextoInicial) toast.success('Configuração de segurança salva com sucesso.');
    },
    onError: (erro, { contextoInicial }) => {
      if (contextoGravacao.current === contextoInicial) {
        toast.error(erro && 'code' in erro && erro.code === 'POLITICA_SEGURANCA_ALTERADA'
          ? 'A política mudou desde a consulta. Confira os valores atualizados antes de salvar.'
          : 'A gravação ou sincronização ficou incompleta. Confira os valores atualizados antes de tentar novamente.');
      }
    },
    onSettled: async () => {
      try {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['config-seguranca', scopeKey] }),
          queryClient.invalidateQueries({ queryKey: ['config-center-v2'] }),
          queryClient.invalidateQueries({ queryKey: ['config-global'] }),
          queryClient.invalidateQueries({ queryKey: ['config-ia-toggles'] }),
        ]);
      } finally {
        gravacaoEmCurso.current = false;
        if (contextoGravacao.current) setSalvando(false);
      }
    },
  });

  const handleSalvar = () => {
    if (gravacaoEmCurso.current) return;
    if (!contextoValido) {
      toast.error('Selecione um grupo ou empresa antes de salvar.');
      auditarSeguranca({
        acao: 'Bloqueio sem contexto',
        descricao: 'Tentativa de salvar configuracoes de seguranca sem grupo ou empresa.',
        dadosNovos: { scope }
      });
      return;
    }
    if (!podeEditarSeguranca) {
      toast.error('Sem permissão para editar configurações de segurança.');
      auditarSeguranca({
        acao: 'Bloqueio por permissão',
        descricao: 'Tentativa de salvar configuracoes de seguranca sem permissão.',
        dadosNovos: { scope }
      });
      return;
    }
    const clean = normalizeSecurityConfig(formData);
    const issues = validateSecurityConfig(clean);
    if (issues.length) {
      toast.error(issues[0]);
      return;
    }
    if (isHttpBackendMode || !isSuccess || salvando) return;
    if (!window.confirm('Regra-Mãe: confirma salvar configurações de segurança para o contexto atual? Esta ação sensível será auditada.')) {
      return;
    }
    if (!contextoGravacao.current) return;
    gravacaoEmCurso.current = true;
    setSalvando(true);
    salvarMutation.mutate({ data: clean, contextoInicial: contextoGravacao.current });
  };

  if (!contextoValido) return <p role="status">Selecione um grupo ou uma empresa vinculada ao grupo.</p>;
  if (isHttpBackendMode) return <p role="status">A API ainda não disponibiliza estas políticas de segurança para consulta ou edição.</p>;
  if (isError) return (
    <div className="space-y-2">
      <p role="alert">Não foi possível consultar as políticas de segurança.</p>
      <Button type="button" variant="outline" disabled={isFetching} onClick={() => void refetch()}>
        Tentar novamente
      </Button>
    </div>
  );
  if (isLoading || !isSuccess) {
    return (
      <div className="flex items-center justify-center gap-3 py-12" role="status">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
        <span>Carregando políticas de segurança…</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full space-y-6" aria-busy={salvando}>
      {config?.id ? (
        <Alert>
          <Shield className="w-5 h-5 text-slate-600" />
          <AlertDescription>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">Política registrada neste contexto</p>
                <p className="mt-1 text-sm text-slate-700">
                  {config.jwt_ativo
                    ? `JWT habilitado na política · acesso: ${config.jwt_validade_access_minutos} min · renovação: ${config.jwt_validade_refresh_dias} dias · limite: ${config.sessoes_simultaneas_max} sessões`
                    : 'JWT desabilitado na política registrada.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {config.exigir_mfa && <Badge variant="outline">MFA exigido na política</Badge>}
                {config.detectar_anomalias_ia && <Badge variant="outline">Detecção de anomalias configurada</Badge>}
              </div>
            </div>
          </AlertDescription>
        </Alert>
      ) : (
        <p role="status" className="text-sm text-slate-600">
          Sem política registrada neste contexto. O formulário mostra os valores iniciais para configuração.
        </p>
      )}

      <Tabs value={policyTab} onValueChange={handlePolicyTabChange} className="w-full">
        <TabsList className="grid w-full h-auto grid-cols-2 sm:grid-cols-4" aria-label="Abas de configuração de segurança">
          <TabsTrigger className="min-h-11 sm:min-h-0" value="jwt" data-action="Seguranca.tab.jwt" data-permission="Sistema.Seguranca.visualizar" data-context-required="group-or-company">
            <Key className="w-4 h-4 mr-2" />
            JWT
          </TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="sessoes" data-action="Seguranca.tab.sessoes" data-permission="Sistema.Seguranca.visualizar" data-context-required="group-or-company">
            <Clock className="w-4 h-4 mr-2" />
            Sessões
          </TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="mfa" data-action="Seguranca.tab.mfa" data-permission="Sistema.Seguranca.visualizar" data-context-required="group-or-company">
            <Smartphone className="w-4 h-4 mr-2" />
            MFA
          </TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="senhas" data-action="Seguranca.tab.senhas" data-permission="Sistema.Seguranca.visualizar" data-context-required="group-or-company">
            <Lock className="w-4 h-4 mr-2" />
            Senhas
          </TabsTrigger>
        </TabsList>

        {/* ABA: JWT */}
        <JwtSecurityTab
          formData={formData}
          setFormData={setFormData}
          controlesDesabilitados={controlesDesabilitados}
        />

        {/* ABA: SESSÕES */}
        <SessionsSecurityTab
          formData={formData}
          setFormData={setFormData}
          controlesDesabilitados={controlesDesabilitados}
        />

        {/* ABA: MFA */}
        <MfaSecurityTab
          formData={formData}
          setFormData={setFormData}
          controlesDesabilitados={controlesDesabilitados}
        />

        {/* ABA: SENHAS */}
        <PasswordSecurityTab
          formData={formData}
          setFormData={setFormData}
          controlesDesabilitados={controlesDesabilitados}
        />
      </Tabs>

      {/* Ações */}
      <div className="flex justify-end gap-3">
        <Button
          type="button"
          onClick={handleSalvar}
          disabled={salvarMutation.isPending || controlesDesabilitados}
          className="min-h-11 sm:min-h-0 bg-blue-600 hover:bg-blue-700"
          data-action="Seguranca.Configuracao.salvar"
          data-permission="Sistema.Seguranca.editar"
          data-context-required="group-or-company"
          data-sensitive="true"
        >
          {salvando || salvarMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Salvando...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Salvar Configuração
            </>
          )}
        </Button>
      </div>

      {/* Estatísticas */}
      {config?.estatisticas && (
        <Card className="border-0 shadow-md bg-gradient-to-br from-slate-50 to-purple-50">
          <CardContent className="p-6">
            <div className="grid grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-600 mb-1">Sessões Ativas</p>
                <p className="text-2xl font-bold text-green-600">
                  {config.estatisticas.total_sessoes_ativas || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 mb-1">Tentativas Falhas</p>
                <p className="text-2xl font-bold text-orange-600">
                  {config.estatisticas.total_tentativas_falhas || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 mb-1">Bloqueios</p>
                <p className="text-2xl font-bold text-red-600">
                  {config.estatisticas.total_bloqueios || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 mb-1">MFA Validados</p>
                <p className="text-2xl font-bold text-purple-600">
                  {config.estatisticas.total_mfa_validados || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
