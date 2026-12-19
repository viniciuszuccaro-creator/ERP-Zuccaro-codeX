/**
 * Plano e execução fail-closed da liquidação no Caixa.
 * Extraído de caixaCentralQueryPolicy (arquivo acima de 600 linhas).
 */

function roundMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

function titleEntity(titulo) {
  if (titulo?.tipo_titulo === 'ContaReceber') return 'ContaReceber';
  if (titulo?.tipo_titulo === 'ContaPagar') return 'ContaPagar';
  return null;
}

function sameIdSet(left, right) {
  const a = Array.isArray(left) ? left.filter(Boolean) : [];
  const b = Array.isArray(right) ? right.filter(Boolean) : [];
  if (a.length !== b.length) return false;
  const seen = new Set(a);
  const seenRight = new Set(b);
  return seen.size === a.length
    && seenRight.size === b.length
    && seen.size === b.length
    && b.every((id) => seen.has(id));
}

function sameTenantId(left, right) {
  const a = String(left || '').trim();
  const b = String(right || '').trim();
  return Boolean(a) && a === b;
}

function orderTenant(ordem) {
  return {
    groupId: ordem?.group_id || ordem?.grupo_id || null,
    empresaId: ordem?.empresa_id || null,
  };
}

/** `status` canônico manda; `status_ordem` só vale se `status` estiver vazio. */
function orderIsPending(ordem) {
  const status = String(ordem?.status || '').trim();
  if (status) return status === 'Pendente';
  return String(ordem?.status_ordem || '').trim() === 'Pendente';
}

function liveTitleAmount(titulo) {
  const amount = roundMoney(titulo?.valor);
  return amount > 0 ? amount : 0;
}

function resolveTitleFace(ordem, titulo, titulos) {
  const explicit = Number(titulo?.valor_titulo);
  if (Number.isFinite(explicit) && explicit > 0) return roundMoney(explicit);
  if (titulos.length === 1) {
    const total = roundMoney(ordem?.valor_total);
    return total > 0 ? total : 0;
  }
  throw new Error('Não foi possível ratear os títulos da ordem.');
}

/** Rateia o líquido confirmado em centavos; cada título recebe valor > 0. */
function allocateBatchNet(faces, batchNet) {
  if (!faces.length) return [];
  if (faces.length === 1) {
    const only = roundMoney(batchNet);
    if (only <= 0) throw new Error('Não foi possível ratear os títulos da ordem.');
    return [only];
  }
  if (faces.some((value) => value <= 0)) {
    throw new Error('Não foi possível ratear os títulos da ordem.');
  }
  const sum = roundMoney(faces.reduce((acc, value) => acc + value, 0));
  if (sum <= 0) throw new Error('Não foi possível ratear os títulos da ordem.');
  if (Math.abs(sum - batchNet) <= 0.009) {
    const exact = faces.map((value) => roundMoney(value));
    if (exact.some((value) => value <= 0)) {
      throw new Error('Não foi possível ratear os títulos da ordem.');
    }
    return exact;
  }

  const totalCents = Math.round(roundMoney(batchNet) * 100);
  if (totalCents < faces.length) {
    throw new Error('Não foi possível ratear os títulos da ordem.');
  }
  const raw = faces.map((face) => (totalCents * face) / sum);
  const cents = raw.map((value) => Math.floor(value + 1e-9));
  let remain = totalCents - cents.reduce((acc, value) => acc + value, 0);
  const order = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value + 1e-9) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);
  for (let i = 0; i < remain; i += 1) {
    cents[order[i % order.length].index] += 1;
  }
  if (cents.some((value) => value <= 0)) {
    for (let i = 0; i < cents.length; i += 1) {
      if (cents[i] > 0) continue;
      let donor = -1;
      for (let j = 0; j < cents.length; j += 1) {
        if (cents[j] > 1 && (donor < 0 || cents[j] > cents[donor])) donor = j;
      }
      if (donor < 0) {
        throw new Error('Não foi possível ratear os títulos da ordem.');
      }
      cents[donor] -= 1;
      cents[i] += 1;
    }
  }
  const allocated = cents.map((value) => roundMoney(value / 100));
  const written = roundMoney(allocated.reduce((acc, value) => acc + value, 0));
  if (allocated.some((value) => value <= 0) || Math.abs(written - roundMoney(batchNet)) > 0.009) {
    throw new Error('Não foi possível ratear os títulos da ordem.');
  }
  return allocated;
}

