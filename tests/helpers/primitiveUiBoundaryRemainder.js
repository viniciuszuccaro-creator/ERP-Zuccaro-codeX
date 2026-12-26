import assert from 'node:assert/strict';
import { monitoramentoCanaisScopeRemainder } from './monitoramentoCanaisScopeRemainder.js';

const component = name => `src/components/${name}.jsx`;
export const primitiveUiEdits = {
  [component('auditoria/LogsAuditoria')]: [
    ['onCheckedChange={(checked) => setFiltroCritico(checked === true)}', 'onCheckedChange={setFiltroCritico}', 1],
    ['onCheckedChange={(checked) => setShowDescricao(checked === true)}', 'onCheckedChange={setShowDescricao}', 1],
    ['onCheckedChange={(checked) => setShowIP(checked === true)}', 'onCheckedChange={setShowIP}', 1],
  ],
  [component('expedicao/SeparacaoConferencia')]: ['quantidade','qualidade','embalagem','etiquetas','documentos'].map(field => [`conferiu_${field}: v === true`, `conferiu_${field}: v`, 1]),
  [component('expedicao/painel-logistico/ControlsBar')]: [["React.useState(/** @returns {boolean|'sim'} */ () => false)", 'React.useState(false)', 1]],
  'src/pages/Agenda.jsx': [
    ["                      const inicio = separarDataHoraLocal(visualizandoEvento.data_inicio);\n                      const fim = separarDataHoraLocal(visualizandoEvento.data_fim);\n                      setVisualizandoEvento(null);\n                      openWindow(EventoForm, {\n                        evento: {\n                          ...visualizandoEvento,\n                          data_inicio: inicio.data,\n                          hora_inicio: inicio.hora,\n                          data_fim: fim.data,\n                          hora_fim: fim.hora\n                        },\n                        windowMode: true,\n                        onSubmit: async (data) => {\n                          try {\n                            const dataInicio = dataHoraEditada(data.data_inicio, data.hora_inicio, visualizandoEvento.data_inicio, '00:00');\n                            const dataFim = dataHoraEditada(data.data_fim, data.hora_fim, visualizandoEvento.data_fim, '23:59');\n                            await updateInContext('Evento', visualizandoEvento.id, {\n                              ...data,\n                              data_inicio: dataInicio,\n                              data_fim: dataFim\n                            });\n                            queryClient.invalidateQueries({ queryKey: ['eventos'] });\n                            toast({ title: \"\u2705 Evento atualizado!\" });\n                          } catch (error) {\n                            toast({ title: \"\u274c Erro\", description: error.message, variant: \"destructive\" });\n                          }\n                        }\n                      }, {\n                        title: `\u270f\ufe0f Editar: ${visualizandoEvento.titulo}`,\n                        width: 1000,\n                        height: 650\n                      });", "                      setVisualizandoEvento(null);\n                      openWindow(EventoForm, {\n                        evento: visualizandoEvento,\n                        windowMode: true,\n                        onSubmit: async (data) => {\n                          try {\n                            const dataInicio = `${data.data_inicio}T${data.hora_inicio || '00:00'}:00`;\n                            const dataFim = `${data.data_fim}T${data.hora_fim || '23:59'}:00`;\n                            await base44.entities.Evento.update(visualizandoEvento.id, {\n                              ...data,\n                              data_inicio: dataInicio,\n                              data_fim: dataFim\n                            });\n                            queryClient.invalidateQueries({ queryKey: ['eventos'] });\n                            toast({ title: \"\u2705 Evento atualizado!\" });\n                          } catch (error) {\n                            toast({ title: \"\u274c Erro\", description: error.message, variant: \"destructive\" });\n                          }\n                        }\n                      }, {\n                        title: `\u270f\ufe0f Editar: ${visualizandoEvento.titulo}`,\n                        width: 1000,\n                        height: 650\n                      });", 1],
    ["import { separarDataHoraLocal, dataHoraEditada } from \"@/components/agenda/dataHoraLocalAgenda\";\n", "", 1],
    ["    mutationFn: (/** @type {{id: string, data: typeof eventoForm, original?: {data_inicio?: string, data_fim?: string}}} */ { id, data, original }) => {\n      const dataInicio = dataHoraEditada(data.data_inicio, data.hora_inicio, original?.data_inicio, '00:00');\n      const dataFim = dataHoraEditada(data.data_fim, data.hora_fim, original?.data_fim, '23:59');", "    mutationFn: (/** @type {{id: string, data: typeof eventoForm}} */ { id, data }) => {\n      const dataInicio = `${data.data_inicio}T${data.hora_inicio || '00:00'}:00`;\n      const dataFim = `${data.data_fim}T${data.hora_fim || '23:59'}:00`;", 1],
    ["updateEventoMutation.mutate({ id: editingEvento.id, data: eventoForm, original: editingEvento });", "updateEventoMutation.mutate({ id: editingEvento.id, data: eventoForm });", 1],
    ["    const inicio = separarDataHoraLocal(evento.data_inicio);\n    const fim = separarDataHoraLocal(evento.data_fim);\n\n    setEditingEvento(evento);\n    setEventoForm({\n      ...evento,\n      data_inicio: inicio.data,\n      hora_inicio: inicio.hora,\n      data_fim: fim.data,\n      hora_fim: fim.hora\n    });", "    const dataInicio = new Date(evento.data_inicio);\n    const dataFim = new Date(evento.data_fim);\n\n    setEditingEvento(evento);\n    setEventoForm({\n      ...evento,\n      data_inicio: dataInicio.toISOString().split('T')[0],\n      hora_inicio: dataInicio.toTimeString().substring(0, 5),\n      data_fim: dataFim.toISOString().split('T')[0],\n      hora_fim: dataFim.toTimeString().substring(0, 5)\n    });", 1],
    ['!Number.isNaN(parsed.getTime())', '!isNaN(parsed)', 1],
    ...['dia_inteiro','lembrete','notificar_email','notificar_whatsapp'].map(field => [`${field}: checked === true`, `${field}: checked`, 1]),
  ],
  'src/pages/Relatorios.jsx': [['ativo: checked === true', 'ativo: checked', 1]],
  [component('chatbot/MonitorSLA')]: ['tfrMedio','trMedio'].map(field => [`Number(metricas.${field}) /`, `metricas.${field} /`, 1]),
  [component('comercial/MonitoramentoCanaisRealtime')]: [['agora.getTime() - ultimaAtualizacao.getTime()', 'agora.getTime() - ultimaAtualizacao', 1]],
  [component('estoque/ControleLotesValidade')]: [['dataValidade.getTime() - hoje.getTime()', 'dataValidade - hoje.getTime()', 1]],
  [component('expedicao/painel-logistico/AlertsPanel')]: ['prev','tsPronto','saida'].map(name => [`now.getTime() - ${name}.getTime()`, `now.getTime() - ${name}`, 1]),
  [component('expedicao/painel-logistico/BottlenecksPanel')]: [['now.getTime() - tsPronto.getTime()', 'now.getTime() - tsPronto', 1]],
  [component('producao/RelatoriosProducao')]: [
    ['Number(variacaoCusto) > 0', 'variacaoCusto > 0', 1],
    ['parseFloat(String(taxaRefugo))', 'parseFloat(taxaRefugo)', 1],
    ['parseFloat(String(variacaoCusto))', 'parseFloat(variacaoCusto)', 4],
  ],
  [component('portal/ChamadosCliente')]: [['!isNaN(Number(nota)) && Number(nota) >= 1 && Number(nota) <= 5', '!isNaN(nota) && nota >= 1 && nota <= 5', 1]],
  [component('chatbot/DashboardAtendente')]: [['parseFloat(String(metricas.tempoMedioResposta || 1))', 'parseFloat(metricas.tempoMedioResposta || 1)', 1]],
  [component('crm/FunilVendasAvancado')]: [['Number(metricas.taxaConversao) >= 20', 'metricas.taxaConversao >= 20', 2]],
  'src/pages/DashboardCorporativo.jsx': [['parseFloat(String(otd))', 'parseFloat(otd)', 1]],
  ...Object.fromEntries(['cadastros/DashboardCanaisOrigem','cadastros/HistoricoProduto'].map(name => [component(name), [["typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '-'", 'value.toFixed(2)', 1]]])),
  [component('producao/DashboardRefugoIA')]: [["typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '-'", 'value.toFixed(1)', 2]],
};

