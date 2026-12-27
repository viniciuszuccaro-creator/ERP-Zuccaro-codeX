import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from './erpHttpSession.js';
import { resolveErpApiBaseUrl } from './runtimeBackend.js';

/** @param {{groupId: string, empresaId?: string | null, actorId: string, after?: string, signal?: AbortSignal}} input */
export async function accessMembershipApi({ groupId, empresaId, actorId, after, signal }) {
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

  const query = after ? `?${new URLSearchParams({ after })}` : '';
  const browser = typeof window === 'undefined' ? null : window;
  let contextChanged = false;
  const invalidate = () => { contextChanged = true; };
  browser?.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);
  try {
    const response = await fetch(`${resolveErpApiBaseUrl()}/api/v1/gestao-acessos/vinculos${query}`,
      { headers, signal, cache: 'no-store' });
    if (!response.ok) throw new Error('Consulta de vínculos indisponível.');

    const page = await response.json();
    if (contextChanged || signal?.aborted || !matches(readErpHttpSession())) throw new Error('Contexto de acesso alterado.');
    if (!Array.isArray(page?.data) ||
        (page.meta?.nextCursor !== null && typeof page.meta?.nextCursor !== 'string')) {
      throw new Error('Resposta de vínculos inválida.');
    }
    return page;
  } finally {
    browser?.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);
  }
}
