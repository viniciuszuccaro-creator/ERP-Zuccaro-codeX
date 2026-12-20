/** @typedef {Record<string, unknown>} LocalRecord */
/** @typedef {(event: { type: string, data: LocalRecord }) => void} EntityListener */

const ENTITY_NAME_PATTERN = /^[A-Z][A-Za-z0-9]{0,79}$/;
const SORT_FIELD_PATTERN = /^-?[A-Za-z_][A-Za-z0-9_.]*$/;
const BLOCKED_ENTITY_NAMES = new Set(['__proto__', 'prototype', 'constructor']);

/** @param {unknown} value */
export const normalizeLocalReadEntityName = (value) => {
  const entityName = String(value || '').trim();
  if (!entityName) return '';
  if (BLOCKED_ENTITY_NAMES.has(entityName) || !ENTITY_NAME_PATTERN.test(entityName)) {
    throw new Error('Nome de entidade invalido para leitura local.');
  }
  return entityName;
};

/** @param {unknown} value */
const normalizeLocalReadSort = (value) => {
  if (value === undefined || value === null || value === '') return '';
  const sortField = String(value).trim();
  if (!SORT_FIELD_PATTERN.test(sortField)) {
    throw new Error('Campo de ordenacao invalido para leitura local.');
  }
  return sortField;
};

/** @param {unknown} value */
const normalizeLocalReadLimit = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('Limite invalido para leitura local.');
  }
  return Math.min(limit, 500);
};

/** Fallbacks alinhados ao histórico da Central (data_aprovacao → updated → created). */
const SORT_FIELD_FALLBACKS = Object.freeze({
  data_aprovacao: Object.freeze(['data_aprovacao', 'updated_date', 'created_date']),
});

/**
 * Data civil válida. Date.parse('2026-02-30') vira 02/03; 29/02/2024 permanece.
 * @param {unknown} value
 * @returns {number}
 */
export function parseStrictCalendarMs(value) {
  if (value == null || value === '') return NaN;
  const raw = String(value).trim();
  if (!raw) return NaN;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/);
  if (!match) {
    const ms = Date.parse(raw);
    return Number.isNaN(ms) ? NaN : ms;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return NaN;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year
    || utc.getUTCMonth() !== month - 1
    || utc.getUTCDate() !== day
  ) {
    return NaN;
  }
  const ms = Date.parse(raw.length === 10 ? `${raw}T00:00:00.000Z` : raw);
  return Number.isNaN(ms) ? NaN : ms;
}

/**
 * Coluna Data da Central: só data_aprovacao válida; senão "—".
 * Fallback de updated/created fica só na ordenação.
 * @param {unknown} value
 */
export function formatPedidoDecisionDate(value) {
  const ms = parseStrictCalendarMs(value);
  if (Number.isNaN(ms)) return '—';
  return new Date(ms).toLocaleString('pt-BR');
}

/**
 * Timestamp de decisão de aprovação (mesma regra do histórico da Central).
 * Data impossível não conta; usa updated/created só para ordenar.
 * @param {LocalRecord} [row]
 * @param {(record: LocalRecord, field: string) => unknown} [getValue]
 */
export function pedidoDecisionSortMs(
  row = {},
  getValue = (record, field) => (record == null ? undefined : record[field]),
) {
  for (const key of SORT_FIELD_FALLBACKS.data_aprovacao) {
    const raw = getValue(row, key);
    if (raw == null || raw === '') continue;
    const ms = parseStrictCalendarMs(raw);
    if (!Number.isNaN(ms)) return ms;
  }
  return 0;
}

/**
 * Ordenação local estável: datas ausentes/inválidas = mais antigas.
 * Em `data_aprovacao`, usa a mesma cadeia da Central (updated/created).
 * @param {LocalRecord[]} records
 * @param {string} [order]
 * @param {string} [direction]
 * @param {(record: LocalRecord, field: string) => unknown} [getValue]
 */