// #348 intentionally evolves Relatorios. Invert only these exact reviewed hunks
// before checking the ORIGINAL stage44 hash. All other executable code stays frozen;
// new report behavior is exercised end-to-end in secure-report-behavior.test.js.
export const reportRecoveryEdits = [
  ["  const [filtros, setFiltros] = useState(() => {\n    const link = resolveDashboardReportFiltersFromSearch(window.location.search);\n    const isCalendarDate = (value) => {\n      if (!value) return false;\n      const date = new Date(value);\n      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;\n    };\n    if (link.fromDashboard && isCalendarDate(link.data_inicio) && isCalendarDate(link.data_fim)\n      && link.data_inicio <= link.data_fim) {\n      return {\n        data_inicio: link.data_inicio,\n        data_fim: link.data_fim,\n        periodo: link.periodo === \"dia\" ? \"hoje\" : (link.periodo || \"mes\"),\n      };\n    }\n    return {\n      data_inicio: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],\n      data_fim: new Date().toISOString().split('T')[0],\n      periodo: \"mes\",\n    };\n  });", "  const [filtros, setFiltros] = useState({\n    data_inicio: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],\n    data_fim: new Date().toISOString().split('T')[0],\n    periodo: \"mes\"\n  });"],
  ["import { resolveDashboardReportFiltersFromSearch } from \"@/components/lib/dashboardKpiPolicy\";\n", ""],
  [
    "const DashboardInadimplencia = React.lazy(() => import(\"@/components/relatorios/DashboardInadimplencia\"));\nconst RelatorioVendasPorRegiao = React.lazy(() => import(\"@/components/relatorios/RelatorioVendasPorRegiao\"));\nconst RelatorioPersonalizado = React.lazy(() => import(\"@/components/relatorios/RelatorioPersonalizado\"));\nconst DashboardRepresentantes = React.lazy(() => import(\"@/components/relatorios/DashboardRepresentantes\"));\nimport useContextoVisual from \"@/components/lib/useContextoVisual\";\nimport ErrorBoundary from \"@/components/lib/ErrorBoundary\";\nimport ProtectedSection from \"@/components/security/ProtectedSection\";\nimport { hasReportGrant } from \"@/components/relatorios/useSecureReport\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { z } from \"zod\";\n",
    "const DashboardInadimplencia = React.lazy(() => import(\"@/components/relatorios/DashboardInadimplencia\"));\nconst RelatorioVendasPorRegiao = React.lazy(() => import(\"@/components/relatorios/RelatorioVendasPorRegiao\"));\nconst DashboardRepresentantes = React.lazy(() => import(\"@/components/relatorios/DashboardRepresentantes\"));\nimport useContextoVisual from \"@/components/lib/useContextoVisual\";\nimport ErrorBoundary from \"@/components/lib/ErrorBoundary\";\nimport ProtectedSection from \"@/components/security/ProtectedSection\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { z } from \"zod\";\n"
  ],
  [
    "const RelatorioDRE = React.lazy(() => import(\"@/components/relatorios/RelatorioDRE\"));\n\nlet reportSequence = 0;\n\nexport default function Relatorios() {\n  const [activeTab, setActiveTab] = useState(() => {\n    const tab = new URLSearchParams(window.location.search).get('tab');\n    if (tab) return tab;\n    try { return localStorage.getItem('Relatorios_tab') || 'vendas'; }\n    catch { return 'vendas'; }\n  });\n  const handleTabChange = (value) => {\n    setActiveTab(value);\n",
    "const RelatorioDRE = React.lazy(() => import(\"@/components/relatorios/RelatorioDRE\"));\n\nexport default function Relatorios() {\n  const [activeTab, setActiveTab] = useState(\"vendas\");\n  useEffect(() => {\n    const params = new URLSearchParams(window.location.search);\n    let initial = params.get('tab');\n    if (!initial) { try { initial = localStorage.getItem('Relatorios_tab'); } catch (error) { console.warn('[Relatorios] Falha ao restaurar aba', error); } }\n    if (initial) setActiveTab(initial);\n  }, []);\n  const handleTabChange = (value) => {\n    setActiveTab(value);\n"
  ],
  [
    "  const queryClient = useQueryClient();\n  const { empresaAtual, grupoAtual, estaNoGrupo, filterInContext } = useContextoVisual();\n  const { hasPermission,user,perfilAcesso,isLoading:permissionsLoading } = usePermissions();\n  const reportSession = useMemo(() => ++reportSequence,[user,perfilAcesso]);\n  const secureTab = [\"representantes\",\"personalizado\",\"matriz\",\"exportacao\",\"agendamento\"].includes(activeTab);\n  const hasContextoAtivo = Boolean(empresaAtual?.id || grupoAtual?.id || estaNoGrupo);\n  const canViewRelatorios = hasPermission('Relatórios', null, 'visualizar') || hasPermission('Relatorios', null, 'visualizar') || hasPermission('Relatórios', null, 'ver');\n",
    "  const queryClient = useQueryClient();\n  const { empresaAtual, grupoAtual, estaNoGrupo, filterInContext } = useContextoVisual();\n  const { hasPermission } = usePermissions();\n  const hasContextoAtivo = Boolean(empresaAtual?.id || grupoAtual?.id || estaNoGrupo);\n  const canViewRelatorios = hasPermission('Relatórios', null, 'visualizar') || hasPermission('Relatorios', null, 'visualizar') || hasPermission('Relatórios', null, 'ver');\n"
  ],
  [
    "\n  const { data: clientes = [] } = useQuery({\n    queryKey: ['clientes', user?.id,reportSession,empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('Cliente', {}, '-created_date', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios && !permissionsLoading && !secureTab && hasPermission('Cadastros','Pessoas','visualizar'))\n  });\n\n  const { data: pedidos = [] } = useQuery({\n    queryKey: ['pedidos', user?.id,reportSession,empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('Pedido', {}, '-data_pedido', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios && !permissionsLoading && !secureTab && hasPermission('Comercial','pedido','visualizar'))\n  });\n\n  const { data: produtos = [] } = useQuery({\n    queryKey: ['produtos', user?.id,reportSession,empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('Produto', {}, '-created_date', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios && !permissionsLoading && !secureTab && hasPermission('Estoque','Produtos','visualizar'))\n  });\n\n  const { data: contasReceber = [] } = useQuery({\n    queryKey: ['contasReceber', user?.id,reportSession,empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('ContaReceber', {}, '-data_vencimento', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios && !permissionsLoading && !secureTab && hasPermission('Financeiro','ContaReceber','visualizar'))\n  });\n\n  const { data: contasPagar = [] } = useQuery({\n    queryKey: ['contasPagar', user?.id,reportSession,empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('ContaPagar', {}, '-data_vencimento', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios && !permissionsLoading && !secureTab && hasPermission('Financeiro','ContaPagar','visualizar'))\n  });\n\n",
    "\n  const { data: clientes = [] } = useQuery({\n    queryKey: ['clientes', empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('Cliente', {}, '-created_date', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios)\n  });\n\n  const { data: pedidos = [] } = useQuery({\n    queryKey: ['pedidos', empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('Pedido', {}, '-data_pedido', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios)\n  });\n\n  const { data: produtos = [] } = useQuery({\n    queryKey: ['produtos', empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('Produto', {}, '-created_date', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios)\n  });\n\n  const { data: contasReceber = [] } = useQuery({\n    queryKey: ['contasReceber', empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('ContaReceber', {}, '-data_vencimento', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios)\n  });\n\n  const { data: contasPagar = [] } = useQuery({\n    queryKey: ['contasPagar', empresaAtual?.id, grupoAtual?.id, estaNoGrupo],\n    queryFn: () => filterInContext('ContaPagar', {}, '-data_vencimento', 9999),\n    enabled: Boolean(hasContextoAtivo && canViewRelatorios)\n  });\n\n"
  ],
  [
    "          {canScheduleRelatorios && !permissionsLoading && (\n            <TabsTrigger\n              value=\"agendamento\"\n              data-permission=\"Relatorios.editar\"\n              data-action=\"Relatorios.abrir_agendamento\"\n              className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\"\n            >\n              <Calendar className=\"w-4 h-4 mr-2\" />\n              Agendamento\n            </TabsTrigger>\n          )}\n          {!permissionsLoading && hasReportGrant(perfilAcesso,'Comercial','Representantes','visualizar') && (\n            <TabsTrigger value=\"representantes\" data-permission=\"Comercial.Representantes.visualizar\">Representantes</TabsTrigger>\n          )}\n          {!permissionsLoading && hasReportGrant(perfilAcesso,'Relatorios','Personalizado','visualizar') && (\n            <TabsTrigger value=\"personalizado\" data-permission=\"Relatorios.Personalizado.visualizar\">Personalizado</TabsTrigger>\n          )}\n          <TabsTrigger value=\"vendas\" data-permission=\"Comercial.visualizar\" className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">\n            <TrendingUp className=\"w-4 h-4 mr-2\" />Vendas\n",
    "          <TabsTrigger\n                value=\"agendamento\"\n                data-permission=\"Relatorios.editar\"\n                className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">\n                \n            <Calendar className=\"w-4 h-4 mr-2\" />\n            Agendamento\n          </TabsTrigger>\n          <TabsTrigger value=\"vendas\" data-permission=\"Comercial.visualizar\" className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\">\n            <TrendingUp className=\"w-4 h-4 mr-2\" />Vendas\n"
  ],
  [
    "        </TabsContent>\n\n        <TabsContent value=\"representantes\">\n          {activeTab === 'representantes' && !permissionsLoading && hasReportGrant(perfilAcesso,'Comercial','Representantes','visualizar') && <Suspense fallback={<div>Carregando...</div>}><DashboardRepresentantes /></Suspense>}\n        </TabsContent>\n        <TabsContent value=\"personalizado\">\n          {activeTab === 'personalizado' && !permissionsLoading && hasReportGrant(perfilAcesso,'Relatorios','Personalizado','visualizar') && <Suspense fallback={<div>Carregando...</div>}><RelatorioPersonalizado /></Suspense>}\n        </TabsContent>\n        <TabsContent value=\"vendas\">\n          <Suspense fallback={<div className=\"p-8 text-center text-slate-500\">Carregando...</div>}><RelatorioVendas /></Suspense>\n",
    "        </TabsContent>\n\n        <TabsContent value=\"vendas\">\n          <Suspense fallback={<div className=\"p-8 text-center text-slate-500\">Carregando...</div>}><RelatorioVendas /></Suspense>\n"
  ],
  // #353: MatrizAdequacaoFase3 já existia órfã (TabsContent sem trigger). Wiring RBAC no existente.
  [
    "          {canViewRelatorios && !permissionsLoading && (\n            <TabsTrigger\n              value=\"matriz\"\n              data-permission=\"Relatorios.visualizar\"\n              data-action=\"Relatorios.abrir_matriz\"\n              className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\"\n            >\n              <FileText className=\"w-4 h-4 mr-2\" />\n              Matriz\n            </TabsTrigger>\n          )}\n          {canExportRelatorios && !permissionsLoading && (\n            <TabsTrigger\n              value=\"exportacao\"\n              data-permission=\"Relatorios.exportar\"\n              data-action=\"Relatorios.abrir_exportacao\"\n              className=\"data-[state=active]:bg-blue-600 data-[state=active]:text-white\"\n            >\n              <Download className=\"w-4 h-4 mr-2\" />\n              Exportações\n            </TabsTrigger>\n          )}\n",
    "          <TabsTrigger value=\"exportacao\" data-permission=\"Relatorios.exportar\">\n            <Download className=\"w-4 h-4 mr-2\" />\n            Exportações\n          </TabsTrigger>\n"
  ],
  [
    "        <TabsContent value=\"matriz\">\n          {activeTab === 'matriz' && canViewRelatorios && !permissionsLoading && (\n            <Suspense fallback={<div>Carregando...</div>}><MatrizAdequacaoFase3 /></Suspense>\n          )}\n        </TabsContent>\n",
    "        <TabsContent value=\"matriz\">\n          <Suspense fallback={<div>Carregando...</div>}><MatrizAdequacaoFase3 /></Suspense>\n        </TabsContent>\n"
  ],
  // #353: Exportações — trigger existia; conteúdo sem gate. Fail-closed no existente.
  [
    "        <TabsContent value=\"exportacao\">\n          {activeTab === 'exportacao' && canExportRelatorios && !permissionsLoading && (\n            <Suspense fallback={<div>Carregando...</div>}><GeradorRelatorios empresaId={empresaAtual?.id} /></Suspense>\n          )}\n        </TabsContent>\n",
    "        <TabsContent value=\"exportacao\">\n          <Suspense fallback={<div>Carregando...</div>}><GeradorRelatorios empresaId={empresaAtual?.id} /></Suspense>\n        </TabsContent>\n"
  ],
  // #353: Agendamento — conteúdo fail-closed (canScheduleRelatorios).
  [
    "        <TabsContent value=\"agendamento\">\n          {activeTab === 'agendamento' && canScheduleRelatorios && !permissionsLoading && (\n            <Suspense fallback={<div>Carregando...</div>}><AgendamentoRelatorios empresaId={empresaAtual?.id} /></Suspense>\n          )}\n        </TabsContent>\n",
    "        <TabsContent value=\"agendamento\">\n          <Suspense fallback={<div>Carregando...</div>}><AgendamentoRelatorios empresaId={empresaAtual?.id} /></Suspense>\n        </TabsContent>\n"
  ]
];


