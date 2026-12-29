import React from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import IAPanel from "@/components/administracao-sistema/configuracoes-gerais/IAPanel";
import ContextoConfigBanner from "@/components/administracao-sistema/common/ContextoConfigBanner";
import HerancaConfigNotice from "@/components/administracao-sistema/common/HerancaConfigNotice";
import { Brain, Zap, RefreshCw } from "lucide-react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { loadScopedConfiguracaoSistema, useToggleConfig } from "@/components/lib/useToggleConfig";
import ToggleRow from "@/components/sistema/ToggleRow";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";

const IA_CONFIGS_PADRAO = [
  { modulo: "Comercial", funcionalidade: "Previsao de Vendas", modelo_base: "local-preditivo", limite_tokens: 1200 },
  { modulo: "Financeiro", funcionalidade: "Conciliacao Bancaria", modelo_base: "local-financeiro", limite_tokens: 1600 },
  { modulo: "Producao", funcionalidade: "Otimizacao de OP", modelo_base: "local-producao", limite_tokens: 1400 },
  { modulo: "Engenharia", funcionalidade: "Leitura de Projetos", modelo_base: "local-documentos", limite_tokens: 2000 },
  { modulo: "Estoque", funcionalidade: "Reposicao Inteligente", modelo_base: "local-estoque", limite_tokens: 1200 },
  { modulo: "Seguranca", funcionalidade: "Deteccao de Anomalias", modelo_base: "local-seguranca", limite_tokens: 1200 },
];

const LIMITE_CONFIGS_IA = 999;

const normalizarRotulo = (value) => String(value ?? "")
  .normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();

const identidadeConfig = ({ modulo, funcionalidade }) =>
  JSON.stringify([normalizarRotulo(modulo), normalizarRotulo(funcionalidade)]);