/**
 * Valida a seleção inteira antes de qualquer escrita.
 * Falha, cache ou ID oculto pelo filtro = zero liquidação.
 * @param {{
 *   listState?: string,
 *   contextoValido?: boolean,
 *   podeLiquidar?: boolean,
 *   selectedIds?: string[],
 *   expectedIds?: string[],
 *   visibleOrders?: Array<Record<string, any>>,
 *   dados?: Record<string, any>,
 * }} [opts]
 */
export function planCaixaCentralLiquidacao({
  listState = 'unavailable',
  contextoValido = false,
  podeLiquidar = false,
  selectedIds = [],
  expectedIds,
  visibleOrders = [],
  dados = {},
} = {}) {
  if (!contextoValido || !podeLiquidar) {
    throw new Error('Sem contexto ou permissão para liquidar.');
  }
  if (listState !== 'ready') {
    throw new Error('Consulta de ordens indisponível. Liquidação bloqueada.');
  }
  if (!dados?.forma_pagamento) {
    throw new Error('Selecione a forma de pagamento');
  }
  const received = Number(dados.valor_recebido);
  if (!Number.isFinite(received) || received <= 0) {
    throw new Error('Valor recebido deve ser maior que zero');
  }
  const ids = Array.isArray(selectedIds) ? selectedIds.filter(Boolean) : [];
  if (ids.length === 0) {
    throw new Error('Selecione ao menos uma ordem para liquidar');
  }
  if (expectedIds != null && !sameIdSet(ids, expectedIds)) {
    throw new Error('Seleção divergente: ordem fora da lista visível.');
  }

  const visible = Array.isArray(visibleOrders) ? visibleOrders : [];
  const byId = new Map(visible.map((ordem) => [ordem?.id, ordem]));
  const orders = [];
  for (const id of ids) {
    const ordem = byId.get(id);
    if (!ordem) {
      throw new Error('Seleção divergente: ordem fora da lista visível.');
    }
    if (ordem.status !== 'Pendente') {
      throw new Error('Seleção divergente: ordem não está pendente.');
    }
    orders.push(ordem);
  }

  const batchNet = roundMoney(received + Number(dados.acrescimo || 0) - Number(dados.desconto || 0));
  if (batchNet <= 0) {
    throw new Error('Valor líquido deve ser maior que zero');
  }

  const faces = [];
  for (const ordem of orders) {
    const titulos = ordem?.titulos_vinculados;
    if (!Array.isArray(titulos) || titulos.length === 0) {
      throw new Error('Seleção divergente: ordem sem títulos vinculados.');
    }
    for (const titulo of titulos) {
      if (!titleEntity(titulo) || !titulo?.titulo_id) {
        throw new Error('Seleção divergente: ordem sem títulos vinculados.');
      }
      faces.push(resolveTitleFace(ordem, titulo, titulos));
    }
  }
  const allocated = allocateBatchNet(faces, batchNet);
  let slot = 0;
  const items = orders.map((ordem) => {
    const source = ordem.titulos_vinculados;
    const amounts = source.map(() => allocated[slot++] ?? 0);
    const titulos = source.map((titulo, index) => ({
      titulo,
      entity: titleEntity(titulo),
      titulo_id: titulo?.titulo_id,
      valor_pago: amounts[index] ?? 0,
    })).filter((item) => item.entity && item.titulo_id);
    const valorLiquido = amounts.length
      ? roundMoney(amounts.reduce((acc, value) => acc + value, 0))
      : (orders.length === 1 ? batchNet : roundMoney(ordem.valor_total));
    return { ordem, titulos, valor_liquido: valorLiquido };
  });
  if (allocated.length) {
    const written = roundMoney(allocated.reduce((acc, value) => acc + value, 0));
    if (Math.abs(written - batchNet) > 0.009) {
      throw new Error('Não foi possível ratear os títulos da ordem.');
    }
    const mapped = items.reduce((acc, item) => acc + item.titulos.length, 0);
    if (mapped !== allocated.length) {
      throw new Error('Seleção divergente: ordem sem títulos vinculados.');
    }
  }

  return { items, batchNet };
}

