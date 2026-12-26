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

const trimParam = (value) => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text ? text : null;
};

/**
 * Lê parâmetros oficiais emitidos pelo Comercial 360 (`buildOfficialStageHref('/Financeiro', …)`).
 * Sem pedido/conta/aba comercial → null (não é deep-link).
 * @param {string | URLSearchParams} search
 */
export function parseFinanceiroComercialDeepLink(search) {
  const params = typeof search === 'string'
    ? new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
    : search instanceof URLSearchParams
      ? search
      : new URLSearchParams();
  const pedidoId = trimParam(params.get('pedido_id'));
  const numero = trimParam(params.get('numero'));
  const contaReceberId = trimParam(params.get('conta_receber_id'));
  const parcela = trimParam(params.get('parcela'));
  const abaRaw = trimParam(params.get('aba'));
  const aba = abaRaw ? abaRaw.toLowerCase() : null;
  const groupId = trimParam(params.get('group_id'));
  const empresaId = trimParam(params.get('empresa_id'));
  const scopeTypeRaw = trimParam(params.get('scope_type'));
  const scopeType = scopeTypeRaw === 'grupo' || scopeTypeRaw === 'empresa' ? scopeTypeRaw : null;
  const hasCommercialFocus = Boolean(pedidoId || numero || contaReceberId || parcela || aba === 'contas_receber');
  if (!hasCommercialFocus) return null;
  return {
    pedidoId,
    numero,
    contaReceberId,
    parcela,
    aba: aba || 'contas_receber',
    groupId,
    empresaId,
    scopeType,
  };
}

/** Título do card launchpad alvo do deep-link Comercial → Financeiro. */
export function resolveFinanceiroDeepLinkModuleTitle(aba) {
  const key = String(aba || '').toLowerCase();
  if (key === 'contas_pagar') return 'Contas a Pagar';
  return 'Contas a Receber';
}

/**
 * Termo de busca inicial para Contas a Receber a partir do deep-link.
 * Prefere id do título, depois número do pedido, pedido_id e parcela.
 */
export function buildFinanceiroDeepLinkSearchTerm(link) {
  if (!link) return '';
  return trimParam(link.contaReceberId)
    || trimParam(link.numero)
    || trimParam(link.pedidoId)
    || (link.parcela ? `parcela ${link.parcela}` : '')
    || '';
}

/**
 * Fail-closed: deep-link só abre se o contexto visual bater com group/empresa da URL
 * (quando a URL informa esses campos). Sem permissão/contexto → bloqueio.
 * @param {{
 *   link?: ReturnType<typeof parseFinanceiroComercialDeepLink>,
 *   contextoValido?: boolean,
 *   activeGroupId?: string | number | null,
 *   activeEmpresaId?: string | number | null,
 *   activeScopeType?: 'grupo' | 'empresa' | null,
 *   canOpenModule?: boolean
 * }} [options]
 */
export function evaluateFinanceiroDeepLinkGate({
  link,
  contextoValido = false,
  activeGroupId = null,
  activeEmpresaId = null,
  activeScopeType = null,
  canOpenModule = false,
} = {}) {
  if (!link) {
    return { ok: false, kind: 'ausente', message: null };
  }
  if (!contextoValido) {
    return {
      ok: false,
      kind: 'sem_contexto',
      message: 'Selecione grupo ou empresa antes de abrir o título vindo do Comercial 360.',
    };
  }
  if (!canOpenModule) {
    return {
      ok: false,
      kind: 'sem_acesso',
      message: 'Sem permissão para abrir Contas a Receber com o foco do Comercial 360.',
    };
  }
  if (link.groupId && String(link.groupId) !== String(activeGroupId ?? "")) {
    return {
      ok: false,
      kind: 'contexto_incompativel',
      message: 'O deep-link do Comercial aponta para outro grupo. Ajuste o seletor multiempresa.',
    };
  }
  if (link.scopeType === 'empresa' || link.empresaId) {
    if (activeScopeType === 'grupo' && link.empresaId) {
      return {
        ok: false,
        kind: 'contexto_incompativel',
        message: 'Deep-link exige a Empresa responsável. Selecione a empresa antes de abrir o título.',
      };
    }
    if (link.empresaId && String(link.empresaId) !== String(activeEmpresaId ?? "")) {
      return {
        ok: false,
        kind: 'contexto_incompativel',
        message: 'O deep-link do Comercial aponta para outra empresa. Troque o contexto e reabra pelo 360.',
      };
    }
  }
  return {
    ok: true,
    kind: 'foco',
    message: link.contaReceberId
      ? `Foco Comercial 360: título ${link.contaReceberId}${link.numero ? ` · pedido ${link.numero}` : ''}`
      : link.numero || link.pedidoId
        ? `Foco Comercial 360: pedido ${link.numero || link.pedidoId}`
        : 'Abrindo Contas a Receber a partir do Comercial 360.',
  };
}

