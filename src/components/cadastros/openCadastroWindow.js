/**
 * Abertura única de Visualizador de Cadastros Gerais.
 * Usa uniqueKey do WindowManager para impedir duas janelas no mesmo clique
 * (Card + botão Abrir / duplo clique). Guard síncrono cobre race do setState.
 * Mede latencia real da abertura (primeira vs reabertura) para aceite HML -
 * openTimingMs = tempo ate openWindow retornar, nao o intervalo entre cliques.
 */

/** @type {Set<string>} */
const pendingOpenKeys = new Set();

/** @type {Map<string, { firstOpenAt: number, lastOpenAt: number, openCount: number, lastOpenTimingMs: number }>} */
const openTimingByKey = new Map();

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

/**
 * Inicia medição de abertura (marcador de ativação / clique Abrir).
 * @param {string} uniqueKey
 * @returns {{ kind: 'primeira'|'reabertura', openCount: number, startedAt: number }}
 */
export function beginCadastroOpenTiming(uniqueKey) {
  const startedAt = nowMs();
  const prev = openTimingByKey.get(uniqueKey);
  if (!prev) {
    return { kind: 'primeira', openCount: 1, startedAt };
  }
  return { kind: 'reabertura', openCount: prev.openCount + 1, startedAt };
}

/**
 * Fecha a medição no marco de janela criada (retorno de openWindow).
 * @param {string} uniqueKey
 * @param {{ kind: 'primeira'|'reabertura', openCount: number, startedAt: number }} begun
 * @returns {{ kind: 'primeira'|'reabertura', openTimingMs: number, openCount: number }}
 */
export function completeCadastroOpenTiming(uniqueKey, begun) {
  const endedAt = nowMs();
  const openTimingMs = Math.max(0, Math.round(endedAt - begun.startedAt));
  const prev = openTimingByKey.get(uniqueKey);
  openTimingByKey.set(uniqueKey, {
    firstOpenAt: prev?.firstOpenAt ?? begun.startedAt,
    lastOpenAt: endedAt,
    openCount: begun.openCount,
    lastOpenTimingMs: openTimingMs,
  });
  return { kind: begun.kind, openTimingMs, openCount: begun.openCount };
}

/**
 * Completa begin->complete no mesmo tick (latencia do proprio registro, ~0).
 * Preferir begin/complete em torno de openWindow na abertura real.
 */
export function recordCadastroOpenTiming(uniqueKey) {
  const begun = beginCadastroOpenTiming(uniqueKey);
  return completeCadastroOpenTiming(uniqueKey, begun);
}

/** @param {string} [uniqueKey] - se omitido, limpa tudo (testes). */
export function resetCadastroOpenTiming(uniqueKey) {
  if (uniqueKey) openTimingByKey.delete(uniqueKey);
  else openTimingByKey.clear();
}

/**
 * @param {(component: unknown, props?: object, options?: object) => string} openWindow
 * @param {object} args
 * @param {unknown} args.component
 * @param {string} args.entityName
 * @param {string} args.title
 * @param {object} [args.props]
 * @param {number} [args.width]
 * @param {number} [args.height]
 */
export function openCadastroEntityWindow(openWindow, {
  component,
  entityName,
  title,
  props = {},
  width = 1400,
  height = 800,
}) {
  if (component == null) throw new TypeError('Componente de cadastro obrigatorio.');
  const entity = String(entityName || '').trim();
  const uniqueKey = entity ? `Cadastros.${entity}.visualizador` : `Cadastros.${String(title || 'janela')}`;
  const begun = beginCadastroOpenTiming(uniqueKey);
  // Objeto mutável: openTimingMs é preenchido após openWindow, ainda no mesmo tick
  // (antes do paint do setState), para refletir latência de criação/reuso da janela.
  const mergedProps = {
    ...props,
    openTimingKind: begun.kind,
    openTimingMs: 0,
    openCount: begun.openCount,
  };
  const options = {
    title: title || entity || 'Cadastro',
    width,
    height,
    uniqueKey,
    // Reabertura: WindowManager mantém props antigas sem este flag; a barra
    // de status em Cadastros.jsx leria openTimingKind=primeira para sempre.
    refreshPropsOnReuse: true,
  };

  const openWithLatency = () => {
    const windowId = openWindow(component, mergedProps, options);
    const timing = completeCadastroOpenTiming(uniqueKey, begun);
    mergedProps.openTimingMs = timing.openTimingMs;
    return windowId;
  };

  if (pendingOpenKeys.has(uniqueKey)) {
    return openWithLatency();
  }
  pendingOpenKeys.add(uniqueKey);
  try {
    return openWithLatency();
  } finally {
    queueMicrotask(() => {
      pendingOpenKeys.delete(uniqueKey);
    });
  }
}