/**
 * @param {{
 *   plan?: { items?: Array<Record<string, any>> },
 *   updateInContext?: (entity: string, id: string, data: Record<string, any>) => Promise<unknown>,
 *   filterInContext?: (entity: string, criterios?: Record<string, any>, order?: string, limit?: number) => Promise<Array<Record<string, any>>>,
 *   createAudit?: (row: Record<string, any>) => Promise<unknown>,
 *   user?: Record<string, any>,
 *   dados?: Record<string, any>,
 *   nowIso?: string,
 * }} [opts]
 */
export async function executeCaixaCentralLiquidacaoPlan({
  plan,
  updateInContext,
  filterInContext,
  createAudit,
  user,
  dados,
  nowIso,
} = {}) {
  if (!plan?.items?.length) {
    throw new Error('Seleção divergente: ordem fora da lista visível.');
  }
  if (typeof filterInContext !== 'function') {
    throw new Error('Título fora do contexto da ordem.');
  }
  for (const item of plan.items) {
    if (!item?.ordem?.id || !Array.isArray(item.titulos) || item.titulos.length === 0) {
      throw new Error('Seleção divergente: ordem sem títulos vinculados.');
    }
    const tenant = orderTenant(item.ordem);
    if (!tenant.groupId || !tenant.empresaId) {
      throw new Error('Título fora do contexto da ordem.');
    }
    const loadedOrder = await loadScopedRecord(filterInContext, 'CaixaOrdemLiquidacao', item.ordem.id);
    const loadedTenant = orderTenant(loadedOrder);
    if (
      !loadedOrder
      || !sameTenantId(loadedTenant.groupId, tenant.groupId)
      || !sameTenantId(loadedTenant.empresaId, tenant.empresaId)
      || !orderIsPending(loadedOrder)
    ) {
      throw new Error('Seleção divergente: ordem não está pendente.');
    }
    const liveTitles = Array.isArray(loadedOrder.titulos_vinculados) ? loadedOrder.titulos_vinculados : [];
    const liveTitleIds = liveTitles
      .map((titulo) => String(titulo?.titulo_id || ''))
      .filter(Boolean);
    const plannedTitleIds = item.titulos
      .map((titulo) => String(titulo?.titulo_id || ''))
      .filter(Boolean);
    if (
      liveTitleIds.length === 0
      || liveTitleIds.length !== liveTitles.length
      || plannedTitleIds.length !== item.titulos.length
      || !sameIdSet(liveTitleIds, plannedTitleIds)
    ) {
      throw new Error('Seleção divergente: ordem sem títulos vinculados.');
    }
    for (const titulo of item.titulos) {
      if (!titulo?.entity || !titulo?.titulo_id || !(Number(titulo.valor_pago) > 0)) {
        throw new Error('Não foi possível ratear os títulos da ordem.');
      }
      const loaded = await loadScopedRecord(filterInContext, titulo.entity, titulo.titulo_id);
      const titleTenant = orderTenant(loaded);
      if (
        !loaded
        || !sameTenantId(titleTenant.groupId, tenant.groupId)
        || !sameTenantId(titleTenant.empresaId, tenant.empresaId)
      ) {
        throw new Error('Título fora do contexto da ordem.');
      }
      if (titleBlocksCancel(loaded)) {
        throw new Error('Ordem com título já baixado.');
      }
    }
  }
  const when = nowIso || new Date().toISOString();
  const resultados = [];
  for (const item of plan.items) {
    const ordem = item.ordem;
    const tenant = orderTenant(ordem);
    for (const titulo of item.titulos) {
      await updateInContext(titulo.entity, titulo.titulo_id, {
        status: 'Pago',
        data_pagamento: when,
        valor_pago: titulo.valor_pago,
        forma_pagamento: dados.forma_pagamento,
        usuario_baixa_id: user.id,
        group_id: tenant.groupId,
        grupo_id: tenant.groupId,
        empresa_id: tenant.empresaId,
      });
    }
    await updateInContext('CaixaOrdemLiquidacao', ordem.id, {
      status: 'Liquidado',
      usuario_liquidacao_id: user.id,
      data_liquidacao: when,
      group_id: tenant.groupId,
      grupo_id: tenant.groupId,
      empresa_id: tenant.empresaId,
    });
    await createAudit({
      group_id: tenant.groupId,
      empresa_id: tenant.empresaId,
      usuario_id: user.id,
      usuario_nome: user.full_name,
      acao: `Liquidação no Caixa - ${ordem.tipo_operacao}`,
      modulo: 'Caixa',
      entidade: 'CaixaOrdemLiquidacao',
      entidade_id: ordem.id,
      detalhes: {
        tipo_operacao: ordem.tipo_operacao,
        valor_total: ordem.valor_total,
        valor_liquido: item.valor_liquido,
        forma_pagamento: dados.forma_pagamento,
        titulos: ordem.titulos_vinculados.length,
      },
    });
    resultados.push({ ordemId: ordem.id, success: true });
  }
  return resultados;
}