// #591 aceite: Separação clássica — seletor de entregas no launchpad (não tela vazia).
export const separacaoAceiteRecoveryEdits = [
  [
    "export default function SeparacaoConferencia({\n  entregaId: entregaIdProp,\n  pedido,\n  empresaId,\n  onClose,\n  windowMode = false,\n  entregasCandidatas = [],\n  pedidosCandidatos = [],\n}) {",
    "export default function SeparacaoConferencia({ entregaId, pedido, empresaId, onClose, windowMode = false }) {"
  ],
  [
    "  const [activeTab, setActiveTab] = useState(\"scanner\");\n  const [entregaIdSelecionada, setEntregaIdSelecionada] = useState(entregaIdProp || \"\");\n  const entregaId = entregaIdProp || entregaIdSelecionada || null;\n  \n  const containerClass = windowMode ? \"w-full h-full flex flex-col overflow-auto\" : \"space-y-6\";",
    "  const [activeTab, setActiveTab] = useState(\"scanner\");\n  \n  const containerClass = windowMode ? \"w-full h-full flex flex-col overflow-auto\" : \"space-y-6\";"
  ],
  [
    "  if (!dadosParaSeparacao) {\n    const candidatas = Array.isArray(entregasCandidatas) ? entregasCandidatas.filter((e) => e?.id) : [];\n    return (\n      <div className={containerClass} data-permission=\"Expedicao.Separacao.criar\" data-context-required=\"true\">\n        <div className={windowMode ? \"p-6 space-y-4\" : \"space-y-4\"}>\n          <p className=\"text-slate-700 font-medium\">Selecione uma entrega para conferência</p>\n          <p className=\"text-sm text-slate-500\">\n            O atalho do launchpad não envia entrega pré-selecionada; escolha abaixo ou abra pela listagem de entregas.\n          </p>\n          {!contextoBaseValido && (\n            <p className=\"text-amber-700 text-sm\">Selecione Grupo e Empresa antes de conferir.</p>\n          )}\n          {!canConcluirSeparacao && (\n            <p className=\"text-red-600 text-sm\">Sem permissão para Separação/Conferência.</p>\n          )}\n          {candidatas.length === 0 ? (\n            <p className=\"text-gray-500\">Nenhuma entrega candidata no contexto atual.</p>\n          ) : (\n            <div className=\"space-y-2 max-h-[60vh] overflow-auto\">\n              {candidatas.map((e) => {\n                const pedidoRel = (Array.isArray(pedidosCandidatos) ? pedidosCandidatos : [])\n                  .find((p) => p?.id && (p.id === e.pedido_id || p.id === e.pedidoId));\n                const label = e.numero_entrega || e.numero_pedido || e.id;\n                return (\n                  <Button\n                    key={e.id}\n                    type=\"button\"\n                    variant=\"outline\"\n                    className=\"w-full justify-start\"\n                    disabled={!contextoBaseValido || !canConcluirSeparacao}\n                    data-action=\"separacao-selecionar-entrega\"\n                    onClick={() => setEntregaIdSelecionada(e.id)}\n                  >\n                    <Package className=\"w-4 h-4 mr-2\" />\n                    {label}\n                    {pedidoRel?.cliente_nome ? ` · ${pedidoRel.cliente_nome}` : \"\"}\n                    {e.status ? ` · ${e.status}` : \"\"}\n                  </Button>\n                );\n              })}\n            </div>\n          )}\n          {onClose && (\n            <Button type=\"button\" variant=\"ghost\" onClick={onClose}>Fechar</Button>\n          )}\n        </div>\n      </div>\n    );\n  }\n",
    "  if (!dadosParaSeparacao) {\n    return <p className=\"text-gray-500\">Nenhum dado encontrado.</p>;\n  }"
  ]
];

