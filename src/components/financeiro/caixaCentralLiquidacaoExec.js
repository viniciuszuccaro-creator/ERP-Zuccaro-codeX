/**
 * Execução fail-closed da liquidação no Caixa.
 * Extraído de caixaCentralQueryPolicy (arquivo acima de 600 linhas).
 * Plano e rateio extraídos para caixaCentralLiquidacaoPlan.
 */

import {
  expectedTitleEntity,
  planCaixaCentralLiquidacao,
  resolveTitleFace,
  roundMoney,
  sameIdSet,
  titleEntity,
} from './caixaCentralLiquidacaoPlan.js';

export { planCaixaCentralLiquidacao };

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

function amountCents(value) {
  return Math.round(roundMoney(value) * 100);
}

const BLOCKED_PAYMENT_STATUSES = new Set([
  'rejeitado',
  'rejeitada',
  'cancelado',
  'cancelada',
]);

/** Pagamento ou título rejeitado/cancelado não pode ser baixado, mesmo com a ordem ainda Pendente.
 * ContaReceber grava o cancelamento em `status`; `status_pagamento` sozinho não cobre esse caso. */
function paymentBlocksSettlement(record) {
  const payment = String(record?.status_pagamento || '').trim().toLowerCase();
  if (BLOCKED_PAYMENT_STATUSES.has(payment)) return true;
  const status = String(record?.status || '').trim().toLowerCase();
  return BLOCKED_PAYMENT_STATUSES.has(status);
}

