import { validarSegregacaoAntesDeSalvar } from '../components/sistema/central-perfis-acesso/segregacaoPerfil.js';
import { perfilNoContextoDeEscrita } from '../components/sistema/central-perfis-acesso/perfilExclusaoScope.js';
import { empresaPertenceAoGrupo, normalizeIdentifier, recordMatchesGroupScope } from '../components/lib/contextoMultiempresaPolicy.js';
import { normalizeEmpresaIds } from '../components/sistema/gestao-usuarios/gestaoUsuarioPolicy.js';

/** @typedef {Record<string, unknown>} LocalRecord */

/**
 * @typedef {{
 *   isTituloFinanceiro: (entityName: string) => boolean,
 *   notaFiscalEntities: string[],
 *   assertMutationAllowed: (entityName: string, action: string, id: unknown) => void,
 *   assertLegacyFieldAllowed: (entityName: string, data: LocalRecord) => void,
 *   assertSupplierFieldsAllowed: (entityName: string, data: LocalRecord) => void,
 *   stampRecordContext: (entityName: string, data: LocalRecord) => LocalRecord,
 *   getCurrentContext: () => { groupId?: unknown, empresaId?: unknown, contexto?: string },
 *   getStore: (db: LocalRecord, entityName: string) => LocalRecord[],
 *   normalizeFornecedorCadastro: (record: LocalRecord) => LocalRecord,
 *   assertFornecedorScope: (options: { record: LocalRecord, before: LocalRecord, currentGroupId?: unknown, companies: LocalRecord[] }) => unknown,
 *   findDuplicateMaster: (options: { entityName: string, record: LocalRecord, records: LocalRecord[], currentId: unknown }) => LocalRecord | null | undefined,
 *   assertBackupExpire: (before: LocalRecord) => unknown,
 *   assertPermissionAny: (entityName: string, actions: string[], id: unknown) => void,
 *   applyPilotoWrite: (db: LocalRecord, entityName: string, record: LocalRecord, before: LocalRecord) => LocalRecord,
 *   applyBackupWrite: (db: LocalRecord, entityName: string, record: LocalRecord, before: LocalRecord) => LocalRecord,
 *   applyLegacyReferenceUpdate: (db: LocalRecord, entityName: string, before: LocalRecord, patch: LocalRecord) => LocalRecord,
 * }} LocalEntityUpdatePreparationDependencies
 */

const SENSITIVE_CONTEXT_ENTITIES = ['OrdemProducao', 'Entrega', 'OrdemCompra', 'Oportunidade'];
const IMMUTABLE_COMPANY_ENTITIES = ['Entrega', 'OrdemCompra', 'OrdemProducao'];
const PROTECTED_USER_FIELDS = new Set([
  'id', 'email', 'role', '_app_role', 'mestre_local',
  'grupos_vinculados', 'pode_operar_em_grupo', 'pode_ver_todas_empresas',
  'group_id', 'grupo_id', 'grupo_empresarial_id', 'grupo_atual_id', 'grupo_padrao_id',
  'empresa_id', 'empresa_atual_id', 'empresa_padrao_id', 'contexto_atual',
]);
const FORNECEDOR_DOCUMENT_FIELDS = ['tipo_pessoa', 'cpf_cnpj', 'cpf', 'cnpj'];

/**
 * Prepara validacoes e enriquecimentos anteriores as transicoes operacionais.
 * A persistencia permanece sob responsabilidade do cliente chamador.
 * @param {{
 *   db: LocalRecord,
 *   entityName: string,
 *   id: unknown,
 *   data: LocalRecord,
 *   records: LocalRecord[],
 *   before: LocalRecord,
 *   dependencies: LocalEntityUpdatePreparationDependencies,
 * }} options
 * @returns {{ payload: LocalRecord, initialRecord: LocalRecord }}
 */
