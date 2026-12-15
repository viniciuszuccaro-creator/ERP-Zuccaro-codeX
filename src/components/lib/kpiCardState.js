/**
 * Resolucao canonica de estados de cartoes de KPI (Comercial, Compras, Estoque, Cadastros).
 *
 * Distingue explicitamente:
 * - sem_contexto: Grupo/Empresa nao selecionado
 * - carregando: consulta em andamento sem total confirmado
 * - negado: perfil sem permissao (RBAC local ou HTTP 401/403)
 * - indisponivel: erro de rede/servidor ou agregacao ainda ausente na API
 * - zero: zero confirmado pelo servidor/fonte oficial
 * - pronto: valor numerico confirmado (> 0)
 */

/**
 * @typedef {'sem_contexto' | 'carregando' | 'negado' | 'indisponivel' | 'zero' | 'pronto'} KpiStatus
 */

/**
 * @typedef {{
 *   status: KpiStatus,
 *   displayValue: string,
 *   subtitle: string,
 *   numericValue: number | null,
 *   isUnavailable: boolean,
 *   isDenied: boolean,
 *   isLoading: boolean,
 *   isMissingContext: boolean,
 * }} KpiCardState
 */

/**
 * @param {unknown} error
 * @returns {boolean}
 */
export function isKpiPermissionDeniedError(error) {
  if (!error || typeof error !== 'object') return false;
  const err = /** @type {{ status?: unknown, code?: unknown, message?: unknown }} */ (error);
  if (err.status === 401 || err.status === 403) return true;
  const code = typeof err.code === 'string' ? err.code : '';
  if (/FORBIDDEN|PERMISSION_DENIED|UNAUTHORIZED|AUTH_REQUIRED/i.test(code)) return true;
  const message = typeof err.message === 'string' ? err.message : '';
  return /\b(401|403)\b|acesso negado|permiss[aã]o negada|forbidden|unauthorized/i.test(message);
}

/**
 * @param {number} value
 * @param {'integer' | 'currency'} format
 * @returns {string}
 */
