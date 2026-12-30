import React from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import IAPanel from "@/components/administracao-sistema/configuracoes-gerais/IAPanel";
import ContextoConfigBanner from "@/components/administracao-sistema/common/ContextoConfigBanner";
import HerancaConfigNotice from "@/components/administracao-sistema/common/HerancaConfigNotice";
import { Brain, Zap, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { subscribeErpHttpContext } from "@/api/erpHttpSession";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { loadScopedConfiguracaoSistema, useToggleConfig } from "@/components/lib/useToggleConfig";
import ToggleRow from "@/components/sistema/ToggleRow";
import { toast } from "sonner";
import { buildIaConfigQueryKey } from '@/components/lib/iaInvocationPolicy';
import usePermissions from "@/components/lib/usePermissions";

const IA_CONFIGS_PADRAO = [
  { modulo: "Comercial", funcionalidade: "Previsao de Vendas", modelo_base: "local-preditivo", limite_tokens: 1200 },
  { modulo: "Financeiro", funcionalidade: "Conciliacao Bancaria", modelo_base: "local-financeiro", limite_tokens: 1600 },
  { modulo: "Producao", funcionalidade: "Otimizacao de OP", modelo_base: "local-producao", limite_tokens: 1400 },
  { modulo: "Engenharia", funcionalidade: "Leitura de Projetos", modelo_base: "local-documentos", limite_tokens: 2000 },
  { modulo: "Estoque", funcionalidade: "Reposicao Inteligente", modelo_base: "local-estoque", limite_tokens: 1200 },
  { modulo: "Seguranca", funcionalidade: "Deteccao de Anomalias", modelo_base: "local-seguranca", limite_tokens: 1200 },
];

export default function IAOtimizacaoIndex({ initialTab }) {
  const { contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, filterInContext, createInContext } = useContextoVisual();
  const { user } = useUser();
  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const [tab, setTab] = React.useState(initialTab || 'ia');
  const [revisaoSessao, setRevisaoSessao] = React.useState(0);
  React.useLayoutEffect(() => subscribeErpHttpContext(() => setRevisaoSessao((revisao) => revisao + 1)), []);

  const { empresaId: eId, groupId: gId, scopeType } = contextoCanonico;
  const iaQueryKey = React.useMemo(() => ['config-ia-toggles', eId ?? 'sem', gId ?? 'sem', user?.id, scopeType, revisaoSessao], [eId, gId, user?.id, scopeType, revisaoSessao]);
  const contextoValido = contextoVisualValido && !carregandoContexto && !carregandoPermissoes && Boolean(user?.id);
  const podeConsultarIA = contextoValido && hasPermission("Sistema", "IA", "visualizar");
  const podeEditarIA = podeConsultarIA && hasPermission("Sistema", "IA", "editar");
  const podeCriarIA = podeConsultarIA && hasPermission("Sistema", "IA", "criar");

  const { data: configsToggle = [], isFetching: isFetchingToggle, isSuccess: togglesConfirmados, isError: erroToggles } = useQuery({
    queryKey: iaQueryKey,
    queryFn: async () => {
      return loadScopedConfiguracaoSistema({ empresaId: eId, grupoId: gId, limit: 200 });
    },
    enabled: podeConsultarIA,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
  });

  const { saving, handleToggle, getToggleValue } = useToggleConfig(eId, gId, iaQueryKey);
  const queryClient = useQueryClient();

  // Subscription em tempo real: refetch quando ConfiguracaoSistema muda em outro contexto
  React.useEffect(() => {
    if (!podeConsultarIA) return;
    const unsub = base44.entities.ConfiguracaoSistema.subscribe((evt) => {
      if (!['create', 'update', 'delete'].includes(evt.type)) return;
      const d = evt.data || {};
      const grupoEvento = d.group_id || d.grupo_id;
      const relevante = (eId && d.empresa_id === eId) || (gId && grupoEvento === gId);
      const exclusaoSemEscopo = evt.type === 'delete' && !grupoEvento && !d.empresa_id;
      if (relevante || exclusaoSemEscopo) queryClient.invalidateQueries({ queryKey: iaQueryKey, exact: true });
    });
    return () => { if (typeof unsub === 'function') unsub(); };
  }, [eId, gId, podeConsultarIA, queryClient, iaQueryKey]);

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
      disabled={!contextoValido || !podeEditarIA || !togglesConfirmados}
    />
  );

  const handleTabChange = (next) => {
    setTab(next);
    if (!contextoValido) return;
    try {
      void createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'UsuÃ¡rio',
        usuario_id: user?.id,
        empresa_id: eId || null,
        group_id: gId || null,
        acao: 'VisualizaÃ§Ã£o',
        modulo: 'Sistema',
        tipo_auditoria: 'ui',
        entidade: 'IA e OtimizaÃ§Ã£o',
        descricao: `Aba visualizada: ${next}`,
        sucesso: true,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.error('[IAOtimizacaoIndex] Falha ao auditar acao de IA', error);
    }
  };

  React.useEffect(() => { if (initialTab) setTab(initialTab); }, [initialTab]);

  const iaConfigQueryKey = buildIaConfigQueryKey(eId, gId, user?.id, scopeType);
  const { data: configsIA = [], isSuccess: configsConfirmadas, isLoading: carregandoConfigs, isError: erroConfigs } = useQuery({
    queryKey: [...iaConfigQueryKey, '-created_date', 999, revisaoSessao],
    gcTime: 0,
    queryFn: () => filterInContext('IAConfig', {}, '-created_date', 999),
    enabled: podeConsultarIA,
  });

  const versaoCriacao = React.useRef(0);
  React.useLayoutEffect(() => {
    const invalidarCriacao = () => { versaoCriacao.current += 1; };
    const unsubscribe = subscribeErpHttpContext(invalidarCriacao);
    return () => {
      invalidarCriacao();
      unsubscribe();
    };
  }, [eId, gId, user?.id, scopeType, podeCriarIA]);

  const criarConfigsPadraoMutation = useMutation({
    mutationFn: async (/** @type {number} */ versao) => {
      if (!contextoValido) {
        throw new Error("Selecione um grupo ou empresa antes de criar configuracoes de IA.");
      }

      if (!podeCriarIA) throw new Error("Sem permissão para criar configurações de IA.");
      if (!configsConfirmadas) throw new Error("Aguarde a consulta das configurações de IA.");

      const exigirContextoAtual = () => {
        if (versaoCriacao.current !== versao) {
          throw new Error("O contexto de IA mudou. A criação das configurações padrão foi interrompida.");
        }
      };
      exigirContextoAtual();
      const criadas = [];
      try {
        const empresaId = eId || null;
        const campoContexto = empresaId ? 'empresa_id' : 'group_id';
        const existentes = await filterInContext('IAConfig', { group_id: gId, empresa_id: empresaId }, '-created_date', 999);
        const existentesKeys = new Set((existentes || [])
          .filter((cfg) => cfg.group_id === gId && (cfg.empresa_id || null) === empresaId)
          .map((cfg) => `${cfg.modulo}::${cfg.funcionalidade}`));

        for (const cfg of IA_CONFIGS_PADRAO) {
          const key = `${cfg.modulo}::${cfg.funcionalidade}`;
          if (existentesKeys.has(key)) continue;
          exigirContextoAtual();
          const created = await createInContext('IAConfig', {
            ...cfg,
            ativo: true,
            empresa_id: empresaId,
            group_id: gId,
            origem_configuracao: eId ? "empresa" : "grupo",
            criado_por: user?.email || user?.full_name || "Sistema",
          }, campoContexto);
          existentesKeys.add(key);
          criadas.push(created);
        }

        exigirContextoAtual();
        if (!criadas.length) return { criadas, queryKey: iaConfigQueryKey };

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
        }, campoContexto);

        exigirContextoAtual();
        return { criadas, queryKey: iaConfigQueryKey };
      } catch (error) {
        if (criadas.length) {
          await queryClient.invalidateQueries({
            queryKey: iaConfigQueryKey,
            refetchType: versaoCriacao.current === versao ? 'active' : 'none',
          });
        }
        throw error;
      }
    },
    onSuccess: async ({ criadas, queryKey }, versao) => {
      await queryClient.invalidateQueries({
        queryKey,
        refetchType: versaoCriacao.current === versao ? 'active' : 'none',
      });
      if (versaoCriacao.current !== versao) return;
      toast.success(criadas.length ? `${criadas.length} configuracao(oes) de IA criada(s).` : "Configuracoes de IA ja estavam cadastradas.");
    },
    onError: (error, versao) => {
      if (versaoCriacao.current !== versao) return;
      toast.error(String(error?.message || error));
    },
  });

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto de IA…</p>;
  if (!podeConsultarIA) return <p role="status">Selecione um contexto autorizado para consultar as configurações de IA.</p>;

  return (
    <div className="w-full h-full flex flex-col">
      <Tabs value={tab} onValueChange={handleTabChange} className="w-full h-full">
        <TabsList className="flex flex-wrap gap-2 h-auto" aria-label="Abas de IA e otimização">
          <TabsTrigger value="ia" data-action="IAOtimizacao.tab.ia"><Brain className="w-4 h-4 mr-2" /> IA e Modelos</TabsTrigger>
          <TabsTrigger value="otimizacao" data-action="IAOtimizacao.tab.otimizacao"><Zap className="w-4 h-4 mr-2" /> OtimizaÃ§Ã£o</TabsTrigger>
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
                  ð¡ <strong>APIs Externas, Webhooks e Chatbot Intents</strong> estÃ£o centralizados em <strong>Cadastros Gerais â Tecnologia, IA & ParÃ¢metros</strong>.
                </div>
              </div>

              <div className="col-span-full 2xl:col-span-1 space-y-3">
                <IAPanel />
                {/* Toggles de IA por mÃ³dulo â centralizados aqui (removidos do ConfigGlobal) */}
                <Card>
                  <CardHeader className="bg-purple-50 border-b pb-3 pt-4">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Zap className="w-4 h-4 text-purple-600" />
                      Ativar/Desativar IA por MÃ³dulo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3 space-y-2">
                    {erroToggles ? <p role="alert">Não foi possível consultar as opções de IA.</p> : (eId || gId) ? (
                      <>
                        <IAToggleRow chave="ia_leitura_projetos" label="IA Leitura de Projetos" desc="AnÃ¡lise automÃ¡tica de projetos de engenharia" />
                        <IAToggleRow chave="ia_preditiva_vendas" label="IA Preditiva de Vendas" desc="PrevisÃ£o de demanda e detecÃ§Ã£o de churn" />
                        <IAToggleRow chave="ia_conciliacao" label="IA ConciliaÃ§Ã£o BancÃ¡ria" desc="ConciliaÃ§Ã£o automÃ¡tica de extratos" />
                        <IAToggleRow chave="ia_producao" label="IA ProduÃ§Ã£o" desc="OtimizaÃ§Ã£o de ordens de produÃ§Ã£o" />
                        <IAToggleRow chave="ia_recomendacao_produtos" label="IA RecomendaÃ§Ã£o de Produtos" desc="SugestÃµes inteligentes no checkout" />
                        <IAToggleRow chave="ia_anomalia_financeira" label="IA Detector de Anomalias Financeiras" desc="Detecta pagamentos suspeitos e duplicados" />
                      </>
                    ) : (
                      <p className="text-xs text-amber-700 p-2 bg-amber-50 rounded border border-amber-200">
                        Selecione empresa ou grupo para configurar as opções de IA.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <Card className="col-span-full 2xl:col-span-1">
                <CardHeader className="bg-purple-50 border-b">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <CardTitle className="text-base flex items-center gap-2"><Brain className="w-5 h-5 text-purple-600" /> ConfiguraÃ§Ãµes por MÃ³dulo</CardTitle>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!contextoValido || !podeCriarIA || !configsConfirmadas || criarConfigsPadraoMutation.isPending}
                      onClick={() => criarConfigsPadraoMutation.mutate(versaoCriacao.current)}
                      data-action="IAOtimizacao.configsPadrao.criar"
                      data-permission="Sistema.IA e Otimizacao.criar"
                      data-sensitive="true"
                      data-context-required="group-or-company"
                    >
                      <RefreshCw className={`w-4 h-4 mr-2 ${criarConfigsPadraoMutation.isPending ? "animate-spin" : ""}`} />
                      {criarConfigsPadraoMutation.isPending ? "Criando..." : "Criar Padroes"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-4 max-h-80 overflow-y-auto">
                  {erroConfigs ? <p role="alert">Não foi possível consultar as configurações de IA.</p>
                    : carregandoConfigs ? <p role="status">Carregando configurações de IA…</p>
                    : configsIA.length > 0 ? (
                    <div className="space-y-2">
                      {configsIA.map((cfg) => (
                        <div key={cfg.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-semibold text-sm">{cfg.modulo} â¢ {cfg.funcionalidade}</p>
                            <p className="text-xs text-slate-500">Modelo: {cfg.modelo_base} â¢ Limite: {cfg.limite_tokens} tokens</p>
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
                      <p role="status" aria-live="polite">Nenhuma configuraÃ§Ã£o de IA cadastrada ainda.</p>
                      <p className="text-xs mt-1">Use "Criar Padroes" para iniciar a configuracao local deste escopo.</p>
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
                  <p className="font-medium" role="status" aria-live="polite">Nenhuma otimizaÃ§Ã£o ativa no momento</p>
                  <p className="text-sm mt-1">Ative PriceBrain e ChurnDetection nos mÃ³dulos e defina modelos na aba âIA e Modelosâ.</p>
                </div>
                <div className="p-4 border rounded-lg bg-slate-50">
                  <p className="text-sm text-slate-700 font-medium">Como comeÃ§ar</p>
                  <ul className="mt-2 list-disc list-inside text-sm text-slate-600 space-y-1">
                    <li>Acesse IA e Modelos e selecione o modelo base</li>
                    <li>Habilite otimizaÃ§Ãµes por mÃ³dulo conforme a necessidade</li>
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

