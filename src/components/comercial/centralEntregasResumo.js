/**
 * Cliente leve para contagem oficial de entregas do dia da Central de Vendas 360°
 * alinhado ao contrato GET /api/v1/entregas/resumo (PR #797).
 */

/**
 * Data civil atual em America/Sao_Paulo (YYYY-MM-DD).
 * @param {Date} [now]
 * @returns {string}
 */
export function saoPauloCivilToday(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

/**
 * @param {{
 *   baseUrl?: string,
 *   token?: string | null,
 *   groupId?: string | null,
 *   empresaId?: string | null,
 *   actorId?: string | null,
 *   dataSolicitada?: string,
 *   signal?: AbortSignal,
 *   fetchImpl?: typeof fetch,
 * }} params
 * @returns {Promise<{ status: string, solicitadas: number | null, badge: string | null }>}
 */
export async function fetchEntregasDiaResumo({
  baseUrl = '',
  token,
  groupId,
  empresaId,
  actorId,
  dataSolicitada = saoPauloCivilToday(),
  signal,
  fetchImpl = globalThis.fetch,
}) {
  if (!empresaId || !groupId) {
    return { status: 'sem_contexto', solicitadas: null, badge: null };
  }
  if (!token || typeof fetchImpl !== 'function') {
    return { status: 'indisponivel', solicitadas: null, badge: null };
  }

  const query = new URLSearchParams({ data_solicitada: dataSolicitada });
  const headers = {
    Authorization: `Bearer ${token}`,
    'x-group-id': String(groupId),
    'x-empresa-id': String(empresaId),
  };
  if (actorId) headers['x-actor-id'] = String(actorId);

  try {
    const res = await fetchImpl(`${baseUrl}/api/v1/entregas/resumo?${query.toString()}`, {
      method: 'GET',
      headers,
      signal,
    });
    if (res.status === 401 || res.status === 403) {
      return { status: 'negado', solicitadas: null, badge: 'Bloq.' };
    }
    if (res.status === 400) {
      return { status: 'sem_contexto', solicitadas: null, badge: null };
    }
    if (!res.ok) {
      return { status: 'indisponivel', solicitadas: null, badge: null };
    }
    const payload = await res.json();
    const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
    const n = data?.solicitadas;
    if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < 0) {
      return { status: 'indisponivel', solicitadas: null, badge: null };
    }
    return {
      status: n === 0 ? 'zero' : 'pronto',
      solicitadas: n,
      badge: String(n),
    };
  } catch (err) {
    if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
      throw err;
    }
    return { status: 'indisponivel', solicitadas: null, badge: null };
  }
}