function formatKpiNumber(value, format) {
  if (format === 'currency') {
    return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return value.toLocaleString('pt-BR');
}

/**
 * Resolve o estado visual e semantico de um cartao de KPI.
 *
 * @param {{
 *   hasContext: boolean,
 *   hasPermission?: boolean,
 *   isLoading?: boolean,
 *   error?: unknown,
 *   value?: number | null,
 *   format?: 'integer' | 'currency',
 *   readySubtitle?: string,
 *   zeroSubtitle?: string,
 *   unavailableSubtitle?: string,
 *   deniedSubtitle?: string,
 *   missingContextSubtitle?: string,
 *   loadingSubtitle?: string,
 * }} params
 * @returns {KpiCardState}
 */
export function resolveKpiCardState({
  hasContext,
  hasPermission = true,
  isLoading = false,
  error = null,
  value = null,
  format = 'integer',
  readySubtitle = '',
  zeroSubtitle = '0 registros (confirmado)',
  unavailableSubtitle = 'Total indisponível',
  deniedSubtitle = 'Acesso negado',
  missingContextSubtitle = 'Selecione Grupo ou Empresa',
  loadingSubtitle = 'Carregando…',
}) {
  if (!hasContext) {
    return {
      status: 'sem_contexto',
      displayValue: '—',
      subtitle: missingContextSubtitle,
      numericValue: null,
      isUnavailable: false,
      isDenied: false,
      isLoading: false,
      isMissingContext: true,
    };
  }

  if (!hasPermission || isKpiPermissionDeniedError(error)) {
    return {
      status: 'negado',
      displayValue: 'Bloq.',
      subtitle: deniedSubtitle,
      numericValue: null,
      isUnavailable: false,
      isDenied: true,
      isLoading: false,
      isMissingContext: false,
    };
  }

  if (isLoading && (value === null || value === undefined)) {
    return {
      status: 'carregando',
      displayValue: '…',
      subtitle: loadingSubtitle,
      numericValue: null,
      isUnavailable: false,
      isDenied: false,
      isLoading: true,
      isMissingContext: false,
    };
  }

  if (error || typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return {
      status: 'indisponivel',
      displayValue: '—',
      subtitle: unavailableSubtitle,
      numericValue: null,
      isUnavailable: true,
      isDenied: false,
      isLoading: false,
      isMissingContext: false,
    };
  }

  if (value === 0) {
    return {
      status: 'zero',
      displayValue: formatKpiNumber(0, format),
      subtitle: zeroSubtitle,
      numericValue: 0,
      isUnavailable: false,
      isDenied: false,
      isLoading: false,
      isMissingContext: false,
    };
  }

  return {
    status: 'pronto',
    displayValue: formatKpiNumber(value, format),
    subtitle: readySubtitle,
    numericValue: value,
    isUnavailable: false,
    isDenied: false,
    isLoading: false,
    isMissingContext: false,
  };
}

/**
 * Extrai total autoritativo de uma pagina HTTP (`meta.total` ou `total`).
 *
 * @param {unknown} page
 * @returns {number | null}
 */
export function extractHttpMetaTotal(page) {
  if (!page || typeof page !== 'object') return null;
  const record = /** @type {{ meta?: { total?: unknown }, total?: unknown }} */ (page);
  const metaTotal = record.meta?.total;
  if (typeof metaTotal === 'number' && Number.isSafeInteger(metaTotal) && metaTotal >= 0) {
    return metaTotal;
  }
  if (typeof record.total === 'number' && Number.isSafeInteger(record.total) && record.total >= 0) {
    return record.total;
  }
  return null;
}

/**
 * Interpreta a resposta de `GET /api/v1/fornecedores` sem fabricar total truncado.
 *
 * - Quando o contrato retornar `meta.total` ou `total`, usa o total autoritativo.
 * - Quando retornar `{ items, hasMore: false }`, a lista e exata (inclusive 0 confirmado).
 * - Quando retornar `{ items, hasMore: true }` sem `total`, retorna `exact: false` e
 *   `total: null` para impedir exibicao enganosa do limite da pagina como total real.
 *
 * @param {unknown} response
 * @returns {{
 *   total: number | null,
 *   ativos: number | null,
 *   items: Array<Record<string, unknown>>,
 *   exact: boolean,
 *   unavailableReason: string | null,
 * }}
 */
export function resolveFornecedorHttpSummary(response) {
  const payload = /** @type {{ data?: unknown, items?: unknown, hasMore?: unknown, meta?: { total?: unknown }, total?: unknown } | null} */ (
    response && typeof response === 'object' ? response : null
  );
  const inner = payload && payload.data && typeof payload.data === 'object' && !Array.isArray(payload.data)
    ? /** @type {{ items?: unknown, hasMore?: unknown, meta?: { total?: unknown }, total?: unknown }} */ (payload.data)
    : payload;

  const items = Array.isArray(inner?.items)
    ? /** @type {Array<Record<string, unknown>>} */ (inner.items)
    : Array.isArray(payload?.data)
      ? /** @type {Array<Record<string, unknown>>} */ (payload.data)
      : [];

  const metaTotal = extractHttpMetaTotal(payload) ?? extractHttpMetaTotal(inner);
  const countAtivos = (list) => list.filter((item) => item?.ativo === true || item?.status === 'Ativo').length;

  if (metaTotal !== null) {
    const exactAtivos = inner?.hasMore === false || items.length === metaTotal
      ? countAtivos(items)
      : null;
    return {
      total: metaTotal,
      ativos: exactAtivos,
      items,
      exact: true,
      unavailableReason: null,
    };
  }

  if (inner && typeof inner.hasMore === 'boolean') {
    if (inner.hasMore === false) {
      return {
        total: items.length,
        ativos: countAtivos(items),
        items,
        exact: true,
        unavailableReason: null,
      };
    }
    return {
      total: null,
      ativos: null,
      items,
      exact: false,
      unavailableReason: `Mais de ${items.length} (total pendente na API)`,
    };
  }

  return {
    total: null,
    ativos: null,
    items,
    exact: false,
    unavailableReason: 'Total indisponível',
  };
}

/**
 * Converte o valor/status vindo de `useCadastroHttpKpi` ou de prop legada nos
 * 6 estados explicitos de `resolveKpiCardState`.
 *
 * @param {unknown} rawValue
 * @param {{
 *   format?: 'integer' | 'currency',
 *   readySubtitle?: string,
 *   zeroSubtitle?: string,
 *   unavailableSubtitle?: string,
 * }} [options]
 * @returns {KpiCardState}
 */
export function fromCadastroStatusValue(rawValue, options = {}) {
  const {
    format = 'integer',
    readySubtitle = '',
    zeroSubtitle = '0 registros (confirmado)',
    unavailableSubtitle = 'Total indisponível',
  } = options;

  if (rawValue === '—' || rawValue === undefined || rawValue === null) {
    return resolveKpiCardState({ hasContext: false });
  }
  if (rawValue === '…') {
    return resolveKpiCardState({ hasContext: true, isLoading: true });
  }
  if (rawValue === 'Acesso restrito') {
    return resolveKpiCardState({ hasContext: true, hasPermission: false });
  }
  if (rawValue === 'Indisponível') {
    return resolveKpiCardState({ hasContext: true, value: null, unavailableSubtitle });
  }
  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    return resolveKpiCardState({
      hasContext: true,
      value: rawValue,
      format,
      readySubtitle,
      zeroSubtitle,
      unavailableSubtitle,
    });
  }
  return resolveKpiCardState({ hasContext: true, value: null, unavailableSubtitle });
}

/**
 * Props de acessibilidade por teclado e clique para drill-down em cartoes KPI.
 *
 * @param {string} cardKey
 * @param {((cardKey: string) => void) | undefined | null} onCardClick
 * @returns {Record<string, unknown>}
 */
export function kpiCardInteractionProps(cardKey, onCardClick) {
  if (typeof onCardClick !== 'function') return {};
  return {
    role: 'button',
    tabIndex: 0,
    onClick: () => onCardClick(cardKey),
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onCardClick(cardKey);
      }
    },
    className: 'border-0 shadow-sm cursor-pointer transition hover:ring-1 hover:ring-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500',
  };
}