function assertConfirmedAmount(confirmed, live) {
  if (amountCents(confirmed) !== amountCents(live)) {
    throw new Error('Valores vigentes alterados. Confirme novamente.');
  }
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
  const ready = [];
  const batchTitles = new Set();
  let batchTipo = null;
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
      || loadedOrder.tipo_operacao !== item.ordem.tipo_operacao
    ) {
      throw new Error('Seleção divergente: ordem não está pendente.');
    }
    const expectedEntity = expectedTitleEntity(loadedOrder.tipo_operacao);
    if (!expectedEntity) {
      throw new Error('Seleção divergente: ordem não está pendente.');
    }
    if (batchTipo == null) batchTipo = loadedOrder.tipo_operacao;
    else if (loadedOrder.tipo_operacao !== batchTipo) {
      throw new Error('Seleção divergente: tipos de operação misturados.');
    }
    if (paymentBlocksSettlement(loadedOrder) || paymentBlocksSettlement(item.ordem)) {
      throw new Error('Pagamento rejeitado ou cancelado.');
    }
    assertConfirmedAmount(item.ordem?.valor_total, loadedOrder.valor_total);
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
    if (liveTitles.some((titulo) => titleEntity(titulo) !== expectedEntity)) {
      throw new Error('Título fora do contexto da ordem.');
    }
    for (const titulo of item.titulos) {
      if (titulo?.entity !== expectedEntity || !titulo?.titulo_id) {
        throw new Error('Título fora do contexto da ordem.');
      }
      const titleKey = JSON.stringify([tenant.groupId, tenant.empresaId, expectedEntity, String(titulo.titulo_id)]);
      if (batchTitles.has(titleKey)) {
        throw new Error('Título repetido no lote.');
      }
      batchTitles.add(titleKey);
      if (!(Number(titulo.valor_pago) > 0)) {
        throw new Error('Não foi possível ratear os títulos da ordem.');
      }
      const loaded = await loadScopedRecord(filterInContext, expectedEntity, titulo.titulo_id);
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
      if (paymentBlocksSettlement(loaded)) {
        throw new Error('Pagamento rejeitado ou cancelado.');
      }
      const snapshotTitle = (Array.isArray(item.ordem?.titulos_vinculados) ? item.ordem.titulos_vinculados : [])
        .find((row) => String(row?.titulo_id || '') === String(titulo.titulo_id));
      const confirmedFace = resolveTitleFace(item.ordem, snapshotTitle || titulo, item.ordem?.titulos_vinculados || item.titulos);
      assertConfirmedAmount(confirmedFace, liveTitleAmount(loaded));
    }
    ready.push({ item, loadedOrder, tenant: loadedTenant, expectedEntity });
  }
  const when = nowIso || new Date().toISOString();
  const resultados = [];
  for (let orderIndex = 0; orderIndex < ready.length; orderIndex += 1) {
    const row = ready[orderIndex];
    const { item, loadedOrder, tenant, expectedEntity } = row;
    const receiving = expectedEntity === 'ContaReceber';
    for (let titleIndex = 0; titleIndex < item.titulos.length; titleIndex += 1) {
      const titulo = item.titulos[titleIndex];
      await assertRemainingBatchStillSettleable(filterInContext, ready, orderIndex, titleIndex);
      await updateInContext(expectedEntity, titulo.titulo_id, receiving ? {
        status: 'Recebido',
        data_recebimento: when,
        valor_recebido: titulo.valor_pago,
        forma_recebimento: dados.forma_pagamento,
        usuario_baixa_id: user.id,
        group_id: tenant.groupId,
        grupo_id: tenant.groupId,
        empresa_id: tenant.empresaId,
      } : {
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
    const settledTotal = roundMoney(item.titulos.reduce((sum, titulo) => sum + Number(titulo.valor_pago || 0), 0));
    await assertOrderStillPending(filterInContext, loadedOrder, tenant.groupId, tenant.empresaId);
    await updateInContext('CaixaOrdemLiquidacao', loadedOrder.id, {
      status: 'Liquidado',
      valor_total: settledTotal,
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
      acao: `Liquidação no Caixa - ${loadedOrder.tipo_operacao}`,
      modulo: 'Caixa',
      entidade: 'CaixaOrdemLiquidacao',
      entidade_id: loadedOrder.id,
      detalhes: {
        tipo_operacao: loadedOrder.tipo_operacao,
        valor_total: loadedOrder.valor_total,
        valor_liquido: item.valor_liquido,
        forma_pagamento: dados.forma_pagamento,
        titulos: loadedOrder.titulos_vinculados.length,
      },
    });
    resultados.push({ ordemId: loadedOrder.id, success: true });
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

async function assertTitleStillSettleable(filterInContext, entity, id, groupId, empresaId, confirmedAmount) {
  const loaded = await loadScopedRecord(filterInContext, entity, id);
  const titleTenant = orderTenant(loaded);
  if (
    !loaded
    || !sameTenantId(titleTenant.groupId, groupId)
    || !sameTenantId(titleTenant.empresaId, empresaId)
  ) {
    throw new Error('Título fora do contexto da ordem.');
  }
  if (titleBlocksCancel(loaded)) {
    throw new Error('Ordem com título já baixado.');
  }
  if (paymentBlocksSettlement(loaded)) {
    throw new Error('Pagamento rejeitado ou cancelado.');
  }
  assertConfirmedAmount(confirmedAmount, liveTitleAmount(loaded));
}

function linkedTitleIds(ordem) {
  const titles = Array.isArray(ordem?.titulos_vinculados) ? ordem.titulos_vinculados : [];
  return titles.map((titulo) => String(titulo?.titulo_id || '')).filter(Boolean);
}

async function assertPlannedTitleStillSettleable(filterInContext, row, titulo) {
  const snapshotTitle = (Array.isArray(row.item.ordem?.titulos_vinculados) ? row.item.ordem.titulos_vinculados : [])
    .find((item) => String(item?.titulo_id || '') === String(titulo.titulo_id));
  const confirmedFace = resolveTitleFace(
    row.item.ordem,
    snapshotTitle || titulo,
    row.item.ordem?.titulos_vinculados || row.item.titulos,
  );
  await assertTitleStillSettleable(
    filterInContext,
    row.expectedEntity,
    titulo.titulo_id,
    row.tenant.groupId,
    row.tenant.empresaId,
    confirmedFace,
  );
}

async function assertRemainingBatchStillSettleable(filterInContext, ready, orderIndex, titleIndex) {
  const current = ready[orderIndex];
  for (let title = titleIndex + 1; title < current.item.titulos.length; title += 1) {
    await assertPlannedTitleStillSettleable(filterInContext, current, current.item.titulos[title]);
  }
  for (let index = orderIndex + 1; index < ready.length; index += 1) {
    const row = ready[index];
    for (const titulo of row.item.titulos) {
      await assertPlannedTitleStillSettleable(filterInContext, row, titulo);
    }
    await assertOrderStillPending(filterInContext, row.loadedOrder, row.tenant.groupId, row.tenant.empresaId);
  }
  const currentTitle = current.item.titulos[titleIndex];
  await assertPlannedTitleStillSettleable(filterInContext, current, currentTitle);
  await assertOrderStillPending(filterInContext, current.loadedOrder, current.tenant.groupId, current.tenant.empresaId);
  await assertPlannedTitleStillSettleable(filterInContext, current, currentTitle);
}

async function assertOrderStillPending(filterInContext, confirmed, groupId, empresaId) {
  const loaded = await loadScopedRecord(filterInContext, 'CaixaOrdemLiquidacao', confirmed.id);
  const tenant = orderTenant(loaded);
  if (
    !loaded
    || !sameTenantId(tenant.groupId, groupId)
    || !sameTenantId(tenant.empresaId, empresaId)
    || !orderIsPending(loaded)
    || paymentBlocksSettlement(loaded)
    || loaded.tipo_operacao !== confirmed.tipo_operacao
  ) {
    throw new Error('Seleção divergente: ordem não está pendente.');
  }
  assertConfirmedAmount(confirmed.valor_total, loaded.valor_total);
  const expectedEntity = expectedTitleEntity(confirmed.tipo_operacao);
  const liveTitles = Array.isArray(loaded.titulos_vinculados) ? loaded.titulos_vinculados : [];
  const liveIds = linkedTitleIds(loaded);
  const confirmedIds = linkedTitleIds(confirmed);
  if (
    !expectedEntity
    || liveIds.length === 0
    || liveIds.length !== liveTitles.length
    || confirmedIds.length === 0
    || !sameIdSet(liveIds, confirmedIds)
    || liveTitles.some((titulo) => {
      const entity = titleEntity(titulo);
      return entity != null && entity !== expectedEntity;
    })
  ) {
    throw new Error('Seleção divergente: ordem sem títulos vinculados.');
  }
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
  if (paymentBlocksSettlement(loadedOrder) || paymentBlocksSettlement(ordem)) {
    throw new Error('Pagamento rejeitado ou cancelado.');
  }
  assertConfirmedAmount(ordem?.valor_total, loadedOrder.valor_total);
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
    if (paymentBlocksSettlement(loaded)) {
      throw new Error('Pagamento rejeitado ou cancelado.');
    }
    const amount = liveTitleAmount(loaded);
    if (!(amount > 0)) {
      throw new Error('Não foi possível ratear os títulos da ordem.');
    }
    const listed = listedTitles.find((row) => String(row?.titulo_id || '') === String(titulo.titulo_id));
    const confirmedFace = resolveTitleFace(ordem, listed || titulo, listedTitles);
    assertConfirmedAmount(confirmedFace, amount);
    toPay.push({ entity, titulo_id: titulo.titulo_id, amount });
  }
  const settledTotal = roundMoney(toPay.reduce((sum, titulo) => sum + titulo.amount, 0));
  const when = nowIso || new Date().toISOString();
  for (let titleIndex = 0; titleIndex < toPay.length; titleIndex += 1) {
    const titulo = toPay[titleIndex];
    for (let remaining = titleIndex + 1; remaining < toPay.length; remaining += 1) {
      const pendingTitle = toPay[remaining];
      const listed = listedTitles.find((row) => String(row?.titulo_id || '') === String(pendingTitle.titulo_id));
      const confirmedFace = resolveTitleFace(ordem, listed || pendingTitle, listedTitles);
      await assertTitleStillSettleable(filterInContext, pendingTitle.entity, pendingTitle.titulo_id, resolvedGroup, resolvedEmpresa, confirmedFace);
    }
    const currentListed = listedTitles.find((row) => String(row?.titulo_id || '') === String(titulo.titulo_id));
    const currentFace = resolveTitleFace(ordem, currentListed || titulo, listedTitles);
    await assertTitleStillSettleable(filterInContext, titulo.entity, titulo.titulo_id, resolvedGroup, resolvedEmpresa, currentFace);
    await assertOrderStillPending(filterInContext, loadedOrder, resolvedGroup, resolvedEmpresa);
    await assertTitleStillSettleable(filterInContext, titulo.entity, titulo.titulo_id, resolvedGroup, resolvedEmpresa, currentFace);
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
  await assertOrderStillPending(filterInContext, loadedOrder, resolvedGroup, resolvedEmpresa);
  await updateInContext('CaixaOrdemLiquidacao', ordem.id, {
    group_id: loadedOrder.group_id || resolvedGroup,
    grupo_id: loadedOrder.grupo_id || loadedOrder.group_id || resolvedGroup,
    empresa_id: loadedOrder.empresa_id || resolvedEmpresa,
    status: 'Liquidado',
    valor_total: settledTotal,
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
