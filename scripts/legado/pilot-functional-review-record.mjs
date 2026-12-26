import { projectAssistedLegacyReview, rowHash } from './pilot-functional-policy.mjs';
import { SECRET_MIGRACAO_KEYS } from '../../src/components/lib/migracaoErpPolicy.js';
import { normalizeReviewField, prepareAssistedReviewProposal as prepareProposal } from '../../server/src/services/legacyClientReviewProposal.js';
export { normalizeReviewField };

const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const fields = new Set(['codigo', 'codigo_legado', 'nome', 'razao_social', 'nome_fantasia', 'descricao',
  'cep', 'logradouro', 'numero', 'complemento', 'referencia', 'bairro', 'cidade', 'uf', 'estado', 'pais', 'finalidades',
  'unidade_origem', 'unidade_principal', 'codigo_classe', 'email', 'contato_email', 'documento', 'cpf', 'cnpj']);
const protectedFields = new Set(['codigo', 'codigo_legado', 'nome', 'razao_social', 'nome_fantasia', 'email', 'contato_email', 'documento', 'cpf', 'cnpj',
  'cep', 'logradouro', 'numero', 'complemento', 'referencia', 'bairro', 'cidade', 'uf', 'estado', 'pais', 'finalidades']);
const secret = key => SECRET_MIGRACAO_KEYS.some(value => value.toLowerCase() === key.toLowerCase());
const immutable = new Set(['codigo', 'codigo_legado', 'codigo_classe', 'unidade_origem']);
const fail = code => { throw new Error(code); };
export const protectReviewValue = value => Array.isArray(value) ? value.map(protectReviewValue)
  : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value)
    .filter(([key]) => !secret(key)).map(([key, item]) => [key, protectReviewValue(item)])) : value;

export function validateAssistedReviewSource(sourceIndex, provenance, synthetic = false) {
  if (!Number.isSafeInteger(sourceIndex) || sourceIndex < 0
      || !hash(provenance?.fileSha256) || !hash(provenance.rowSha256)
      || typeof provenance.sourceSystem !== 'string' || !provenance.sourceSystem || !provenance.file
      || (synthetic && provenance.sourceSystem !== 'SYNTHETIC')) fail('REVIEW_SOURCE_CONTRACT_REQUIRED');
}

export function buildAssistedReviewRecord({ entity, sourceIndex, original, provenance, context, evidence,
  permissionSnapshot = {}, synthetic = false }) {
  if (!['cliente', 'fornecedor', 'produto', 'endereco-cliente', 'endereco-fornecedor'].includes(entity)
      || !original || typeof original !== 'object'
      || !uuid(context?.groupId) || (context.empresaId != null && !uuid(context.empresaId))) fail('REVIEW_SOURCE_CONTRACT_REQUIRED');
  validateAssistedReviewSource(sourceIndex, provenance, synthetic);
  const projected = projectAssistedLegacyReview(evidence);
  const viewFields = Object.entries(original).filter(([key]) => fields.has(key) && !secret(key)).map(([name, value]) => ({
    name, originalPresent: true, original: protectReviewValue(value), protected: protectedFields.has(name), editable: !immutable.has(name),
    reasons: projected.reasons.filter(reason => reason.field === name).map(reason => reason.reason),
    normalization: normalizeReviewField(name, value),
  }));
  for (const reason of projected.reasons) if (fields.has(reason.field) && !viewFields.some(field => field.name === reason.field))
    viewFields.push({ name: reason.field, originalPresent: false, protected: protectedFields.has(reason.field), editable: !immutable.has(reason.field),
      reasons: [reason.reason], normalization: { proposed: null, rule: null } });
  const scopeMatches = permissionSnapshot.groupId === context.groupId
    && (permissionSnapshot.empresaId ?? null) === (context.empresaId ?? null);
  return { key: `${entity}:${sourceIndex}`, entity, sourceIndex, synthetic,
    context: { groupId: context.groupId, empresaId: context.empresaId ?? null },
    provenance: Object.fromEntries(['file', 'sourceSystem', 'fileSha256', 'rowSha256', 'batch']
      .filter(key => Object.hasOwn(provenance, key)).map(key => [key, provenance[key]])),
    sourceFingerprint: rowHash(original), fields: viewFields, ...projected,
    actions: { inspect: true, prepareDraft: scopeMatches && permissionSnapshot.loaded === true
      && permissionSnapshot.canImport === true && permissionSnapshot.canEdit === true,
    viewProtected: scopeMatches && permissionSnapshot.loaded === true && permissionSnapshot.canViewSensitive === true,
    apply: false, releaseOperational: false } };
}

export function prepareAssistedReviewProposal(record, command, options) {
  return prepareProposal(record, command, { ...options,
    isAllowedField: field => fields.has(field) && !secret(field) && !immutable.has(field),
  });
}

export function collectAssistedReviewProposal(journal, proposal) {
  if (!Array.isArray(journal) || proposal?.applied !== false || proposal?.operationalAuthorized !== false
      || proposal.status !== 'PENDING_CANONICAL_REVALIDATION' || !hash(proposal.commandHash)) fail('REVIEW_PROPOSAL_REQUIRED');
  const { commandHash, ...payload } = proposal;
  if (rowHash(payload) !== commandHash) fail('REVIEW_PROPOSAL_TAMPERED');
  const operations = new Set();
  for (const entry of journal) {
    const { commandHash: previousHash, ...previous } = entry;
    if (entry.applied !== false || entry.operationalAuthorized !== false
        || entry.status !== 'PENDING_CANONICAL_REVALIDATION'
        || !hash(previousHash) || rowHash(previous) !== previousHash || operations.has(entry.operationId))
      fail('REVIEW_JOURNAL_TAMPERED');
    operations.add(entry.operationId);
  }
  const known = journal.filter(item => item.operationId === proposal.operationId);
  if (known.length > 1 || (known.length && known[0].commandHash !== commandHash)) fail('REVIEW_OPERATION_CONFLICT');
  return { journal: known.length ? structuredClone(journal) : [...structuredClone(journal), structuredClone(proposal)],
    reused: known.length === 1, masterWrites: 0 };
}

