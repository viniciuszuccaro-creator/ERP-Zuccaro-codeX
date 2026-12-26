export const EXPEDICAO_FETCH_LIMIT = 9999;
export const EXPEDICAO_TRUNCATION_THRESHOLD = 500;

/**
 * @param {Array<Record<string, any>> | null | undefined} entregas
 * @param {{
 *   totalOficial?: number | null,
 *   isLoading?: boolean,
 *   isError?: boolean,
 *   hasAccess?: boolean,
 *   fetchLimit?: number,
 *   truncationThreshold?: number,
 * }} [options]
 */
export function computeKPIsExpedicao(
  entregas,
  options = {
    totalOficial: null,
    isLoading: false,
    isError: false,
    hasAccess: true,
    fetchLimit: EXPEDICAO_FETCH_LIMIT,
    truncationThreshold: EXPEDICAO_TRUNCATION_THRESHOLD,
  }
) {
  const {
    totalOficial = null,
    isLoading = false,
    isError = false,
    hasAccess = true,
    fetchLimit = EXPEDICAO_FETCH_LIMIT,
    truncationThreshold = EXPEDICAO_TRUNCATION_THRESHOLD,
  } = options || {};

  const officialTotalValid =
    typeof totalOficial === 'number' && Number.isSafeInteger(totalOficial) && totalOficial >= 0
      ? totalOficial
      : null;

  if (!hasAccess) {
    return {
      total: null,
      aguardando: null,
      separacao: null,
      pronto: null,
      transito: null,
      entregue: null,
      frustrada: null,
      unavailable: true,
      state: 'forbidden',
      amostraTruncada: false,
      loadedCount: 0,
      totalOficial: null,
    };
  }

  if (isError) {
    return {
      total: null,
      aguardando: null,
      separacao: null,
      pronto: null,
      transito: null,
      entregue: null,
      frustrada: null,
      unavailable: true,
      state: 'error',
      amostraTruncada: false,
      loadedCount: 0,
      totalOficial: officialTotalValid,
    };
  }

  if (isLoading && !Array.isArray(entregas)) {
    return {
      total: null,
      aguardando: null,
      separacao: null,
      pronto: null,
      transito: null,
      entregue: null,
      frustrada: null,
      unavailable: true,
      state: 'loading',
      amostraTruncada: false,
      loadedCount: 0,
      totalOficial: officialTotalValid,
    };
  }

  const lista = Array.isArray(entregas) ? entregas : [];
  const amostraTruncada =
    lista.length >= fetchLimit ||
    lista.length >= truncationThreshold ||
    (officialTotalValid !== null && officialTotalValid > lista.length);

  const total = officialTotalValid !== null ? officialTotalValid : amostraTruncada ? null : lista.length;

  let aguardando = 0;
  let separacao = 0;
  let pronto = 0;
  let transito = 0;
  let entregue = 0;
  let frustrada = 0;

  for (const e of lista) {
    const st = e?.status;
    if (st === 'Aguardando Separação') aguardando += 1;
    else if (st === 'Em Separação') separacao += 1;
    else if (st === 'Pronto para Expedir') pronto += 1;
    else if (st === 'Em Trânsito' || st === 'Saiu para Entrega') transito += 1;
    else if (st === 'Entregue') entregue += 1;
    else if (st === 'Entrega Frustrada') frustrada += 1;
  }

  return {
    total,
    aguardando,
    separacao,
    pronto,
    transito,
    entregue,
    frustrada,
    unavailable: false,
    state: lista.length === 0 && (total === 0 || total === null) ? 'empty' : 'ready',
    amostraTruncada,
    loadedCount: lista.length,
    totalOficial: officialTotalValid,
  };
}
