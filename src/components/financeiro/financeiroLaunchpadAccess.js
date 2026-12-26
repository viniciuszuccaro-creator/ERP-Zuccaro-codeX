/**
 * Acesso aos cards do launchpad Financeiro.
 * Fail-closed sem permissão.
 *
 * - Grant plano no módulo (`Financeiro: ['visualizar']` / ações na raiz): libera todos os cards
 *   (antes o filtro só por seção escondia o grid inteiro).
 * - Árvore granular por seção: só cards com grant explícito na seção.
 */
import { buildMultiempresaQueryScopeKey } from '../lib/contextoMultiempresaPolicy.js';

export const FINANCEIRO_LAUNCHPAD_MODULE_TITLES = Object.freeze([
  'Caixa Central',
  'Formas de Pagamento',
  'Caixa PDV Completo',
  'Vendas Multicanal',
  'Remessa/Retorno CNAB',
  'Contas a Receber',
  'Contas a Pagar',
  'Aprovações Descontos',
  'Conciliação Bancária',
  'Custos Logísticos',
  'Relatórios Financeiros',
  'Alertas por Empresa',
  'IA Anomalias',
  'Régua de Cobrança IA',
  'Rateio Multi-Empresa',
]);

export { buildMultiempresaQueryScopeKey as buildFinanceiroQueryScopeKey };

function hasView(hasPermission, section) {
  return (
    hasPermission('Financeiro', section, 'ver') ||
    hasPermission('Financeiro', section, 'visualizar')
  );
}

const FINANCEIRO_OWNER_SECTION_KEYS = Object.freeze([
  'caixa',
  'contas_receber',
  'contas_pagar',
  'conciliacao',
  'relatorios',
]);

export function canViewFinanceLaunchpadModule(hasPermission, module, options = {}) {
  if (typeof hasPermission !== 'function' || !module) return false;
  const section = module.sectionKey || module.title;
  if (!section) return false;

  if (hasView(hasPermission, section)) return true;
  // Compat: árvore legada por título UI ainda concede quando sectionKey canônico não casa.
  if (module.sectionKey && module.title && hasView(hasPermission, module.title)) return true;

  const moduleView = hasView(hasPermission, null);
  if (!moduleView) return false;

  const probeTitles = options.probeTitles || FINANCEIRO_LAUNCHPAD_MODULE_TITLES;
  const anySectionGranted = probeTitles.some((title) => hasView(hasPermission, title))
    || FINANCEIRO_OWNER_SECTION_KEYS.some((key) => hasView(hasPermission, key));
  // Grant plano (sem nós de seção do launchpad): módulo visualizar basta.
  if (!anySectionGranted) return true;
  // Árvore granular: esta seção não tem grant.
  return false;
}

const emptyBaixaReceber = () => ({
  data_recebimento: new Date().toISOString().split('T')[0],
  valor_recebido: 0,
  forma_recebimento: 'PIX',
  juros: 0,
  multa: 0,
  desconto: 0,
  observacoes: '',
});

const emptyBaixaPagar = () => ({
  data_pagamento: new Date().toISOString().split('T')[0],
  valor_pago: 0,
  forma_pagamento: 'PIX',
  juros: 0,
  multa: 0,
  desconto: 0,
  observacoes: '',
});

/**
 * Troca de grupo/empresa em Contas a Receber/Pagar: zera seleção residual,
 * fecha diálogos e limpa rascunho de baixa (sem preservar IDs cross-tenant).
 * @typedef {{contasSelecionadas: unknown[], contaAtual: null, dialogBaixaOpen: boolean}} TitulosResetBase
 * @typedef {{juros: number, multa: number, desconto: number, observacoes: string}} BaixaAjustes
 * @typedef {BaixaAjustes & {data_pagamento: string, valor_pago: number, forma_pagamento: string}} BaixaPagar
 * @typedef {BaixaAjustes & {data_recebimento: string, valor_recebido: number, forma_recebimento: string}} BaixaReceber
 * @typedef {TitulosResetBase & {dadosBaixa: BaixaPagar}} TitulosPagarReset
 * @typedef {TitulosResetBase & {
 * gerarCobrancaDialogOpen: boolean, simularPagamentoDialogOpen: boolean, gerarLinkDialogOpen: boolean,
 * contaParaCobranca: null, contaParaSimulacao: null, contaParaLink: null,
 * dadosBaixa: BaixaReceber}} TitulosReceberReset
 */
