import assert from 'node:assert/strict';
import { centralAprovacoesFollowupRemainder } from './centralAprovacoesFollowupRemainder.js';

const invalidateCall = [
  'invalidateCaixaOrdensLiquidacaoQueries(queryClient);',
  "queryClient.invalidateQueries({ queryKey: ['caixa-ordens-liquidacao'] });",
];
const invalidateCallDouble = [
  'invalidateCaixaOrdensLiquidacaoQueries(queryClient);',
  'queryClient.invalidateQueries({ queryKey: ["caixa-ordens-liquidacao"] });',
];

const ACCESS = 'src/components/financeiro/financeiroLaunchpadAccess.js';
const ACCESS_ANCESTRAL_TAIL = '  return { cancelledRoots, removedPrevious };\n}\n';

/**
 * Peels do lote Aprovações/Liquidações fail-closed: helper de invalidação +
 * exports de contagem no launchpad. Restaura bytes ancestrais para peels.
 */
export const financeiroPendentesInvalidationHunks = {
  'src/components/financeiro/ContasPagarTab.jsx': [
    [
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
  invalidateCaixaOrdensLiquidacaoQueries,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
    ],
    invalidateCall,
  ],
  'src/components/financeiro/ContasReceberTab.jsx': [
    [
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
  invalidateCaixaOrdensLiquidacaoQueries,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
    ],
    invalidateCall,
  ],
  'src/components/financeiro/SimularPagamentoModal.jsx': [
    [
      'import { invalidateCaixaOrdensLiquidacaoQueries } from "@/components/financeiro/financeiroLaunchpadAccess";\n',
      '',
    ],
    invalidateCall,
  ],
  'src/components/financeiro/EnviarParaCaixa.jsx': [
    [
      'import { invalidateCaixaOrdensLiquidacaoQueries } from "@/components/financeiro/financeiroLaunchpadAccess";\n',
      '',
    ],
    invalidateCall,
  ],
  'src/components/financeiro/caixa-central/OrdensLiquidacaoPendentes.jsx': [
    [
      "import { executeCaixaOrdemCancelamento, executeOrdensPendentesLiquidacao } from '@/components/financeiro/caixaCentralQueryPolicy';\n",
      '',
    ],
    [
      `      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error("Sem contexto ou permissao para liquidar.");
      if (ordem.tipo_operacao === 'Recebimento' && !podeReceber) throw new Error("Sem permissao para receber titulo.");
      if (ordem.tipo_operacao === 'Pagamento' && !podePagar) throw new Error("Sem permissao para pagar titulo.");
      await executeOrdensPendentesLiquidacao({
        ordem,
        filterInContext,
        updateInContext,
        user,
        groupId,
        empresaId,
        dados,
      });
      return ordem;
`,
      '      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error("Sem contexto ou permissao para liquidar.");\n'
      + ' '.repeat(6) + '\n'
      + `      if (ordem.titulos_vinculados && ordem.titulos_vinculados.length > 0) {
        for (const titulo of ordem.titulos_vinculados) {
          if (ordem.tipo_operacao === 'Recebimento') {
            if (!podeReceber) throw new Error("Sem permissao para receber titulo.");
            await updateInContext('ContaReceber', titulo.titulo_id, {
              group_id: ordem.group_id || groupId,
              grupo_id: ordem.grupo_id || ordem.group_id || groupId,
              empresa_id: ordem.empresa_id || empresaId,
              status: 'Recebido',
              data_recebimento: new Date().toISOString(),
              valor_recebido: titulo.valor_titulo,
              forma_recebimento: dados.forma_pagamento
            });
          } else if (ordem.tipo_operacao === 'Pagamento') {
            if (!podePagar) throw new Error("Sem permissao para pagar titulo.");
            await updateInContext('ContaPagar', titulo.titulo_id, {
              group_id: ordem.group_id || groupId,
              grupo_id: ordem.grupo_id || ordem.group_id || groupId,
              empresa_id: ordem.empresa_id || empresaId,
              status: 'Pago',
              data_pagamento: new Date().toISOString(),
              valor_pago: titulo.valor_titulo,
              forma_pagamento: dados.forma_pagamento
            });
          }
        }
      }

      await updateInContext('CaixaOrdemLiquidacao', ordemId, {
        group_id: ordem.group_id || groupId,
        grupo_id: ordem.grupo_id || ordem.group_id || groupId,
        empresa_id: ordem.empresa_id || empresaId,
        status: "Liquidado",
        data_processamento: new Date().toISOString(),
        usuario_processou_id: dados.usuario_id,
        detalhes_processamento: {
          forma_pagamento: dados.forma_pagamento,
          observacoes: dados.observacoes,
          usuario: user?.full_name || user?.email
        }
      });
      return ordem;
`,
    ],
    [
      `import {
  buildFinanceiroQueryScopeKey,
  invalidateCaixaOrdensLiquidacaoQueries,
  ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
  resolveOrdensLiquidacaoCoverage,
  resolveOrdensLiquidacaoDetailState,
} from '@/components/financeiro/financeiroLaunchpadAccess';
`,
      '',
    ],
    [
      `  const {
    filterInContext,
    empresaAtual,
    grupoAtual,
    updateInContext,
    contexto,
    estaNoGrupo,
  } = useContextoVisual();
`,
      `  const { filterInContext, empresaAtual, grupoAtual, updateInContext } = useContextoVisual();
`,
    ],
    [
      `  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  // Prefixo de escopo: Empresa sem seleção não reutiliza a chave de Grupo (\`g:\`).
  const scopeKey = buildFinanceiroQueryScopeKey({ groupId, empresaId });
  const contextKey = \`\${contexto || 'n/a'}:\${scopeKey}\`;
  const contextoValido = (contexto === 'grupo' || estaNoGrupo)
    ? Boolean(groupId)
    : Boolean(groupId && empresaId);
`,
      `  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextKey = empresaAtual?.id || groupId || "sem-contexto";
  const contextoValido = contextKey !== "sem-contexto";
`,
    ],
    [
      `    },
    onError: (error) => {
      invalidateCaixaOrdensLiquidacaoQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
      queryClient.invalidateQueries({ queryKey: ['contasPagar'] });
      toast({ title: error?.message || "Não foi possível liquidar.", variant: "destructive" });
    },
`,
      '    }\n',
    ],
    [...invalidateCall, 2],
    [
      "  // Filtro Pendente no servidor: 100 liquidadas + 1 pendente não pode sumir na página.\n  // Erro/consulta falha ≠ lista vazia (launchpad mostra —; detalhe não inventa “Nenhuma ordem”).\n  const {\n    data: ordensLiquidacao,\n    isLoading,\n    isError: ordensErro,\n    isSuccess: ordensOk,\n  } = useQuery({\n    queryKey: ['caixa-ordens-liquidacao', contextKey, 'Pendente', ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT],\n    queryFn: () => filterInContext(\n      'CaixaOrdemLiquidacao',\n      { status: 'Pendente' },\n      '-created_date',\n      ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,\n      'empresa_id',\n      { persistSort: false },\n    ),\n    enabled: contextoValido,\n  });",
      "  const { data: ordensLiquidacao = [], isLoading } = useQuery({\n    queryKey: ['caixa-ordens-liquidacao', contextKey],\n    queryFn: () => filterInContext('CaixaOrdemLiquidacao', {}, '-created_date'),\n    enabled: contextoValido\n  });",
    ],
    [
      "      const ordem = (Array.isArray(ordensLiquidacao) ? ordensLiquidacao : []).find(o => o.id === ordemId);\n",
      "      const ordem = ordensLiquidacao.find(o => o.id === ordemId);\n",
      2,
    ],
    [
      "      if (!ordem || (ordem.status !== 'Pendente' && ordem.status_ordem !== 'Pendente')) {\n        throw new Error('Ordem fora da lista pendente visível.');\n      }\n",
      '',
    ],
    [
      "      await executeCaixaOrdemCancelamento({\n        ordem,\n        filterInContext,\n        updateInContext,\n        user,\n        groupId,\n        empresaId,\n      });\n",
      "      await updateInContext('CaixaOrdemLiquidacao', ordemId, {\n        group_id: ordem?.group_id || groupId,\n        grupo_id: ordem?.grupo_id || ordem?.group_id || groupId,\n        empresa_id: ordem?.empresa_id || empresaId,\n        status: \"Cancelado\",\n        data_cancelamento: new Date().toISOString(),\n        usuario_cancelou_id: user?.id || null,\n        usuario_cancelou: user?.full_name || user?.email\n      });\n",
    ],
    [
      `  const listaOrdens = Array.isArray(ordensLiquidacao) ? ordensLiquidacao : [];
  const ordensPendentes = listaOrdens.filter(
    (o) => o.status === 'Pendente' || o.status_ordem === 'Pendente',
  );
  const detalheEstado = resolveOrdensLiquidacaoDetailState({
    contextoValido,
    isLoading,
    isError: ordensErro,
    isSuccess: ordensOk,
    rows: listaOrdens,
  });
  const cobertura = resolveOrdensLiquidacaoCoverage({
    rowCount: ordensPendentes.length,
    listLimit: ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
  });

  if (detalheEstado === 'loading') {
    return (
      <Card>
        <CardContent className="p-12 text-center text-slate-500">
          Carregando ordens...
        </CardContent>
      </Card>
    );
  }

  if (detalheEstado === 'unavailable') {
    return (
      <Card data-action="ordens-liquidacao-indisponivel">
        <CardHeader className="bg-orange-50 border-b">
          <CardTitle className="text-orange-900 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Ordens Pendentes de Liquidação (—)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-12 text-center text-slate-600">
          <p>Lista de liquidações pendentes indisponível.</p>
          <p className="text-sm text-slate-500 mt-2">Erro ou contexto ausente ≠ nenhuma ordem.</p>
        </CardContent>
      </Card>
    );
  }
`,
      `  const ordensPendentes = ordensLiquidacao.filter(o => o.status === "Pendente");

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-12 text-center text-slate-500">
          Carregando ordens...
        </CardContent>
      </Card>
    );
  }
`,
    ],
    [
      `          <CardTitle className="text-orange-900 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Ordens Pendentes de Liquidação ({cobertura.titleCount})
            {cobertura.badge ? (
              <Badge variant="outline" className="ml-2 text-xs border-amber-300 text-amber-800" data-action="ordens-liquidacao-amostra">
                {cobertura.badge}
              </Badge>
            ) : null}
          </CardTitle>
          {cobertura.amostraLimitada ? (
            <p className="text-xs text-amber-800 mt-2" data-action="ordens-liquidacao-cobertura">
              Página no teto de {ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT}: ranking/contagem são amostra — pode haver mais pendentes.
            </p>
          ) : null}
`,
      `          <CardTitle className="text-orange-900 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Ordens Pendentes de Liquidação ({ordensPendentes.length})
          </CardTitle>
`,
    ],
    [
      '{detalheEstado === \'empty\' && (\n            <div className="text-center py-12 text-slate-500" data-action="ordens-liquidacao-vazio">',
      '{ordensPendentes.length === 0 && (\n            <div className="text-center py-12 text-slate-500">',
    ],
  ],
  'src/components/financeiro/caixa-central/LiquidarReceberPagar.jsx': [
    [
      'import { invalidateCaixaOrdensLiquidacaoQueries } from "@/components/financeiro/financeiroLaunchpadAccess";\n',
      '',
    ],
    invalidateCallDouble,
  ],
  [ACCESS]: [
    [
      `  'caixa-ordens-liquidacao',
  'caixa-ordens-liquidacao-pendentes',
  'pedidos-pendentes-aprovacao',
  'extratos',`,
      `  'caixa-ordens-liquidacao',
  'extratos',`,
    ],
  ],
  'src/components/comercial/CentralAprovacoesManager.jsx': [
    [
      'import { pedidoDecisionSortMs } from "@/api/localEntityReadApi";\n',
      '',
    ],
    [
      `  // Filtrar status_aprovacao no servidor antes do limite 500 (pendente após 500 aprovados não some).
  // Aprovados/negados: ordenar por data_aprovacao no servidor — pedido antigo com decisão recente não some no teto 500.
  // Sem persistir sort: consultas paralelas + finally de restore sequestravam sort_Pedido (usePersistedSort).
  const pedidoScopeFilter = empresaContextoId ? { empresa_id: empresaContextoId } : {};
  const filterPedidoSemPersistirSort = (criterios, order, limit) =>
    filterInContext('Pedido', criterios, order, limit, 'empresa_id', { persistSort: false });
  const { data: pedidosPendentes = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosAprovados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosNegados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });

  // Listas separadas: mesclar e ordenar por data para o histórico (senão 20 aprovados escondem negados recentes).
  // Mesma regra do sort local antes do teto 500: data_aprovacao → updated_date → created_date.
  const historicoAprovacoesDesconto = [...pedidosAprovados, ...pedidosNegados]
    .sort((a, b) => pedidoDecisionSortMs(b) - pedidoDecisionSortMs(a))
    .slice(0, 20);
`,
      `  const { data: pedidos = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", empresaContextoId, groupId, contexto],
    queryFn: () => filterInContext("Pedido", empresaContextoId ? { empresa_id: empresaContextoId } : {}, "-created_date", 500),
    enabled: consultaHabilitada,
  });
`,
    ],
    [
      '{historicoAprovacoesDesconto.map(pedido => (',
      '{[...pedidosAprovados, ...pedidosNegados].slice(0, 20).map(pedido => (',
    ],
    [
      '{historicoAprovacoesDesconto.length === 0 && (',
      '{[...pedidosAprovados, ...pedidosNegados].length === 0 && (',
    ],
    [
      `  return (
    <CentralAprovacoesShell
      windowMode={windowMode}
      contextoValido={contextoValido}
      acessoPermitido={podeVisualizarCentral}
    >
`,
      `  const pedidosPendentes = pedidos.filter(p => p.status_aprovacao === "pendente");
  const pedidosAprovados = pedidos.filter(p => p.status_aprovacao === "aprovado");
  const pedidosNegados = pedidos.filter(p => p.status_aprovacao === "negado");

  return (
    <CentralAprovacoesShell
      windowMode={windowMode}
      contextoValido={contextoValido}
      acessoPermitido={podeVisualizarCentral}
    >
`,
    ],
  ],
  'src/components/financeiro/CaixaCentral.jsx': [
    [
      `  // Buscar ordens: status no servidor antes do limite 200 (pendente após liquidadas não some).
  const { data: ordensLiquidacao = [], isLoading } = useQuery({
    queryKey: ['caixa-ordens', filtros, contextKey],
    queryFn: async () => {
      const serverFilter = filtros.status !== 'todos' ? { status: filtros.status } : {};
      const ordens = await filterInContext('CaixaOrdemLiquidacao', serverFilter, '-created_date', 200);
      return ordens.filter(o => {
        if (filtros.tipo !== "todos" && o.tipo_operacao !== filtros.tipo) return false;
        if (filtros.origem !== "todos" && o.origem !== filtros.origem) return false;
        return true;
      });
    },
    enabled: contextoValido
  });
`,
      `  // Buscar ordens de liquidação pendentes
  const { data: ordensLiquidacao = [], isLoading } = useQuery({
    queryKey: ['caixa-ordens', filtros, contextKey],
    queryFn: async () => {
      const ordens = await filterInContext('CaixaOrdemLiquidacao', {}, '-created_date', 200);
      return ordens.filter(o => {
        if (filtros.status !== "todos" && o.status !== filtros.status) return false;
        if (filtros.tipo !== "todos" && o.tipo_operacao !== filtros.tipo) return false;
        if (filtros.origem !== "todos" && o.origem !== filtros.origem) return false;
        return true;
      });
    },
    enabled: contextoValido
  });
`,
    ],
  ],
};

