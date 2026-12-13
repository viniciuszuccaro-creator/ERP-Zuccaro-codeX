import assert from 'node:assert/strict';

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
      "import { invalidateCaixaOrdensLiquidacaoQueries } from '@/components/financeiro/financeiroLaunchpadAccess';\n",
      '',
    ],
    [...invalidateCall, 2],
    [
      "  // Filtro Pendente no servidor: 100 liquidadas + 1 pendente não pode sumir na página.\n  const { data: ordensLiquidacao = [], isLoading } = useQuery({\n    queryKey: ['caixa-ordens-liquidacao', contextKey, 'Pendente'],\n    queryFn: () => filterInContext('CaixaOrdemLiquidacao', { status: 'Pendente' }, '-created_date'),\n    enabled: contextoValido\n  });",
      "  const { data: ordensLiquidacao = [], isLoading } = useQuery({\n    queryKey: ['caixa-ordens-liquidacao', contextKey],\n    queryFn: () => filterInContext('CaixaOrdemLiquidacao', {}, '-created_date'),\n    enabled: contextoValido\n  });",
    ],
    [
      "  const ordensPendentes = ordensLiquidacao.filter(\n    (o) => o.status === 'Pendente' || o.status_ordem === 'Pendente',\n  );",
      '  const ordensPendentes = ordensLiquidacao.filter(o => o.status === "Pendente");',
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
      `  // Filtrar status_aprovacao no servidor antes do limite 500 (pendente após 500 aprovados não some).
  // Aprovados/negados: ordenar por data_aprovacao no servidor — pedido antigo com decisão recente não some no teto 500.
  // filterInContext persiste sort_Pedido; restaurar para não sequestrar PedidosTab (usePersistedSort).
  const pedidoScopeFilter = empresaContextoId ? { empresa_id: empresaContextoId } : {};
  const filterPedidoSemSequestrarSort = async (criterios, order, limit) => {
    const sortKey = 'sort_Pedido';
    let previous = null;
    try {
      previous = localStorage.getItem(sortKey);
    } catch {
      previous = null;
    }
    try {
      return await filterInContext('Pedido', criterios, order, limit);
    } finally {
      try {
        if (previous == null) localStorage.removeItem(sortKey);
        else localStorage.setItem(sortKey, previous);
      } catch {
        // Persistência local é opcional.
      }
    }
  };
  const { data: pedidosPendentes = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemSequestrarSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosAprovados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemSequestrarSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosNegados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemSequestrarSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });

  // Listas separadas: mesclar e ordenar por data para o histórico (senão 20 aprovados escondem negados recentes).
  const historicoAprovacoesDesconto = [...pedidosAprovados, ...pedidosNegados]
    .sort((a, b) => {
      const ta = Date.parse(a?.data_aprovacao || a?.updated_date || a?.created_date || 0) || 0;
      const tb = Date.parse(b?.data_aprovacao || b?.updated_date || b?.created_date || 0) || 0;
      return tb - ta;
    })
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
  let source = text.replace(/\r\n/g, '\n');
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