/** @overload
 * @param {'pagar'} kind
 * @returns {TitulosPagarReset}
 */
/** @overload
 * @param {'receber'} [kind]
 * @returns {TitulosReceberReset}
 */
/** @overload
 * @param {string} kind
 * @returns {TitulosPagarReset | TitulosReceberReset}
 */
export function buildFinanceiroTitulosScopeSwitchReset(kind = 'receber') {
  const base = {
    contasSelecionadas: [],
    contaAtual: null,
    dialogBaixaOpen: false,
  };
  if (kind === 'pagar') {
    return { ...base, dadosBaixa: emptyBaixaPagar() };
  }
  return {
    ...base,
    gerarCobrancaDialogOpen: false,
    simularPagamentoDialogOpen: false,
    gerarLinkDialogOpen: false,
    contaParaCobranca: null,
    contaParaSimulacao: null,
    contaParaLink: null,
    dadosBaixa: emptyBaixaReceber(),
  };
}

/**
 * Prefixos de queryKey Financeiro escopados por empresa.
 * Na troca CPA↔3Z: cancelar in-flight + remover cache do scope anterior
 * para uma resposta atrasada não pintar a tela da empresa atual.
 */
export const FINANCEIRO_SCOPE_QUERY_ROOTS = Object.freeze([
  'contasReceber',
  'contasPagar',
  'contas-receber-count',
  'contas-pagar-count',
  'empresas',
  'configs-cobranca',
  'liquidacao',
  'liquidacao-lote',
  'movimento-cartao',
  'caixa-ordens-liquidacao',
  'caixa-ordens-liquidacao-pendentes',
  'pedidos-pendentes-aprovacao',
  'extratos',
  'contas-receber',
  'contas-pagar',
]);

/** True somente se o resultado ainda pertence ao scope ativo. */
export function shouldApplyFinanceiroQueryResult(activeScopeKey, resultScopeKey) {
  if (!activeScopeKey || activeScopeKey === 'sem-contexto') return false;
  return activeScopeKey === resultScopeKey;
}

/**
 * Cancela fetches em voo e remove cache do scope anterior.
 * Aceita QueryClient (ou mock de teste com cancelQueries/removeQueries).
 */
export function cancelFinanceiroQueriesOnScopeSwitch(queryClient, previousScopeKey) {
  if (!queryClient || typeof queryClient.cancelQueries !== 'function') {
    return { cancelledRoots: 0, removedPrevious: false };
  }
  let cancelledRoots = 0;
  for (const root of FINANCEIRO_SCOPE_QUERY_ROOTS) {
    queryClient.cancelQueries({ queryKey: [root] });
    cancelledRoots += 1;
  }
  let removedPrevious = false;
  if (previousScopeKey && previousScopeKey !== 'sem-contexto'
      && typeof queryClient.removeQueries === 'function') {
    queryClient.removeQueries({
      predicate: (query) => {
        const key = query?.queryKey;
        if (!Array.isArray(key)) return false;
        return key.includes(previousScopeKey);
      },
    });
    removedPrevious = true;
  }
  return { cancelledRoots, removedPrevious };
}

/** Limite das listagens de pendentes (Aprovações / Liquidações) no launchpad. */
export const FINANCEIRO_PENDENTES_LIST_LIMIT = 50;

/**
 * Em HTTP, Pedido/CaixaOrdemLiquidacao fora do piloto usam store local —
 * amostra local ≠ total oficial. Só confiar quando a fonte é autoritativa.
 * @param {string} entityName
 * @param {{ isHttpBackendMode?: boolean, pilotEntities?: Iterable<string>|Set<string> }} [opts]
 */
export function isFinanceiroPendentesSourceAuthoritative(entityName, {
  isHttpBackendMode = false,
  pilotEntities = [],
} = {}) {
  if (!isHttpBackendMode) return true;
  const set = pilotEntities instanceof Set ? pilotEntities : new Set(pilotEntities || []);
  return set.has(String(entityName || ''));
}

