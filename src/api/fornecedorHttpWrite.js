import { readErpHttpSession } from './erpHttpSession.js';
import { resolveErpApiBaseUrl } from './runtimeBackend.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function makeError(message, status, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

/**
 * Edição controlada do mestre de Fornecedor via PATCH /api/v1/fornecedores/:id (PR #659).
 * Exige sessão autenticada, contexto de Grupo (sem empresaId) e revisão otimista.
 */
export async function patchFornecedorHttp(id, payload, options = {}) {
  const supplierId = String(id ?? '').trim();
  if (!UUID_RE.test(supplierId)) {
    throw makeError('Identificador de fornecedor inválido.', 422, 'VALIDATION_ERROR');
  }
  if (!payload || !Number.isSafeInteger(payload.expectedRevision) || payload.expectedRevision <= 0) {
    throw makeError('Revisão esperada do fornecedor é obrigatória.', 422, 'VALIDATION_ERROR');
  }
  if (!payload.changes || typeof payload.changes !== 'object' || Object.keys(payload.changes).length === 0) {
    throw makeError('Nenhuma alteração válida para salvar.', 422, 'VALIDATION_ERROR');
  }

  const getScope = options.getScope || (() => readErpHttpSession() || {});
  const scope = getScope() || {};
  const token = String(scope.token || '').trim();
  const groupId = String(scope.groupId || '').trim();
  const empresaId = scope.empresaId ? String(scope.empresaId).trim() : '';

  if (!token) {
    throw makeError('Sessão autenticada obrigatória para editar fornecedor.', 401, 'AUTH_REQUIRED');
  }
  if (!groupId || empresaId) {
    throw makeError('A edição de fornecedor exige contexto de Grupo (sem empresa selecionada).', 403, 'FORNECEDOR_GROUP_SCOPE_REQUIRED');
  }

  const baseUrl = options.baseUrl ?? resolveErpApiBaseUrl();
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const response = await fetchImpl(`${baseUrl}/api/v1/fornecedores/${encodeURIComponent(supplierId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Group-Id': groupId,
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify({
      expectedRevision: payload.expectedRevision,
      changes: payload.changes,
    }),
    signal: options.signal,
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = body?.error?.code || (response.status === 409 ? 'FORNECEDOR_REVISION_CONFLICT' : 'FORNECEDOR_PATCH_FAILED');
    const message = body?.error?.message || 'Não foi possível salvar as alterações do fornecedor.';
    throw makeError(message, response.status, code);
  }
  if (!body?.data?.id) {
    throw makeError('Resposta do servidor sem registro de fornecedor.', 502, 'FORNECEDOR_INVALID_RESPONSE');
  }
  return body.data;
}