export function createSyntheticAssistedReviewRecords() {
  const context = { groupId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', empresaId: null };
  const base = { identityVerified: true, scopeVerified: true, canonicalValidated: true, reconciled: true, imported: true, issues: [] };
  const examples = [base, { ...base, issues: [{ field: 'numero', reason: 'SOURCE_FIELD_ABSENT', critical: false, blocks: ['endereco.entrega'] }] },
    { ...base, canonicalValidated: false, issues: [{ field: 'pais', reason: 'SOURCE_FIELD_ABSENT', critical: true, blocks: ['endereco.entrega'] }] },
    { ...base, batchReverted: true }];
  return examples.map((evidence, index) => buildAssistedReviewRecord({ entity: 'cliente', sourceIndex: index, synthetic: true,
    context, evidence, original: { codigo: `00000${index + 1}`, nome: `Pessoa SINTETICA ${index + 1}`, cep: '12.345-678', uf: ' sp ' },
    provenance: { sourceSystem: 'SYNTHETIC', file: 'clientes-sinteticos.csv', fileSha256: 'a'.repeat(64), rowSha256: 'b'.repeat(64), batch: 'preview-review' },
    permissionSnapshot: { ...context, loaded: true, canImport: true, canEdit: true, canViewSensitive: true } }));
}

/** Isolated synthetic acceptance path only. The draft cannot supply its own authorization or target. */
export async function applySyntheticInactiveNameReview(record, draft, binding,
  { context, rbacGuard, clienteService, authorizeReview } = {}) {
  record = structuredClone(record); draft = structuredClone(draft); binding = structuredClone(binding);
  context = Object.freeze({ ...context });
  const exactKeys = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && Object.keys(value).every(key => keys.includes(key));
  if (!exactKeys(draft, ['kind', 'synthetic', 'recordKey', 'command', 'applied', 'operationalAuthorized'])
      || draft.kind !== 'UNTRUSTED_REVIEW_DRAFT' || draft.synthetic !== true
      || draft.applied !== false || draft.operationalAuthorized !== false || draft.recordKey !== record?.key
      || record?.entity !== 'cliente' || record.synthetic !== true || record.provenance?.sourceSystem !== 'SYNTHETIC'
      || draft.command?.field !== 'nome' || context.empresaId != null || context.scopeType === 'empresa'
      || typeof authorizeReview !== 'function' || typeof clienteService?.correctInactiveLegacyName !== 'function')
    fail('REVIEW_SYNTHETIC_ACCEPTANCE_REQUIRED');
  if (!exactKeys(binding, ['environment', 'recordKey', 'sourceFingerprint', 'id', 'expectedFingerprint',
    'sourceSystem', 'legacyCode', 'batch', 'sourceProof']) || binding.environment !== 'ISOLATED_SYNTHETIC'
      || binding.recordKey !== record.key || binding.sourceFingerprint !== record.sourceFingerprint
      || binding.sourceSystem !== 'SYNTHETIC' || !uuid(binding.id) || !uuid(binding.batch)
      || !hash(binding.expectedFingerprint) || typeof binding.legacyCode !== 'string' || !binding.legacyCode
      || record.fields.find(field => field.name === 'codigo_legado')?.original !== binding.legacyCode
      || !exactKeys(binding.sourceProof, ['fileSha256', 'rowSha256', 'parser'])
      || binding.sourceProof.fileSha256 !== record.provenance.fileSha256
      || binding.sourceProof.rowSha256 !== record.provenance.rowSha256
      || binding.sourceProof.parser !== 'csv-rfc4180-doublequote-v1') fail('REVIEW_CANONICAL_BINDING_REQUIRED');
  const proposal = await prepareAssistedReviewProposal(record, draft.command, { context, rbacGuard });
  const request = { proposalHash: proposal.commandHash, bindingHash: rowHash(binding), recordHash: rowHash(record),
    actorId: context.actorId, groupId: context.groupId };
  const decision = structuredClone(await authorizeReview(structuredClone(request), context));
  if (!decision || decision.approved !== true || !uuid(decision.authorizationRef)
      || Object.entries(request).some(([key, value]) => decision[key] !== value)) fail('REVIEW_EXPLICIT_AUTHORIZATION_REQUIRED');
  const result = await clienteService.correctInactiveLegacyName(context, { mode: 'apply', id: binding.id,
    operationId: proposal.operationId, expectedFingerprint: binding.expectedFingerprint,
    sourceSystem: binding.sourceSystem, legacyCode: binding.legacyCode, batch: binding.batch,
    correctedName: proposal.proposedValue, sourceProof: binding.sourceProof,
    reviewProof: { recordKey: record.key, sourceFingerprint: record.sourceFingerprint,
      proposalHash: proposal.commandHash, bindingHash: request.bindingHash, recordHash: request.recordHash, authorizationRef: decision.authorizationRef,
      reason: proposal.reason, evidenceRefs: proposal.evidenceRefs } });
  return { ...result, proposalHash: proposal.commandHash, status: 'APPLIED_INACTIVE_SYNTHETIC', operationalAuthorized: false };
}