export function financeiroPendentesInvalidationRemainder(file, text) {
  const hunks = financeiroPendentesInvalidationHunks[file];
  if (!hunks && file !== ACCESS) return text;
  let source = centralAprovacoesFollowupRemainder(file, text).replace(/\r\n/g, '\n');
  for (const entry of hunks || []) {
    const [current, previous, count = 1] = entry;
    const found = source.split(current).length - 1;
    // Idempotente: peel já aplicado (ou ancestral) nesta cadeia de remainders.
    if (found === 0) continue;
    if (
      count === 1
      && typeof previous === 'string'
      && previous.includes('pedidos.filter(p => p.status_aprovacao')
      && source.includes('pedidos.filter(p => p.status_aprovacao === "pendente")')
    ) {
      continue;
    }
    assert.equal(
      found,
      count,
      `${file}: exact financeiro pendentes invalidation hunk`,
    );
    source = count === 1
      ? source.replace(current, previous)
      : source.split(current).join(previous);
  }
  if (file === ACCESS) {
    const cut = source.lastIndexOf(ACCESS_ANCESTRAL_TAIL);
    assert.ok(cut >= 0, `${ACCESS}: ancestral cancelFinanceiro tail`);
    if (source.length > cut + ACCESS_ANCESTRAL_TAIL.length) {
      source = source.slice(0, cut + ACCESS_ANCESTRAL_TAIL.length);
    }
  }
  return text.includes('\r\n') ? source.replace(/\n/g, '\r\n') : source;
}