export const prepareLocalEntityUpdate = ({
  db,
  entityName,
  id,
  data,
  records,
  before,
  dependencies,
}) => {
  const isTitulo = dependencies.isTituloFinanceiro(entityName);
  const isNotaFiscal = dependencies.notaFiscalEntities.includes(entityName);
  const hasSpecialAuthorization = isTitulo
    || isNotaFiscal
    || SENSITIVE_CONTEXT_ENTITIES.includes(entityName)
    || entityName === 'BackupAutomatico';

  if (!hasSpecialAuthorization) {
    dependencies.assertMutationAllowed(entityName, 'editar', id);
  }
  dependencies.assertLegacyFieldAllowed(entityName, data);
  dependencies.assertSupplierFieldsAllowed(entityName, data);

  if (entityName === 'PerfilAcesso' && !perfilNoContextoDeEscrita(before, dependencies.getCurrentContext())) {
    throw new Error('O perfil de acesso está fora do contexto de edição.');
  }

  const userContext = entityName === 'User' ? dependencies.getCurrentContext() : null;
  if (userContext) {
    const targetGroupId = normalizeIdentifier(before.group_id || before.grupo_id || before.grupo_empresarial_id
      || before.grupo_atual_id || before.grupo_padrao_id);
    const targetCompanyIds = normalizeEmpresaIds([
      ...[before.empresa_id, before.empresa_atual_id, before.empresa_padrao_id].map(normalizeIdentifier),
      ...(Array.isArray(before.empresas_vinculadas)
        ? before.empresas_vinculadas.filter(link => link?.ativo !== false) : []),
    ]);
    const groupId = normalizeIdentifier(userContext.groupId);
    const groupMatch = groupId && (targetGroupId
      ? targetGroupId === groupId
      : dependencies.getStore(db, 'Empresa').some(company => empresaPertenceAoGrupo(company, groupId)
        && targetCompanyIds.includes(normalizeIdentifier(company.id))));
    const companyMatch = userContext.contexto === 'grupo'
      || targetCompanyIds.includes(normalizeIdentifier(userContext.empresaId));
    if (!groupMatch || !companyMatch) {
      throw new Error('O usuário não está disponível no contexto ativo.');
    }
  }
  if (userContext && userContext.contexto !== 'grupo') {
    const existingAccessType = before.nivel_acesso_contexto || before.escopo_acesso || 'empresa';
    const changesAccessType = ['nivel_acesso_contexto', 'escopo_acesso'].some(field => (
      Object.hasOwn(data, field) && data[field] !== (before[field] || existingAccessType)
    ));
    const changesGroupAccess = ['acesso_grupo', 'propagacao_grupo_empresas'].some(field => (
      Object.hasOwn(data, field) && data[field] !== (before[field] ?? false)
    ));
    if (changesAccessType || changesGroupAccess) {
      throw new Error('Altere o tipo de acesso no contexto do grupo.');
    }
  }

  if (userContext && Object.hasOwn(data, 'empresas_vinculadas')) {
    const groupMode = userContext.contexto === 'grupo';
    const activeCompanyId = String(userContext.empresaId || '');
    if (!(groupMode ? userContext.groupId : activeCompanyId) || !Array.isArray(data.empresas_vinculadas)) {
      throw new Error('Selecione um contexto válido para editar vínculos de acesso.');
    }
    const editableCompanyIds = new Set(groupMode
      ? dependencies.getStore(db, 'Empresa')
        .filter(company => empresaPertenceAoGrupo(company, userContext.groupId))
        .map(company => String(company.id || ''))
        .filter(Boolean)
      : [activeCompanyId]);
    const isEditable = link => normalizeEmpresaIds([link]).some(id => editableCompanyIds.has(id));
    const existingLinks = Array.isArray(before.empresas_vinculadas) ? before.empresas_vinculadas : [];
    const externalLinks = existingLinks.filter(link => !isEditable(link));
    const existingExternalIds = new Set(normalizeEmpresaIds(externalLinks));
    const requestedExternalIds = new Set(normalizeEmpresaIds(data.empresas_vinculadas).filter(id => !editableCompanyIds.has(id)));
    if (existingExternalIds.size !== requestedExternalIds.size
      || [...requestedExternalIds].some(id => !existingExternalIds.has(id))) {
      throw new Error(groupMode ? 'Edite apenas os vínculos das empresas do grupo ativo.' : 'Edite apenas os vínculos da empresa ativa.');
    }
    data = { ...data, empresas_vinculadas: [...externalLinks, ...data.empresas_vinculadas.filter(isEditable)] };
  }

  if (userContext && Object.hasOwn(data, 'perfil_acesso_nome') && !Object.hasOwn(data, 'perfil_acesso_id')) {
    data = { ...data, perfil_acesso_nome: before.perfil_acesso_id ? before.perfil_acesso_nome ?? null : null };
  }

  if (userContext && Object.hasOwn(data, 'perfil_acesso_id')) {
    const perfilId = normalizeIdentifier(data.perfil_acesso_id);
    const existingProfileId = normalizeIdentifier(before.perfil_acesso_id);
    if (!perfilId) {
      data = { ...data, perfil_acesso_id: null, perfil_acesso_nome: null };
    } else {
      const profile = dependencies.getStore(db, 'PerfilAcesso').find(record => normalizeIdentifier(record.id) === perfilId);
      if (perfilId !== existingProfileId) {
        const profileCompanyId = normalizeIdentifier(profile?.empresa_id);
        const allowedCompany = !profileCompanyId || (userContext.contexto === 'grupo'
          ? dependencies.getStore(db, 'Empresa').some(company => normalizeIdentifier(company.id) === profileCompanyId
            && empresaPertenceAoGrupo(company, userContext.groupId))
          : profileCompanyId === normalizeIdentifier(userContext.empresaId));
        if (!profile || profile.ativo === false || !recordMatchesGroupScope(profile, userContext.groupId) || !allowedCompany) {
          throw new Error('Selecione um perfil ativo disponível neste contexto.');
        }
      }
      const profileName = perfilId === existingProfileId ? before.perfil_acesso_nome : (profile?.nome_perfil ?? profile?.nome);
      data = { ...data, perfil_acesso_id: perfilId, perfil_acesso_nome: profileName ?? null };
    }
  }

  let payload = dependencies.stampRecordContext(entityName, data);
  if (userContext) {
    // A edição administrativa atualiza vínculos. Identidade, papéis privilegiados e sessão têm fluxos próprios.
    payload = Object.fromEntries(Object.entries(payload).filter(([field]) => !PROTECTED_USER_FIELDS.has(field)));
  }

  if (entityName === 'PerfilAcesso') {
    const ownershipFields = ['group_id', 'grupo_id', 'grupo_empresarial_id', 'empresa_id'];
    payload = Object.fromEntries(Object.entries(payload).filter(([field]) => !ownershipFields.includes(field)));
    if (Object.hasOwn(data, 'permissoes') || Object.hasOwn(data, 'conflitos_sod_detectados')) {
      const permissoes = Object.hasOwn(data, 'permissoes') ? payload.permissoes : before.permissoes;
      payload.conflitos_sod_detectados = validarSegregacaoAntesDeSalvar(permissoes);
    }
  }

  if (entityName === 'Fornecedor') {
    const { groupId: currentGroupId } = dependencies.getCurrentContext();
    const hasDocumentPatch = FORNECEDOR_DOCUMENT_FIELDS.some((field) => (
      Object.prototype.hasOwnProperty.call(payload, field)
    ));
    const normalized = hasDocumentPatch
      ? dependencies.normalizeFornecedorCadastro({ ...before, ...payload })
      : dependencies.normalizeFornecedorCadastro(payload);
    const merged = { ...before, ...normalized };
    dependencies.assertFornecedorScope({
      record: merged,
      before,
      currentGroupId,
      companies: dependencies.getStore(db, 'Empresa'),
    });
    if (hasDocumentPatch) {
      const duplicate = dependencies.findDuplicateMaster({
        entityName,
        record: merged,
        records,
        currentId: before.id,
      });
      if (duplicate) throw new Error('Cadastro duplicado no grupo para este documento.');
    }
    const normalizedFields = new Set(hasDocumentPatch ? FORNECEDOR_DOCUMENT_FIELDS : []);
    payload = Object.fromEntries(Object.entries(normalized).filter(([field]) => (
      Object.prototype.hasOwnProperty.call(payload, field) || normalizedFields.has(field)
    )));
  }

  if (
    (isTitulo || isNotaFiscal || SENSITIVE_CONTEXT_ENTITIES.includes(entityName))
    && before.empresa_id
    && !Object.prototype.hasOwnProperty.call(data, 'empresa_id')
  ) {
    payload.empresa_id = before.empresa_id;
    if (before.group_id) payload.group_id = before.group_id;
    if (before.grupo_id) payload.grupo_id = before.grupo_id;
  }
  if ((IMMUTABLE_COMPANY_ENTITIES.includes(entityName) || isNotaFiscal) && before.empresa_id) {
    payload.empresa_id = before.empresa_id;
  }

  if (entityName === 'BackupAutomatico') {
    const statusPatch = Object.prototype.hasOwnProperty.call(payload, 'status')
      ? String(payload.status || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      : '';
    if (statusPatch === 'expirado') {
      dependencies.assertBackupExpire(before);
      dependencies.assertPermissionAny(entityName, ['excluir', 'editar'], id);
    } else {
      dependencies.assertPermissionAny(entityName, ['editar', 'restaurar', 'executar'], id);
    }
  }

  const piloto = dependencies.applyPilotoWrite(db, entityName, payload, before);
  const backup = dependencies.applyBackupWrite(db, entityName, piloto, before);
  const initialRecord = dependencies.applyLegacyReferenceUpdate(db, entityName, before, backup);
  return { payload, initialRecord };
};