/** #591 — Funil Avançado queryKey com groupId/escopo (paridade Funil IA). */
const funilAvancadoScopeEdits = [
  [
    "  const groupId = empresaAtual?.group_id || empresaAtual?.grupo_id || null;\n  const { data: oportunidades = [] } = useQuery({\n    queryKey: ['oportunidades', groupId, empresaAtual?.id, estaNoGrupo ? 'grupo' : 'empresa'],\n    queryFn: () => filtrarPorContexto('Oportunidade', {}, '-created_date', 200),\n    enabled: contextoPronto,\n  });\n",
    "  const { data: oportunidades = [] } = useQuery({\n    queryKey: ['oportunidades', empresaAtual?.id],\n    queryFn: () => filtrarPorContexto('Oportunidade', {}, '-created_date', 200),\n    enabled: contextoPronto,\n  });\n",
  ],
];

const corporateCountEdits = [
  [
    "import React, { useEffect, useState } from \"react\";\nimport { base44, getHttpProdutoApi, isHttpBackendMode, isHttpProdutoEnabled } from \"@/api/base44Client\";\nimport { HTTP_CONTEXT_CHANGED, readErpHttpSession } from \"@/api/erpHttpSession\";\nimport { central360SessionKey } from \"@/api/httpApiClient\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { useQuery } from \"@tanstack/react-query\";\nimport { Card, CardContent, CardHeader, CardTitle } from \"@/components/ui/card\";\n",
    "import React, { useState } from \"react\";\nimport { base44 } from \"@/api/base44Client\";\nimport { useQuery } from \"@tanstack/react-query\";\nimport { Card, CardContent, CardHeader, CardTitle } from \"@/components/ui/card\";\n"
  ],
  [
    "\nexport default function DashboardCorporativo() {\n  const { grupoAtual, empresaAtual, empresasDoGrupo, estaNoGrupo } = useContextoGrupoEmpresa();\n  \n  const [periodoSelecionado, setPeriodoSelecionado] = useState(\"mes_atual\");\n  const [empresaSelecionada, setEmpresaSelecionada] = useState(\"todas\");\n  const [activeTab, setActiveTab] = useState(\"visao-geral\");\n\n  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();\n  const [contextEpoch, setContextEpoch] = useState(0);\n  useEffect(() => {\n    if (!isHttpBackendMode) return;\n    const refresh = () => setContextEpoch(value => value + 1);\n    window.addEventListener(HTTP_CONTEXT_CHANGED, refresh);\n    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, refresh);\n  }, []);\n\n  const sessaoProdutos = isHttpBackendMode ? readErpHttpSession() : null;\n  const grupoProdutos = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;\n  const empresaProdutos = estaNoGrupo ? null : empresaAtual?.id || null;\n  const contextoProdutosConfirmado = Boolean(grupoProdutos && (estaNoGrupo || empresaProdutos)\n    && sessaoProdutos?.token && sessaoProdutos.actorId && sessaoProdutos.groupId === grupoProdutos\n    && (sessaoProdutos.empresaId || null) === empresaProdutos);\n  const podeConsultarProdutos = !isHttpBackendMode || (\n    isHttpProdutoEnabled && contextoProdutosConfirmado && !carregandoPermissoes\n    && hasPermission(\"Dashboard\", [\"Corporativo\"], \"visualizar\")\n    && (empresaSelecionada === \"todas\" || empresaSelecionada === empresaProdutos)\n  );\n\n  // Calcular datas baseado no período\n",
    "\nexport default function DashboardCorporativo() {\n  const { grupoAtual, empresasDoGrupo, estaNoGrupo } = useContextoGrupoEmpresa();\n  \n  const [periodoSelecionado, setPeriodoSelecionado] = useState(\"mes_atual\");\n  const [empresaSelecionada, setEmpresaSelecionada] = useState(\"todas\");\n  const [activeTab, setActiveTab] = useState(\"visao-geral\");\n\n  // Calcular datas baseado no período\n"
  ],
  [
    "  });\n\n  const { data: clientes = [], isError: erroClientes, isPending: carregandoClientes } = useQuery({\n    queryKey: ['clientes-dashboard', grupoAtual?.id],\n    queryFn: () => estaNoGrupo\n      ? base44.entities.Cliente.filter({ group_id: grupoAtual?.id }, '-created_date', 9999)\n      : base44.entities.Cliente.list('-created_date', 9999),\n  });\n\n",
    "  });\n\n  const { data: clientes = [] } = useQuery({\n    queryKey: ['clientes-dashboard', grupoAtual?.id],\n    queryFn: () => estaNoGrupo\n      ? base44.entities.Cliente.filter({ group_id: grupoAtual?.id }, '-created_date', 9999)\n      : base44.entities.Cliente.list('-created_date', 9999),\n  });\n\n  const { data: totalClientes = 0 } = useQuery({\n    queryKey: ['clientes-count-corp', grupoAtual?.id],\n    queryFn: async () => {\n      try {\n        const response = await base44.functions.invoke('countEntities', {\n          entityName: 'Cliente',\n          filter: estaNoGrupo ? { group_id: grupoAtual?.id } : {}\n        });\n        return response.data?.count || clientes.length;\n      } catch {\n        return clientes.length;\n      }\n    },\n    staleTime: 60000,\n    retry: 1\n  });\n\n"
  ],
  [
    "  });\n\n  const { data: produtos = [], isError: erroProdutos, isPending: carregandoProdutos } = useQuery({\n    queryKey: ['produtos-dashboard', grupoAtual?.id],\n    enabled: !isHttpBackendMode,\n    queryFn: () => estaNoGrupo\n",
    "  });\n\n  const { data: produtos = [] } = useQuery({\n    queryKey: ['produtos-dashboard', grupoAtual?.id],\n    queryFn: () => estaNoGrupo\n"
  ],
  [
    "  });\n\n  const { data: totalProdutos, isError: erroTotalProdutos, isPending: carregandoTotalProdutos } = useQuery({\n    queryKey: ['produtos-count-corp', grupoProdutos, empresaProdutos, sessaoProdutos?.actorId,\n      central360SessionKey(sessaoProdutos?.token), contextEpoch],\n    enabled: podeConsultarProdutos,\n    queryFn: async ({ signal }) => {\n      const assertContext = () => {\n        const current = readErpHttpSession();\n        if (!current || signal.aborted || current.token !== sessaoProdutos?.token\n            || current.groupId !== grupoProdutos || current.actorId !== sessaoProdutos?.actorId\n            || (current.empresaId || null) !== empresaProdutos) throw new Error('CONTEXT_CHANGED');\n      };\n      let count;\n      if (isHttpBackendMode) {\n        assertContext();\n        const page = await getHttpProdutoApi().listCatalogPage({ limit: 1, offset: 0, signal });\n        assertContext();\n        count = page?.meta?.total;\n      } else {\n        const response = await base44.functions.invoke('countEntities', {\n          entityName: 'Produto',\n          filter: estaNoGrupo ? { group_id: grupoAtual?.id } : {},\n        });\n        count = response?.data?.count;\n      }\n      if (!Number.isSafeInteger(count) || count < 0) throw new Error('READ_COUNT_UNAVAILABLE');\n      return count;\n    },\n    staleTime: 60000,\n    retry: 1,\n  });\n\n",
    "  });\n\n  const { data: totalProdutos = 0 } = useQuery({\n    queryKey: ['produtos-count-corp', grupoAtual?.id],\n    queryFn: async () => {\n      try {\n        const response = await base44.functions.invoke('countEntities', {\n          entityName: 'Produto',\n          filter: estaNoGrupo ? { group_id: grupoAtual?.id } : {}\n        });\n        return response.data?.count || produtos.length;\n      } catch {\n        return produtos.length;\n      }\n    },\n    staleTime: 60000,\n    retry: 1\n  });\n\n"
  ],
  [
    "\n  // KPIs Operacionais Consolidados\n  const clientesAtivos = erroClientes || clientes.length >= 9999 ? null : clientes.filter(c => {\n    const daEmpresa = empresaSelecionada === \"todas\" || c.empresa_id === empresaSelecionada;\n    return c.status === 'Ativo' && daEmpresa;\n  }).length;\n\n  const usaContagemProdutos = isHttpBackendMode || empresaSelecionada === \"todas\";\n  const produtosAtivos = usaContagemProdutos\n    ? !podeConsultarProdutos || erroTotalProdutos ? null : totalProdutos\n    : erroProdutos || produtos.length >= 9999\n      ? null\n      : produtos.filter(p => p.empresa_id === empresaSelecionada && p.status === 'Ativo').length;\n  const carregandoContagemProdutos = usaContagemProdutos ? podeConsultarProdutos && carregandoTotalProdutos : carregandoProdutos;\n\n  const valorEstoqueTotal = produtos\n",
    "\n  // KPIs Operacionais Consolidados\n  const clientesAtivos = clientes.filter(c => {\n    const daEmpresa = empresaSelecionada === \"todas\" || c.empresa_id === empresaSelecionada;\n    return c.status === 'Ativo' && daEmpresa;\n  }).length;\n\n  const produtosAtivos = empresaSelecionada === \"todas\" \n    ? totalProdutos \n    : produtos.filter(p => p.empresa_id === empresaSelecionada && p.status === 'Ativo').length;\n\n  const valorEstoqueTotal = produtos\n"
  ],
  [
    "                </CardHeader>\n                <CardContent>\n                  <div className=\"text-3xl font-bold text-blue-600\">{carregandoClientes ? \"Carregando\" : clientesAtivos ?? \"Indisponível\"}</div>\n                  <p className=\"text-xs text-slate-500 mt-1\">em todas as empresas</p>\n                </CardContent>\n",
    "                </CardHeader>\n                <CardContent>\n                  <div className=\"text-3xl font-bold text-blue-600\">{clientesAtivos}</div>\n                  <p className=\"text-xs text-slate-500 mt-1\">em todas as empresas</p>\n                </CardContent>\n"
  ],
  [
    "              <Card className=\"border-0 shadow-md\">\n                <CardHeader className=\"flex flex-row items-center justify-between pb-2\">\n                  <CardTitle className=\"text-sm font-medium text-slate-600\">{!isHttpBackendMode && empresaSelecionada === \"todas\" ? \"Produtos Cadastrados\" : \"Produtos Ativos\"}</CardTitle>\n                  <Box className=\"w-5 h-5 text-indigo-600\" />\n                </CardHeader>\n                <CardContent>\n                  <div className=\"text-3xl font-bold text-indigo-600\">{carregandoContagemProdutos ? \"Carregando\" : produtosAtivos ?? \"Indisponível\"}</div>\n                  <p className=\"text-xs text-slate-500 mt-1\">no catálogo consolidado</p>\n                </CardContent>\n",
    "              <Card className=\"border-0 shadow-md\">\n                <CardHeader className=\"flex flex-row items-center justify-between pb-2\">\n                  <CardTitle className=\"text-sm font-medium text-slate-600\">Produtos Ativos</CardTitle>\n                  <Box className=\"w-5 h-5 text-indigo-600\" />\n                </CardHeader>\n                <CardContent>\n                  <div className=\"text-3xl font-bold text-indigo-600\">{produtosAtivos}</div>\n                  <p className=\"text-xs text-slate-500 mt-1\">no catálogo consolidado</p>\n                </CardContent>\n"
  ]
];

