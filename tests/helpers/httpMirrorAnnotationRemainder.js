import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export const httpGroupScopeHunks = [
  ['rest?: LocalRecord, extraGroupOr?: LocalRecord[]', 'rest?: LocalRecord'],
  ["    extraGroupOr: entityName === 'GrupoEmpresarial' && groupId && groupId === ctxGroupId ? [{ id: groupId }] : [],\n", ''],
];

// Only the proven self-group filter delta is peeled; all other runtime stays frozen.
function localBankReadRemainder(source) {
  for (const [current, previous] of localBankReadHunks) {
    assert.equal(source.split(current).length, 2, 'Exactly one approved local bank scope hunk');
    source = source.replace(current, () => previous);
  }
  return source;
}

export function httpGroupScopeRemainder(source, includesBankRead = true) {
  if (includesBankRead) source = localBankReadRemainder(source);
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

const localBankReadScope = `const applyLocalEntityReadScope = (db, entityName, records) => {
  const section = bankEntityReadSection(entityName);
  if (!section) return applyLocalPortalReadScope(db, entityName, records);

  const { user, groupId, empresaId, contexto } = getCurrentContext();
  const scope = validateGuardContext({ groupId, empresaId, contexto });
  const groups = getEntityStore(db, 'GrupoEmpresarial');
  const companies = getEntityStore(db, 'Empresa');
  if (!scope.valid || user?.disabled === true || !evaluateMfaScopeAccess(scope, { user, groups, companies }).allowed) {
    throw new Error('Contexto inválido para leitura bancária.');
  }

  const permission = { module: 'Financeiro', section, entityName };
  if (!evaluateLocalPermission({ ...permission, action: 'visualizar' }).allowed ||
      !evaluateLocalPermission({ ...permission, action: 'dados-sensiveis.visualizar' }).allowed) {
    throw new Error('Permissão negada para leitura bancária.');
  }

  const companyIds = new Set(companies
    .filter(company => (company.group_id || company.grupo_id || company.grupo_empresarial_id) === scope.groupId)
    .filter(company => evaluateMfaScopeAccess({ ...scope, scopeType: 'empresa', empresaId: company.id }, { user, groups, companies }).allowed)
    .map(company => company.id));
  return applyLocalPortalReadScope(db, entityName, records.filter(record =>
    (record.group_id || record.grupo_id) === scope.groupId &&
    companyIds.has(record.empresa_id) &&
    (scope.scopeType !== 'empresa' || scope.empresaId === record.empresa_id)
  ));
};

`;
const localBankReadHunks = [
  ['import { bankEntityReadSection } from "../../base44/functions/_lib/security/entityReadPolicy/bankEntityReadPolicy.js";\n', ''],
  ['import { evaluateMfaScopeAccess } from "../../base44/functions/_lib/security/totpVerificationPolicy/entry";\n', ''],
  [localBankReadScope, ''],
  ['    applyReadScope: applyLocalEntityReadScope,\n    scopeEvents: Boolean(bankEntityReadSection(entityName)),', '    applyReadScope: applyLocalPortalReadScope,'],
];

export function httpMirrorAnnotationRemainder(source) {
  // Accept the reviewed local RBAC delta only when the entire adapter matches.
  if (source === localAdapterAt('cfaca2c811ac50c75536b392f1c53797663f8eb9')) {
    source = localAdapterAt('6a21f00046b186f2fe8f043ef55a369b5692b9ca');
  }
  source = localBankReadRemainder(source);
  // Recognize the exact reviewed RBAC/import revision before checking the older HTTP contract.
  if (source === localAdapterAt('42a8f56ad')) source = localAdapterAt('bfc9fe4e4');
  assert.equal(source.split(mirrorInputAfter).length, 2, 'Exactly one complete mirror input annotation');
  return httpGroupScopeRemainder(source, false).replace(mirrorInputAfter, mirrorInputBefore);
}