export default function IAOtimizacaoIndex({ initialTab }) {
  const { empresaAtual, grupoAtual, estaNoGrupo, filterInContext, createInContext } = useContextoVisual();
  const { user } = useUser();
  const { isAdmin, hasPermission } = usePermissions();
  const [tab, setTab] = React.useState(initialTab || 'ia');

  const eId = estaNoGrupo ? null : empresaAtual?.id;
  const gId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || (() => {
    try { return localStorage.getItem('group_atual_id'); } catch { return null; }
  })();

  const iaQueryKey = ['config-ia-toggles', user?.id ?? null, eId ?? 'sem', gId ?? 'sem'];
  const contextoValido = Boolean(gId && (estaNoGrupo || eId));
  const podeConsultarConfiguracoes = contextoValido && !isHttpBackendMode;
  const podeEditarIA = isAdmin() || hasPermission("Sistema", "IA", "editar") || hasPermission("Sistema", "IA e Otimização", "editar") || hasPermission("Sistema", "IA e Otimizacao", "editar");
  const podeCriarIA = isAdmin() || hasPermission("Sistema", "IA", "criar") || hasPermission("Sistema", "IA e Otimização", "criar") || hasPermission("Sistema", "IA e Otimizacao", "criar");

  const contextoCriacao = React.useRef(null);
  React.useLayoutEffect(() => {
    contextoCriacao.current = Symbol();
    return () => { contextoCriacao.current = null; };
  }, [user?.id, eId, gId, podeCriarIA, podeConsultarConfiguracoes]);

  const { data: configsToggle = [], isFetching: isFetchingToggle, isSuccess: togglesConfirmados, isError: erroToggles, refetch: recarregarToggles } = useQuery({
    queryKey: iaQueryKey,
    queryFn: async () => {
      return loadScopedConfiguracaoSistema({ empresaId: eId, grupoId: gId, limit: 200, exigirConsultaCompleta: true });
    },
    enabled: podeConsultarConfiguracoes,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
  });

  const { saving, handleToggle, getToggleValue } = useToggleConfig(eId, gId, iaQueryKey);
  const queryClient = useQueryClient();

  // Subscription em tempo real: refetch quando ConfiguracaoSistema muda em outro contexto
  React.useEffect(() => {
    if (!podeConsultarConfiguracoes) return;
    const unsub = base44.entities.ConfiguracaoSistema.subscribe((evt) => {
      if (evt.type === 'create' || evt.type === 'update') {
        const d = evt.data || {};
        const relevante = (eId && d.empresa_id === eId) || (gId && d.group_id === gId);
        if (relevante) queryClient.invalidateQueries({ queryKey: iaQueryKey, exact: true });
      }
    });
    return () => { if (typeof unsub === 'function') unsub(); };
  }, [eId, gId, podeConsultarConfiguracoes]);

  // IAToggleRow agora usa o ToggleRow compartilhado com accentColor purple
  const IAToggleRow = ({ chave, label, desc }) => (
    <ToggleRow
      configs={configsToggle}
      chave={chave}
      categoria="Sistema"
      label={label}
      desc={desc}
      saving={saving}
      isFetching={isFetchingToggle}
      onToggle={handleToggle}
      getToggleValue={getToggleValue}
      accentColor="purple"
      disabled={!contextoValido || !podeEditarIA}
    />
  );

  const handleTabChange = async (next) => {
    setTab(next);
    if (!contextoValido) return;
    try {
      await createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'Usuário',
        usuario_id: user?.id,
        empresa_id: eId || null,
        group_id: gId || null,
        acao: 'Visualização',
        modulo: 'Sistema',
        tipo_auditoria: 'ui',
        entidade: 'IA e Otimização',
        descricao: `Aba visualizada: ${next}`,
        sucesso: true,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[IAOtimizacaoIndex] Falha ao auditar acao de IA', error);
    }
  };

  React.useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);

  const { data: configsIA = [], isSuccess: configsConfirmadas, isError: erroConfigs, refetch: recarregarConfigs } = useQuery({
    queryKey: ['configs-ia', user?.id ?? null, eId ?? 'sem', gId ?? 'sem'],
    queryFn: () => filterInContext('IAConfig', {}, '-created_date', 999),
    enabled: podeConsultarConfiguracoes,
  });

  const criarConfigsPadraoMutation = useMutation({
    mutationFn: async () => {
      if (!podeConsultarConfiguracoes || !podeCriarIA || !configsConfirmadas) {
        throw new Error("Confirme o contexto, o carregamento e a permissão antes de criar configurações de IA.");
      }

      const contextoInicial = contextoCriacao.current;
      const conferirContexto = () => {
        if (!contextoInicial || contextoCriacao.current !== contextoInicial) {
          throw new Error("O contexto mudou durante a criação de configurações de IA.");
        }
      };
      conferirContexto();
      const filtros = eId ? { group_id: gId, empresa_id: eId } : { group_id: gId };
      const existentes = await base44.entities.IAConfig.filter(filtros, '-created_date', LIMITE_CONFIGS_IA);
      if (!Array.isArray(existentes) || existentes.length >= LIMITE_CONFIGS_IA) {
        throw new Error("Não foi possível conferir todos os registros existentes.");
      }
      const noEscopo = (cfg) => cfg?.group_id === gId && (cfg.empresa_id || null) === (eId || null);
      const existentesKeys = new Set(existentes.filter(noEscopo).map(identidadeConfig));
      const criadas = [];

      for (const cfg of IA_CONFIGS_PADRAO) {
        const key = identidadeConfig(cfg);
        if (existentesKeys.has(key)) continue;
        conferirContexto();
        const created = await createInContext('IAConfig', {
          ...cfg,
          ativo: true,
          empresa_id: eId || null,
          group_id: gId || null,
          origem_configuracao: eId ? "empresa" : "grupo",
          criado_por: user?.email || user?.full_name || "Sistema",
        });
        if (!created?.id || !noEscopo(created) || identidadeConfig(created) !== key) {
          throw new Error("A configuração criada não foi confirmada no contexto esperado.");
        }
        existentesKeys.add(key);
        criadas.push(created);
      }

      conferirContexto();
      await createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'Usuario',
        usuario_id: user?.id || null,
        empresa_id: eId || null,
        group_id: gId || null,
        acao: "Criacao",
        modulo: "Sistema",
        entidade: "IAConfig",
        descricao: "Criacao de configuracoes padrao de IA no escopo selecionado",
        dados_novos: { quantidade: criadas.length, configuracoes: criadas.map((c) => ({ id: c.id, modulo: c.modulo, funcionalidade: c.funcionalidade })) },
        sucesso: true,
        data_hora: new Date().toISOString(),
      });

      return criadas;
    },
    onSuccess: (criadas) => {
      toast.success(criadas.length ? `${criadas.length} configurações de IA criadas.` : "As configurações de IA já estavam cadastradas.");
    },
    onError: () => {
      toast.error("A criação ou a auditoria ficou incompleta. Confira a lista antes de tentar novamente.");
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['configs-ia'] }),
        queryClient.invalidateQueries({ queryKey: ['configs-ia-geral'] }),
      ]);
    },
  });

  return (
    <div className="w-full h-full flex flex-col">
      <Tabs value={tab} onValueChange={(next) => void handleTabChange(next)} className="w-full h-full">
        <TabsList className="flex flex-wrap gap-2 h-auto" aria-label="Abas de IA e otimização">
          <TabsTrigger className="min-h-11 sm:min-h-0" value="ia" data-action="IAOtimizacao.tab.ia"><Brain className="w-4 h-4 mr-2" /> IA e Modelos</TabsTrigger>
          <TabsTrigger className="min-h-11 sm:min-h-0" value="otimizacao" data-action="IAOtimizacao.tab.otimizacao"><Zap className="w-4 h-4 mr-2" /> Otimização</TabsTrigger>
        </TabsList>

        <TabsContent value="ia" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4 grid grid-cols-1 2xl:grid-cols-2 gap-6 items-start">
              <div className="col-span-full space-y-2">
                <ContextoConfigBanner />
                <HerancaConfigNotice />
              </div>
              <div className="col-span-full">
                <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg text-sm text-cyan-800">
                  💡 <strong>APIs Externas, Webhooks e Chatbot Intents</strong> estão centralizados em <strong>Cadastros Gerais → Tecnologia, IA & Parâmetros</strong>.
                </div>
              </div>

              <div className="col-span-full 2xl:col-span-1 space-y-3">
                <IAPanel />
                {/* Toggles de IA por módulo — centralizados aqui (removidos do ConfigGlobal) */}
                <Card>
                  <CardHeader className="bg-purple-50 border-b pb-3 pt-4">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4 text-purple-600" />
                      Ativar/Desativar IA por Módulo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 space-y-2">
                    {isHttpBackendMode ? (
                      <p role="status">A configuração por módulo ainda está indisponível pela API.</p>
                    ) : !contextoValido ? (
                      <p role="status">Selecione uma empresa ou um grupo para consultar as opções de IA.</p>
                    ) : erroToggles ? (
                      <div className="space-y-2">
                        <p role="alert">Não foi possível consultar todas as opções de IA.</p>
                        <Button type="button" variant="outline" onClick={() => void recarregarToggles()}>
                          Tentar novamente
                        </Button>
                      </div>
                    ) : !togglesConfirmados ? (
                      <p role="status">Carregando opções de IA…</p>
                    ) : (
                      <>
                        <IAToggleRow chave="ia_leitura_projetos" label="IA Leitura de Projetos" desc="Análise automática de projetos de engenharia" />
                        <IAToggleRow chave="ia_preditiva_vendas" label="IA Preditiva de Vendas" desc="Previsão de demanda e detecção de churn" />
                        <IAToggleRow chave="ia_conciliacao" label="IA Conciliação Bancária" desc="Conciliação automática de extratos" />
                        <IAToggleRow chave="ia_producao" label="IA Produção" desc="Otimização de ordens de produção" />
                        <IAToggleRow chave="ia_recomendacao_produtos" label="IA Recomendação de Produtos" desc="Sugestões inteligentes no checkout" />
                        <IAToggleRow chave="ia_anomalia_financeira" label="IA Detector de Anomalias Financeiras" desc="Detecta pagamentos suspeitos e duplicados" />
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="col-span-full 2xl:col-span-1">
                <CardHeader className="bg-purple-50 border-b">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <CardTitle className="text-base flex items-center gap-2"><Brain className="w-5 h-5 text-purple-600" /> Configurações por Módulo</CardTitle>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!podeConsultarConfiguracoes || !configsConfirmadas || !podeCriarIA || criarConfigsPadraoMutation.isPending}
                      onClick={() => criarConfigsPadraoMutation.mutate()}
                      data-action="IAOtimizacao.configsPadrao.criar"
                      data-permission="Sistema.IA e Otimizacao.criar"
                      data-sensitive="true"
                      data-context-required="group-or-company"
                    >
                      <RefreshCw className={`w-4 h-4 mr-2 ${criarConfigsPadraoMutation.isPending ? "animate-spin" : ""}`} />
                      {criarConfigsPadraoMutation.isPending ? "Criando..." : "Criar padrões"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4 max-h-80 overflow-y-auto">
                  {isHttpBackendMode ? (
                    <p role="status">A API ainda não disponibiliza os modelos cadastrados neste contexto.</p>
                  ) : !contextoValido ? (
                    <p role="status">Selecione um grupo ou uma empresa vinculada ao grupo.</p>
                  ) : erroConfigs ? (
                    <div className="space-y-2">
                      <p role="alert">Não foi possível consultar as configurações de IA.</p>
                      <Button type="button" variant="outline" onClick={() => void recarregarConfigs()}>
                        Tentar novamente
                      </Button>
                    </div>
                  ) : !configsConfirmadas ? (
                    <p role="status">Carregando configurações…</p>
                  ) : configsIA.length > 0 ? (
                    <div className="space-y-2">
                      {configsIA.map((cfg) => (
                        <div key={cfg.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-semibold text-sm">{cfg.modulo} • {cfg.funcionalidade}</p>
                            <p className="text-xs text-slate-500">Modelo: {cfg.modelo_base} • Limite: {cfg.limite_tokens} tokens</p>
                          </div>
                          <Badge className={cfg.ativo ? 'bg-green-600' : 'bg-slate-600'}>
                            {cfg.ativo ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-slate-500">
                      <Zap className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <p role="status" aria-live="polite">Nenhuma configuração de IA cadastrada ainda.</p>
                      <p className="text-xs mt-1">Use "Criar padrões" para iniciar a configuracao local deste escopo.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="otimizacao" className="mt-4">
          <Card className="w-full">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="text-center py-10 text-slate-500 border rounded-lg">
                  <Zap className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="font-medium" role="status" aria-live="polite">Estado das otimizações indisponível</p>
                  <p className="text-sm mt-1">Ative PriceBrain e ChurnDetection nos módulos e defina modelos na aba “IA e Modelos”.</p>
                </div>
                <div className="p-4 border rounded-lg bg-slate-50">
                  <p className="text-sm text-slate-700 font-medium">Como começar</p>
                  <ul className="mt-2 list-disc list-inside text-sm text-slate-600 space-y-1">
                    <li>Acesse IA e Modelos e selecione o modelo base</li>
                    <li>Habilite otimizações por módulo conforme a necessidade</li>
                    <li>Monitore resultados na Auditoria e Logs</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

      </Tabs>
    </div>
  );
}