const corporateCanonicalSummaryEdits = [
    ["import { fetchOfficialPedidoResumo, isErpSessionAlignedWithDashboardContext } from \"@/components/dashboard/dashboardPedidoResumoClient\";\nimport { normalizePedidoResumoContract } from \"@/components/lib/dashboardKpiPolicy\";\n", ""],
    ["    const dateLocal = (date) => [\n      date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),\n    ].join('-');\n    return {\n      dataInicio: dataInicio.toISOString().split('T')[0], dataFim: dataFim.toISOString().split('T')[0],\n      inicioResumo: dateLocal(dataInicio), fimResumo: dateLocal(dataFim),\n    };\n", "    return { dataInicio: dataInicio.toISOString().split('T')[0], dataFim: dataFim.toISOString().split('T')[0] };\n"],
    ["  const { dataInicio, dataFim, inicioResumo, fimResumo } = getDateRange();\n\n  const pedidoScope = {\n    groupId: grupoProdutos,\n    empresaId: empresaProdutos,\n    scopeType: estaNoGrupo ? 'grupo' : 'empresa',\n  };\n  const podeVerResumo = !carregandoPermissoes && hasPermission(\"Dashboard\", [\"Corporativo\"], \"visualizar\");\n  const resumoNoContexto = isHttpBackendMode && estaNoGrupo && podeVerResumo\n    && isErpSessionAlignedWithDashboardContext(sessaoProdutos, pedidoScope);\n  const resumoQuery = useQuery({\n    queryKey: ['pedidos-resumo-corp', pedidoScope.groupId, pedidoScope.empresaId, pedidoScope.scopeType,\n      sessaoProdutos?.actorId, central360SessionKey(sessaoProdutos?.token), contextEpoch, inicioResumo, fimResumo],\n    enabled: resumoNoContexto,\n    retry: false,\n    queryFn: ({ signal }) => fetchOfficialPedidoResumo({\n      ...pedidoScope, range: { data_inicio: inicioResumo, data_fim: fimResumo }, signal,\n    }),\n  });\n  const resumoOficial = resumoNoContexto && !resumoQuery.isError\n    ? normalizePedidoResumoContract(resumoQuery.data, pedidoScope)\n    : null;\n  const empresaFiltrada = empresaSelecionada !== 'todas';\n  const resumoEmpresa = empresaFiltrada && estaNoGrupo\n    ? resumoOficial?.empresas?.find(item => item.empresa_id === empresaSelecionada)\n    : null;\n  const selecaoForaDoEscopo = empresaFiltrada && (estaNoGrupo\n    ? Boolean(resumoOficial && !resumoEmpresa) : empresaSelecionada !== empresaProdutos);\n  const resumoVisivel = !selecaoForaDoEscopo && resumoOficial;\n  const statusResumo = /** @type {{ status?: number } | null} */ (resumoQuery.error)?.status;\n  const estadoResumo = carregandoPermissoes || (resumoNoContexto && resumoQuery.isPending)\n    ? 'Carregando'\n    : !podeVerResumo || selecaoForaDoEscopo || [401, 403].includes(statusResumo)\n      ? 'Acesso restrito'\n      : 'Indisponível';\n", "  const { dataInicio, dataFim } = getDateRange();\n"],
    ["  const valorKpi = isHttpBackendMode ? resumoEmpresa?.valor_total ?? resumoVisivel?.totalVendas : totalVendas;\n  const pedidosKpi = isHttpBackendMode ? resumoEmpresa?.quantidade ?? resumoVisivel?.quantidade : totalPedidos;\n  const ticketKpi = isHttpBackendMode ? resumoEmpresa?.ticket_medio ?? resumoVisivel?.ticketMedio : ticketMedio;\n", ""],
    ["  const resumoComparativo = resumoVisivel?.empresas?.filter(\n    item => !empresaFiltrada || item.empresa_id === empresaSelecionada,\n  );\n  const dadosEmpresa = (isHttpBackendMode\n    ? (resumoComparativo ?? []).map(item => ({\n      empresa: empresasDoGrupo.find(empresa => empresa.id === item.empresa_id)?.nome_fantasia || item.empresa_id,\n      valor: item.valor_total,\n    }))\n    : Object.entries(faturamentoPorEmpresa).map(([empresa, valor]) => ({ empresa, valor }))\n  ).sort((a, b) => b.valor - a.valor);\n  const totalDistribuicao = dadosEmpresa.reduce((soma, item) => soma + item.valor, 0);\n", "  const dadosEmpresa = Object.entries(faturamentoPorEmpresa)\n    .map(([empresa, valor]) => ({ empresa, valor }))\n    .sort((a, b) => b.valor - a.valor);\n"],
    ["  const empresasComparadas = isHttpBackendMode\n    ? empresasDoGrupo.filter(empresa => resumoComparativo?.some(item => item.empresa_id === empresa.id))\n    : empresasDoGrupo;\n  const performancePorEmpresa = empresasComparadas.map(empresa => {\n    const resumo = resumoComparativo?.find(item => item.empresa_id === empresa.id);\n", "  const performancePorEmpresa = empresasDoGrupo.map(empresa => {\n"],
    ["      faturamento: resumo?.valor_total ?? valorTotal,\n      pedidos: resumo?.quantidade ?? qtdPedidos,\n", "      faturamento: valorTotal,\n      pedidos: qtdPedidos,\n"],
    ["                        {typeof valorKpi === 'number' ? `R$ ${valorKpi.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : estadoResumo}\n", "                        R$ {totalVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n"],
    ["                      <p className=\"text-xs text-blue-600 mt-1\">{typeof pedidosKpi === 'number' ? `${pedidosKpi} pedidos` : null}</p>\n", "                      <p className=\"text-xs text-blue-600 mt-1\">{totalPedidos} pedidos</p>\n"],
    ["                        {typeof ticketKpi === 'number' ? `R$ ${ticketKpi.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : estadoResumo}\n", "                        R$ {ticketMedio.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n"],
    ["                  {isHttpBackendMode && !resumoComparativo && <p role=\"status\">{estadoResumo}</p>}\n                  <ResponsiveContainer width=\"100%\" height={300}>\n", "                  <ResponsiveContainer width=\"100%\" height={300}>\n"],
    ["                {isHttpBackendMode && !resumoComparativo && <p role=\"status\">{estadoResumo}</p>}\n                <ResponsiveContainer width=\"100%\" height={350}>\n", "                <ResponsiveContainer width=\"100%\" height={350}>\n"],
    ["                      label={({ empresa, valor }) => totalDistribuicao > 0\n                        ? `${empresa}: ${((valor / totalDistribuicao) * 100).toFixed(1)}%` : ''}\n", "                      label={({ empresa, valor }) => `${empresa}: ${((valor / totalVendas) * 100).toFixed(1)}%`}\n"],
    ["                  {isHttpBackendMode && !resumoComparativo && <p role=\"status\">{estadoResumo}</p>}\n                  {performancePorEmpresa.map((empresa, index) => (\n", "                  {performancePorEmpresa.map((empresa, index) => (\n"],
];

