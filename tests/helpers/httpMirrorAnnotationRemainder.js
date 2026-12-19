import assert from 'node:assert/strict';

export const httpGroupScopeHunks = [
  ['rest?: LocalRecord, extraGroupOr?: LocalRecord[]', 'rest?: LocalRecord'],
  ["    extraGroupOr: entityName === 'GrupoEmpresarial' && groupId && groupId === ctxGroupId ? [{ id: groupId }] : [],\n", ''],
];

/** #724: peel sort estável (data_aprovacao ausente) → comparador ancestral. */
export const localSortStabilityHunks = [
  [
    'import { createLocalEntityProxy, createLocalEntityReadApi, runLocalEntityReadFunction, sortLocalEntityRecords } from "@/api/localEntityReadApi";\n',
    'import { createLocalEntityProxy, createLocalEntityReadApi, runLocalEntityReadFunction } from "@/api/localEntityReadApi";\n',
  ],
  [
    `const sortRecords = (records, order, direction) => (
  sortLocalEntityRecords(records, order, direction, getValue)
);
`,
    `const sortRecords = (records, order, direction) => {
  if (!order) return records;
  let field = order;
  let dir = direction || 'asc';
  if (typeof order === 'string' && order.startsWith('-')) {
    field = order.slice(1);
    dir = 'desc';
  }

  return [...records].sort((a, b) => {
    const av = getValue(a, field);
    const bv = getValue(b, field);
    const at = Date.parse(av);
    const bt = Date.parse(bv);
    const left = Number.isNaN(at) ? av : at;
    const right = Number.isNaN(bt) ? bv : bt;
    if (left === right) return 0;
    const result = left > right ? 1 : -1;
    return dir === 'desc' ? -result : result;
  });
};
`,
  ],
];

// Only the proven self-group filter delta is peeled; all other runtime stays frozen.
export function httpGroupScopeRemainder(source) {
  for (const [current, previous] of httpGroupScopeHunks) {
    assert.equal(source.split(current).length, 2, 'Exactly one approved self-group scope hunk');
    source = source.replace(current, previous);
  }
  return source;
}

export function localSortStabilityRemainder(source) {
  for (const [current, previous] of localSortStabilityHunks) {
    assert.equal(source.split(current).length, 2, 'Exactly one local sort stability hunk');
    source = source.replace(current, previous);
  }
  return source;
}

export const mirrorInputBefore = ' * @param {{ groupId: string, empresaId?: string | null }} input';
export const mirrorInputAfter = ` * @param {{ groupId?: string, empresaId?: string | null, groupName?: string | null,
 * empresas?: Array<{id: string, group_id?: string, razao_social?: string, nome_fantasia?: string | null, cnpj?: string | null, status?: string}>,
 * perfilAcessoId?: string | null, permissoes?: Record<string, unknown> | null,
 * perfilNome?: string | null }} input`;

export function httpMirrorAnnotationRemainder(source) {
  source = localSortStabilityRemainder(source);
  assert.equal(source.split(mirrorInputAfter).length, 2, 'Exactly one complete mirror input annotation');
  return httpGroupScopeRemainder(source).replace(mirrorInputAfter, mirrorInputBefore);
}

const LOCAL_ENTITY_SORT_START = '/** Fallbacks alinhados ao histórico da Central (data_aprovacao → updated → created). */\n';
const LOCAL_ENTITY_SORT_END = '/** @param {unknown} value */\nconst normalizeLocalReadSkip = (value) => {';

/** Peel #724 sort/calendário de localEntityReadApi → bytes stage80. */
export function localEntityDecisionSortRemainder(source) {
  const text = source.replace(/\r\n/g, '\n');
  const start = text.indexOf(LOCAL_ENTITY_SORT_START);
  const end = text.indexOf(LOCAL_ENTITY_SORT_END);
  assert.ok(start >= 0 && end > start, 'src/api/localEntityReadApi.js: exact decision sort block');
  assert.equal(text.indexOf(LOCAL_ENTITY_SORT_START, start + 1), -1, 'src/api/localEntityReadApi.js: unique decision sort block');
  const peeled = `${text.slice(0, start)}${text.slice(end)}`;
  return source.includes('\r\n') ? peeled.replace(/\n/g, '\r\n') : peeled;
}