export function sortLocalEntityRecords(
  records,
  order,
  direction,
  getValue = (record, field) => (record == null ? undefined : record[field]),
) {
  if (!order) return records;
  let field = order;
  let dir = direction || 'asc';
  if (typeof order === 'string' && order.startsWith('-')) {
    field = order.slice(1);
    dir = 'desc';
  }

  if (field === 'data_aprovacao') {
    return [...records].sort((a, b) => {
      const at = pedidoDecisionSortMs(a, getValue);
      const bt = pedidoDecisionSortMs(b, getValue);
      if (at === bt) return 0;
      const result = at > bt ? 1 : -1;
      return dir === 'desc' ? -result : result;
    });
  }

  return [...records].sort((a, b) => {
    const av = getValue(a, field);
    const bv = getValue(b, field);
    const at = av == null || av === '' ? NaN : parseStrictCalendarMs(av);
    const bt = bv == null || bv === '' ? NaN : parseStrictCalendarMs(bv);
    const aDate = !Number.isNaN(at);
    const bDate = !Number.isNaN(bt);
    if (aDate && bDate) {
      if (at === bt) return 0;
      const result = at > bt ? 1 : -1;
      return dir === 'desc' ? -result : result;
    }
    if (aDate !== bDate) {
      if (aDate) return dir === 'desc' ? -1 : 1;
      return dir === 'desc' ? 1 : -1;
    }
    const left = av == null ? '' : av;
    const right = bv == null ? '' : bv;
    if (left === right) return 0;
    const result = left > right ? 1 : -1;
    return dir === 'desc' ? -result : result;
  });
}

/** @param {unknown} value */
const normalizeLocalReadSkip = (value) => {
  if (value === undefined || value === null || value === '') return 0;
  const skip = Number(value);
  if (!Number.isInteger(skip) || skip < 0) {
    throw new Error('Deslocamento invalido para leitura local.');
  }
  return skip;
};

/**
 * Executa as leituras genericas do dispatcher pela API de entidades existente.
 * O filtro contextual e composto antes da consulta, que recebe ordenacao e
 * paginacao juntas para selecionar a pagina correta.
 * @param {'getEntityRecord' | 'entityListSorted'} functionName
 * @param {{ entityName?: unknown, filter?: LocalRecord, sortField?: unknown, sortDirection?: unknown, limit?: unknown, skip?: unknown }} payload
 * @param {{
 *   expandFilter: (entityName: string, filter: LocalRecord) => LocalRecord,
 *   listEntity: (entityName: string, filter: LocalRecord, order?: string, limit?: number, skip?: number) => Promise<LocalRecord[]>,
 * }} dependencies
 */
export const runLocalEntityReadFunction = async (functionName, payload = {}, dependencies) => {
  const entityName = normalizeLocalReadEntityName(payload.entityName);
  if (!entityName) return { data: [] };
  if (payload.filter !== undefined && (payload.filter === null || typeof payload.filter !== 'object' || Array.isArray(payload.filter))) {
    throw new Error('Filtro invalido para leitura local.');
  }

  const filter = dependencies.expandFilter(entityName, payload.filter || {});
  const requestedSort = normalizeLocalReadSort(payload.sortField);
  let order = requestedSort || undefined;
  if (functionName === 'entityListSorted' && requestedSort) {
    const field = requestedSort.startsWith('-') ? requestedSort.slice(1) : requestedSort;
    const embeddedDirection = requestedSort.startsWith('-') ? 'desc' : 'asc';
    const direction = payload.sortDirection === undefined || payload.sortDirection === null || payload.sortDirection === ''
      ? embeddedDirection
      : String(payload.sortDirection).trim().toLowerCase();
    if (direction !== 'asc' && direction !== 'desc') {
      throw new Error('Direcao de ordenacao invalida para leitura local.');
    }
    order = `${direction === 'desc' ? '-' : ''}${field}`;
  }

  const data = await dependencies.listEntity(
    entityName,
    filter,
    order,
    normalizeLocalReadLimit(payload.limit),
    normalizeLocalReadSkip(payload.skip),
  );
  return { data };
};

/**
 * @typedef {{
 *   loadDb: () => LocalRecord,
 *   expandFilter: (entityName: string, filter: LocalRecord) => LocalRecord,
 *   applyReadScope: (db: LocalRecord, entityName: string, records: LocalRecord[]) => LocalRecord[],
 *   getStore: (db: LocalRecord, entityName: string) => LocalRecord[],
 *   matchesFilter: (record: LocalRecord, filter: LocalRecord) => boolean,
 *   sortRecords: (records: LocalRecord[], order?: string) => LocalRecord[],
 *   listeners: Map<string, Set<EntityListener>>,
 * }} LocalEntityReadDependencies
 */