const corporateClientEdits = [
  [
    "import { base44, countHttpClientes, getHttpProdutoApi, isHttpBackendMode, isHttpClienteListMode, isHttpProdutoEnabled } from \"@/api/base44Client\";\nimport { useCadastroHttpKpi } from \"@/components/lib/useCadastroHttpKpi\";",
    "import { base44, getHttpProdutoApi, isHttpBackendMode, isHttpProdutoEnabled } from \"@/api/base44Client\";"
  ],
  [
    "function ClientesAtivosGrupo({ groupId }) {\n  const { data, status } = useCadastroHttpKpi('ClienteAtivoCorporativo', {\n    enabled: true, groupId, empresaId: null,\n  }, signal => countHttpClientes({ ativo: true }, signal));\n  if (data != null) return data;\n  if (status === '…') return 'Carregando';\n  return status === 'Acesso restrito' ? status : 'Indisponível';\n}\n\nexport default function DashboardCorporativo() {",
    "export default function DashboardCorporativo() {"
  ],
  [
    "    queryKey: ['clientes-dashboard', grupoAtual?.id],\n    enabled: !isHttpBackendMode,",
    "    queryKey: ['clientes-dashboard', grupoAtual?.id],"
  ],
  [
    "  const estadoClientesHttp = carregandoPermissoes ? 'Carregando'\n    : !podeVerResumo || !hasPermission('Cadastros', 'cliente', 'visualizar') ? 'Acesso restrito'\n    : !isHttpClienteListMode || !resumoNoContexto || empresaFiltrada ? 'Indisponível'\n    : null;\n  const clientesAtivos = isHttpBackendMode || erroClientes || clientes.length >= 9999 ? null : clientes.filter(c => {",
    "  const clientesAtivos = erroClientes || clientes.length >= 9999 ? null : clientes.filter(c => {"
  ],
  [
    "                  <div className=\"text-3xl font-bold text-blue-600\">\n                    {isHttpBackendMode\n                      ? estadoClientesHttp ?? <ClientesAtivosGrupo groupId={grupoProdutos} />\n                      : carregandoClientes ? \"Carregando\" : clientesAtivos ?? \"Indisponível\"}\n                  </div>\n                  <p className=\"text-xs text-slate-500 mt-1\">{empresaFiltrada ? \"na empresa selecionada\" : \"em todas as empresas\"}</p>",
    "                  <div className=\"text-3xl font-bold text-blue-600\">{carregandoClientes ? \"Carregando\" : clientesAtivos ?? \"Indisponível\"}</div>\n                  <p className=\"text-xs text-slate-500 mt-1\">em todas as empresas</p>"
  ]
];