const TITLE_SETTLED_STATUSES = new Set(['Pago', 'Recebido', 'Liquidado', 'Baixado', 'Parcial']);

/** @param {Record<string, any> | null | undefined} titulo */
function titleBlocksCancel(titulo) {
  if (Number(titulo?.valor_pago) > 0 || Number(titulo?.valor_recebido) > 0) return true;
  const status = String(titulo?.status || titulo?.status_titulo || '').trim();
  return TITLE_SETTLED_STATUSES.has(status);
}

/**
 * @param {(entity: string, criterios?: Record<string, any>, order?: string, limit?: number) => Promise<Array<Record<string, any>>>} filterInContext
 * @param {string} entity
 * @param {string} id
 */
async function loadScopedRecord(filterInContext, entity, id) {
  const rows = await filterInContext(entity, { id }, undefined, 1);
  return Array.isArray(rows)
    ? rows.find((row) => String(row?.id) === String(id))
    : null;
}

/**
 * Cancela só ordem pendente sem título já baixado.
 * Falha parcial da liquidação deixa título pago e ordem Pendente; cancelar
 * nesse estado não pode gravar Cancelado.
 * @param {{
 *   ordem?: Record<string, any>,
 *   filterInContext?: (entity: string, criterios?: Record<string, any>, order?: string, limit?: number) => Promise<Array<Record<string, any>>>,
 *   updateInContext?: (entity: string, id: string, data: Record<string, any>) => Promise<unknown>,
 *   user?: Record<string, any>,
 *   groupId?: string | null,
 *   empresaId?: string | null,
 *   nowIso?: string,
 * }} [opts]
 */
