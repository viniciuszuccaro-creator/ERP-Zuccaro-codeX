const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeDateOnly(value) {
  const raw = String(value ?? '').trim().slice(0, 10);
  if (!raw) return null;
  if (!DATE_RE.test(raw)) throw new Error(`Data inválida (esperado AAAA-MM-DD): ${raw}`);
  return raw;
}

function normalizePrice(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Preço do item deve ser maior que zero.');
  }
  return Number(num.toFixed(6));
}

function normalizeNullableText(value, max) {
  const raw = String(value ?? '').trim();
  return raw ? raw.slice(0, max) : null;
}

function validateHeaderDates(inicio, fim) {
  if (!inicio) throw new Error('Data de início da vigência é obrigatória.');
  if (fim && fim < inicio) {
    throw new Error('Data fim da vigência não pode ser anterior à data de início.');
  }
}

function normalizeCreateItem(item) {
  const produtoId = String(item?.produto_id ?? '').trim();
  const unidadeId = String(item?.unidade_medida_id ?? '').trim();
  if (!UUID_RE.test(produtoId)) throw new Error('Item da tabela sem produto_id canônico (UUID).');
  if (!UUID_RE.test(unidadeId)) throw new Error('Item da tabela sem unidade_medida_id canônica (UUID).');
  return {
    produto_id: produtoId,
    unidade_medida_id: unidadeId,
    preco: normalizePrice(item?.preco),
  };
}

/**
 * Monta payload estrito para POST /api/v1/tabelas-preco (PR #662 / #609),
 * gravando cabeçalho e itens[] atomicamente na mesma transação.
 */
export function buildTabelaPrecoCreateAtomicPayload(formData, itensTabela = [], options = {}) {
  const nome = String(formData?.nome ?? '').trim().slice(0, 160);
  if (!nome) throw new Error('Nome da tabela de preço é obrigatório.');
  const vigenciaInicio = normalizeDateOnly(formData?.vigencia_inicio || formData?.data_inicio);
  const vigenciaFim = normalizeDateOnly(formData?.vigencia_fim || formData?.data_fim);
  validateHeaderDates(vigenciaInicio, vigenciaFim);

  const payload = {
    nome,
    descricao: normalizeNullableText(formData?.descricao, 500),
    vigencia_inicio: vigenciaInicio,
    vigencia_fim: vigenciaFim,
    moeda: 'BRL',
  };

  const codigo = normalizeNullableText(formData?.codigo, 80);
  if (codigo) payload.codigo = codigo;
  if (options.canEditCodigoLegado) {
    const legado = normalizeNullableText(formData?.codigo_tabela_legado, 64);
    if (legado !== null) payload.codigo_tabela_legado = legado;
  }

  const seen = new Set();
  const itens = [];
  for (const raw of itensTabela || []) {
    const normalized = normalizeCreateItem(raw);
    const pairKey = `${normalized.produto_id}:${normalized.unidade_medida_id}`;
    if (seen.has(pairKey)) throw new Error('Item duplicado para o mesmo produto e unidade na tabela.');
    seen.add(pairKey);
    itens.push(normalized);
  }
  if (itens.length > 0) payload.itens = itens;
  return payload;
}

/**
 * Monta payload estrito para PATCH /api/v1/tabelas-preco/:id (PR #662 / #609),
 * calculando diff atômico itens.{criar,atualizar,inativar} sem delete+recreate.
 */
export function buildTabelaPrecoUpdateAtomicPayload(beforeHeader, formData, beforeItems = [], nextItems = [], options = {}) {
  const nome = String(formData?.nome ?? '').trim().slice(0, 160);
  if (!nome) throw new Error('Nome da tabela de preço é obrigatório.');
  const vigenciaInicio = normalizeDateOnly(formData?.vigencia_inicio || formData?.data_inicio || beforeHeader?.vigencia_inicio);
  const vigenciaFim = normalizeDateOnly(formData?.vigencia_fim || formData?.data_fim);
  validateHeaderDates(vigenciaInicio, vigenciaFim);

  const payload = {
    nome,
    descricao: normalizeNullableText(formData?.descricao, 500),
    vigencia_inicio: vigenciaInicio,
    vigencia_fim: vigenciaFim,
    moeda: 'BRL',
  };

  if (options.canEditCodigoLegado) {
    payload.codigo_tabela_legado = normalizeNullableText(formData?.codigo_tabela_legado, 64);
  }

  const prevById = new Map();
  for (const item of beforeItems || []) {
    if (item?.id && UUID_RE.test(String(item.id)) && item.ativo !== false) {
      prevById.set(String(item.id), item);
    }
  }

  const criar = [];
  const atualizar = [];
  const keptIds = new Set();
  const seenPairs = new Set();

  for (const raw of nextItems || []) {
    const rawId = raw?.id ? String(raw.id).trim() : '';
    const existing = rawId && prevById.has(rawId) ? prevById.get(rawId) : null;
    if (existing) {
      keptIds.add(rawId);
      const nextPrice = normalizePrice(raw?.preco);
      const prevPrice = Number(Number(existing.preco).toFixed(6));
      if (nextPrice !== prevPrice) {
        atualizar.push({ id: rawId, preco: nextPrice });
      }
      const pairKey = `${existing.produto_id}:${existing.unidade_medida_id}`;
      seenPairs.add(pairKey);
    } else {
      const created = normalizeCreateItem(raw);
      const pairKey = `${created.produto_id}:${created.unidade_medida_id}`;
      if (seenPairs.has(pairKey)) throw new Error('Item duplicado para o mesmo produto e unidade na tabela.');
      seenPairs.add(pairKey);
      criar.push(created);
    }
  }

  const inativar = [];
  for (const prevId of prevById.keys()) {
    if (!keptIds.has(prevId)) inativar.push(prevId);
  }

  if (criar.length > 0 || atualizar.length > 0 || inativar.length > 0) {
    payload.itens = { criar, atualizar, inativar };
  }
  return payload;
}
