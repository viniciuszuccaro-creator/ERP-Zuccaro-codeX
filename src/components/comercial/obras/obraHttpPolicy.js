const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const OBRA_STATUS = Object.freeze(['ATIVA', 'PAUSADA', 'CONCLUIDA', 'CANCELADA']);
export const OBRA_USOS = Object.freeze(['FISICO', 'ENTREGA', 'ADMINISTRATIVO', 'FISCAL', 'OUTRO']);

function cleanText(value, max) {
  return String(value ?? '')
    // eslint-disable-next-line no-control-regex -- Normaliza controles ASCII antes de validar o texto.
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/**
 * Monta payload estrito para POST /api/v1/clientes/:clienteId/obras.
 * Exige ao menos 1 local persistido de `cliente_locais`, exatamente 1 `principal=true`
 * e nenhum par `(cliente_local_id, uso_na_obra)` duplicado.
 * @param {{ nome?: string, observacao?: string | null, locais?: Array<{ cliente_local_id?: string, uso_na_obra?: string, principal?: boolean }>, confirm_possible_duplicate?: boolean }} draft
 */
export function buildObraCreatePayload(draft = {}) {
  const nome = cleanText(draft.nome, 160);
  if (!nome) throw new Error('Nome da obra é obrigatório.');

  const rawLocais = Array.isArray(draft.locais) ? draft.locais : [];
  if (rawLocais.length === 0) {
    throw new Error('Selecione ao menos um endereço persistido do cliente (cliente_locais).');
  }
  if (rawLocais.length > 20) {
    throw new Error('Máximo de 20 vínculos de endereço por obra.');
  }

  const seen = new Set();
  const locais = rawLocais.map((row) => {
    const clienteLocalId = String(row?.cliente_local_id ?? '').trim();
    if (!UUID_RE.test(clienteLocalId)) {
      throw new Error('Endereço da obra deve referenciar um cliente_local_id persistido (UUID).');
    }
    const uso = String(row?.uso_na_obra ?? '').trim().toUpperCase();
    if (!OBRA_USOS.includes(/** @type {any} */ (uso))) {
      throw new Error(`Finalidade inválida na obra: ${uso || '(vazia)'}.`);
    }
    const key = `${clienteLocalId}:${uso}`;
    if (seen.has(key)) {
      throw new Error('Endereço e finalidade duplicados na mesma obra.');
    }
    seen.add(key);
    return {
      cliente_local_id: clienteLocalId,
      uso_na_obra: uso,
      principal: Boolean(row?.principal),
    };
  });

  const principals = locais.filter((row) => row.principal);
  if (principals.length !== 1) {
    throw new Error('Defina exatamente um endereço principal para a obra.');
  }

  const observacao = cleanText(draft.observacao, 500) || null;
  const payload = {
    nome,
    observacao,
    locais,
  };
  if (draft.confirm_possible_duplicate === true) {
    payload.confirm_possible_duplicate = true;
  }
  return payload;
}

/**
 * Monta payload estrito de diff para PATCH /api/v1/clientes/:clienteId/obras/:obraId.
 * @param {{ nome?: string, status?: string, observacao?: string | null }} current
 * @param {{ nome?: string, status?: string, observacao?: string | null }} draft
 */
export function buildObraUpdatePayload(current = {}, draft = {}) {
  /** @type {Record<string, unknown>} */
  const patch = {};

  if (draft.nome !== undefined) {
    const nome = cleanText(draft.nome, 160);
    if (!nome) throw new Error('Nome da obra é obrigatório.');
    if (nome !== cleanText(current.nome, 160)) patch.nome = nome;
  }

  if (draft.status !== undefined) {
    const status = String(draft.status).trim().toUpperCase();
    if (!OBRA_STATUS.includes(/** @type {any} */ (status))) {
      throw new Error(`Status inválido para obra: ${status}.`);
    }
    if (status !== String(current.status ?? '').trim().toUpperCase()) patch.status = status;
  }

  if (draft.observacao !== undefined) {
    const obs = cleanText(draft.observacao, 500) || null;
    const prevObs = cleanText(current.observacao, 500) || null;
    if (obs !== prevObs) patch.observacao = obs;
  }

  if (Object.keys(patch).length === 0) {
    throw new Error('Nenhuma alteração pendente para salvar na obra.');
  }
  return patch;
}

/**
 * Chave de cache sensível a usuário, grupo, empresa, cliente e filtros — invalida
 * automaticamente ao trocar Cliente, Empresa ou sessão.
 */
export function buildObrasQueryKey({
  userId = '',
  groupId = '',
  empresaId = '',
  clienteId = '',
  search = '',
  limit = 20,
  offset = 0,
  operacional = false,
} = {}) {
  return [
    'cliente-obras-http',
    String(userId || ''),
    String(groupId || ''),
    String(empresaId || ''),
    String(clienteId || ''),
    String(search || '').trim().toLowerCase(),
    Number(limit) || 20,
    Number(offset) || 0,
    Boolean(operacional),
  ];
}