export async function executeCaixaOrdemCancelamento({
  ordem,
  filterInContext,
  updateInContext,
  user,
  groupId,
  empresaId,
  nowIso,
} = {}) {
  if (!ordem?.id || !orderIsPending(ordem)) {
    throw new Error('Ordem fora da lista pendente visível.');
  }
  if (typeof filterInContext !== 'function') {
    throw new Error('Título fora do contexto da ordem.');
  }
  const tenant = orderTenant(ordem);
  const resolvedGroup = tenant.groupId || groupId || null;
  const resolvedEmpresa = tenant.empresaId || empresaId || null;
  if (!resolvedGroup || !resolvedEmpresa) {
    throw new Error('Título fora do contexto da ordem.');
  }
  const loadedOrder = await loadScopedRecord(filterInContext, 'CaixaOrdemLiquidacao', ordem.id);
  const loadedTenant = orderTenant(loadedOrder);
  if (
    !loadedOrder
    || !sameTenantId(loadedTenant.groupId, resolvedGroup)
    || !sameTenantId(loadedTenant.empresaId, resolvedEmpresa)
    || !orderIsPending(loadedOrder)
  ) {
    throw new Error('Ordem fora da lista pendente visível.');
  }
  const titulos = Array.isArray(loadedOrder.titulos_vinculados)
    ? loadedOrder.titulos_vinculados
    : [];
  for (const titulo of titulos) {
    const entity = titleEntity(titulo);
    if (!entity || !titulo?.titulo_id) {
      throw new Error('Título fora do contexto da ordem.');
    }
    const loaded = await loadScopedRecord(filterInContext, entity, titulo.titulo_id);
    const titleTenant = orderTenant(loaded);
    if (
      !loaded
      || !sameTenantId(titleTenant.groupId, resolvedGroup)
      || !sameTenantId(titleTenant.empresaId, resolvedEmpresa)
    ) {
      throw new Error('Título fora do contexto da ordem.');
    }
    if (titleBlocksCancel(loaded)) {
      throw new Error('Ordem com título já baixado.');
    }
  }
  const when = nowIso || new Date().toISOString();
  await updateInContext('CaixaOrdemLiquidacao', ordem.id, {
    group_id: resolvedGroup,
    grupo_id: ordem?.grupo_id || resolvedGroup,
    empresa_id: resolvedEmpresa,
    status: 'Cancelado',
    data_cancelamento: when,
    usuario_cancelou_id: user?.id || null,
    usuario_cancelou: user?.full_name || user?.email,
  });
  return loadedOrder;
}

/**
 * Liquidar uma ordem pendente: recarrega ordem e títulos vivos antes de gravar.
 * Snapshot vazio, títulos extras/faltantes, IDs duplicados, tenant cruzado ou
 * título já baixado recusam com zero escritas.
 * @param {{
 *   ordem?: Record<string, any>,
 *   filterInContext?: (entity: string, criterios?: Record<string, any>, order?: string, limit?: number) => Promise<Array<Record<string, any>>>,
 *   updateInContext?: (entity: string, id: string, data: Record<string, any>) => Promise<unknown>,
 *   user?: Record<string, any>,
 *   groupId?: string | null,
 *   empresaId?: string | null,
 *   dados?: Record<string, any>,
 *   nowIso?: string,
 * }} [opts]
 */
