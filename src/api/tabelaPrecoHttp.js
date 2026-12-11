import { createHttpApiClient } from './httpApiClient.js';
import { readErpHttpSession } from './erpHttpSession.js';
import { resolveErpApiBaseUrl } from './runtimeBackend.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function makeError(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}

function resolveHeaders(options = {}) {
  const getScope = options.getScope || (() => readErpHttpSession() || {});
  const scope = getScope() || {};
  const token = String(scope.token || '').trim();
  const groupId = String(scope.groupId || '').trim();
  const empresaId = scope.empresaId ? String(scope.empresaId).trim() : '';

  if (!token) throw makeError('Sessão autenticada obrigatória.', 401, 'AUTH_REQUIRED');
  if (!groupId) throw makeError('Contexto de Grupo obrigatório para tabelas de preço.', 403, 'GROUP_SCOPE_REQUIRED');

  /** @type {Record<string, string>} */
  const headers = {
    Authorization: `Bearer ${token}`,
    'X-Group-Id': groupId,
    'Cache-Control': 'no-store',
  };
  if (empresaId) headers['X-Empresa-Id'] = empresaId;
  return headers;
}

/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown, signal?: AbortSignal }} [request]
 * @param {{ getScope?: () => any, baseUrl?: string, fetchImpl?: typeof fetch, signal?: AbortSignal }} [options]
 */
async function callJson(path, { method = 'GET', body = undefined, signal = undefined } = {}, options = {}) {
  const headers = resolveHeaders(options);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const baseUrl = options.baseUrl ?? resolveErpApiBaseUrl();
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  const response = await fetchImpl(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw makeError(
      json?.error?.message || 'Erro ao comunicar com a API de tabelas de preço.',
      response.status,
      json?.error?.code || 'TABELA_PRECO_HTTP_ERROR',
    );
  }
  return json;
}

/**
 * Página oficial de tabelas de preço ativas no contexto da sessão.
 * @param {{ limit?: number, offset?: number, search?: string, orderBy?: string, orderDir?: string, signal?: AbortSignal }} [page]
 * @param {{ getScope?: () => any, baseUrl?: string, fetchImpl?: typeof fetch }} [options]
 */
export async function listTabelaPrecoHttp({ limit = 50, offset = 0, search, orderBy, orderDir, signal } = {}, options = {}) {
  const query = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (search) query.set('search', search);
  if (['nome', 'codigo', 'created_at'].includes(orderBy)) {
    query.set('order_by', orderBy);
    if (orderDir === 'asc' || orderDir === 'desc') query.set('order_dir', orderDir);
  }
  const { data, meta } = await callJson(`/api/v1/tabelas-preco?${query}`, { signal }, options);
  if (!Array.isArray(data) || !Number.isSafeInteger(meta?.total) ||
      meta.total < data.length || typeof meta.hasMore !== 'boolean') {
    throw makeError('Resposta sem página de tabelas de preço válida.', 502, 'TABELA_PRECO_INVALID_RESPONSE');
  }
  return { items: data, total: meta.total, hasMore: meta.hasMore };
}

export async function getTabelaPrecoHttp(id, options = {}) {
  const tabelaId = String(id ?? '').trim();
  if (!UUID_RE.test(tabelaId)) throw makeError('Identificador da tabela de preço inválido.', 422, 'VALIDATION_ERROR');
  const json = await callJson(`/api/v1/tabelas-preco/${encodeURIComponent(tabelaId)}`, { signal: options.signal }, options);
  if (!json?.data?.id) throw makeError('Resposta sem tabela de preço válida.', 502, 'TABELA_PRECO_INVALID_RESPONSE');
  return json.data;
}

/** Gravação atômica cabeçalho + itens[] em uma única transação (PR #662 / #609). */
export async function createTabelaPrecoAtomicHttp(payload, options = {}) {
  if (!payload || typeof payload !== 'object') {
    throw makeError('Payload de criação de tabela de preço inválido.', 422, 'VALIDATION_ERROR');
  }
  const json = await callJson('/api/v1/tabelas-preco', { method: 'POST', body: payload, signal: options.signal }, options);
  if (!json?.data?.id) throw makeError('Resposta sem identificador da tabela criada.', 502, 'TABELA_PRECO_INVALID_RESPONSE');
  return json.data;
}

/** Atualização atômica cabeçalho + itens.{criar,atualizar,inativar} (PR #662 / #609). */
export async function updateTabelaPrecoAtomicHttp(id, payload, options = {}) {
  const tabelaId = String(id ?? '').trim();
  if (!UUID_RE.test(tabelaId)) throw makeError('Identificador da tabela de preço inválido.', 422, 'VALIDATION_ERROR');
  if (!payload || typeof payload !== 'object') {
    throw makeError('Payload de atualização de tabela de preço inválido.', 422, 'VALIDATION_ERROR');
  }
  const json = await callJson(`/api/v1/tabelas-preco/${encodeURIComponent(tabelaId)}`, {
    method: 'PATCH',
    body: payload,
    signal: options.signal,
  }, options);
  if (!json?.data?.id) throw makeError('Resposta sem identificador da tabela atualizada.', 502, 'TABELA_PRECO_INVALID_RESPONSE');
  return json.data;
}


// The atomic editor needs the complete baseline before it can infer removals.
export async function listTabelaPrecoItensForEdit(id, options = {}) {
  const tabelaId = String(id ?? '').trim();
  if (!UUID_RE.test(tabelaId)) throw makeError('Identificador da tabela de preço inválido.', 422, 'VALIDATION_ERROR');
  const api = createHttpApiClient({ ...options, getScope: options.getScope ?? (() => readErpHttpSession() || {}) }).tabelasPreco;
  const items = [];
  const ids = new Set();
  const limit = 200;
  let total;
  while (total === undefined || items.length < total) {
    const offset = items.length;
    const { data, meta } = await api.listItens(tabelaId, { ativo: true, limit, offset }, { signal: options.signal });
    total ??= meta?.total;
    if (!Array.isArray(data) || !Number.isSafeInteger(total) || meta?.total !== total ||
        meta.offset !== offset || meta.limit !== limit || data.length !== Math.min(limit, total - offset) ||
        meta.hasMore !== (offset + data.length < total)) {
      throw makeError('Resposta sem página de itens válida.', 502, 'TABELA_PRECO_INVALID_RESPONSE');
    }
    for (const item of data) {
      if (!UUID_RE.test(item?.id ?? '') || ids.has(item.id)) {
        throw makeError('Resposta com item ausente ou repetido.', 502, 'TABELA_PRECO_INVALID_RESPONSE');
      }
      ids.add(item.id);
      items.push(item);
    }
  }
  return items;
}