/**
 * Mensagem fail-closed quando o deep-link do 360 não encontra título na página carregada.
 * Nunca sugere quitação/zero — orienta conferência no escopo atual.
 */
export function buildFinanceiroDeepLinkEmptyMessage(link) {
  if (!link) return null;
  if (link.contaReceberId) {
    return `Nenhum título com id ${link.contaReceberId} neste contexto. Confira empresa/período ou abra pelo Comercial 360 novamente — sem presumir quitação.`;
  }
  if (link.numero || link.pedidoId) {
    return `Nenhum título do pedido ${link.numero || link.pedidoId} na listagem carregada deste contexto. Amplie a busca ou reabra pelo 360 — sem presumir quitação.`;
  }
  return 'Nenhum título corresponde ao foco do Comercial 360 neste contexto — sem presumir quitação.';
}

/**
 * Amplia o filtro textual de Contas a Receber para IDs oficiais do deep-link
 * (id do título, pedido_id, número e parcela) sem inventar quitação.
 */
export function contaReceberMatchesDeepLinkSearch(conta, searchTerm) {
  const needle = String(searchTerm || '').trim().toLowerCase();
  if (!needle) return true;
  if (!conta || typeof conta !== 'object') return false;
  const haystacks = [
    conta.id,
    conta.conta_receber_id,
    conta.titulo_id,
    conta.pedido_id,
    conta.origem_documento_id,
    conta.numero_pedido,
    conta.numero_documento,
    conta.numero,
    conta.parcela,
    conta.numero_parcela,
    conta.cliente,
    conta.descricao,
    conta.forma_cobranca,
    conta.status,
    conta.origem_tipo,
    conta.canal_origem,
    conta.marketplace_origem,
    conta.centro_custo,
    conta.projeto_obra,
    conta.observacoes,
  ];
  return haystacks.some((value) => String(value ?? '').toLowerCase().includes(needle));
}

/**
 * Filtro textual de Contas a Pagar (id/documento/fornecedor/pedido) — espelho do Receber.
 */
export function contaPagarMatchesSearch(conta, searchTerm) {
  const needle = String(searchTerm || '').trim().toLowerCase();
  if (!needle) return true;
  if (!conta || typeof conta !== 'object') return false;
  const haystacks = [
    conta.id,
    conta.conta_pagar_id,
    conta.titulo_id,
    conta.pedido_id,
    conta.ordem_compra_id,
    conta.origem_documento_id,
    conta.numero_documento,
    conta.numero,
    conta.parcela,
    conta.numero_parcela,
    conta.fornecedor,
    conta.favorecido,
    conta.favorecido_cpf_cnpj,
    conta.descricao,
    conta.categoria,
    conta.status,
    conta.origem_tipo,
    conta.canal_origem,
    conta.centro_custo,
    conta.projeto_obra,
    conta.observacoes,
  ];
  return haystacks.some((value) => String(value ?? '').toLowerCase().includes(needle));
}
