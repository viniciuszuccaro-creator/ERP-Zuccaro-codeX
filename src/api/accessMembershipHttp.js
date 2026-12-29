import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from './erpHttpSession.js';
import { resolveErpApiBaseUrl } from './runtimeBackend.js';

const membershipsPath = '/api/v1/gestao-acessos/vinculos';

/** @param {{groupId: string, empresaId?: string | null, actorId: string, after?: string, signal?: AbortSignal}} input */
export async function accessMembershipApi(input) {
  const { groupId, empresaId, after } = input;
  const query = after ? `?${new URLSearchParams({ after })}` : '';
  const page = await requestAccessApi(input, membershipsPath + query, {}, response => response.json());
  const cursor = page?.meta?.nextCursor;
  if (!Array.isArray(page?.data) ||
      (cursor !== null && (typeof cursor !== 'string' || cursor !== page.data.at(-1)?.id))) {
    throw new Error('Resposta de vínculos inválida.');
  }

  let previousId = after ?? '';
  for (const row of page.data) {
    if (typeof row?.id !== 'string' || row.id <= previousId || row.group_id !== groupId ||
        (empresaId && row.empresa_id !== null && row.empresa_id !== empresaId)) {
      throw new Error('Resposta de vínculos fora do contexto ou da paginação.');
    }
    previousId = row.id;
  }
  return page;
}

/** @param {{groupId: string, empresaId: string, actorId: string, id: string, reason: string, expectedVersion: string}} input */
export async function inactivateAccessMembership(input) {
  return changeAccessMembership(input, 'inativacao');
}

/** @param {{groupId: string, empresaId: string, actorId: string, id: string, reason: string, expectedVersion: string}} input */
export async function restoreAccessMembership(input) {
  return changeAccessMembership(input, 'reativacao');
}

/** @param {{groupId: string, empresaId: string, actorId: string, id: string, reason: string, expectedVersion: string}} input */
export async function grantAccessMembershipRead(input) {
  return changeAccessMembership(input, 'concessao-leitura');
}

/** @param {{groupId: string, empresaId: string, actorId: string, id: string, reason: string, expectedVersion: string}} input */
export async function revokeAccessMembershipRead(input) {
  return changeAccessMembership(input, 'revogacao-leitura');
}

async function changeAccessMembership(input, route) {
  return requestAccessApi(input, `${membershipsPath}/${encodeURIComponent(input.id)}/${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason: input.reason, expectedVersion: input.expectedVersion }),
  }, async response => {
    if (response.status !== 204) throw new Error('Resposta de alteração de vínculo inválida.');
  });
}

/** @param {{groupId: string, empresaId?: string | null, actorId: string, id: string, signal?: AbortSignal}} input */
export async function readAccessMembershipHistory(input) {
  const history = await requestAccessApi(input, `${membershipsPath}/${encodeURIComponent(input.id)}/historico`, {},
    response => response.json());
  // Older API revisions omit membershipId during a staged rollout.
  if (!Array.isArray(history?.data) || history.data.length > 50 ||
      typeof history.meta?.hasMore !== 'boolean' ||
      (Object.hasOwn(history.meta, 'membershipId') && history.meta.membershipId !== input.id.toLowerCase()) ||
      history.data.some(row => row?.group_id !== input.groupId ||
        (input.empresaId && row.empresa_id !== input.empresaId))) {
    throw new Error('Resposta de histórico inválida.');
  }
  return history;
}

/** @param {{groupId: string, empresaId?: string | null, actorId: string, signal?: AbortSignal}} input */
export async function explainAccessReview(input) {
  const response = await requestAccessApi(input, '/api/v1/ia/revisao-acessos', { method: 'POST' },
    result => result.json());
  const summary = response?.data?.resumo;
  if (typeof summary !== 'string' || !summary.trim() || summary.length > 1600) {
    throw new Error('Explicação de acessos inválida.');
  }
  return summary;
}

/** @param {{ groupId: string, empresaId?: string | null, actorId: string, signal?: AbortSignal }} scope */
async function requestAccessApi({ groupId, empresaId, actorId, signal }, path, options, parse) {
  const session = readErpHttpSession();
  const matches = (current) => current?.token && current.token === session?.token &&
    current.actorId === actorId && current.groupId === groupId &&
    (current.empresaId || null) === (empresaId || null);
  if (!matches(session)) throw new Error('Contexto de acesso alterado.');

  const headers = {
    Authorization: `Bearer ${session.token}`,
    'X-Group-Id': groupId,
    'X-Actor-Id': actorId,
  };
  if (empresaId) headers['X-Empresa-Id'] = empresaId;

  const browser = typeof window === 'undefined' ? null : window;
  let contextChanged = false;
  const invalidate = () => { contextChanged = true; };
  browser?.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);
  try {
    const response = await fetch(`${resolveErpApiBaseUrl()}${path}`,
      { ...options, headers: { ...headers, ...options.headers }, signal, cache: 'no-store' });
    if (!response.ok) throw new Error('Operação de vínculos indisponível.');
    const result = await parse(response);
    if (contextChanged || signal?.aborted || !matches(readErpHttpSession())) throw new Error('Contexto de acesso alterado.');
    return result;
  } finally {
    browser?.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);
  }
}