export async function executeOrdensPendentesLiquidacao({
  ordem,
  filterInContext,
  updateInContext,
  user,
  groupId,
  empresaId,
  dados,
  nowIso,
} = {}) {
  if (!ordem?.id || !orderIsPending(ordem)) {
    throw new Error('Ordem fora da lista pendente visível.');
  }
  if (!dados?.forma_pagamento) {
    throw new Error('Selecione a forma de pagamento');
  }
  if (typeof filterInContext !== 'function' || typeof updateInContext !== 'function') {
    throw new Error('Título fora do contexto da ordem.');
  }
  const tenant = orderTenant(ordem);
  const resolvedGroup = tenant.groupId || groupId || null;
  const resolvedEmpresa = tenant.empresaId || empresaId || null;
  if (!resolvedGroup || !resolvedEmpresa) {
    throw new Error('Título fora do contexto da ordem.');
  }
  const loadedOrder = await loadScopedRecord(filterInContext, 'CaixaOrdemLiquidacao', ordem.id);
  const loadedTenant = orderTenant(loadedOrder);
  if (
    !loadedOrder
    || !sameTenantId(loadedTenant.groupId, resolvedGroup)
    || !sameTenantId(loadedTenant.empresaId, resolvedEmpresa)
    || !orderIsPending(loadedOrder)
    || loadedOrder.tipo_operacao !== ordem.tipo_operacao
  ) {
    throw new Error('Seleção divergente: ordem não está pendente.');
  }
  const listedTitles = Array.isArray(ordem.titulos_vinculados) ? ordem.titulos_vinculados : [];
  const liveTitles = Array.isArray(loadedOrder.titulos_vinculados) ? loadedOrder.titulos_vinculados : [];
  const listedIds = listedTitles.map((titulo) => String(titulo?.titulo_id || '')).filter(Boolean);
  const liveIds = liveTitles.map((titulo) => String(titulo?.titulo_id || '')).filter(Boolean);
  if (
    liveIds.length === 0
    || liveIds.length !== liveTitles.length
    || listedIds.length !== listedTitles.length
    || !sameIdSet(liveIds, listedIds)
  ) {
    throw new Error('Seleção divergente: ordem sem títulos vinculados.');
  }
  const receiving = loadedOrder.tipo_operacao === 'Recebimento';
  const paying = loadedOrder.tipo_operacao === 'Pagamento';
  if (!receiving && !paying) {
    throw new Error('Seleção divergente: ordem não está pendente.');
  }
  const expectedEntity = receiving ? 'ContaReceber' : 'ContaPagar';
  const toPay = [];
  for (const titulo of liveTitles) {
    const entity = titleEntity(titulo) || expectedEntity;
    if (entity !== expectedEntity || !titulo?.titulo_id) {
      throw new Error('Título fora do contexto da ordem.');
    }
    const loaded = await loadScopedRecord(filterInContext, entity, titulo.titulo_id);
    const titleTenant = orderTenant(loaded);
    if (
      !loaded
      || !sameTenantId(titleTenant.groupId, resolvedGroup)
      || !sameTenantId(titleTenant.empresaId, resolvedEmpresa)
    ) {
      throw new Error('Título fora do contexto da ordem.');
    }
    if (titleBlocksCancel(loaded)) {
      throw new Error('Ordem com título já baixado.');
    }
    const amount = liveTitleAmount(loaded);
    if (!(amount > 0)) {
      throw new Error('Não foi possível ratear os títulos da ordem.');
    }
    toPay.push({ entity, titulo_id: titulo.titulo_id, amount });
  }
  const when = nowIso || new Date().toISOString();
  for (const titulo of toPay) {
    if (receiving) {
      await updateInContext(titulo.entity, titulo.titulo_id, {
        group_id: loadedOrder.group_id || resolvedGroup,
        grupo_id: loadedOrder.grupo_id || loadedOrder.group_id || resolvedGroup,
        empresa_id: loadedOrder.empresa_id || resolvedEmpresa,
        status: 'Recebido',
        data_recebimento: when,
        valor_recebido: titulo.amount,
        forma_recebimento: dados.forma_pagamento,
      });
    } else {
      await updateInContext(titulo.entity, titulo.titulo_id, {
        group_id: loadedOrder.group_id || resolvedGroup,
        grupo_id: loadedOrder.grupo_id || loadedOrder.group_id || resolvedGroup,
        empresa_id: loadedOrder.empresa_id || resolvedEmpresa,
        status: 'Pago',
        data_pagamento: when,
        valor_pago: titulo.amount,
        forma_pagamento: dados.forma_pagamento,
      });
    }
  }
  await updateInContext('CaixaOrdemLiquidacao', ordem.id, {
    group_id: loadedOrder.group_id || resolvedGroup,
    grupo_id: loadedOrder.grupo_id || loadedOrder.group_id || resolvedGroup,
    empresa_id: loadedOrder.empresa_id || resolvedEmpresa,
    status: 'Liquidado',
    data_processamento: when,
    usuario_processou_id: dados.usuario_id || user?.id || null,
    detalhes_processamento: {
      forma_pagamento: dados.forma_pagamento,
      observacoes: dados.observacoes,
      usuario: user?.full_name || user?.email,
    },
  });
  return loadedOrder;
}
