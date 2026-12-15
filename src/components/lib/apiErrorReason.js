/**
 * Extrai motivo legivel de bloqueio/recusa retornado pela API (HTTP 401/403/409/422)
 * sem expor tokens ou segredos.
 *
 * @param {unknown} error
 * @returns {{
 *   blocked: boolean,
 *   status: number | null,
 *   code: string | null,
 *   title: string,
 *   reason: string,
 * }}
 */
export function extractApiBlockReason(error) {
  if (!error || typeof error !== 'object') {
    return {
      blocked: false,
      status: null,
      code: null,
      title: 'Operação indisponível',
      reason: 'Não foi possível concluir a solicitação.',
    };
  }

  const err = /** @type {{
    status?: unknown,
    code?: unknown,
    message?: unknown,
    payload?: { code?: unknown, reason?: unknown, message?: unknown, error?: unknown }
  }} */ (error);

  const status = typeof err.status === 'number' ? err.status : null;
  const rawCode = err.payload?.code ?? err.code;
  const code = typeof rawCode === 'string' && rawCode.trim() ? rawCode.trim() : null;
  const rawReason = err.payload?.reason || err.payload?.message || err.payload?.error || err.message;
  const cleanReason = typeof rawReason === 'string'
    ? rawReason.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]').trim()
    : '';

  if (status === 401 || /UNAUTHORIZED|AUTH_REQUIRED/i.test(code || '')) {
    return {
      blocked: true,
      status: status ?? 401,
      code,
      title: 'Sessão expirada ou não autenticada',
      reason: cleanReason || 'Faça login novamente para continuar.',
    };
  }

  if (status === 403 || /FORBIDDEN|PERMISSION_DENIED/i.test(code || '')) {
    return {
      blocked: true,
      status: status ?? 403,
      code,
      title: 'Operação bloqueada por permissão ou escopo',
      reason: cleanReason || 'Seu perfil não possui permissão ou a empresa está fora do escopo autorizado.',
    };
  }

  if (status === 409 || /CONFLICT/i.test(code || '')) {
    return {
      blocked: true,
      status: status ?? 409,
      code,
      title: 'Conflito de estado ou revisão',
      reason: cleanReason || 'O registro foi alterado ou bloqueado por outra operação concorrente.',
    };
  }

  return {
    blocked: false,
    status,
    code,
    title: 'Falha na operação',
    reason: cleanReason || 'Erro inesperado ao comunicar com o servidor.',
  };
}
