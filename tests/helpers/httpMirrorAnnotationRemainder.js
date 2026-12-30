import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export const httpGroupScopeHunks = [
  ['rest?: LocalRecord, extraGroupOr?: LocalRecord[]', 'rest?: LocalRecord'],
  ["    extraGroupOr: entityName === 'GrupoEmpresarial' && groupId && groupId === ctxGroupId ? [{ id: groupId }] : [],\n", ''],
];

// Only the proven self-group filter delta is peeled; all other runtime stays frozen.
export function httpGroupScopeRemainder(source) {
  for (const [current, previous] of httpGroupScopeHunks) {
    assert.equal(source.split(current).length, 2, 'Exactly one approved self-group scope hunk');
    source = source.replace(current, previous);
  }
  return source;
}

export const mirrorInputBefore = ' * @param {{ groupId: string, empresaId?: string | null }} input';
export const mirrorInputAfter = ` * @param {{ groupId?: string, empresaId?: string | null, groupName?: string | null,
 * empresas?: Array<{id: string, group_id?: string, razao_social?: string, nome_fantasia?: string | null, cnpj?: string | null, status?: string}>,
 * perfilAcessoId?: string | null, permissoes?: Record<string, unknown> | null,
 * perfilNome?: string | null }} input`;

const localAdapterAt = (revision) => execFileSync('git', ['show', `${revision}:src/api/localBase44Client.js`], {
  encoding: 'utf8',
}).replace(/\r\n/g, '\n');

export function httpMirrorAnnotationRemainder(source) {
  // Recognize the exact reviewed RBAC/import revision before checking the older HTTP contract.
  assert.equal(source, localAdapterAt('42a8f56ad'), 'Local adapter must match its reviewed access/import revision');
  source = localAdapterAt('bfc9fe4e4');
  assert.equal(source.split(mirrorInputAfter).length, 2, 'Exactly one complete mirror input annotation');
  return httpGroupScopeRemainder(source).replace(mirrorInputAfter, mirrorInputBefore);
}