/**
 * Cria somente a parte de leitura da API local. O escopo e aplicado antes de
 * ordenar ou paginar para impedir que a primeira pagina misture empresas.
 * @param {string} entityName
 * @param {LocalEntityReadDependencies} dependencies
 */
export const createLocalEntityReadApi = (entityName, dependencies) => {
  const filter = async (query = {}, order, limit, skip = 0) => {
    if (typeof order === 'number') {
      skip = limit || 0;
      limit = order;
      order = undefined;
    }
    const db = dependencies.loadDb();
    const scopedFilter = dependencies.expandFilter(entityName, query);
    const records = dependencies.applyReadScope(
      db,
      entityName,
      dependencies.getStore(db, entityName).filter((record) => (
        dependencies.matchesFilter(record, scopedFilter)
      )),
    );
    return dependencies.sortRecords(records, order)
      .slice(skip || 0, limit ? (skip || 0) + limit : undefined);
  };

  return {
    async list(order, limit, skip = 0) {
      return filter({}, order, limit, skip);
    },
    filter,
    async get(id) {
      const db = dependencies.loadDb();
      const record = dependencies.getStore(db, entityName)
        .find((item) => String(item.id) === String(id));
      if (!record) throw new Error(`${entityName} local nao encontrado: ${id}`);
      const scoped = dependencies.applyReadScope(db, entityName, [record]);
      if (!scoped.length) throw new Error(`${entityName} local nao encontrado: ${id}`);
      return scoped[0];
    },
    async schema() {
      const db = dependencies.loadDb();
      const sample = dependencies.getStore(db, entityName)[0] || {};
      const properties = Object.fromEntries(
        ['id', 'created_date', 'updated_date', 'empresa_id', 'group_id', ...Object.keys(sample)]
          .map((key) => [key, { type: 'string' }]),
      );
      return { properties };
    },
    subscribe(listener) {
      if (!dependencies.listeners.has(entityName)) {
        dependencies.listeners.set(entityName, new Set());
      }
      dependencies.listeners.get(entityName)?.add(listener);
      return () => dependencies.listeners.get(entityName)?.delete(listener);
    },
  };
};

/** Access observation is local instrumentation, never backend authorization.
 * @type {WeakMap<object, Set<(name:string, api:unknown)=>void>>} */
const entityApiObservers = new WeakMap();
/** @type {WeakMap<object, Set<string>>} */
const observingEntityNames = new WeakMap();
/** @type {WeakMap<object, Map<string, 'local'|'http'>>} */
const entityApiTransports = new WeakMap();

/** HTTP owns its tenant headers and payload schema; a local stamper must not rewrite them.
 * @param {object} root @param {string} name */
export function isHttpEntityApiAccess(root, name) {
  return entityApiTransports.get(root)?.get(name) === 'http';
}

/** @param {object} root @param {(name:string, api:unknown)=>void} observer */
export function observeEntityApiAccess(root, observer) {
  let observers = entityApiObservers.get(root);
  if (!observers) { observers = new Set(); entityApiObservers.set(root, observers); }
  observers.add(observer);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    observers.delete(observer);
    if (!observers.size) entityApiObservers.delete(root);
  };
}

/** @template T @param {object} root @param {string} name @param {T} api
 * @param {'local'|'http'} [transport] @returns {T} */
export function notifyEntityApiAccess(root, name, api, transport = 'local') {
  let transports = entityApiTransports.get(root);
  if (!transports) { transports = new Map(); entityApiTransports.set(root, transports); }
  transports.set(name, transport);
  const observers = entityApiObservers.get(root);
  if (!observers?.size) return api;
  let active = observingEntityNames.get(root);
  if (active?.has(name)) return api;
  if (!active) { active = new Set(); observingEntityNames.set(root, active); }
  active.add(name);
  try {
    for (const observer of [...observers]) observer(name, api);
    return api;
  } finally {
    active.delete(name);
    if (!active.size) observingEntityNames.delete(root);
  }
}

/**
 * Mantem o carregamento tardio das entidades e a mesma instancia por nome.
 * @template T
 * @param {(entityName:string)=>T} createEntityApi
 * @returns {Record<string,T>}
 */
export const createLocalEntityProxy = (createEntityApi) => {
 const root = new Proxy({}, {
  get(target, prop) {
    if (typeof prop !== 'string') return undefined;
    if (!target[prop]) target[prop] = createEntityApi(prop);
    return notifyEntityApiAccess(root, prop, target[prop]);
  },
 });
 return root;
};
