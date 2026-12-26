/**
 * Plano fail-closed da liquidação em lote no Caixa.
 * Extraído de caixaCentralLiquidacaoExec (arquivo acima de 600 linhas).
 */

export function roundMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

export function titleEntity(titulo) {
  if (titulo?.tipo_titulo === 'ContaReceber') return 'ContaReceber';
  if (titulo?.tipo_titulo === 'ContaPagar') return 'ContaPagar';
  return null;
}

export function expectedTitleEntity(tipoOperacao) {
  if (tipoOperacao === 'Recebimento') return 'ContaReceber';
  if (tipoOperacao === 'Pagamento') return 'ContaPagar';
  return null;
}

export function sameIdSet(left, right) {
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

export function resolveTitleFace(ordem, titulo, titulos) {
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
  let batchTipo = null;
  for (const id of ids) {
    const ordem = byId.get(id);
    if (!ordem) {
      throw new Error('Seleção divergente: ordem fora da lista visível.');
    }
    if (ordem.status !== 'Pendente') {
      throw new Error('Seleção divergente: ordem não está pendente.');
    }
    const expected = expectedTitleEntity(ordem?.tipo_operacao);
    if (!expected) {
      throw new Error('Seleção divergente: ordem não está pendente.');
    }
    if (batchTipo == null) batchTipo = ordem.tipo_operacao;
    else if (ordem.tipo_operacao !== batchTipo) {
      throw new Error('Seleção divergente: tipos de operação misturados.');
    }
    orders.push(ordem);
  }

  const batchNet = roundMoney(received + Number(dados.acrescimo || 0) - Number(dados.desconto || 0));
  if (batchNet <= 0) {
    throw new Error('Valor líquido deve ser maior que zero');
  }

  const faces = [];
  const batchTitleIds = new Set();
  for (const ordem of orders) {
    const titulos = ordem?.titulos_vinculados;
    if (!Array.isArray(titulos) || titulos.length === 0) {
      throw new Error('Seleção divergente: ordem sem títulos vinculados.');
    }
    const expected = expectedTitleEntity(ordem.tipo_operacao);
    for (const titulo of titulos) {
      if (titleEntity(titulo) !== expected || !titulo?.titulo_id) {
        throw new Error('Título fora do contexto da ordem.');
      }
      const titleId = String(titulo.titulo_id);
      if (batchTitleIds.has(titleId)) {
        throw new Error('Título repetido no lote.');
      }
      batchTitleIds.add(titleId);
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
