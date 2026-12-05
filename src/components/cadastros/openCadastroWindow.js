/**
 * Abertura única de Visualizador de Cadastros Gerais.
 * Usa uniqueKey do WindowManager para impedir duas janelas no mesmo clique
 * (Card + botão Abrir / duplo clique). Guard síncrono cobre race do setState.
 * Mede primeira abertura vs reabertura (openTimingMs) para aceite HML.
 */

/** @type {Set<string>} */
const pendingOpenKeys = new Set();

/** @type {Map<string, { firstOpenAt: number, lastOpenAt: number, openCount: number }>} */
const openTimingByKey = new Map();

/**
 * @param {string} uniqueKey
 * @returns {{ kind: 'primeira'|'reabertura', openTimingMs: number, openCount: number }}
 */
export function recordCadastroOpenTiming(uniqueKey) {
  const now = typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
  const prev = openTimingByKey.get(uniqueKey);
  if (!prev) {
    openTimingByKey.set(uniqueKey, { firstOpenAt: now, lastOpenAt: now, openCount: 1 });
    return { kind: 'primeira', openTimingMs: 0, openCount: 1 };
  }
  const openTimingMs = Math.max(0, Math.round(now - prev.lastOpenAt));
  const openCount = prev.openCount + 1;
  openTimingByKey.set(uniqueKey, {
    firstOpenAt: prev.firstOpenAt,
    lastOpenAt: now,
    openCount,
  });
  return { kind: 'reabertura', openTimingMs, openCount };
}

/** @param {string} [uniqueKey] — se omitido, limpa tudo (testes). */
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
  const timing = recordCadastroOpenTiming(uniqueKey);
  const mergedProps = {
    ...props,
    openTimingKind: timing.kind,
    openTimingMs: timing.openTimingMs,
    openCount: timing.openCount,
  };
  if (pendingOpenKeys.has(uniqueKey)) {
    return openWindow(component, mergedProps, {
      title: title || entity || 'Cadastro',
      width,
      height,
      uniqueKey,
    });
  }
  pendingOpenKeys.add(uniqueKey);
  try {
    return openWindow(component, mergedProps, {
      title: title || entity || 'Cadastro',
      width,
      height,
      uniqueKey,
    });
  } finally {
    queueMicrotask(() => {
      pendingOpenKeys.delete(uniqueKey);
    });
  }
}