/**
 * Contagem de pendentes para cartões/selos.
 * `value: null` = indisponível (não confundir com zero confirmado).
 * @param {{
 *   sample?: unknown[],
 *   listLimit?: number,
 *   listStatus?: 'ok'|'loading'|'error'|'refreshing'|'unknown',
 *   count?: number|null,
 *   countStatus?: 'ok'|'loading'|'error'|'unknown',
 *   authoritativeSource?: boolean,
 * }} args
 */
export function deriveFinanceiroPendentesCount({
  sample = [],
  listLimit = FINANCEIRO_PENDENTES_LIST_LIMIT,
  listStatus = 'ok',
  count = null,
  countStatus = 'unknown',
  authoritativeSource = true,
} = {}) {
  if (!authoritativeSource) {
    return { value: null, label: '—', state: 'unavailable', amostraLimitada: true };
  }

  const limit = Number.isFinite(listLimit) && listLimit > 0
    ? listLimit
    : FINANCEIRO_PENDENTES_LIST_LIMIT;
  const rows = Array.isArray(sample) ? sample : [];
  const countOk = countStatus === 'ok'
    && typeof count === 'number'
    && Number.isSafeInteger(count)
    && count >= 0;

  if (countOk) {
    return {
      value: count,
      label: String(count),
      state: 'ok',
      amostraLimitada: rows.length >= limit && rows.length < count,
    };
  }

  if (listStatus === 'loading' || listStatus === 'refreshing') {
    if (rows.length === 0) {
      return { value: null, label: '…', state: 'loading', amostraLimitada: false };
    }
  }

  if (listStatus === 'error' || listStatus === 'unknown') {
    return { value: null, label: '—', state: 'unavailable', amostraLimitada: true };
  }

  if (rows.length >= limit) {
    return { value: null, label: '—', state: 'unavailable', amostraLimitada: true };
  }

  return {
    value: rows.length,
    label: String(rows.length),
    state: 'ok',
    amostraLimitada: false,
  };
}

/**
 * Badge do módulo: só número quando total confirmado > 0.
 * @param {number|null|undefined} value
 * @param {string} [state]
 */
export function formatFinanceiroPendentesBadge(value, state) {
  if (state === 'loading') return '…';
  if (value == null || state === 'unavailable') return 'indisponível';
  if (typeof value === 'number' && value > 0) return `${value} pendentes`;
  return null;
}

/** Invalida listagens de ordens (caixa + launchpad pendentes). */
export function invalidateCaixaOrdensLiquidacaoQueries(queryClient) {
  if (!queryClient || typeof queryClient.invalidateQueries !== 'function') return;
  queryClient.invalidateQueries({ queryKey: ['caixa-ordens-liquidacao'] });
  queryClient.invalidateQueries({ queryKey: ['caixa-ordens-liquidacao-pendentes'] });
}

/** Limite da listagem do detalhe de liquidações pendentes (≠ universo). */
export const ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT = 100;

/**
 * Detalhe de liquidações: erro/contexto ≠ vazio confirmado.
 * @returns {'loading'|'unavailable'|'empty'|'ready'}
 */
export function resolveOrdensLiquidacaoDetailState({
  contextoValido = false,
  isLoading = false,
  isError = false,
  isSuccess = false,
  rows = null,
} = {}) {
  if (isLoading) return 'loading';
  if (!contextoValido || isError || !isSuccess) return 'unavailable';
  const list = Array.isArray(rows) ? rows : [];
  return list.length === 0 ? 'empty' : 'ready';
}

/**
 * Cobertura da página de liquidações pendentes (99/100/101).
 * No teto: amostra — não afirmar total.
 */
export function resolveOrdensLiquidacaoCoverage({
  rowCount = 0,
  listLimit = ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
} = {}) {
  const limit = Number.isFinite(listLimit) && listLimit > 0
    ? listLimit
    : ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT;
  const count = Number.isFinite(Number(rowCount)) ? Number(rowCount) : 0;
  if (count >= limit) {
    return {
      amostraLimitada: true,
      titleCount: '—',
      badge: `amostra ≤${limit}`,
    };
  }
  return {
    amostraLimitada: false,
    titleCount: String(count),
    badge: null,
  };
}