export function primitiveUiBoundaryRemainder(file, source) {
  if (file === 'src/pages/DashboardCorporativo.jsx' && corporateClientEdits.some(([after]) => source.includes(after))) {
    for (const [after, before] of corporateClientEdits) {
      assert.equal(source.split(after).length, 2, 'Exact corporate active customer edit required');
      source = source.replace(after, () => before);
    }
  }
  if (file === 'src/pages/DashboardCorporativo.jsx' && source.includes('const estoqueCompleto')) {
    const stockCompletenessEdits = [
    [
        "  const estoqueCompleto = !isHttpBackendMode && !carregandoProdutos && !erroProdutos && produtos.length < 9999;\n  const estadoEstoque = !isHttpBackendMode && carregandoProdutos ? \"Carregando\" : \"Indisponível\";\n  const valorEstoqueTotal = produtos",
        "  const valorEstoqueTotal = produtos"
    ],
    [
        "{estoqueCompleto ? `R$ ${(valorEstoqueTotal / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}k` : estadoEstoque}",
        "R$ {(valorEstoqueTotal / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}k"
    ],
    [
        "{estoqueCompleto ? produtosEmpresa.length : estadoEstoque}",
        "{produtosEmpresa.length}"
    ],
    [
        "{estoqueCompleto ? `R$ ${(valorEstoque / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}k` : estadoEstoque}",
        "R$ {(valorEstoque / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}k"
    ],
    [
        "{estoqueCompleto ? produtosBaixo : estadoEstoque}",
        "{produtosBaixo}"
    ]
];
    for (const [after, before] of stockCompletenessEdits) {
      assert.equal(source.split(after).length - 1, 1, 'Exact corporate stock completeness edit required');
      source = source.replace(after, () => before);
    }
  }

  if (file === 'src/pages/DashboardCorporativo.jsx') {
    for (const [after, before] of corporateCanonicalSummaryEdits) {
      assert.equal(source.split(after).length - 1, 1, 'Exact corporate summary edit required');
      source = source.replace(after, () => before);
    }
  }
  if (file === 'src/pages/DashboardCorporativo.jsx') {
    const orderValueLabels = [
      ['font-medium">Valor dos pedidos</p>', 'font-medium">Faturamento Total</p>'],
      ['\n                    Valor dos pedidos por empresa\n', '\n                    Faturamento por Empresa\n'],
      ['Distribuição do valor dos pedidos (%)', 'Distribuição de Faturamento (%)'],
      ['text-slate-500">Valor dos pedidos</p>', 'text-slate-500">Faturamento</p>'],
    ];
    for (const [after, before] of orderValueLabels) {
      assert.equal(source.split(after).length - 1, 1, 'Exact corporate order value label required');
      source = source.replace(after, () => before);
    }
  }
  if (file === 'src/pages/DashboardCorporativo.jsx' && source.includes('carregandoTotalProdutos')) {
    for (const [after, before] of corporateCountEdits) {
      if (source.split(after).length !== 2) throw new Error('Exact corporate count edit required');
      source = source.replace(after, () => before);
    }
  }

  if (file === 'src/components/comercial/MonitoramentoCanaisRealtime.jsx') {
    source = monitoramentoCanaisScopeRemainder(source);
  }
  if (file === 'src/pages/Relatorios.jsx') for (const [after,before] of reportRecoveryEdits) {
    assert.equal(source.split(after).length-1,1,'Exact authorized #348 recovery hunk');
    source=source.replace(after,before);
  }
  if (file === 'src/components/expedicao/SeparacaoConferencia.jsx') for (const [after,before] of separacaoAceiteRecoveryEdits) {
    assert.equal(source.split(after).length-1,1,'Exact authorized #591 separacao aceite hunk');
    source=source.replace(after,before);
  }
  if (file === 'src/components/crm/FunilVendasAvancado.jsx') {
    // runtimeProofSource canônica CRLF; peels usam \n.
    const hadCrlf = source.includes('\r\n');
    let next = source.replace(/\r\n/g, '\n');
    for (const [after, before] of funilAvancadoScopeEdits) {
      assert.equal(next.split(after).length - 1, 1, 'Exact authorized #591 funil avancado scope hunk');
      next = next.replace(after, before);
    }
    source = hadCrlf ? next.replace(/\n/g, '\r\n') : next;
  }
  const edits = primitiveUiEdits[file]; if (!edits) return source;
  for (const [after, before, count] of edits) {
    assert.equal(source.split(after).length - 1, count, `Exact stage45 boundary count: ${file}: ${after}`);
    source = source.split(after).join(before);
  }
  return source;
}
