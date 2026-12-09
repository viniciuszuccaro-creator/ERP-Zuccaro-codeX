import { readErpHttpSession } from './erpHttpSession.js';
import { resolveErpApiBaseUrl } from './runtimeBackend.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function makeError(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}

function assertUuid(value, label) {
  const normalized = String(value ?? '').trim();
  if (!UUID_RE.test(normalized)) {
    throw makeError(`${label} inválido.`, 422, 'VALIDATION_ERROR');
  }
  return normalized;
}

/**
 * @param {{ getScope?: () => any, requireEmpresa?: boolean }} [options]
 */
function resolveHeaders(options = {}) {
  const getScope = options.getScope || (() => readErpHttpSession() || {});
  const scope = getScope() || {};
  const token = String(scope.token || '').trim();
  const groupId = String(scope.groupId || '').trim();
  const empresaId = scope.empresaId ? String(scope.empresaId).trim() : '';

  if (!token) throw makeError('Sessão autenticada obrigatória.', 401, 'AUTH_REQUIRED');
  if (!groupId) throw makeError('Contexto de Grupo obrigatório para Obras.', 403, 'GROUP_SCOPE_REQUIRED');
  if (options.requireEmpresa && !empresaId) {
    throw makeError('Selecione uma Empresa para consulta operacional de Obras.', 403, 'EMPRESA_SCOPE_REQUIRED');
  }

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
 * @param {{ getScope?: () => any, baseUrl?: string, fetchImpl?: typeof fetch, signal?: AbortSignal, requireEmpresa?: boolean }} [options]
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
      json?.error?.message || 'Erro ao comunicar com a API de Obras.',
      response.status,
      json?.error?.code || 'OBRA_HTTP_ERROR',
    );
  }
  return json;
}

/**
 * Lista Obras do Cliente via contrato oficial GET /api/v1/clientes/:clienteId/obras.
 * Quando `operacional: true` (uso no Pedido), exige Empresa selecionada no escopo.
 * @param {string} clienteId
 * @param {{ search?: string, limit?: number, offset?: number, operacional?: boolean, status?: string, ativo?: boolean, orderBy?: string, orderDir?: string, signal?: AbortSignal }} [params]
 * @param {{ getScope?: () => any, baseUrl?: string, fetchImpl?: typeof fetch, signal?: AbortSignal }} [options]
 */
export async function listClienteObrasHttp(clienteId, params = {}, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const query = new URLSearchParams();
  if (params.search && String(params.search).trim()) query.set('search', String(params.search).trim());
  if (Number.isFinite(params.limit)) query.set('limit', String(params.limit));
  if (Number.isFinite(params.offset)) query.set('offset', String(params.offset));
  if (typeof params.operacional === 'boolean') query.set('operacional', String(params.operacional));
  if (params.status) query.set('status', String(params.status));
  if (typeof params.ativo === 'boolean') query.set('ativo', String(params.ativo));
  if (params.orderBy) query.set('order_by', String(params.orderBy));
  if (params.orderDir) query.set('order_dir', String(params.orderDir));

  const qs = query.toString();
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras${qs ? `?${qs}` : ''}`,
    { signal: params.signal ?? options.signal },
    { ...options, requireEmpresa: params.operacional === true },
  );
  return {
    data: Array.isArray(json?.data) ? json.data : [],
    meta: json?.meta || { limit: params.limit ?? 50, offset: params.offset ?? 0, total: 0, hasMore: false },
  };
}

/** @param {string} clienteId @param {string} obraId */
export async function getClienteObraHttp(clienteId, obraId, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}`,
    { signal: options.signal },
    options,
  );
  if (!json?.data?.id) throw makeError('Resposta sem Obra válida.', 502, 'OBRA_INVALID_RESPONSE');
  return json.data;
}

/** @param {string} clienteId @param {Record<string, unknown>} payload */
export async function createClienteObraHttp(clienteId, payload, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  if (!payload || typeof payload !== 'object') {
    throw makeError('Payload de criação de Obra inválido.', 422, 'VALIDATION_ERROR');
  }
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras`,
    { method: 'POST', body: payload, signal: options.signal },
    options,
  );
  if (!json?.data?.id) throw makeError('Resposta sem identificador da Obra criada.', 502, 'OBRA_INVALID_RESPONSE');
  return json.data;
}

/** @param {string} clienteId @param {string} obraId @param {Record<string, unknown>} payload */
export async function updateClienteObraHttp(clienteId, obraId, payload, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  if (!payload || typeof payload !== 'object') {
    throw makeError('Payload de atualização de Obra inválido.', 422, 'VALIDATION_ERROR');
  }
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}`,
    { method: 'PATCH', body: payload, signal: options.signal },
    options,
  );
  if (!json?.data?.id) throw makeError('Resposta sem identificador da Obra atualizada.', 502, 'OBRA_INVALID_RESPONSE');
  return json.data;
}

/** @param {string} clienteId @param {string} obraId @param {string} empresaId */
export async function linkObraEmpresaHttp(clienteId, obraId, empresaId, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const eid = assertUuid(empresaId, 'Identificador da empresa');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}/empresas/${encodeURIComponent(eid)}`,
    { method: 'POST', signal: options.signal },
    options,
  );
  return json?.data;
}

/** @param {string} clienteId @param {string} obraId @param {string} empresaId */
export async function unlinkObraEmpresaHttp(clienteId, obraId, empresaId, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const eid = assertUuid(empresaId, 'Identificador da empresa');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}/empresas/${encodeURIComponent(eid)}`,
    { method: 'DELETE', signal: options.signal },
    options,
  );
  return json?.data;
}

/** @param {string} clienteId @param {string} obraId @param {string} empresaId */
export async function restoreObraEmpresaHttp(clienteId, obraId, empresaId, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const eid = assertUuid(empresaId, 'Identificador da empresa');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}/empresas/${encodeURIComponent(eid)}/restore`,
    { method: 'POST', signal: options.signal },
    options,
  );
  return json?.data;
}

/** @param {string} clienteId @param {string} obraId @param {{ cliente_local_id: string, uso_na_obra: string, principal?: boolean }} payload */
export async function linkObraLocalHttp(clienteId, obraId, payload, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}/locais`,
    { method: 'POST', body: payload, signal: options.signal },
    options,
  );
  return json?.data;
}

/** @param {string} clienteId @param {string} obraId @param {string} localId */
export async function unlinkObraLocalHttp(clienteId, obraId, localId, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const lid = assertUuid(localId, 'Identificador do vínculo de local');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}/locais/${encodeURIComponent(lid)}`,
    { method: 'DELETE', signal: options.signal },
    options,
  );
  return json?.data;
}

/** @param {string} clienteId @param {string} obraId @param {string} localId */
export async function setObraLocalPrincipalHttp(clienteId, obraId, localId, options = {}) {
  const cid = assertUuid(clienteId, 'Identificador do cliente');
  const oid = assertUuid(obraId, 'Identificador da obra');
  const lid = assertUuid(localId, 'Identificador do vínculo de local');
  const json = await callJson(
    `/api/v1/clientes/${encodeURIComponent(cid)}/obras/${encodeURIComponent(oid)}/locais/${encodeURIComponent(lid)}/principal`,
    { method: 'POST', signal: options.signal },
    options,
  );
  return json?.data;
}
