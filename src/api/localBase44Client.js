import { prepararEscopoNovoPerfil } from "../components/sistema/central-perfis-acesso/perfilExclusaoScope.js";
import { normalizeInvitationEmail } from "../../base44/functions/_lib/security/guardCallPolicy/invitationEmail.js";
import {
  buildMultiempresaReadFilter,
  entityRequiresEmpresaOnWrite,
  empresaPertenceAoGrupo,
  resolveEmpresaIdOnWrite,
  toEntityScope,
  validateMultiempresaContext,
} from "@/components/lib/contextoMultiempresaPolicy";
import { sanitizeAuditPayload, sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { assertLocalSelfUpdateContext, selectLocalSelfUpdateFields, buildLocalAccessVersion, buildLocalAuthDeniedAuditRecord, buildLocalSingleSessionRevocations, createAuthDeniedError, evaluateLocalUserSession, markLocalLoggedOut, prepareLocalReauthentication, readLocalAuthState, resolveLocalSessionTimeoutConfig, resolveLocalSingleSessionConfig, writeLocalAuthState, LOCAL_SESSION_ID_KEY } from "@/api/localAuthSessionPolicy";
import { createLocalStorageAdapter } from "@/api/localStorageAdapter";
import { bankEntityReadSection } from "../../base44/functions/_lib/security/entityReadPolicy/bankEntityReadPolicy.js";
import { evaluateMfaScopeAccess } from "../../base44/functions/_lib/security/totpVerificationPolicy/entry";
import { createLocalEntityProxy, createLocalEntityReadApi, runLocalEntityReadFunction } from "@/api/localEntityReadApi";
import { runLocalEntityCreatePipeline } from "@/api/localEntityCreatePipeline";
import { applyLocalEntityUpdateTransitions } from "@/api/localEntityUpdateTransitions";
import { prepareLocalEntityUpdate } from "@/api/localEntityUpdatePreparation";
import { runLocalEntityDeletePipeline } from "@/api/localEntityDeletePipeline";
import { runLocalBackupRestorePipeline } from "@/api/localBackupRestorePipeline";
import { runLocalEntityBulkCreatePipeline } from "@/api/localEntityBulkCreatePipeline";
import { upsertLocalConfig } from "@/api/localConfigApi";
import { runLocalEntityCounts } from "@/api/localEntityCountApi";
import { runLocalEntityGuard } from "@/api/localEntityGuardApi";
import { runLocalTotpVerification } from "@/api/localTotpVerificationApi";
import {
  applyLegacyReferenceCodePolicy,
  applyMasterCadastroOnCreate,
  assertFornecedorScope,
  assertLegacyReferenceScope,
  findDuplicateMaster,
  LEGACY_REFERENCE_CODE_SPECS,
  MASTER_CODE_SPECS,
  normalizeFornecedorCadastro,
  parseNumericCode,
  sequenceKeyFor,
} from "@/api/localCadastroMasterPolicy";
import { assertMovimentacaoEstoque, configAllowsNegativeStock, HISTORICO_ESTOQUE_ENTITIES, isAjusteEstoque } from "@/components/lib/estoqueMovimentoPolicy";
import {
  assertTituloOnCreate,
  assertTituloOnDelete,
  assertTituloOnUpdate,
  isTituloFinanceiroEntity,
  tituloSettlementPermissionActions,
} from "@/components/lib/financeiroTituloPolicy";
import {
  applyNumeroNfeOnCreate,
  assertNotaFiscalOnDelete,
  assertNotaFiscalOnUpdate,
  nfeCancelPermissionActions,
  nfeEmitPermissionActions,
  nfeSequenceKey,
  NOTA_FISCAL_ENTITIES,
} from "@/components/lib/notaFiscalEmissaoPolicy";
import { assertOpOnCreate, assertOpOnDelete, assertOpOnUpdate, opStatusPermissionActions } from "@/components/lib/ordemProducaoPolicy";
import { applyComprasCreate, assertOrdemCompraOnUpdate, ocStatusPermissionActions } from "@/components/lib/comprasOrdemPolicy";
import { applyCrmCreate, assertOportunidadeOnUpdate, oportunidadeStatusPermissionActions } from "@/components/lib/crmOportunidadePolicy";
import { applyRoteirizacaoCreate } from "@/components/lib/roteirizacaoPolicy";
import { applyExpedicaoCreate, assertEntregaOnDelete, assertEntregaOnUpdate, entregaStatusPermissionActions, syncEntregaNumero } from "@/components/lib/expedicaoEntregaPolicy";
import { assertEntregaMotoristaOnUpdate, isMotoristaIdempotencyKey } from "@/components/lib/appMotoristaPolicy";
import { applyAtendimentoCreate } from "@/components/lib/atendimentoConversaPolicy";
import { applyPortalReadScope, assertPortalTituloWrite, resolvePortalClienteId } from "@/components/lib/portalClientePolicy";
import { applySiteOrigemOnCreate } from "@/components/lib/siteOrigemPolicy";
import { applyMarketplaceCreate } from "@/components/lib/marketplacePedidoPolicy";
import { applyMigracaoOnCreate, stripSegredosMigracao } from "@/components/lib/migracaoErpPolicy";
import {
  applyModoOperacaoOnWrite,
  applyPilotoCenariosOnWrite,
  applyUsuarioPilotoOnWrite,
  assertOperacaoPiloto,
  MODO_OPERACAO_CHAVE,
  PILOTO_CENARIOS_CHAVE,
  resolveModoOperacao,
} from "@/components/lib/pilotoOperacaoPolicy";
import {
  applyBackupOnCreate,
  applyBackupOnUpdate,
  assertBackupExpire,
  assertBackupRestore,
  assertJanelaMigracao,
  BACKUP_COUNT_ENTITIES,
  backupSequenceKey,
  buildBackupEntitySnapshot,
  buildBackupResumo,
  resolveConfigBackupInScope,
  stampViradaChecklistOnWrite,
} from "@/components/lib/viradaProducaoPolicy";
import { assertIaInvocation } from "@/components/lib/iaTransversalPolicy";
import { AGENT_FUNCTION_MAP, AGENTES, assertAgentMayAct, assertMappedAgentFunction, resolveAgentScope } from "@/components/lib/agenteAutorizacaoPolicy";
import { GRANULAR_PERMISSION_ACTIONS, normalizeGuardAction, permissionNodeAllows, validateGuardContext } from "../../base44/functions/_lib/security/entityGuardPolicy/entry";
import {
  MANUAL_RECONCILIATION_TYPE,
  applyManualWorkflowTransition,
  buildManualRecord,
  isManualReconciliationRequest,
  resolveManualReconciliationAccess,
  summarizeManualRequest,
} from "../../base44/functions/_lib/financeiro/manualReconciliationApprovalPolicy/entry";

const reportLocalClientFailure = (operation, error, context = {}) => {
  console.error('[base44-local] ' + operation, {
    error: error?.message || String(error),
    ...context,
  });
};

const STORAGE_KEY = 'erp_integra_local_db_v1';
const USER_KEY = 'erp_integra_local_user_v1';
const SNAPSHOT_IMPORT_KEY = 'erp_integra_base44_snapshot_imported_v5_core_compact';
const DELETED_RECORDS_KEY = 'erp_integra_local_deleted_records_v1';
const AUTO_IMPORT_EXCLUDED_ENTITIES = new Set(['AuditLog']);
const AUTO_IMPORT_COMPLETENESS_ENTITIES = [
  'GrupoEmpresarial',
  'Empresa',
  'PerfilAcesso',
  'Cliente',
  'Fornecedor',
  'Transportadora',
  'Colaborador',
  'Representante',
  'ContatoB2B',
  'SegmentoCliente',
  'RegiaoAtendimento',
  'Motorista',
];
export const PESSOAS_PARCEIROS_ENTITIES = [
  'Cliente',
  'Fornecedor',
  'Transportadora',
  'Colaborador',
  'Representante',
  'ContatoB2B',
  'SegmentoCliente',
  'RegiaoAtendimento',
];
const LOCAL_ENTITY_CONTEXT_FIELD = {
  Fornecedor: 'empresa_dona_id',
  Transportadora: 'empresa_dona_id',
  Colaborador: 'empresa_alocada_id',
};
const LOCAL_SHARED_ENTITIES = new Set(['Cliente', 'Fornecedor', 'Transportadora']);

/** @typedef {Record<string, unknown>} LocalRecord */
/**
 * @typedef {LocalRecord & {
 *   action?: string,
 *   acao?: string,
 *   agente?: string,
 *   confirmado?: boolean,
 *   entityName?: string,
 *   entities?: Array<string | { entityName?: string, name?: string, filter?: LocalRecord }>,
 *   filter?: LocalRecord,
 *   sortField?: string,
 *   sortDirection?: string,
 *   limit?: number,
 *   chave?: string,
 *   data?: LocalRecord,
 *   scope?: LocalRecord,
 *   group_id?: string,
 *   grupo_id?: string,
 *   empresa_id?: string,
 *   prompt?: string,
 *   response_json_schema?: unknown,
 * }} LocalFunctionPayload
 */

const now = () => new Date().toISOString();

const safeStorage = createLocalStorageAdapter();

const readDeletedRecords = () => {
  const raw = safeStorage.getItem(DELETED_RECORDS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const saveDeletedRecords = (deleted = {}) => {
  safeStorage.setItem(DELETED_RECORDS_KEY, JSON.stringify(deleted || {}));
};

const isRecordDeletedLocally = (entityName, id) => {
  if (!entityName || !id) return false;
  const deleted = readDeletedRecords();
  return Boolean(deleted[entityName]?.[String(id)]);
};

const markRecordDeletedLocally = (entityName, id) => {
  if (!entityName || !id) return;
  const deleted = readDeletedRecords();
  deleted[entityName] = {
    ...(deleted[entityName] || {}),
    [String(id)]: now(),
  };
  saveDeletedRecords(deleted);
};

const makeId = (prefix = 'local') => {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
};

/** @type {import('@base44/sdk').User} */
export const localApiUser = {
  id: 'local-admin-user',
  email: 'admin@erp-local.test',
  full_name: 'Administrador Local',
  role: 'admin',
  _app_role: 'admin',
  app_id: 'erp-zuccaro-local',
  is_service: false,
  perfil_acesso_id: 'local_perfil_admin',
  mestre_local: true,
  disabled: false,
  is_verified: true,
  created_date: now(),
  updated_date: now(),
  contexto_atual: 'empresa',
  empresa_atual_id: 'local_empresa_3z',
  empresa_padrao_id: 'local_empresa_3z',
  grupo_atual_id: 'local_grupo_cpa',
  grupo_padrao_id: 'local_grupo_cpa',
  pode_operar_em_grupo: true,
  pode_ver_todas_empresas: true,
  empresas_vinculadas: [
    { empresa_id: 'local_empresa_3z', ativo: true },
    { empresa_id: 'local_empresa_cpa', ativo: true },
  ],
  grupos_vinculados: [{ grupo_id: 'local_grupo_cpa', ativo: true }],
};

const seedRecords = () => {
  const groupId = 'local_grupo_cpa';
  const empresa1Id = 'local_empresa_3z';
  const empresa2Id = 'local_empresa_cpa';

  const configKeys = [
    'ia_leitura_projetos',
    'ia_preditiva_vendas',
    'ia_conciliacao',
    'ia_producao',
    'ia_recomendacao_produtos',
    'ia_anomalia_financeira',
    'cc_ia_preditiva_vendas',
    'cc_ia_conciliacao',
    'cc_ia_producao',
    'cc_ia_leitura_projetos',
    'cc_auditoria_automatica',
    'cc_ia_seguranca_ativa',
    'cc_exigir_mfa',
    'cc_bloquear_ips_suspeitos',
    'cc_backup_automatico',
    'cc_criptografia_dados',
    'seg_login_duplo_fator',
    'seg_bloquear_ip_suspeito',
    'seg_sessao_unica',
    'seg_auditoria_detalhada',
    'seg_notif_novo_dispositivo',
    'seg_lgpd_anonimizacao',
  ];

  return {
    GrupoEmpresarial: [
      {
        id: groupId,
        nome_do_grupo: 'GRUPO CPA LOCAL',
        nome: 'GRUPO CPA LOCAL',
        status: 'Ativo',
        created_date: now(),
        updated_date: now(),
      },
    ],
    Empresa: [
      {
        id: empresa1Id,
        nome_fantasia: '3Z LTDA LOCAL',
        razao_social: '3Z LTDA LOCAL',
        cnpj: '00.000.000/0001-01',
        tipo: 'Matriz',
        status: 'Ativa',
        group_id: groupId,
        grupo_id: groupId,
        grupo_empresarial_id: groupId,
        created_date: now(),
        updated_date: now(),
      },
      {
        id: empresa2Id,
        nome_fantasia: 'CPA FERRO E ACO LOCAL',
        razao_social: 'CPA FERRO E ACO LOCAL',
        cnpj: '00.000.000/0002-92',
        tipo: 'Filial',
        status: 'Ativa',
        group_id: groupId,
        grupo_id: groupId,
        grupo_empresarial_id: groupId,
        created_date: now(),
        updated_date: now(),
      },
    ],
    User: [
      {
        ...localApiUser,
        empresa_atual_id: empresa1Id,
        empresa_padrao_id: empresa1Id,
        grupo_atual_id: groupId,
        grupo_padrao_id: groupId,
        empresas_vinculadas: [
          { empresa_id: empresa1Id, ativo: true },
          { empresa_id: empresa2Id, ativo: true },
        ],
        grupos_vinculados: [{ grupo_id: groupId, ativo: true }],
      },
    ],
    PerfilAcesso: [
      {
        id: 'local_perfil_admin',
        nome: 'Administrador Local',
        ativo: true,
        permissoes: { '*': [...GRANULAR_PERMISSION_ACTIONS] },
        group_id: groupId,
        created_date: now(),
        updated_date: now(),
      },
    ],
    ConfiguracaoSistema: configKeys.map((chave) => ({
      id: `local_config_${chave}`,
      chave,
      categoria: chave.startsWith('seg_') || chave.includes('seguranca') || chave.includes('mfa') ? 'Seguranca' : 'Sistema',
      ativa: true,
      group_id: groupId,
      empresa_id: null,
      created_date: now(),
      updated_date: now(),
    })),
    AuditLog: [],
    Notificacao: [],
    IAConfig: [
      {
        id: 'local_ia_config_sistema',
        modulo: 'Sistema',
        funcionalidade: 'IA Local',
        modelo_base: 'local-simulado',
        limite_tokens: 1000,
        ativo: true,
        group_id: groupId,
        created_date: now(),
        updated_date: now(),
      },
    ],
  };
};

const ensureRecord = (db, entityName, id, factory) => {
  const records = getEntityStore(db, entityName);
  const index = records.findIndex((item) => String(item.id) === String(id));
  const next = factory();
  if (index >= 0) {
    records[index] = { ...next, ...records[index], id, updated_date: records[index].updated_date || now() };
    return records[index];
  }
  records.push(next);
  return next;
};

/**
 * Espelho tenant HTTP→local sem passar por RBAC de create (bootstrap de sessão).
 * @param {{ groupId?: string, empresaId?: string | null, groupName?: string | null,
 * empresas?: Array<{id: string, group_id?: string, razao_social?: string, nome_fantasia?: string | null, cnpj?: string | null, status?: string}>,
 * perfilAcessoId?: string | null, permissoes?: Record<string, unknown> | null,
 * perfilNome?: string | null }} input
 */
export function upsertHttpTenantLocalMirror(input = {}) {
  const groupId = String(input.groupId || '').trim();
  const empresaId = input.empresaId ? String(input.empresaId).trim() : '';
  if (!groupId) return { group: false, empresa: false, perfil: false };
  const db = loadDb();
  const groupName = String(input.groupName || '').trim() || 'Grupo ERP';
  const groupStore = getEntityStore(db, 'GrupoEmpresarial');
  const groupIdx = groupStore.findIndex((item) => String(item.id) === groupId);
  const groupRow = {
    id: groupId,
    nome_do_grupo: groupName,
    nome: groupName,
    status: 'Ativo',
    updated_date: now(),
    created_date: groupIdx >= 0 ? (groupStore[groupIdx].created_date || now()) : now(),
  };
  if (groupIdx >= 0) groupStore[groupIdx] = { ...groupStore[groupIdx], ...groupRow };
  else groupStore.push(groupRow);

  const empresasInput = Array.isArray(input.empresas) ? input.empresas : [];
  const empresaStore = getEntityStore(db, 'Empresa');
  let mirroredEmpresas = 0;
  const upsertEmpresa = (row) => {
    const id = row?.id ? String(row.id).trim() : '';
    if (!id) return;
    const nome = String(row.nome_fantasia || row.razao_social || 'Empresa').trim() || 'Empresa';
    const razao = String(row.razao_social || row.nome_fantasia || nome).trim() || nome;
    const cnpjRaw = row?.cnpj == null ? '' : String(row.cnpj).trim();
    const idx = empresaStore.findIndex((item) => String(item.id) === id);
    const prev = idx >= 0 ? empresaStore[idx] : null;
    // CNPJ do servidor (sessão) prevalece; se ausente, preserva o já espelhado (não apagar).
    const cnpj = cnpjRaw || (prev?.cnpj ? String(prev.cnpj) : '');
    // Espelho de sessão é projeção enxuta: não sobrescrever cadastro local
    // (nome/razão/tipo/regime/endereço/contato) já persistido no IndexedDB.
    if (prev) {
      empresaStore[idx] = {
        ...prev,
        id,
        cnpj,
        group_id: groupId,
        grupo_id: groupId,
        status: String(row.status || prev.status || 'Ativa'),
        nome_fantasia: prev.nome_fantasia || nome,
        razao_social: prev.razao_social || razao,
        tipo: prev.tipo || 'Matriz',
        ativo: prev.ativo !== false,
        created_date: prev.created_date || now(),
        // updated_date do cadastro local permanece; remirror não "atualiza" a empresa
        updated_date: prev.updated_date || now(),
        _cnpj_origem: cnpjRaw ? 'sessao_http' : (prev._cnpj_origem || 'local'),
      };
    } else {
      empresaStore.push({
        id,
        nome_fantasia: nome,
        razao_social: razao,
        cnpj,
        group_id: groupId,
        grupo_id: groupId,
        status: String(row.status || 'Ativa'),
        tipo: 'Matriz',
        ativo: true,
        updated_date: now(),
        created_date: now(),
        _cnpj_origem: cnpjRaw ? 'sessao_http' : 'local',
      });
    }
    mirroredEmpresas += 1;
  };
  empresasInput.forEach(upsertEmpresa);
  if (empresaId && !empresasInput.some((e) => String(e?.id) === empresaId)) {
    upsertEmpresa({
      id: empresaId,
      nome_fantasia: 'Empresa ERP',
      razao_social: 'Empresa ERP',
      status: 'Ativa',
    });
  }

  const perfilId = String(input.perfilAcessoId || '').trim() || 'local_perfil_admin';
  const permissoes = input.permissoes && typeof input.permissoes === 'object' && !Array.isArray(input.permissoes)
    ? input.permissoes
    : (perfilId === 'local_perfil_admin' ? { '*': [...GRANULAR_PERMISSION_ACTIONS] } : {});
  const perfilNome = String(input.perfilNome || '').trim()
    || (perfilId === 'local_perfil_admin' ? 'Administrador Local' : 'Perfil HTTP');
  // Upsert forçado: atualiza árvore server-side a cada restore/login.
  const store = getEntityStore(db, 'PerfilAcesso');
  const idx = store.findIndex((item) => String(item.id) === perfilId);
  const row = {
    id: perfilId,
    nome: perfilNome,
    ativo: true,
    permissoes,
    group_id: groupId,
    updated_date: now(),
    created_date: idx >= 0 ? (store[idx].created_date || now()) : now(),
  };
  if (idx >= 0) store[idx] = { ...store[idx], ...row };
  else store.push(row);
  saveDb(db);
  return { group: true, empresa: mirroredEmpresas > 0 || Boolean(empresaId), perfil: true, empresas: mirroredEmpresas };
}

const uniqueByString = (items = []) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = String(item ?? '');
    if (!key || key === 'undefined' || key === 'null' || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const isMasterLocalUser = (user = {}) => {
  const id = String(user?.id || '');
  const email = String(user?.email || '').trim().toLowerCase();
  return id === localApiUser.id
    || email === String(localApiUser.email).toLowerCase()
    || id === '' // seed incompleto: reidrata como mestre local
    || user?.mestre_local === true;
};

const buildMasterLocalPermissions = (permissoes = {}) => ({
  ...(permissoes && typeof permissoes === 'object' ? permissoes : {}),
  '*': [...GRANULAR_PERMISSION_ACTIONS],
});

const normalizeLocalUser = (user = {}) => {
  const master = isMasterLocalUser(user);
  const groupId = 'local_grupo_cpa';
  const empresaIds = ['local_empresa_3z', 'local_empresa_cpa'];
  const seedCompany = master && (!user.grupo_atual_id || user.grupo_atual_id === groupId) ? empresaIds[0] : null;
  const existingEmpresas = /** @type {Array<string | { empresa_id?: string, id?: string, nivel_acesso?: string, ativo?: boolean }>} */ (
    Array.isArray(user.empresas_vinculadas) ? user.empresas_vinculadas : []
  );
  const existingGrupos = /** @type {Array<string | { grupo_id?: string, group_id?: string, id?: string, nivel_acesso?: string, ativo?: boolean }>} */ (
    Array.isArray(user.grupos_vinculados) ? user.grupos_vinculados : []
  );
  const linkedEmpresaIds = uniqueByString([
    ...(master ? empresaIds : []),
    ...existingEmpresas.map((v) => (typeof v === 'string' ? v : v?.empresa_id || v?.id)),
  ]);
  const linkedGroupIds = uniqueByString([
    ...(master ? [groupId] : []),
    ...existingGrupos.map((v) => (typeof v === 'string' ? v : v?.grupo_id || v?.group_id || v?.id)),
  ]);

  return {
    ...(master ? localApiUser : {}),
    ...user,
    id: master ? localApiUser.id : user.id,
    email: master ? (user.email || localApiUser.email) : user.email,
    full_name: master
      ? (user.full_name && String(user.full_name).trim() && String(user.full_name).trim() !== 'Usuário'
        ? user.full_name
        : localApiUser.full_name)
      : user.full_name,
    // Conta mestre local nunca perde admin/perfil — usuarios comuns continuam fail-closed.
    role: master ? 'admin' : (user.role || 'user'),
    perfil_acesso_id: master ? 'local_perfil_admin' : (user.perfil_acesso_id || null),
    mestre_local: master ? true : Boolean(user.mestre_local),
    contexto_atual: user.contexto_atual || 'empresa',
    empresa_atual_id: user.contexto_atual === 'grupo' ? null : (user.empresa_atual_id || user.empresa_id || seedCompany),
    empresa_padrao_id: user.empresa_padrao_id || user.empresa_id || seedCompany,
    grupo_atual_id: user.grupo_atual_id || user.group_id || user.grupo_id || (master ? groupId : null),
    grupo_padrao_id: user.grupo_padrao_id || user.group_id || user.grupo_id || (master ? groupId : null),
    pode_operar_em_grupo: user.pode_operar_em_grupo ?? master,
    pode_ver_todas_empresas: user.pode_ver_todas_empresas ?? master,
    empresas_vinculadas: linkedEmpresaIds.map((empresaId) => {
      const match = existingEmpresas.find((item) => typeof item !== 'string' && (item?.empresa_id || item?.id) === empresaId);
      const vinculo = typeof match === 'object' ? match : undefined;
      return {
        ...vinculo,
        empresa_id: empresaId,
        ativo: vinculo?.ativo !== false,
        nivel_acesso: vinculo?.nivel_acesso
          || (master ? 'Administrador' : 'Operacional'),
      };
    }),
    grupos_vinculados: linkedGroupIds.map((gid) => {
      const match = existingGrupos.find((item) => (
        typeof item !== 'string' && (item?.grupo_id === gid || item?.group_id === gid || item?.id === gid)
      ));
      const vinculo = typeof match === 'object' ? match : undefined;
      return {
        ...vinculo,
        grupo_id: gid,
        ativo: vinculo?.ativo !== false,
        nivel_acesso: vinculo?.nivel_acesso || (master ? 'Administrador' : 'Operacional'),
      };
    }),
  };
};

const ensureLocalTopology = (db) => {
  const seeded = seedRecords();
  const group = seeded.GrupoEmpresarial[0];
  const empresas = seeded.Empresa;

  const importedGroup =
    (db.GrupoEmpresarial || []).find((item) => item?.id && !String(item.id).startsWith('local_')) ||
    null;
  const importedEmpresas = (db.Empresa || []).filter((item) => item?.id && !String(item.id).startsWith('local_'));

  if (importedGroup) {
    db.GrupoEmpresarial = (db.GrupoEmpresarial || []).filter((item) => String(item?.id) !== String(group.id));
  } else {
    ensureRecord(db, 'GrupoEmpresarial', group.id, () => group);
  }

  if (importedEmpresas.length > 0) {
    const localEmpresaIds = new Set(empresas.map((empresa) => String(empresa.id)));
    db.Empresa = (db.Empresa || []).filter((item) => !localEmpresaIds.has(String(item?.id)));
  } else {
    empresas.forEach((empresa) => ensureRecord(db, 'Empresa', empresa.id, () => empresa));
  }

  const canonicalGroup =
    importedGroup ||
    (db.GrupoEmpresarial || [])[0] ||
    group;
  const canonicalGroupId = canonicalGroup?.id || group.id;
  const canonicalEmpresaIds = (importedEmpresas.length > 0 ? importedEmpresas : (db.Empresa || []))
    .filter((empresa) => empresaPertenceAoGrupo(empresa, canonicalGroupId))
    .map((empresa) => empresa?.id)
    .filter(Boolean);

  let currentUser = normalizeLocalUser(
    (db.User || []).find((item) => isMasterLocalUser(item)) || db.User?.[0] || {},
  );
  if (importedGroup) {
    const currentGroupIsLocal = !currentUser.grupo_atual_id || String(currentUser.grupo_atual_id).startsWith('local_');
    const defaultGroupIsLocal = !currentUser.grupo_padrao_id || String(currentUser.grupo_padrao_id).startsWith('local_');
    currentUser = {
      ...currentUser,
      grupo_atual_id: currentGroupIsLocal ? canonicalGroupId : currentUser.grupo_atual_id,
      grupo_padrao_id: defaultGroupIsLocal ? canonicalGroupId : currentUser.grupo_padrao_id,
      grupos_vinculados: uniqueByString([
        canonicalGroupId,
        ...(currentUser.grupos_vinculados || [])
          .map((v) => v?.grupo_id)
          .filter((id) => id && !String(id).startsWith('local_')),
      ]).map((grupoId) => ({ grupo_id: grupoId, ativo: true, nivel_acesso: 'Administrador' })),
    };
    safeStorage.setItem('group_atual_id', canonicalGroupId);
  }
  if (importedEmpresas.length > 0 && canonicalEmpresaIds.length > 0) {
    const currentEmpresaIsLocal = !currentUser.empresa_atual_id || String(currentUser.empresa_atual_id).startsWith('local_');
    const defaultEmpresaIsLocal = !currentUser.empresa_padrao_id || String(currentUser.empresa_padrao_id).startsWith('local_');
    currentUser = {
      ...currentUser,
      empresa_atual_id: currentEmpresaIsLocal ? canonicalEmpresaIds[0] : currentUser.empresa_atual_id,
      empresa_padrao_id: defaultEmpresaIsLocal ? canonicalEmpresaIds[0] : currentUser.empresa_padrao_id,
      empresas_vinculadas: uniqueByString([
        ...canonicalEmpresaIds,
        ...(currentUser.empresas_vinculadas || [])
          .map((v) => v?.empresa_id)
          .filter((id) => id && !String(id).startsWith('local_')),
      ]).map((empresaId) => ({ empresa_id: empresaId, ativo: true, nivel_acesso: 'Administrador' })),
    };
    safeStorage.setItem('empresa_atual_id', currentUser.empresa_atual_id);
  }
  db.User = [currentUser, ...(db.User || []).filter((u) => u.id !== currentUser.id)];

  const perfil = seeded.PerfilAcesso[0];
  if (!isRecordDeletedLocally('PerfilAcesso', perfil.id)) {
    ensureRecord(db, 'PerfilAcesso', perfil.id, () => ({
      ...perfil,
      permissoes: buildMasterLocalPermissions(perfil.permissoes),
    }));
  }

  db.PerfilAcesso = (db.PerfilAcesso || []).map((item) => {
    const nome = item.nome || item.nome_perfil;
    if (String(item.id) !== 'local_perfil_admin') return { ...item, nome };
    return {
      ...item,
      nome: nome || 'Administrador Local',
      group_id: canonicalGroupId,
      grupo_id: canonicalGroupId,
      permissoes: buildMasterLocalPermissions(item.permissoes),
      ativo: true,
    };
  });

  // Garante usuario mestre presente e com perfil completo (nao remove usuarios comuns).
  const masterUser = normalizeLocalUser(
    (db.User || []).find((item) => isMasterLocalUser(item)) || seeded.User[0] || localApiUser,
  );
  ensureRecord(db, 'User', masterUser.id, () => masterUser);
  db.User = (db.User || []).map((item) => (
    isMasterLocalUser(item) ? normalizeLocalUser({ ...item, ...masterUser, ...item, id: localApiUser.id }) : item
  ));

  return db;
};

const loadDb = () => {
  const raw = safeStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const db = ensureLocalTopology(JSON.parse(raw));
      saveDb(db);
      return db;
    } catch (error) { reportLocalClientFailure('Falha ao carregar banco local; usando dados iniciais', error); }
  }
  const seeded = seedRecords();
  saveDb(seeded);
  try {
    safeStorage.setItem('contexto_atual', 'empresa');
    safeStorage.setItem('empresa_atual_id', seeded.Empresa[0].id);
    safeStorage.setItem('group_atual_id', seeded.GrupoEmpresarial[0].id);
  } catch (error) { reportLocalClientFailure('Falha ao salvar contexto local inicial', error); }
  return seeded;
};

const saveDb = (db) => {
  safeStorage.setItem(STORAGE_KEY, JSON.stringify(db));
};

const saveDbStrict = (db) => {
  const previous = safeStorage.getItem(STORAGE_KEY);
  try {
    safeStorage.setItemStrict(STORAGE_KEY, JSON.stringify(db));
  } catch (error) {
    try {
      if (previous === null) safeStorage.removeItem(STORAGE_KEY);
      else safeStorage.setItemStrict(STORAGE_KEY, previous);
    } catch (rollbackError) {
      reportLocalClientFailure('Falha ao restaurar banco local apos escrita recusada', rollbackError);
    }
    throw new Error('Nao foi possivel confirmar a persistencia local da conciliacao financeira.', { cause: error });
  }
};

const readUser = () => {
  const raw = safeStorage.getItem(USER_KEY);
  let user = null;
  if (raw) {
    try {
      user = normalizeLocalUser(JSON.parse(raw));
    } catch (error) { reportLocalClientFailure('Falha ao carregar usuario local', error); }
  }
  if (user?.id) {
    const db = loadDb();
    const current = (db.User || []).find((item) => String(item.id) === String(user.id));
    if (current) user = normalizeLocalUser(current);
  }
  if (!user) {
    const db = loadDb();
    user = normalizeLocalUser(
      (db.User || []).find((item) => isMasterLocalUser(item)) || db.User?.[0] || localApiUser,
    );
  }
  // Sessao local orfã (sem perfil) reidrata o mestre — usuario comum com perfil restrito permanece fail-closed.
  if (!user.perfil_acesso_id && isMasterLocalUser(user)) {
    user = normalizeLocalUser({ ...localApiUser, mestre_local: true });
  }
  safeStorage.setItem(USER_KEY, JSON.stringify(user));
  return user;
};

const writeUser = (updates) => {
  const user = { ...readUser(), ...updates, updated_date: now() };
  safeStorage.setItem(USER_KEY, JSON.stringify(user));
  const db = loadDb();
  db.User = [user, ...(db.User || []).filter((u) => u.id !== user.id)];
  saveDb(db);
  return user;
};

let lastLocalAuthDenial = { key: null, at: 0 };

/**
 * @param {{
 *   error?: Error & { status?: number, authReason?: string, authType?: string },
 *   user?: LocalRecord | null,
 *   sessionId?: string | null,
 * }} options
 */
const recordLocalAuthDenied = ({ error, user = null, sessionId = null } = {}) => {
  if (error?.status !== 403) return;
  const timestamp = now();
  const record = buildLocalAuthDeniedAuditRecord({
    error,
    user,
    sessionId,
    id: makeId('audit'),
    timestamp,
  });
  const key = [record.usuario_id || 'anonymous', record.registro_id || 'no-session', record.dados_novos.motivo].join(':');
  const currentMs = new Date(timestamp).getTime();
  if (lastLocalAuthDenial.key === key && currentMs - lastLocalAuthDenial.at < 5_000) return;

  const db = loadDb();
  getEntityStore(db, 'AuditLog').unshift(record);
  saveDbStrict(db);
  lastLocalAuthDenial = { key, at: currentMs };
  notify('AuditLog', 'create', record);
};

const loadLocalSessionById = async (sessaoId) => {
  if (!sessaoId || !entities?.SessaoUsuario?.filter) return null;
  try {
    const rows = await entities.SessaoUsuario.filter({ id: sessaoId }, undefined, 1);
    return rows?.[0] || null;
  } catch (error) {
    reportLocalClientFailure('Falha ao carregar SessaoUsuario', error, { sessao_id: sessaoId });
    return null;
  }
};

const revokeLocalSessionRecord = (db, session, motivo) => {
  if (!session?.id) return;
  const sessions = getEntityStore(db, 'SessaoUsuario');
  const index = sessions.findIndex((item) => String(item.id) === String(session.id));
  if (index < 0) return;
  sessions[index] = {
    ...sessions[index],
    ativa: false,
    status: 'Revogada',
    data_hora_encerramento: now(),
    motivo_encerramento: motivo,
    updated_date: now(),
  };
  saveDbStrict(db);
  notify('SessaoUsuario', 'update', sessions[index]);
};

const enforceLocalSingleSession = (db, { user, currentSessionId, groupId, empresaId, timestamp }) => {
  const config = resolveLocalSingleSessionConfig({
    securityConfigs: getEntityStore(db, 'ConfiguracaoSeguranca'),
    systemConfigs: getEntityStore(db, 'ConfiguracaoSistema'),
    groupId,
    empresaId,
  });
  const sessions = getEntityStore(db, 'SessaoUsuario');
  const revoked = buildLocalSingleSessionRevocations({
    sessions,
    userId: user?.id,
    currentSessionId,
    groupId,
    enabled: config.enabled,
    timestamp,
  });
  for (const record of revoked) {
    const index = sessions.findIndex((item) => String(item.id) === String(record.id));
    if (index >= 0) sessions[index] = record;
  }
  if (revoked.length === 0) return { config, revoked, audit: null };
  const audit = {
    id: makeId('audit'),
    usuario: user?.full_name || user?.email || 'Usuario Local',
    usuario_id: user?.id || null,
    acao: 'Revogacao',
    modulo: 'Sistema Local',
    tipo_auditoria: 'seguranca',
    entidade: 'SessaoUsuario',
    registro_id: currentSessionId,
    descricao: 'Sessoes simultaneas revogadas pela politica de sessao unica',
    empresa_id: empresaId || null,
    group_id: groupId,
    dados_novos: {
      quantidade: revoked.length,
      regra: 'seg_sessao_unica',
      origem_configuracao: config.source,
    },
    sucesso: true,
    local: true,
    created_date: timestamp,
    updated_date: timestamp,
    data_hora: timestamp,
  };
  getEntityStore(db, 'AuditLog').unshift(audit);
  return { config, revoked, audit };
};

const notifyLocalSingleSession = ({ revoked = [], audit = null } = {}) => {
  revoked.forEach((record) => notify('SessaoUsuario', 'update', record));
  if (audit) notify('AuditLog', 'create', audit);
};

const ensureLocalActiveSession = async (user) => {
  const authState = readLocalAuthState(safeStorage);
  const sessaoId = safeStorage.getItem(LOCAL_SESSION_ID_KEY) || authState.sessao_id || null;
  let session = await loadLocalSessionById(sessaoId);
  const db = loadDb();
  const currentUser = getEntityStore(db, 'User').find((item) => String(item.id) === String(user?.id));
  const currentProfile = currentUser?.perfil_acesso_id
    ? getEntityStore(db, 'PerfilAcesso').find((item) => String(item.id) === String(currentUser.perfil_acesso_id))
    : null;
  const accessVersion = buildLocalAccessVersion(currentUser, currentProfile);
  const groupId = user.grupo_atual_id || user.grupo_padrao_id || null;
  const empresaId = user.empresa_atual_id || user.empresa_padrao_id || null;
  const sessionTimeout = resolveLocalSessionTimeoutConfig({
    securityConfigs: getEntityStore(db, 'ConfiguracaoSeguranca'),
    groupId,
    empresaId,
  });

  if (!accessVersion) {
    revokeLocalSessionRecord(db, session, 'Alteracao de acesso');
    throw createAuthDeniedError({ reason: 'session_access_changed', type: 'auth_required' });
  }

  if (session) {
    const evaluation = evaluateLocalUserSession(user, session, Date.now(), accessVersion, sessionTimeout);
    if (!evaluation.allowed) {
      if (evaluation.reason === 'session_access_version_missing' || evaluation.reason === 'session_access_changed') {
        revokeLocalSessionRecord(db, session, 'Alteracao de acesso');
      }
      if (evaluation.reason === 'session_expired') {
        revokeLocalSessionRecord(db, session, 'Expiracao por inatividade');
      }
      if (evaluation.reason === 'session_absolute_expired') {
        revokeLocalSessionRecord(db, session, 'Expiracao absoluta');
      }
      throw createAuthDeniedError(evaluation);
    }
    const sessions = getEntityStore(db, 'SessaoUsuario');
    const index = sessions.findIndex((item) => String(item.id) === String(session.id));
    if (index < 0) throw createAuthDeniedError({ reason: 'session_not_found', type: 'auth_required' });
    const timestamp = now();
    const singleSession = enforceLocalSingleSession(db, {
      user,
      currentSessionId: session.id,
      groupId,
      empresaId,
      timestamp,
    });
    session = {
      ...sessions[index],
      data_hora_ultimo_acesso: timestamp,
      data_hora_inicio: sessions[index].data_hora_inicio || timestamp,
      max_idle_ms: sessionTimeout.maxIdleMs,
      max_absolute_ms: sessionTimeout.maxAbsoluteMs,
      timeout_config_source: sessionTimeout.source,
      ativa: true,
      status: 'Ativa',
      updated_date: timestamp,
    };
    sessions[index] = session;
    saveDbStrict(db);
    notifyLocalSingleSession(singleSession);
    writeLocalAuthState({ logged_in: true, sessao_id: String(session.id || sessaoId) }, safeStorage);
    return session;
  }

  const empresa = empresaId
    ? getEntityStore(db, 'Empresa').find((item) => String(item.id) === String(empresaId))
    : null;
  if (empresaId && (!empresa || String(empresa.group_id || empresa.grupo_id || '') !== String(groupId || ''))) {
    throw createAuthDeniedError({ reason: 'company_outside_group', type: 'auth_required' });
  }
  const timestamp = now();
  const sessionId = makeId('sessao');
  const singleSession = enforceLocalSingleSession(db, {
    user,
    currentSessionId: sessionId,
    groupId,
    empresaId,
    timestamp,
  });
  session = {
    id: sessionId,
    usuario_id: user.id,
    usuario_email: user.email,
    ativa: true,
    status: 'Ativa',
    data_hora_inicio: timestamp,
    data_hora_ultimo_acesso: timestamp,
    max_idle_ms: sessionTimeout.maxIdleMs,
    max_absolute_ms: sessionTimeout.maxAbsoluteMs,
    timeout_config_source: sessionTimeout.source,
    group_id: groupId,
    empresa_id: empresaId,
    dispositivo: 'local',
    origem: 'localBase44Client',
    perfil_acesso_id: currentProfile.id,
    access_version: accessVersion,
    created_date: timestamp,
    updated_date: timestamp,
  };
  getEntityStore(db, 'SessaoUsuario').unshift(session);
  getEntityStore(db, 'AuditLog').unshift({
    id: makeId('audit'),
    usuario: user.full_name || user.email || 'Usuario Local',
    usuario_id: user.id,
    acao: 'Login',
    modulo: 'Sistema Local',
    tipo_auditoria: 'seguranca',
    entidade: 'SessaoUsuario',
    registro_id: session.id,
    descricao: 'Sessao local autenticada',
    empresa_id: empresaId,
    group_id: groupId,
    sucesso: true,
    local: true,
    created_date: timestamp,
    updated_date: timestamp,
    data_hora: timestamp,
  });
  saveDbStrict(db);
  notifyLocalSingleSession(singleSession);
  notify('SessaoUsuario', 'create', session);
  notify('AuditLog', 'create', getEntityStore(db, 'AuditLog')[0]);
  writeLocalAuthState({ logged_in: true, sessao_id: String(session.id) }, safeStorage);
  return session;
};

const revokeLocalSession = async (sessaoId, motivo = 'Logout') => {
  if (!sessaoId || !entities?.SessaoUsuario?.update) return;
  try {
    await entities.SessaoUsuario.update(sessaoId, {
      ativa: false,
      status: 'Encerrada',
      data_hora_encerramento: now(),
      motivo_encerramento: motivo,
    });
  } catch (error) {
    reportLocalClientFailure('Falha ao revogar SessaoUsuario', error, { sessao_id: sessaoId });
  }
};

const getValue = (record, field) => {
  if (!field) return undefined;
  return String(field).split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), record);
};

const isPlainObject = (value) => value && typeof value === 'object' && !Array.isArray(value);

const matchesOperator = (actual, expected) => {
  if (!isPlainObject(expected)) {
    if (expected === null) return actual === null || actual === undefined;
    if (Array.isArray(actual)) return actual.includes(expected);
    return String(actual ?? '') === String(expected ?? '');
  }

  if ('$in' in expected) {
    const values = Array.isArray(expected.$in) ? expected.$in.map(String) : [];
    if (Array.isArray(actual)) return actual.some((item) => values.includes(String(item)));
    return values.includes(String(actual));
  }
  if ('$ne' in expected && String(actual ?? '') === String(expected.$ne ?? '')) return false;
  if ('$gte' in expected && !(actual >= expected.$gte)) return false;
  if ('$lte' in expected && !(actual <= expected.$lte)) return false;
  if ('$gt' in expected && !(actual > expected.$gt)) return false;
  if ('$lt' in expected && !(actual < expected.$lt)) return false;
  if ('$contains' in expected) return String(actual || '').toLowerCase().includes(String(expected.$contains || '').toLowerCase());

  return true;
};

const matchesFilter = (record, filter = {}) => {
  if (!filter || !Object.keys(filter).length) return true;
  if (Array.isArray(filter.$or) && !filter.$or.some((item) => matchesFilter(record, item))) return false;
  if (Array.isArray(filter.$and) && !filter.$and.every((item) => matchesFilter(record, item))) return false;

  return Object.entries(filter).every(([field, expected]) => {
    if (field === '$or' || field === '$and') return true;
    return matchesOperator(getValue(record, field), expected);
  });
};

const getCurrentGroupId = () => {
  try {
    return (
      safeStorage.getItem('group_atual_id') ||
      safeStorage.getItem('grupo_atual_id') ||
      readUser()?.grupo_atual_id ||
      readUser()?.grupo_padrao_id ||
      null
    );
  } catch {
    return null;
  }
};

const getCurrentEmpresaId = () => {
  try {
    const user = readUser();
    const contexto = safeStorage.getItem('contexto_atual') || user?.contexto_atual;
    if (contexto === 'grupo') return null;
    return safeStorage.getItem('empresa_atual_id') || user?.empresa_atual_id || user?.empresa_padrao_id || null;
  } catch {
    return null;
  }
};

const getCurrentContext = () => {
  const user = readUser();
  return {
    user,
    contexto: safeStorage.getItem('contexto_atual') || user?.contexto_atual || 'empresa',
    // Fail-closed: nunca inventar groupId padrao (ex.: local_grupo_cpa)
    groupId: getCurrentGroupId() || user?.grupo_atual_id || user?.grupo_padrao_id || null,
    empresaId: getCurrentEmpresaId(),
  };
};

const ENTITY_CONTEXT_FIELD_BY_NAME = {
  Fornecedor: 'empresa_dona_id',
  Transportadora: 'empresa_dona_id',
  Colaborador: 'empresa_alocada_id',
  Campanha: 'empresa_dona_id',
};

const shouldStampEmpresa = (entityName) => ![
  'AuditLog',
  'GrupoEmpresarial',
  'Empresa',
  'PerfilAcesso',
  'ConfiguracaoSistema',
  'Banco',
  'FormaPagamento',
  'TipoDespesa',
  'MoedaIndice',
  'TipoFrete',
  'UnidadeMedida',
  'Departamento',
  'Cargo',
  'Turno',
  'GrupoProduto',
  'Marca',
  'SetorAtividade',
  'LocalEstoque',
  'TabelaFiscal',
  'CentroResultado',
  'OperadorCaixa',
  'RotaPadrao',
  'ModeloDocumento',
  'ApiExterna',
  'Webhook',
  'ChatbotIntent',
  'ChatbotCanal',
  'JobAgendado',
  'EventoNotificacao',
].includes(entityName);

const sanitizeRecord = (value) => {
  return sanitizeOnWrite(value);
};

const stampRecordContext = (entityName, data = {}) => {
  const record = sanitizeRecord(data || {});
  const { contexto, groupId, empresaId } = getCurrentContext();
  const ctxField = ENTITY_CONTEXT_FIELD_BY_NAME[entityName] || 'empresa_id';
  const contextEmpresaId = contexto === 'grupo' ? null : empresaId;

  if (groupId && !record.group_id && !record.grupo_id && entityName !== 'GrupoEmpresarial') {
    record.group_id = groupId;
  }
  if (shouldStampEmpresa(entityName) && !record[ctxField] && !record.empresa_id && contextEmpresaId) {
    record[ctxField] = contextEmpresaId;
    if (ctxField !== 'empresa_id') record.empresa_id = record.empresa_id || contextEmpresaId;
  }
  if (entityRequiresEmpresaOnWrite(entityName)) {
    const effectiveEmpresa = resolveEmpresaIdOnWrite(record, contextEmpresaId);
    if (!effectiveEmpresa) {
      throw new Error('Empresa obrigatoria para operacao nesta entidade.');
    }
    if (!record[ctxField]) record[ctxField] = effectiveEmpresa;
    if (ctxField !== 'empresa_id' && !record.empresa_id) record.empresa_id = effectiveEmpresa;
  }
  return record;
};

/**
 * @param {string} entityName
 * @param {string} action
 * @param {{ before?: LocalRecord | null, after?: LocalRecord | null, recordId?: unknown, detalhes?: LocalRecord | null }} options
 */
const auditLocalMutation = (entityName, action, { before = null, after = null, recordId = null, detalhes = null } = {}) => {
  if (entityName === 'AuditLog') return;
  try {
    const db = loadDb();
    const audit = getEntityStore(db, 'AuditLog');
    const { user, groupId, empresaId } = getCurrentContext();
    const correlacaoId = makeId('audit');
    audit.unshift({
      id: correlacaoId,
      usuario: user?.full_name || user?.email || 'Administrador Local',
      usuario_id: user?.id || null,
      acao: action,
      modulo: 'Sistema Local',
      tipo_auditoria: 'entidade',
      entidade: entityName,
      registro_id: recordId || after?.id || before?.id || null,
      descricao: `${action} local em ${entityName}`,
      empresa_id: after?.empresa_id || after?.empresa_dona_id || after?.empresa_alocada_id || before?.empresa_id || empresaId || null,
      group_id: after?.group_id || after?.grupo_id || before?.group_id || groupId || null,
      correlacao_id: correlacaoId,
      dados_anteriores: sanitizeAuditPayload(before) || null,
      dados_novos: sanitizeAuditPayload(detalhes ? { ...(after || {}), detalhes } : after) || null,
      sucesso: true,
      local: true,
      created_date: now(),
      updated_date: now(),
      data_hora: now(),
    });
    saveDb(db);
    notify('AuditLog', 'create', audit[0]);
  } catch (error) { reportLocalClientFailure('Falha ao auditar mutacao local', error, { entityName, action, recordId }); }
};

/** @param {string} entityName @param {LocalRecord} filter */
const expandLocalContextFilter = (entityName, filter = {}) => {
  if (!isPlainObject(filter)) return filter || {};

  const { contexto, groupId: ctxGroupId, empresaId: ctxEmpresaId } = getCurrentContext();
  const tenantMaster = entityName === 'Empresa' || entityName === 'GrupoEmpresarial';
  const hasEmpresaKey = Object.prototype.hasOwnProperty.call(filter, 'empresa_id');
  // Tenant masters (Empresa/Grupo): listar/filtrar só por grupo — nunca por empresa_id do contexto.
  const empresaId = tenantMaster
    ? null
    : (hasEmpresaKey
      ? filter.empresa_id
      : (contexto === 'empresa' ? ctxEmpresaId : null));
  const explicitGroupId = filter.group_id || filter.grupo_id || filter.grupo_empresarial_id;
  const groupId = explicitGroupId || ctxGroupId || null;

  const rest = { ...filter };
  delete rest.empresa_id;
  delete rest.group_id;
  delete rest.grupo_id;
  delete rest.grupo_empresarial_id;

  const ctxField = LOCAL_ENTITY_CONTEXT_FIELD[entityName] || 'empresa_id';
  const shared = entityName === 'Cliente' || LOCAL_SHARED_ENTITIES.has(entityName);
  // Sempre compoe escopo (inclusive quando caller traz $or/$and)
  return (/** @type {(options: { groupId?: unknown, empresaId?: unknown, ctxField?: string, shared?: boolean, rest?: LocalRecord, extraGroupOr?: LocalRecord[] }) => LocalRecord} */ (buildMultiempresaReadFilter))({
    groupId,
    empresaId,
    ctxField,
    shared,
    rest,
    extraGroupOr: entityName === 'GrupoEmpresarial' && groupId && groupId === ctxGroupId ? [{ id: groupId }] : [],
  });
};

const normalizePermissionText = (value) => String(value || '')
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .toLowerCase()
  .replace(/[^a-z0-9.]/g, '');

const normalizePermissionAction = (action = 'visualizar') => normalizeGuardAction(action);

const LOCAL_MODULE_ALIASES = {
  dashboard: 'dashboard',
  dashboardcorporativo: 'dashboard',
  comercial: 'comercial',
  comercialevendas: 'comercial',
  compras: 'compras',
  comprasesuprimentos: 'compras',
  financeiro: 'financeiro',
  financeiroecontabil: 'financeiro',
  estoque: 'estoque',
  estoqueealmoxarifado: 'estoque',
  expedicao: 'expedicao',
  expedicaologistica: 'expedicao',
  producao: 'producao',
  rh: 'rh',
  recursoshumanos: 'rh',
  fiscal: 'fiscal',
  cadastros: 'cadastros',
  cadastrosgerais: 'cadastros',
  crm: 'crm',
  relatorios: 'relatorios',
  relatorioseanalises: 'relatorios',
  agenda: 'agenda',
  administracao: 'sistema',
  administracaosistema: 'sistema',
  sistema: 'sistema',
};

const LOCAL_SECTION_ALIASES = {
  controledeacesso: 'acessos',
  gestaoacessos: 'acessos',
  acessos: 'acessos',
  integracoes: 'integracoes',
  ia: 'ia',
  iaeotimizacao: 'ia',
  configuracoesgerais: 'configuracoes',
  configuracoes: 'configuracoes',
  cliente: 'pessoas',
  clientes: 'pessoas',
  fornecedor: 'pessoas',
  fornecedores: 'pessoas',
  transportadora: 'pessoas',
  transportadoras: 'pessoas',
  colaborador: 'pessoas',
  colaboradores: 'pessoas',
  representante: 'pessoas',
  representantes: 'pessoas',
  contatob2b: 'pessoas',
  segmentocliente: 'pessoas',
  regiaoatendimento: 'pessoas',
  pessoasparceiros: 'pessoas',
  departamento: 'organizacional',
  departamentos: 'organizacional',
  cargo: 'organizacional',
  cargos: 'organizacional',
  turno: 'organizacional',
  turnos: 'organizacional',
  organizacional: 'organizacional',
  // Fiscal UI ↔ árvore owner (espelha usePermissions.SECTION_ALIASES)
  nfe: 'nfe',
  notafiscal: 'nfe',
  notasfiscais: 'nfe',
  motorfiscalia: 'nfe',
  importarxml: 'nfe',
  tabelasfiscais: 'tabelas_fiscais',
  configuracaofiscal: 'tabelas_fiscais',
  planodecontas: 'tabelas_fiscais',
  sped: 'sped',
  spedfiscal: 'sped',
  obrigacoes: 'obrigacoes',
  dregerencial: 'obrigacoes',
  // Financeiro / Compras / Estoque / Expedição (espelha usePermissions)
  contasareceber: 'contas_receber',
  contaspagar: 'contas_pagar',
  caixacentral: 'caixa',
  caixapdvcompleto: 'caixa',
  formasepagamento: 'caixa',
  vendasmulticanal: 'caixa',
  remessaretornocnab: 'caixa',
  aprovacoesdescontos: 'contas_pagar',
  conciliacaobancaria: 'conciliacao',
  custoslogisticos: 'conciliacao',
  relatoriosfinanceiros: 'relatorios',
  alertasporempresa: 'relatorios',
  iaanomalias: 'relatorios',
  reguadecobrancaia: 'contas_receber',
  rateiomultiempresa: 'relatorios',
  ordensdecompra: 'ordens_compra',
  ordenscompra: 'ordens_compra',
  recebimentonfe: 'ordens_compra',
  cotacoes: 'cotacoes',
  inventario: 'inventario',
  movimentacoes: 'movimentacoes',
  recebimento: 'movimentacoes',
  requisicoesalmox: 'requisicoes',
  solicitacoescompra: 'requisicoes',
  lotesevalidade: 'produtos',
  iareposicao: 'produtos',
  separacao: 'entregas',
  rotasemapa: 'roteirizacao',
  roteirizacaoia: 'roteirizacao',
  metricasrealtime: 'entregas',
  dashboardia: 'entregas',
  dashboardentregas: 'entregas',
  financeirologistico: 'romaneios',
  relatoriofinanceiro: 'romaneios',
  relatorioslogistica: 'entregas',
  painellogistico: 'roteirizacao',
};

const findPermissionNode = (root, key) => {
  if (!root || typeof root !== 'object') return undefined;
  const normalizedKey = normalizePermissionText(key);
  const found = Object.keys(root).find((item) => normalizePermissionText(item) === normalizedKey);
  return found ? root[found] : undefined;
};

const findPermissionNodeByPath = (root, path = []) => {
  let cursor = root;
  for (const rawPart of path) {
    if (!cursor || typeof cursor !== 'object') return undefined;
    const alias = LOCAL_SECTION_ALIASES[normalizePermissionText(rawPart)] || rawPart;
    cursor = findPermissionNode(cursor, alias);
  }
  return cursor;
};

/** @param {{ module?: string, section?: string | string[], entityName?: string, action?: string }} options */
const evaluateLocalPermission = ({ module, section, entityName, action } = {}) => {
  const db = loadDb();
  const user = readUser();
  if (!user) return { allowed: false, reason: 'usuario-local-ausente' };

  const perfilId = user.perfil_acesso_id;
  const perfil = perfilId
    ? getEntityStore(db, 'PerfilAcesso').find((item) => String(item.id) === String(perfilId))
    : null;
  const permissoes = perfil?.permissoes;
  if (!permissoes || typeof permissoes !== 'object') return { allowed: false, reason: 'perfil-sem-permissoes' };
  const desired = normalizePermissionAction(action);
  if (permissionNodeAllows(permissoes['*'], desired)) return { allowed: true, reason: 'perfil-wildcard' };

  const moduleKey = LOCAL_MODULE_ALIASES[normalizePermissionText(module || entityName)] || normalizePermissionText(module || entityName);
  const sectionPath = Array.isArray(section)
    ? section
    : String(section || entityName || '').split('.').filter(Boolean);
  const sectionKey = LOCAL_SECTION_ALIASES[normalizePermissionText(sectionPath[0] || entityName)] || normalizePermissionText(sectionPath[0] || entityName);
  const moduleNode = findPermissionNode(permissoes, moduleKey);
  if (!moduleNode) return { allowed: false, reason: 'modulo-negado' };
  if (!sectionKey) return { allowed: permissionNodeAllows(moduleNode, desired), reason: 'modulo' };
  const sectionNode = findPermissionNodeByPath(moduleNode, sectionPath.length ? sectionPath : [sectionKey]);
  if (!sectionNode) return { allowed: false, reason: 'secao-negada' };
  return {
    allowed: permissionNodeAllows(sectionNode, desired),
    reason: 'secao',
  };
};

const ENTITY_PERMISSION_SCOPE = {
  User: { module: 'Sistema', section: 'Controle de Acesso' },
  PerfilAcesso: { module: 'Sistema', section: 'Controle de Acesso' },
  ConfiguracaoSistema: { module: 'Sistema', section: 'Configuracoes' },
  GrupoEmpresarial: { module: 'Cadastros', section: 'Organizacional' },
  Empresa: { module: 'Cadastros', section: 'Organizacional' },
  Cliente: { module: 'Cadastros', section: 'Pessoas' },
  Fornecedor: { module: 'Cadastros', section: 'Pessoas' },
  Transportadora: { module: 'Cadastros', section: 'Pessoas' },
  Colaborador: { module: 'Cadastros', section: 'Pessoas' },
  Representante: { module: 'Cadastros', section: 'Pessoas' },
  ContatoB2B: { module: 'Cadastros', section: 'Pessoas' },
  Produto: { module: 'Estoque', section: 'Produtos' },
  MovimentacaoEstoque: { module: 'Estoque', section: 'Movimentacoes' },
  Inventario: { module: 'Estoque', section: 'Inventario' },
  TransferenciaFilial: { module: 'Estoque', section: 'Transferencias' },
  GrupoProduto: { module: 'Cadastros', section: 'Produtos' },
  Marca: { module: 'Cadastros', section: 'Produtos' },
  FormaPagamento: { module: 'Cadastros', section: 'Financeiro' },
  Banco: { module: 'Cadastros', section: 'Financeiro' },
  CentroCusto: { module: 'Cadastros', section: 'Financeiro' },
  ContaReceber: { module: 'Financeiro', section: 'ContaReceber' },
  ContaPagar: { module: 'Financeiro', section: 'ContaPagar' },
  CaixaOrdemLiquidacao: { module: 'Financeiro', section: 'Caixa' },
  CaixaMovimento: { module: 'Financeiro', section: 'Caixa' },
  NotaFiscal: { module: 'Fiscal', section: 'NotaFiscal' },
  NFe: { module: 'Fiscal', section: 'NotaFiscal' },
  ConfiguracaoNFe: { module: 'Fiscal', section: 'ConfiguracaoNFe' },
  OrdemProducao: { module: 'Producao', section: 'OrdemProducao' },
  ApontamentoProducao: { module: 'Producao', section: 'Apontamento' },
  Entrega: { module: 'Expedicao', section: 'Entrega' },
  Romaneio: { module: 'Expedicao', section: 'Romaneio' },
  SeparacaoConferencia: { module: 'Expedicao', section: 'Separacao' },
  BackupAutomatico: { module: 'Sistema', section: 'Backup' },
  ConfiguracaoBackup: { module: 'Sistema', section: 'Backup' },
  OrdemCompra: { module: 'Compras', section: 'OrdemCompra' },
  SolicitacaoCompra: { module: 'Compras', section: 'SolicitacaoCompra' },
  Cotacao: { module: 'Compras', section: 'Cotacao' },
  Oportunidade: { module: 'CRM', section: 'Oportunidade' },
  Interacao: { module: 'CRM', section: 'Interacao' },
  Campanha: { module: 'CRM', section: 'Campanha' },
  Rota: { module: 'Expedicao', section: 'Rotas' },
  RoteirizacaoInteligente: { module: 'Expedicao', section: 'Roteirizacao' },
  Motorista: { module: 'Expedicao', section: 'Motorista' },
  Veiculo: { module: 'Expedicao', section: 'Veiculo' },
  ConversaOmnicanal: { module: 'CRM', section: 'Atendimento' },
  MensagemOmnicanal: { module: 'CRM', section: 'Atendimento' },
  ChatbotInteracao: { module: 'CRM', section: 'Atendimento' },
  ConfiguracaoCanal: { module: 'CRM', section: 'Atendimento' },
};

const getEntityPermissionScope = (entityName) => {
  if (ENTITY_PERMISSION_SCOPE[entityName]) return ENTITY_PERMISSION_SCOPE[entityName];
  return { module: 'Cadastros', section: entityName };
};

const auditLocalPermissionDenied = (entityName, action, recordId = null) => {
  try {
    const db = loadDb();
    const audit = getEntityStore(db, 'AuditLog');
    const { user, groupId, empresaId } = getCurrentContext();
    audit.unshift({
      id: makeId('audit'),
      usuario: user?.full_name || user?.email || 'Administrador Local',
      usuario_id: user?.id || null,
      acao: 'Bloqueio',
      modulo: 'Sistema Local',
      tipo_auditoria: 'seguranca',
      entidade: entityName,
      registro_id: recordId,
      descricao: `Permissao negada para ${action} em ${entityName}`,
      empresa_id: empresaId || null,
      group_id: groupId || null,
      sucesso: false,
      local: true,
      created_date: now(),
      updated_date: now(),
      data_hora: now(),
    });
    saveDb(db);
    notify('AuditLog', 'create', audit[0]);
  } catch (error) { reportLocalClientFailure('Falha ao auditar permissao local negada', error, { entityName, action, recordId }); }
};

const auditLocalTotpAttempt = ({ success, reason, groupId, empresaId, sessionId }) => {
  const db = loadDb();
  const audit = getEntityStore(db, 'AuditLog');
  const user = readUser();
  const timestamp = now();
  audit.unshift({
    id: makeId('audit'),
    usuario: user?.full_name || user?.email || 'Usuario Local',
    usuario_id: user?.id || null,
    acao: success ? 'Validacao MFA' : 'Bloqueio MFA',
    modulo: 'Sistema Local',
    tipo_auditoria: 'seguranca',
    entidade: 'SessaoUsuario',
    registro_id: sessionId,
    descricao: success ? 'Prova MFA local vigente confirmada' : 'Validacao MFA local bloqueada',
    empresa_id: empresaId || null,
    group_id: groupId || null,
    dados_novos: { resultado: success ? 'permitido' : 'bloqueado', motivo: reason },
    sucesso: success,
    local: true,
    created_date: timestamp,
    updated_date: timestamp,
    data_hora: timestamp,
  });
  saveDbStrict(db);
  notify('AuditLog', 'create', audit[0]);
};

const assertLocalMutationAllowed = (entityName, action, recordId = null) => {
  if (entityName === 'AuditLog') return;
  // #229/#226: mestres Empresa/GrupoEmpresarial usam só Cadastros.Organizacional
  // (ENTITY_PERMISSION_SCOPE) — sem aliases Sistema.Empresas/Grupos.
  const scope = getEntityPermissionScope(entityName);
  const allowed = evaluateLocalPermission({ ...scope, entityName, action }).allowed;
  if (!allowed) {
    auditLocalPermissionDenied(entityName, action, recordId);
    throw new Error(`Permissao negada para ${action} em ${entityName}.`);
  }
};

const assertLocalTituloSettlementAllowed = (entityName, recordId = null) => {
  const scope = getEntityPermissionScope(entityName);
  const actions = tituloSettlementPermissionActions(entityName);
  const allowed = actions.some((action) => evaluateLocalPermission({ ...scope, entityName, action }).allowed);
  if (!allowed) {
    auditLocalPermissionDenied(entityName, actions[0], recordId);
    throw new Error(`Permissao negada para ${actions[0]} em ${entityName}.`);
  }
};

const assertLocalPermissionAny = (entityName, actions = [], recordId = null) => {
  const scope = getEntityPermissionScope(entityName);
  const allowed = actions.some((action) => (
    evaluateLocalPermission({ ...scope, entityName, action }).allowed
  ));
  if (!allowed) {
    const primary = actions[0] || 'editar';
    auditLocalPermissionDenied(entityName, primary, recordId);
    throw new Error(`Permissao negada para ${primary} em ${entityName}.`);
  }
};

const sortRecords = (records, order, direction) => {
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

const listeners = new Map();

const notify = (entityName, type, data) => {
  const set = listeners.get(entityName);
  if (!set) return;
  set.forEach((listener) => {
    try {
      listener({ type, data });
    } catch (error) { reportLocalClientFailure('Falha em listener local', error, { entityName, type }); }
  });
};

const getEntityStore = (db, entityName) => {
  if (!Array.isArray(db[entityName])) db[entityName] = [];
  return db[entityName];
};

const applyLocalMasterCadastro = (db, entityName, record) => {
  const needsCode = Boolean(MASTER_CODE_SPECS[entityName]);
  const needsDuplicate = ['Cliente', 'Fornecedor', 'Transportadora', 'Produto'].includes(entityName);
  const needsLegacyReference = Boolean(LEGACY_REFERENCE_CODE_SPECS[entityName]);
  if (!needsCode && !needsDuplicate && !needsLegacyReference) return record;

  const groupId = record.group_id || record.grupo_id || null;
  if (!groupId) {
    throw new Error('group_id obrigatorio para cadastro mestre.');
  }
  const records = getEntityStore(db, entityName).filter((item) => (
    String(item.group_id || item.grupo_id || '') === String(groupId)
  ));
  const legacySpec = LEGACY_REFERENCE_CODE_SPECS[entityName];
  if (legacySpec && record[legacySpec.field]) {
    const { groupId: currentGroupId } = getCurrentContext();
    assertLegacyReferenceScope({
      entityName,
      record,
      currentGroupId,
      companies: getEntityStore(db, 'Empresa'),
    });
  }
  const configs = getEntityStore(db, 'ConfiguracaoSistema');
  const chave = sequenceKeyFor(entityName, groupId);
  const seqRow = configs.find((item) => item.chave === chave);
  const sequenceValue = Number(seqRow?.valor_numero) || 0;
  const nextRecord = applyMasterCadastroOnCreate({
    entityName,
    record,
    records,
    sequenceValue,
  });
  const spec = MASTER_CODE_SPECS[entityName];
  if (spec) {
    const used = parseNumericCode(nextRecord[spec.field]);
    if (used > 0) {
      const nextValue = Math.max(sequenceValue, used);
      if (seqRow) {
        seqRow.valor_numero = nextValue;
        seqRow.valor = String(nextValue);
        seqRow.updated_date = now();
      } else {
        configs.unshift({
          id: makeId('seq'),
          chave,
          categoria: 'Cadastros',
          valor_numero: nextValue,
          valor: String(nextValue),
          group_id: groupId,
          created_date: now(),
          updated_date: now(),
        });
      }
    }
  }
  return nextRecord;
};

const applyLocalLegacyReferenceUpdate = (db, entityName, before, patch) => {
  const spec = LEGACY_REFERENCE_CODE_SPECS[entityName];
  if (!spec) return patch;
  const merged = { ...before, ...patch };
  if (!Object.prototype.hasOwnProperty.call(merged, spec.field)) return patch;
  const { groupId: currentGroupId } = getCurrentContext();
  assertLegacyReferenceScope({
    entityName,
    record: merged,
    before,
    currentGroupId,
    companies: getEntityStore(db, 'Empresa'),
  });
  const records = getEntityStore(db, entityName);
  const validated = applyLegacyReferenceCodePolicy({
    entityName,
    record: merged,
    records,
    currentId: before?.id,
  });
  return { ...patch, [spec.field]: validated[spec.field] };
};

const LEGACY_FIELD_PERMISSION_SCOPE = {
  TabelaPreco: ['Produtos', 'TabelaPreco', 'codigo_tabela_legado'],
  Colaborador: ['Pessoas', 'Colaborador', 'codigo_vendedor_legado'],
};

const SUPPLIER_PROTECTED_FIELD_SCOPES = [
  {
    fields: ['tipo_pessoa', 'cpf_cnpj', 'cpf', 'cnpj', 'inscricao_estadual'],
    section: ['Pessoas', 'Fornecedor', 'documento'],
  },
  {
    fields: ['bairro', 'website'],
    section: ['Pessoas', 'Fornecedor', 'contato'],
  },
  {
    fields: ['endereco_cobranca'],
    section: ['Pessoas', 'Fornecedor', 'endereco_cobranca'],
  },
  {
    fields: ['rg'],
    section: ['Pessoas', 'Fornecedor', 'rg'],
  },
  {
    fields: ['simples_nacional'],
    section: ['Pessoas', 'Fornecedor', 'simples_nacional'],
  },
  {
    fields: ['dados_bancarios'],
    section: ['Pessoas', 'Fornecedor', 'dados_bancarios'],
  },
];

const assertLocalLegacyFieldAllowed = (entityName, record = {}) => {
  const spec = LEGACY_REFERENCE_CODE_SPECS[entityName];
  if (!spec || !Object.prototype.hasOwnProperty.call(record, spec.field)) return;
  const result = evaluateLocalPermission({
    module: 'Cadastros',
    section: LEGACY_FIELD_PERMISSION_SCOPE[entityName],
    entityName,
    action: 'editar',
  });
  if (!result.allowed) {
    auditLocalPermissionDenied(entityName, 'editar', record?.id || null);
    throw new Error(`Permissao negada para editar ${spec.field} em ${entityName}.`);
  }
};

const assertLocalSupplierFieldsAllowed = (entityName, record = {}) => {
  if (entityName !== 'Fornecedor') return;
  for (const rule of SUPPLIER_PROTECTED_FIELD_SCOPES) {
    if (!rule.fields.some((field) => Object.prototype.hasOwnProperty.call(record, field))) continue;
    const result = evaluateLocalPermission({
      module: 'Cadastros',
      section: rule.section,
      entityName,
      action: 'editar',
    });
    if (!result.allowed) {
      auditLocalPermissionDenied(entityName, 'editar', record?.id || null);
      throw new Error(`Permissao negada para editar ${rule.section.at(-1)} em Fornecedor.`);
    }
  }
};

const applyLocalEstoqueMovimento = (db, entityName, record) => {
  if (entityName !== 'MovimentacaoEstoque') return { record, reuse: null };
  const produtoId = String(record.produto_id || '');
  const produto = produtoId
    ? getEntityStore(db, 'Produto').find((item) => String(item.id) === produtoId)
    : null;
  const groupId = record.group_id || record.grupo_id || produto?.group_id || produto?.grupo_id || null;
  const empresaId = record.empresa_id || null;
  const permiteNegativo = configAllowsNegativeStock(getEntityStore(db, 'ConfiguracaoSistema'), {
    groupId,
    empresaId,
  });
  return assertMovimentacaoEstoque({
    record,
    produto,
    movements: getEntityStore(db, 'MovimentacaoEstoque'),
    permiteNegativo,
  });
};

const applyLocalEstoqueProdutoPatch = (db, produtoId, patch) => {
  if (!produtoId || !patch) return;
  const produtos = getEntityStore(db, 'Produto');
  const index = produtos.findIndex((item) => String(item.id) === String(produtoId));
  if (index < 0) return;
  produtos[index] = {
    ...produtos[index],
    ...patch,
    updated_date: now(),
  };
};

const applyLocalFinanceiroTituloCreate = (db, entityName, record) => {
  if (!isTituloFinanceiroEntity(entityName)) return { record, reuse: null };
  return assertTituloOnCreate({
    record,
    titles: getEntityStore(db, entityName),
  });
};

const applyLocalNotaFiscalCreate = (db, entityName, record) => {
  if (!NOTA_FISCAL_ENTITIES.includes(entityName)) return record;
  const empresaId = record.empresa_id || record.empresa_faturamento_id;
  const serie = record.serie || record.serie_nfe || '1';
  const chave = nfeSequenceKey(empresaId, serie);
  const configs = getEntityStore(db, 'ConfiguracaoSistema');
  const seqRow = configs.find((item) => item.chave === chave);
  const sequenceValue = Number(seqRow?.valor_numero) || 0;
  const notes = getEntityStore(db, entityName);
  const nextRecord = applyNumeroNfeOnCreate({ record, records: notes, sequenceValue });
  const used = Number.parseInt(String(nextRecord.numero || ''), 10);
  if (Number.isFinite(used) && used > 0) {
    const nextValue = Math.max(sequenceValue, used);
    if (seqRow) {
      seqRow.valor_numero = nextValue;
      seqRow.valor = String(nextValue);
      seqRow.updated_date = now();
    } else {
      configs.unshift({
        id: makeId('seqnfe'),
        chave,
        categoria: 'Fiscal',
        valor_numero: nextValue,
        valor: String(nextValue),
        empresa_id: empresaId,
        group_id: record.group_id || record.grupo_id || null,
        created_date: now(),
        updated_date: now(),
      });
    }
  }
  return nextRecord;
};

const applyLocalOrdemProducaoCreate = (db, entityName, record) => {
  if (entityName !== 'OrdemProducao') return { record, reuse: null };
  return assertOpOnCreate({
    record,
    ops: getEntityStore(db, 'OrdemProducao'),
  });
};

const applyLocalComprasCreate = (db, entityName, record) => applyComprasCreate(entityName, record, {
  ordensCompra: getEntityStore(db, 'OrdemCompra'),
});

const applyLocalCrmCreate = (db, entityName, record) => applyCrmCreate(entityName, record, {
  oportunidades: getEntityStore(db, 'Oportunidade'),
});

const applyLocalRoteirizacaoCreate = (db, entityName, record) => {
  const veiculoId = record?.veiculo_id;
  const veiculo = veiculoId
    ? getEntityStore(db, 'Veiculo').find((item) => String(item.id) === String(veiculoId))
    : null;
  return applyRoteirizacaoCreate(entityName, record, {
    rotas: getEntityStore(db, 'Rota'),
    roteirizacoes: getEntityStore(db, 'RoteirizacaoInteligente'),
    veiculo,
  });
};

const applyLocalExpedicaoCreate = (db, entityName, record) => applyExpedicaoCreate(entityName, record, {
  entregas: getEntityStore(db, 'Entrega'),
  romaneios: getEntityStore(db, 'Romaneio'),
  separacoes: getEntityStore(db, 'SeparacaoConferencia'),
});

const applyLocalAtendimentoCreate = (db, entityName, record) => applyAtendimentoCreate(entityName, record, {
  conversas: getEntityStore(db, 'ConversaOmnicanal'),
  clientes: getEntityStore(db, 'Cliente'),
});

const applyLocalSiteOrigemCreate = (entityName, record) => applySiteOrigemOnCreate(entityName, record);

const applyLocalMarketplaceCreate = (db, entityName, record) => applyMarketplaceCreate(entityName, record, {
  pedidos: getEntityStore(db, 'Pedido'),
  pedidosExternos: getEntityStore(db, 'PedidoExterno'),
});

/** @param {LocalRecord} db @param {string} entityName @param {LocalRecord} record */
const applyLocalMigracaoCreate = (db, entityName, record) => {
  const result = (/** @type {(options: { entityName: string, record: LocalRecord, records: LocalRecord[] }) => { reuse?: LocalRecord | null, record: LocalRecord }} */ (applyMigracaoOnCreate))({
    entityName,
    record,
    records: getEntityStore(db, entityName),
  });
  if (result.reuse) return result;
  assertJanelaMigracao({
    configs: getEntityStore(db, 'ConfiguracaoSistema'),
    configBackup: resolveConfigBackupInScope(getEntityStore(db, 'ConfiguracaoBackup'), {
      groupId: record.group_id || record.grupo_id || result.record?.group_id || result.record?.grupo_id,
      empresaId: record.empresa_id || result.record?.empresa_id,
    }) || {},
    migracaoConfirmada: record.confirmado === true || result.record?.confirmado === true,
  });
  if (record.confirmado === true || result.record?.confirmado === true) {
    (/** @type {(options: { user?: LocalRecord, modoOperacao?: string, acao?: string }) => unknown} */ (assertOperacaoPiloto))({
      user: readUser(),
      modoOperacao: resolveModoOperacao(getEntityStore(db, 'ConfiguracaoSistema')),
      acao: 'migracao_producao',
    });
  }
  return result;
};

const applyLocalPilotoWrite = (db, entityName, record, before = null) => {
  let next = record;
  if (entityName === 'User') {
    next = applyUsuarioPilotoOnWrite({ ...(before || {}), ...record });
  }
  if (entityName === 'ConfiguracaoSistema') {
    const chave = String(record.chave || before?.chave || '');
    if (chave === PILOTO_CENARIOS_CHAVE) {
      next = applyPilotoCenariosOnWrite({
        record: { ...(before || {}), ...record, chave: PILOTO_CENARIOS_CHAVE },
        user: readUser(),
      });
    }
    if (chave === MODO_OPERACAO_CHAVE) {
      const cenarios = getEntityStore(db, 'ConfiguracaoSistema').find((item) => item.chave === PILOTO_CENARIOS_CHAVE);
      const incidentes = getEntityStore(db, 'AuditLog').filter((item) => item.severidade === 'P0' && item.sucesso === false && item.aberto !== false);
      const scope = {
        groupId: next.group_id || next.grupo_id || before?.group_id || before?.grupo_id,
        empresaId: next.empresa_id || before?.empresa_id,
      };
      next = applyModoOperacaoOnWrite({
        record: { ...(before || {}), ...record },
        users: getEntityStore(db, 'User'),
        cenariosExecutados: Array.isArray(cenarios?.valor_json) ? cenarios.valor_json : [],
        incidentesCriticosAbertos: incidentes,
        backups: getEntityStore(db, 'BackupAutomatico'),
        configBackup: resolveConfigBackupInScope(getEntityStore(db, 'ConfiguracaoBackup'), scope) || {},
        configs: getEntityStore(db, 'ConfiguracaoSistema'),
      });
    }
  }
  return next;
};

const applyLocalBackupWrite = (db, entityName, record, before = null) => {
  if (entityName === 'ConfiguracaoBackup') {
    return stampViradaChecklistOnWrite({
      record: { ...(before || {}), ...record },
      user: readUser(),
    });
  }
  if (entityName !== 'BackupAutomatico') return record;
  if (before) {
    const preserved = applyBackupOnUpdate({ before, patch: record });
    if (preserved) return preserved;
  }
  const merged = { ...(before || {}), ...record };
  const groupId = merged.group_id || merged.grupo_id || null;
  const empresaId = merged.empresa_id || null;
  const stores = Object.fromEntries(BACKUP_COUNT_ENTITIES.map((name) => [name, getEntityStore(db, name)]));
  const snapshotDados = buildBackupEntitySnapshot(stores, { groupId, empresaId });
  const resumo = buildBackupResumo(snapshotDados.entities);
  const configs = getEntityStore(db, 'ConfiguracaoSistema');
  const chave = backupSequenceKey(groupId);
  const seqRow = configs.find((item) => item.chave === chave);
  const sequenceValue = Number(seqRow?.valor_numero) || 0;
  const nextRecord = applyBackupOnCreate({
    record: merged,
    records: getEntityStore(db, 'BackupAutomatico'),
    resumo,
    snapshotDados,
    sequenceValue,
  });
  const used = Number.parseInt(String(nextRecord.numero_backup || '').replace(/\D/g, ''), 10);
  if (Number.isFinite(used) && used > 0 && used < 1e11) {
    const nextValue = Math.max(sequenceValue, used);
    if (seqRow) {
      seqRow.valor_numero = nextValue;
      seqRow.valor = String(nextValue);
      seqRow.updated_date = now();
    } else {
      configs.unshift({
        id: makeId('seqbkp'),
        chave,
        categoria: 'Sistema',
        valor_numero: nextValue,
        valor: String(nextValue),
        group_id: groupId,
        created_date: now(),
        updated_date: now(),
      });
    }
  }
  return nextRecord;
};

const applyLocalPortalReadScope = (db, entityName, records) => {
  const portalClienteId = resolvePortalClienteId(getEntityStore(db, 'Cliente'), readUser());
  return applyPortalReadScope({ entityName, records, portalClienteId });
};

const applyLocalEntityReadScope = (db, entityName, records) => {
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

const mergeSnapshotRecords = (db, entityName, incoming = [], prepareRecord = (raw, _before) => raw) => {
  if (!Array.isArray(incoming) || incoming.length === 0) return { created: 0, updated: 0 };
  const records = getEntityStore(db, entityName);
  let created = 0;
  let updated = 0;
  let scopeConflicts = 0;

  incoming.forEach((raw) => {
    if (!raw || typeof raw !== 'object') return;
    if (raw.id && isRecordDeletedLocally(entityName, raw.id)) return;
    const index = raw.id ? records.findIndex((item) => String(item.id) === String(raw.id)) : -1;
    const prepared = prepareRecord(raw, index >= 0 ? records[index] : undefined);
    if (!prepared) {
      scopeConflicts++;
      return;
    }
    const record = {
      ...prepared,
      id: raw.id || makeId(entityName.toLowerCase()),
      imported_from_base44: true,
      imported_at: raw.imported_at || now(),
      created_date: raw.created_date || now(),
      updated_date: raw.updated_date || raw.created_date || now(),
    };
    if (index >= 0) {
      records[index] = { ...records[index], ...record, id: records[index].id };
      updated += 1;
    } else {
      records.push(record);
      created += 1;
    }
  });

  return { created, updated, ...(scopeConflicts ? { scopeConflicts } : {}) };
};

const selectImportedTopology = (db) => {
  const groups = getEntityStore(db, 'GrupoEmpresarial');
  const importedGroups = groups.filter((group) => group.imported_from_base44);
  const groupId = importedGroups[0]?.id || groups[0]?.id || 'local_grupo_cpa';
  const companies = getEntityStore(db, 'Empresa').filter((company) => empresaPertenceAoGrupo(company, groupId));
  const importedCompanies = companies.filter((company) => company.imported_from_base44);
  const scopedCompanies = importedCompanies.length ? importedCompanies : companies;
  return {
    groupId,
    empresaId: scopedCompanies[0]?.id || null,
    empresaIds: scopedCompanies.map((company) => company.id).filter(Boolean),
    groupIds: importedGroups.map((group) => group.id).filter(Boolean),
  };
};

const buildSnapshotCompanyIndex = (storedCompanies, incomingCompanies) => {
  const byId = new Map(storedCompanies.filter((company) => company?.id)
    .map((company) => [String(company.id), company]));
  for (const company of incomingCompanies) {
    if (!company?.id || isRecordDeletedLocally('Empresa', company.id)) continue;
    const id = String(company.id);
    byId.set(id, { ...byId.get(id), ...company });
  }
  return byId;
};

const normalizeSnapshotRecord = (entityName, raw, topology, before = {}, companyField = 'empresa_id') => {
  const canonicalGroupId = topology.groupId;
  const record = { ...raw };

  if (entityName === 'User') return stripSegredosMigracao(record);
  if (entityName === 'Empresa') return record;
  if (entityName === 'PerfilAcesso') return { ...record, nome: record.nome || record.nome_perfil };

  if (entityName === 'GrupoEmpresarial') {
    record.group_id = record.id || canonicalGroupId;
    record.grupo_id = record.id || canonicalGroupId;
    record.nome = record.nome || record.nome_do_grupo || record.razao_social_grupo;
    return record;
  }

  const merged = { ...before, ...record };
  const declaredGroups = new Set([merged.group_id, merged.grupo_id, merged.grupo_empresarial_id]
    .filter(Boolean).map(String));
  if (declaredGroups.size > 1) return null;
  const companyIds = new Set([merged.empresa_id, merged[companyField]].filter(Boolean).map(String));
  for (const companyId of companyIds) {
    const company = topology.companiesById?.get(companyId);
    const companyGroups = new Set([company?.group_id, company?.grupo_id, company?.grupo_empresarial_id]
      .filter(Boolean).map(String));
    if (companyGroups.size > 1) return null;
    const [groupId] = companyGroups;
    if (groupId) declaredGroups.add(groupId);
  }
  if (declaredGroups.size > 1) return null;
  if (!merged.group_id && !merged.grupo_id && !merged.grupo_empresarial_id && declaredGroups.size) {
    [record.group_id] = declaredGroups;
  }

  if (entityName === 'Colaborador') return stripSegredosMigracao(record);

  return record;
};

export const hydrateLocalBase44FromSnapshot = async ({ force = false, includeAuditLog = false, sourceUrl = null, onlyEntities = null } = {}) => {
  if (typeof window === 'undefined') return { imported: false, reason: 'server' };
  if (!sourceUrl) return { imported: false, reason: 'snapshot-source-required' };

  let snapshot;
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const response = await fetch(sourceUrl, { cache: 'no-store', signal: controller.signal });
    window.clearTimeout(timeout);
    if (!response.ok) return { imported: false, reason: 'snapshot-not-found' };
    snapshot = await response.json();
  } catch (error) {
    console.warn('[base44-local] Snapshot local indisponivel:', error?.message || error);
    return { imported: false, reason: 'snapshot-error' };
  }

  const snapshotId = snapshot?.exported_at || snapshot?.id || 'snapshot';
  const db = loadDb();
  const completenessEntities = Array.isArray(onlyEntities) && onlyEntities.length
    ? onlyEntities
    : AUTO_IMPORT_COMPLETENESS_ENTITIES;
  const localDbLooksComplete = completenessEntities.every((entityName) => {
    const snapshotCount = Array.isArray(snapshot?.entities?.[entityName]) ? snapshot.entities[entityName].length : 0;
    const dbCount = Array.isArray(db?.[entityName]) ? db[entityName].length : 0;
    const deletedCount = Object.keys(readDeletedRecords()[entityName] || {}).length;
    return !snapshotCount || dbCount + deletedCount >= snapshotCount;
  });
  const importKey = Array.isArray(onlyEntities) && onlyEntities.length
    ? `${SNAPSHOT_IMPORT_KEY}_${onlyEntities.join('_')}`
    : SNAPSHOT_IMPORT_KEY;
  if (!force && safeStorage.getItem(importKey) === snapshotId && localDbLooksComplete) {
    return { imported: false, reason: 'already-imported', snapshotId };
  }

  const allowedEntities = Array.isArray(onlyEntities) && onlyEntities.length ? new Set(onlyEntities) : null;
  const rowsForImport = (entityName) => {
    const rows = snapshot?.entities?.[entityName];
    return (!allowedEntities || allowedEntities.has(entityName)) && Array.isArray(rows) ? rows : [];
  };
  const snapshotGroups = rowsForImport('GrupoEmpresarial');
  const snapshotTopology = {
    groupId: snapshotGroups[0]?.id || selectImportedTopology(db).groupId,
    companiesById: buildSnapshotCompanyIndex(getEntityStore(db, 'Empresa'), rowsForImport('Empresa')),
  };
  const summary = {};
  Object.entries(snapshot?.entities || {}).forEach(([entityName, rows]) => {
    if (allowedEntities && !allowedEntities.has(entityName)) return;
    if (!includeAuditLog && AUTO_IMPORT_EXCLUDED_ENTITIES.has(entityName)) {
      summary[entityName] = {
        skipped: true,
        reason: 'excluded-from-auto-import',
        total: Array.isArray(rows) ? rows.length : 0,
      };
      return;
    }
    summary[entityName] = mergeSnapshotRecords(db, entityName, rows, (row, before) => (
      normalizeSnapshotRecord(entityName, row, snapshotTopology, before, ENTITY_CONTEXT_FIELD_BY_NAME[entityName])
    ));
  });

  const topology = selectImportedTopology(db);
  if (allowedEntities) {
    saveDb(ensureLocalTopology(db));
    safeStorage.setItem(importKey, snapshotId);
    return { imported: true, snapshotId, summary, preservedTenantContext: true };
  }
  const currentStoredUser = readUser();
  const preserveContexto = (() => {
    try {
      const fromLs = safeStorage.getItem('contexto_atual');
      const fromUser = currentStoredUser?.contexto_atual;
      if (fromLs === 'empresa' || fromLs === 'grupo') return fromLs;
      if (fromUser === 'empresa' || fromUser === 'grupo') return fromUser;
    } catch { /* storage indisponível */ }
    return 'grupo';
  })();
  const storedCompanyId = currentStoredUser?.empresa_atual_id || safeStorage.getItem('empresa_atual_id');
  const preserveEmpresaId = topology.empresaIds.includes(storedCompanyId) ? storedCompanyId : topology.empresaId;
  const defaultCompanyId = currentStoredUser?.empresa_padrao_id;
  const currentUser = normalizeLocalUser(isMasterLocalUser(currentStoredUser) ? {
    ...currentStoredUser,
    contexto_atual: preserveContexto,
    grupo_atual_id: topology.groupId,
    grupo_padrao_id: topology.groupId,
    empresa_atual_id: preserveEmpresaId,
    empresa_padrao_id: topology.empresaIds.includes(defaultCompanyId) ? defaultCompanyId : topology.empresaId,
    empresas_vinculadas: [
      ...(currentStoredUser?.empresas_vinculadas || []),
      ...topology.empresaIds.map((empresa_id) => ({ empresa_id, ativo: true, nivel_acesso: 'Administrador' })),
    ],
    grupos_vinculados: [
      ...(currentStoredUser?.grupos_vinculados || []),
      ...topology.groupIds.map((grupo_id) => ({ grupo_id, ativo: true, nivel_acesso: 'Administrador' })),
    ],
  } : currentStoredUser);
  db.User = [currentUser, ...getEntityStore(db, 'User').filter((u) => u.id !== currentUser.id)];
  saveDb(ensureLocalTopology(db));

  safeStorage.setItem(USER_KEY, JSON.stringify(currentUser));
  safeStorage.setItem('contexto_atual', currentUser.contexto_atual);
  if (currentUser.empresa_atual_id) safeStorage.setItem('empresa_atual_id', currentUser.empresa_atual_id);
  else safeStorage.removeItem('empresa_atual_id');
  if (currentUser.grupo_atual_id) safeStorage.setItem('group_atual_id', currentUser.grupo_atual_id);
  else safeStorage.removeItem('group_atual_id');
  safeStorage.setItem(importKey, snapshotId);

  try {
    await entities.AuditLog.create({
      usuario: currentUser.email || 'admin@erp-local.test',
      acao: 'Importacao',
      modulo: 'Sistema',
      tipo_auditoria: 'dados',
      entidade: 'Base44Snapshot',
      descricao: 'Snapshot Base44 importado para banco local',
      dados_novos: { snapshotId, summary },
      local: true,
      data_hora: now(),
    });
  } catch (error) { reportLocalClientFailure('Falha ao auditar importacao do snapshot', error, { snapshotId }); }

  return { imported: true, snapshotId, summary };
};

const createEntityApi = (entityName) => ({
  ...createLocalEntityReadApi(entityName, {
    loadDb,
    expandFilter: expandLocalContextFilter,
    applyReadScope: applyLocalEntityReadScope,
    scopeEvents: Boolean(bankEntityReadSection(entityName)),
    getStore: getEntityStore,
    matchesFilter,
    sortRecords,
    listeners,
  }),

  async create(data = {}) {
    assertLocalMutationAllowed(entityName, 'criar');
    assertLocalLegacyFieldAllowed(entityName, data);
    assertLocalSupplierFieldsAllowed(entityName, data);
    if (entityName === 'MovimentacaoEstoque' && isAjusteEstoque(data)) {
      assertLocalMutationAllowed(entityName, 'ajustar');
    }
    const db = loadDb();
    const records = getEntityStore(db, entityName);
    let scoped = stampRecordContext(entityName, data);
    if (entityName === 'PerfilAcesso') {
      scoped = prepararEscopoNovoPerfil(scoped, getCurrentContext());
    }
    if (entityName === 'Fornecedor') {
      const { groupId: currentGroupId } = getCurrentContext();
      assertFornecedorScope({
        record: scoped,
        currentGroupId,
        companies: getEntityStore(db, 'Empresa'),
      });
      scoped = normalizeFornecedorCadastro(scoped);
    }
    const prepared = runLocalEntityCreatePipeline({
      db,
      entityName,
      scoped,
      steps: {
        ordem: applyLocalOrdemProducaoCreate,
        compras: applyLocalComprasCreate,
        expedicao: applyLocalExpedicaoCreate,
        atendimento: applyLocalAtendimentoCreate,
        crm: applyLocalCrmCreate,
        roteirizacao: applyLocalRoteirizacaoCreate,
        siteOrigem: applyLocalSiteOrigemCreate,
        marketplace: applyLocalMarketplaceCreate,
        migracao: applyLocalMigracaoCreate,
        piloto: applyLocalPilotoWrite,
        backup: applyLocalBackupWrite,
        master: applyLocalMasterCadastro,
        syncEntregaNumero,
        estoque: applyLocalEstoqueMovimento,
        financeiro: applyLocalFinanceiroTituloCreate,
        notaFiscal: applyLocalNotaFiscalCreate,
      },
    });
    if (prepared.reuse) return prepared.reuse;
    const payload = prepared.record || scoped;
    const record = {
      ...payload,
      id: payload.id || makeId(entityName.toLowerCase()),
      created_date: payload.created_date || now(),
      updated_date: now(),
    };
    records.unshift(record);
    if (entityName === 'MovimentacaoEstoque') {
      applyLocalEstoqueProdutoPatch(db, record.produto_id, prepared.produtoPatch);
    }
    saveDb(db);
    notify(entityName, 'create', record);
    auditLocalMutation(entityName, 'Criacao', { after: record, recordId: record.id });
    return record;
  },

  async update(id, data = {}) {
    const db = loadDb();
    const records = getEntityStore(db, entityName);
    const index = records.findIndex((item) => String(item.id) === String(id));
    if (index < 0) throw new Error(`${entityName} local nao encontrado: ${id}`);
    const before = { ...records[index] };
    const prepared = prepareLocalEntityUpdate({
      db,
      entityName,
      id,
      data,
      records,
      before,
      dependencies: {
        isTituloFinanceiro: isTituloFinanceiroEntity,
        notaFiscalEntities: NOTA_FISCAL_ENTITIES,
        assertMutationAllowed: assertLocalMutationAllowed,
        assertLegacyFieldAllowed: assertLocalLegacyFieldAllowed,
        assertSupplierFieldsAllowed: assertLocalSupplierFieldsAllowed,
        stampRecordContext,
        getCurrentContext,
        getStore: getEntityStore,
        normalizeFornecedorCadastro,
        assertFornecedorScope,
        findDuplicateMaster,
        assertBackupExpire,
        assertPermissionAny: assertLocalPermissionAny,
        applyPilotoWrite: applyLocalPilotoWrite,
        applyBackupWrite: applyLocalBackupWrite,
        applyLegacyReferenceUpdate: applyLocalLegacyReferenceUpdate,
      },
    });
    const { payload } = prepared;
    let nextPayload = prepared.initialRecord;
    const transitioned = applyLocalEntityUpdateTransitions({
      db,
      entityName,
      id,
      before,
      payload,
      initialRecord: nextPayload,
      dependencies: {
        getStore: getEntityStore,
        readUser,
        assertPermissionAny: assertLocalPermissionAny,
        assertMutationAllowed: assertLocalMutationAllowed,
        assertTituloSettlementAllowed: assertLocalTituloSettlementAllowed,
        isTituloFinanceiro: isTituloFinanceiroEntity,
        notaFiscalEntities: NOTA_FISCAL_ENTITIES,
        resolvePortalClienteId,
        assertPortalTituloWrite,
        assertEntregaOnUpdate,
        entregaActions: (action) => entregaStatusPermissionActions(/** @type {'editar' | 'entregar' | 'conferir' | 'expedir' | 'retry'} */ (action)),
        isMotoristaIdempotencyKey,
        assertEntregaMotoristaOnUpdate,
        assertOrdemCompraOnUpdate,
        ordemCompraActions: (action) => ocStatusPermissionActions(/** @type {'editar' | 'receber' | 'aprovar' | 'enviar_fornecedor' | 'retry'} */ (action)),
        assertOportunidadeOnUpdate,
        oportunidadeActions: (action) => oportunidadeStatusPermissionActions(/** @type {'editar' | 'mover_etapa' | 'converter' | 'retry'} */ (action)),
        assertTituloOnUpdate,
        assertNotaFiscalOnUpdate,
        nfeEmitActions: nfeEmitPermissionActions,
        nfeCancelActions: nfeCancelPermissionActions,
        assertOpOnUpdate,
        opActions: (action) => opStatusPermissionActions(/** @type {'editar' | 'apontar' | 'aprovar' | 'cancelar' | 'retry'} */ (action)),
      },
    });
    if (transitioned.reuse) return transitioned.reuse;
    nextPayload = transitioned.record || nextPayload;
    records[index] = {
      ...records[index],
      ...nextPayload,
      id: records[index].id,
      updated_date: now(),
    };
    saveDb(db);
    notify(entityName, 'update', records[index]);
    auditLocalMutation(entityName, 'Atualizacao', { before, after: records[index], recordId: records[index].id });
    return records[index];
  },

  async delete(id) {
    return runLocalEntityDeletePipeline({
      entityName,
      id,
      dependencies: {
        historicoEstoqueEntities: HISTORICO_ESTOQUE_ENTITIES,
        isTituloFinanceiro: isTituloFinanceiroEntity,
        notaFiscalEntities: NOTA_FISCAL_ENTITIES,
        loadDb,
        getCurrentContext,
        getStore: getEntityStore,
        assertTituloOnDelete,
        assertOpOnDelete,
        assertEntregaOnDelete,
        assertNotaFiscalOnDelete,
        assertMutationAllowed: assertLocalMutationAllowed,
        markRecordDeleted: markRecordDeletedLocally,
        saveDb,
        notify,
        auditMutation: auditLocalMutation,
      },
    });
  },

  async restore(id, options = {}) {
    return runLocalBackupRestorePipeline({
      entityName,
      id,
      options,
      dependencies: {
        assertPermissionAny: assertLocalPermissionAny,
        loadDb,
        getStore: getEntityStore,
        getCurrentContext,
        assertBackupRestore,
        backupCountEntities: BACKUP_COUNT_ENTITIES,
        mergeSnapshotRecords,
        now,
        saveDb,
        notify,
        auditMutation: auditLocalMutation,
      },
    });
  },

  async bulkCreate(items = []) {
    return runLocalEntityBulkCreatePipeline({
      entityName,
      items,
      dependencies: {
        legacyReferenceSpecs: LEGACY_REFERENCE_CODE_SPECS,
        supplierProtectedFieldScopes: SUPPLIER_PROTECTED_FIELD_SCOPES,
        assertMutationAllowed: assertLocalMutationAllowed,
        createItem: (item) => this.create(item),
      },
    });
  },

});

/** @type {Record<string, ReturnType<typeof createEntityApi>>} */
const entities = createLocalEntityProxy(createEntityApi);

/** @param {{ chave?: string, data?: LocalRecord, scope?: LocalRecord }} options */
const upsertConfig = (options) => upsertLocalConfig(options, {
  validateContext: validateMultiempresaContext,
  toEntityScope,
  filterConfigs: (filter, sort, limit) => entities.ConfiguracaoSistema.filter(filter, sort, limit),
  updateConfig: (id, payload) => entities.ConfiguracaoSistema.update(id, payload),
  createConfig: (payload) => entities.ConfiguracaoSistema.create(payload),
  now,
});

const MANUAL_RECONCILIATION_LOCAL_ACTIONS = new Set([
  'createManualReconciliation',
  'listManualReconciliations',
  'createManualReconciliationEvidenceAccessUrl',
  'attachManualReconciliationEvidence',
  'reviewManualReconciliation',
  'approveManualReconciliation',
]);

const appendLocalManualReconciliationAudit = (db, user, record, action, success = true, previous = null, details = {}) => {
  const access = resolveManualReconciliationAccess(record) || { module: 'Financeiro', domain: 'financeira' };
  const audits = getEntityStore(db, 'AuditLog');
  const timestamp = now();
  audits.unshift({
    id: makeId('audit'),
    usuario: user?.full_name || user?.email || 'Usuario Local',
    usuario_id: user?.id || null,
    empresa_id: record?.empresa_id || null,
    group_id: record?.group_id || null,
    acao: action,
    modulo: access.module,
    tipo_auditoria: 'migracao',
    entidade: 'SolicitacaoAprovacao',
    registro_id: record?.id || null,
    descricao: `${action} de conciliacao ${access.domain} em staging local`,
    dados_anteriores: previous ? sanitizeAuditPayload(summarizeManualRequest(previous)) : null,
    dados_novos: sanitizeAuditPayload({ ...summarizeManualRequest(record), ...details }),
    sucesso: success,
    local: true,
    created_date: timestamp,
    updated_date: timestamp,
    data_hora: timestamp,
  });
};

const invokeLocalManualReconciliation = async (payload = {}) => {
  const user = readUser();
  const session = evaluateLocalUserSession(user);
  if (!session.allowed) throw createAuthDeniedError(session);
  const { contexto, groupId: currentGroupId, empresaId: currentEmpresaId } = getCurrentContext();
  const groupId = String(payload.group_id || '').trim();
  const empresaId = String(payload.empresa_id || '').trim();
  if (payload.scope_type !== 'empresa' || !groupId || !empresaId) {
    throw new Error('Contexto de Empresa exige scope_type, group_id e empresa_id.');
  }
  if (contexto !== 'empresa' || groupId !== String(currentGroupId || '') || empresaId !== String(currentEmpresaId || '')) {
    throw new Error('Contexto local nao autorizado para a conciliacao manual.');
  }

  const db = loadDb();
  const empresa = getEntityStore(db, 'Empresa').find((item) => String(item.id) === empresaId);
  if (!empresa || String(empresa.group_id || empresa.grupo_id || '') !== groupId) {
    throw new Error('Empresa nao pertence ao Grupo informado.');
  }
  if (payload.action === 'createManualReconciliation') {
    const access = resolveManualReconciliationAccess(payload.approval_request || payload.solicitacao || {});
    if (!access) throw new Error('Tipo de conciliacao manual invalido.');
    const canCreate = evaluateLocalPermission({
      module: access.module,
      section: access.section,
      action: access.reconcilePermission,
    }).allowed;
    if (!canCreate) throw new Error('Permissao negada para criar conciliacao manual.');

    const prepared = buildManualRecord(payload, user, { groupId, empresaId });
    if (prepared.error) throw new Error(prepared.error);
    const records = getEntityStore(db, 'SolicitacaoAprovacao');
    const existing = records.find((record) => (
      String(record.idempotency_key || '') === String(prepared.record.idempotency_key || '')
      && String(record.group_id || '') === groupId
      && String(record.empresa_id || '') === empresaId
      && String(record.tipo_solicitacao || '') === access.type
    ));
    if (existing) {
      if (!isManualReconciliationRequest(existing)
        || String(existing.referencia_staging || '') !== String(prepared.record.referencia_staging || '')) {
        throw new Error('Conflito de idempotencia no staging.');
      }
      appendLocalManualReconciliationAudit(db, user, existing, 'Reutilizacao', true, existing);
      saveDbStrict(db);
      notify('AuditLog', 'create', getEntityStore(db, 'AuditLog')[0]);
      return { data: { record: existing, reused: true } };
    }

    const timestamp = now();
    const created = {
      ...prepared.record,
      id: makeId('solicitacao'),
      created_date: timestamp,
      updated_date: timestamp,
    };
    records.unshift(created);
    appendLocalManualReconciliationAudit(db, user, created, 'Criacao', true);
    saveDbStrict(db);
    notify('SolicitacaoAprovacao', 'create', created);
    notify('AuditLog', 'create', getEntityStore(db, 'AuditLog')[0]);
    return { data: { record: created, reused: false } };
  }
  if (payload.action === 'listManualReconciliations') {
    const access = resolveManualReconciliationAccess({ tipo_solicitacao: payload.tipo_solicitacao || MANUAL_RECONCILIATION_TYPE });
    if (!access) throw new Error('Tipo de conciliacao manual invalido.');
    const canReview = evaluateLocalPermission({ module: access.module, section: access.section, action: access.reconcilePermission }).allowed;
    const canApprove = evaluateLocalPermission({ module: access.module, section: access.section, action: access.approvePermission }).allowed;
    if (!canReview && !canApprove) throw new Error('Permissao negada para consultar conciliacoes manuais.');
    const records = getEntityStore(db, 'SolicitacaoAprovacao').filter((record) => (
      String(record.tipo_solicitacao || '') === access.type
      && String(record.group_id || '') === groupId
      && String(record.empresa_id || '') === empresaId
    )).slice(0, 50);
    appendLocalManualReconciliationAudit(db, user, { tipo_solicitacao: access.type, group_id: groupId, empresa_id: empresaId }, 'Visualizacao');
    saveDbStrict(db);
    return { data: records };
  }

  if (payload.action === 'createManualReconciliationEvidenceAccessUrl') {
    const current = getEntityStore(db, 'SolicitacaoAprovacao').find((record) => String(record.id) === String(payload.solicitacao_id || ''));
    if (!current || !isManualReconciliationRequest(current) || String(current.group_id || '') !== groupId || String(current.empresa_id || '') !== empresaId) {
      throw new Error('Evidencia de conciliacao fora do contexto autorizado.');
    }
    const access = resolveManualReconciliationAccess(current);
    const canReview = access && evaluateLocalPermission({ module: access.module, section: access.section, action: access.reconcilePermission }).allowed;
    const canApprove = access && evaluateLocalPermission({ module: access.module, section: access.section, action: access.approvePermission }).allowed;
    if (!canReview && !canApprove) throw new Error('Permissao negada para consultar evidencias da conciliacao.');
    const evidences = current?.dados_propostos?.envelope_staging?.evidencias_conciliacao;
    const evidence = (Array.isArray(evidences) ? evidences : []).find((item) => String(item?.id || '') === String(payload.evidencia_id || ''));
    if (!String(evidence?.file_uri || '').startsWith('private/')) throw new Error('Evidencia privada nao encontrada.');
    const signed = await Core.CreateFileSignedUrl({ file_uri: evidence.file_uri, expires_in: 300 });
    appendLocalManualReconciliationAudit(db, user, current, 'AcessoEvidencia', true, current, { evidencia_id: evidence.id });
    saveDbStrict(db);
    return { data: { signed_url: signed.signed_url, expires_in: 300 } };
  }

  const records = getEntityStore(db, 'SolicitacaoAprovacao');
  const index = records.findIndex((record) => String(record.id) === String(payload.solicitacao_id || ''));
  if (index < 0) throw new Error('Conciliacao manual nao encontrada.');
  const current = records[index];
  if (String(current.group_id || '') !== groupId || String(current.empresa_id || '') !== empresaId) {
    appendLocalManualReconciliationAudit(db, user, { id: payload.solicitacao_id, group_id: groupId, empresa_id: empresaId }, 'Bloqueio', false);
    saveDbStrict(db);
    throw new Error('Conciliacao manual fora do contexto autorizado.');
  }
  const access = resolveManualReconciliationAccess(current);
  const requiredAction = payload.action === 'approveManualReconciliation' ? access?.approvePermission : access?.reconcilePermission;
  const requiredPermission = access && evaluateLocalPermission({ module: access.module, section: access.section, action: requiredAction }).allowed;
  if (!requiredPermission) throw new Error('Permissao negada para atualizar a conciliacao manual.');
  const transition = applyManualWorkflowTransition(current, payload.action, payload, user);
  if (transition.reused) {
    appendLocalManualReconciliationAudit(db, user, current, 'Reutilizacao', true, current);
    saveDbStrict(db);
    return { data: { record: current, reused: true } };
  }
  const updated = {
    ...current,
    status: 'pendente',
    bloqueio_operacional: true,
    dados_propostos: transition.record.dados_propostos,
    updated_date: now(),
  };
  const auditAction = payload.action === 'attachManualReconciliationEvidence'
    ? 'Evidencia'
    : payload.action === 'reviewManualReconciliation' ? 'Revisao' : 'Aprovacao';
  appendLocalManualReconciliationAudit(db, user, updated, auditAction, true, current);
  records[index] = updated;
  saveDbStrict(db);
  notify('SolicitacaoAprovacao', 'update', updated);
  notify('AuditLog', 'create', getEntityStore(db, 'AuditLog')[0]);
  return { data: { record: updated, reused: false } };
};

const functions = {
  /** @param {string} name @param {LocalFunctionPayload} payload */
  async invoke(name, payload = {}) {
    const mapped = AGENT_FUNCTION_MAP[name];
    if (mapped) {
      const user = readUser();
      const evaluation = evaluateLocalUserSession(user);
      if (!evaluation.allowed) throw createAuthDeniedError(evaluation);
      const scope = resolveAgentScope(payload.agente || mapped.agent, mapped);
      const perm = evaluateLocalPermission({
        module: scope.modulo,
        section: scope.secao,
        action: mapped.action,
      });
      const permModulo = evaluateLocalPermission({
        module: scope.modulo,
        action: mapped.action,
      });
      (/** @type {(options: { functionName: string, agent?: string, userAllowed: boolean, confirmed?: boolean }) => unknown} */ (assertMappedAgentFunction))({
        functionName: name,
        agent: scope.agent,
        userAllowed: perm.allowed || permModulo.allowed,
        confirmed: payload.confirmado === true,
      });
    }
    switch (name) {
      case 'solicitacoesAprovacao':
        if (payload.action === 'validateFiscalStagingManifestContext') {
          throw new Error('A verificacao protegida do manifesto fiscal exige o backend Base44 configurado.');
        }
        if (MANUAL_RECONCILIATION_LOCAL_ACTIONS.has(payload.action)) {
          return invokeLocalManualReconciliation(payload);
        }
        return { data: { ok: true, local: true, functionName: name, message: 'Acao de aprovacao simulada no modo local.' } };
      case 'getEntityRecord': {
        return runLocalEntityReadFunction(name, payload, {
          expandFilter: expandLocalContextFilter,
          listEntity: (entityName, filter, order, limit, skip) => (
            entities[entityName].filter(filter, order, limit, skip)
          ),
        });
      }
      case 'entityListSorted': {
        return runLocalEntityReadFunction(name, payload, {
          expandFilter: expandLocalContextFilter,
          listEntity: (entityName, filter, order, limit, skip) => (
            entities[entityName].filter(filter, order, limit, skip)
          ),
        });
      }
      case 'upsertConfig':
        return upsertConfig(payload);
      case 'countEntities': {
        return runLocalEntityCounts(payload, {
          expandFilter: expandLocalContextFilter,
          countEntity: async (entityName, filter) => {
            const rows = await entities[entityName].filter(filter);
            return rows.length;
          },
        });
      }
      case 'entityGuard':
        {
          return runLocalEntityGuard(payload, {
            normalizeAction: normalizeGuardAction,
            validateContext: validateGuardContext,
            evaluatePermission: evaluateLocalPermission,
            loadScopeData: () => {
              const db = loadDb();
              return {
                user: readUser(),
                groups: getEntityStore(db, 'GrupoEmpresarial'),
                companies: getEntityStore(db, 'Empresa'),
              };
            },
            auditDenied: auditLocalPermissionDenied,
          });
        }
      case 'adminInviteUser': {
        const email = normalizeInvitationEmail(payload.email);
        if (!email) {
          throw new Error('E-mail invalido para convite.');
        }

        const currentUser = readUser();
        const role = payload.role === 'admin' ? 'admin' : 'user';
        if (role === 'admin' && currentUser?.role !== 'admin') {
          throw new Error('Convite administrativo restrito.');
        }

        const contextoAtivo = getCurrentContext();
        const grupoAtivo = String(contextoAtivo.groupId || '').trim();
        const empresaAtiva = String(contextoAtivo.empresaId || '').trim() || null;
        const groupId = String(payload.group_id || payload.grupo_id || grupoAtivo).trim();
        const empresaSolicitada = Object.hasOwn(payload, 'empresa_id') ? payload.empresa_id : empresaAtiva;
        const empresaId = String(empresaSolicitada ?? '').trim() || null;
        if (!grupoAtivo || groupId !== grupoAtivo || empresaId !== empresaAtiva
          || (contextoAtivo.contexto !== 'grupo' && !empresaAtiva)) {
          throw new Error('Selecione o contexto de destino antes de cadastrar o usuário.');
        }
        const guard = runLocalEntityGuard({
          module: 'Sistema',
          section: 'Controle de Acesso',
          action: 'criar',
          group_id: groupId,
          empresa_id: empresaId,
        }, {
          normalizeAction: normalizeGuardAction,
          validateContext: validateGuardContext,
          evaluatePermission: evaluateLocalPermission,
          loadScopeData: () => {
            const db = loadDb();
            return {
              user: currentUser,
              groups: getEntityStore(db, 'GrupoEmpresarial'),
              companies: getEntityStore(db, 'Empresa'),
            };
          },
          auditDenied: auditLocalPermissionDenied,
        });
        if (guard?.data?.allowed !== true) {
          throw new Error('Convite bloqueado por escopo ou permissao.');
        }

        const existente = getEntityStore(loadDb(), 'User').find((registro) =>
          normalizeInvitationEmail(registro.email) === email
          && String(registro.group_id || registro.grupo_id || '') === groupId
          && (String(registro.empresa_id || '').trim() || null) === empresaId
        );
        if (existente && (existente.convite_local !== true || existente.role !== role)) {
          throw new Error('Já existe um usuário para este endereço no contexto selecionado.');
        }

        const user = existente || await entities.User.create({
          email,
          role,
          full_name: email,
          disabled: false,
          is_verified: false,
          convite_local: true,
          group_id: groupId,
          ...(empresaId ? { empresa_id: empresaId, empresas_vinculadas: [empresaId] } : {}),
        });
        return {
          data: {
            ok: true,
            local: true,
            enviado: false,
            reutilizado: Boolean(existente),
            user_id: user.id,
            role,
            group_id: groupId,
            empresa_id: empresaId,
          },
        };
      }
      case 'verifyTotp':
        return runLocalTotpVerification(payload, {
          validateContext: validateGuardContext,
          evaluateSession: evaluateLocalUserSession,
          evaluatePermission: evaluateLocalPermission,
          loadState: () => {
            const db = loadDb();
            const user = readUser();
            const userSecurity = /** @type {LocalRecord} */ (user);
            const authState = readLocalAuthState(safeStorage);
            const sessionId = safeStorage.getItem(LOCAL_SESSION_ID_KEY) || authState.sessao_id || null;
            const session = getEntityStore(db, 'SessaoUsuario')
              .find((item) => String(item.id || '') === String(sessionId || '')) || null;
            const securityConfigs = getEntityStore(db, 'ConfiguracaoSeguranca');
            const requestedGroupId = payload.group_id || payload.groupId || '';
            const requestedEmpresaId = payload.empresa_id || payload.empresaId || '';
            const scopedSecurityConfig = securityConfigs.find((item) => (
              String(item.group_id || item.grupo_id || '') === String(requestedGroupId)
              && String(item.empresa_id || '') === String(requestedEmpresaId)
            )) || securityConfigs.find((item) => (
              String(item.group_id || item.grupo_id || '') === String(requestedGroupId) && !item.empresa_id
            ));
            const toggleRequiresMfa = getEntityStore(db, 'ConfiguracaoSistema').some((item) => (
              ['cc_exigir_mfa', 'seg_login_duplo_fator'].includes(String(item.chave || ''))
              && item.ativa === true
              && String(item.group_id || item.grupo_id || '') === String(requestedGroupId)
              && (!item.empresa_id || String(item.empresa_id) === String(requestedEmpresaId))
            ));
            return {
              user,
              session,
              groups: getEntityStore(db, 'GrupoEmpresarial'),
              companies: getEntityStore(db, 'Empresa'),
              mfaRequired: userSecurity?.autenticacao_dois_fatores === true || scopedSecurityConfig?.exigir_mfa === true || toggleRequiresMfa,
              validityMinutes: scopedSecurityConfig?.mfa_validade_codigo_minutos,
            };
          },
          auditAttempt: auditLocalTotpAttempt,
        });
      case 'iaFinanceAnomalyScan':
        return {
          data: {
            ok: true,
            local: true,
            modo: 'sugestao',
            anomaly: false,
            issues: 0,
            details: [],
            previsoes: [],
            warnings: [],
            fonte: 'simulacao_local',
            message: 'Scan de anomalia simulado localmente (somente sugestao).',
          },
        };
      case 'securityAlerts':
        return {
          data: {
            ok: true,
            local: true,
            modo: 'sugestao',
            anomaly: false,
            alerts: 0,
            details: [],
            message: 'Alertas de seguranca simulados localmente (somente sugestao).',
          },
        };
      case 'groupConsolidation':
      case 'conflictPolicy':
      case 'sodValidator':
      case 'seedData':
      case 'backfillGroupEmpresa':
        return { data: { ok: true, local: true, message: 'Simulado localmente.' } };
      default:
        return { data: { ok: true, local: true, functionName: name, message: 'Funcao externa simulada no modo local.' } };
    }
  },
};

const Core = {
  /** @param {LocalFunctionPayload} payload */
  async InvokeLLM(payload = {}) {
    const user = readUser();
    const evaluation = evaluateLocalUserSession(user);
    if (!evaluation.allowed) throw createAuthDeniedError(evaluation);
    const stamped = (/** @type {(options: { payload: LocalFunctionPayload, groupId?: string | null, empresaId?: string | null }) => LocalFunctionPayload & { modo: string, group_id: string, empresa_id: string | null }} */ (assertIaInvocation))({
      payload,
      groupId: payload.group_id || payload.grupo_id || getCurrentGroupId(),
      empresaId: payload.empresa_id || getCurrentEmpresaId(),
    });
    if (payload.agente) {
      const def = AGENTES[payload.agente];
      const perm = evaluateLocalPermission({
        module: def?.modulo || 'Comercial',
        section: def?.secao || 'Pedido',
        action: payload.acao || 'visualizar',
      });
      (/** @type {(options: { agent: string, userAllowed: boolean, action?: string, confirmed?: boolean }) => unknown} */ (assertAgentMayAct))({
        agent: payload.agente,
        userAllowed: perm.allowed,
        action: payload.acao || 'visualizar',
        confirmed: payload.confirmado === true,
      });
    }
    auditLocalMutation('LogsIA', 'Sugestao', {
      after: {
        tipo_ia: stamped.tipo_ia || 'InvokeLLM',
        modo: stamped.modo,
        group_id: stamped.group_id,
        empresa_id: stamped.empresa_id,
        prompt_tamanho: String(stamped.prompt || '').length,
      },
    });
    return {
      response: stamped.response_json_schema ? {} : 'Resposta simulada localmente. Configure um provedor local de IA para respostas reais.',
      data: stamped.response_json_schema ? {} : undefined,
      modo: stamped.modo,
      group_id: stamped.group_id,
      empresa_id: stamped.empresa_id,
      local: true,
    };
  },
  async SendEmail() {
    return { success: true, local: true, message: 'Email nao enviado: modo local.' };
  },
  async SendSMS() {
    return { success: true, local: true, message: 'SMS nao enviado: modo local.' };
  },
  /** @param {{ file?: File }} options */
  async UploadFile({ file } = {}) {
    return { file_url: `local://uploads/${file?.name || makeId('arquivo')}`, url: `local://uploads/${file?.name || makeId('arquivo')}`, local: true };
  },
  /** @param {{ file?: File }} options */
  async UploadPrivateFile({ file } = {}) {
    if (!file) throw new Error('Arquivo obrigatorio para upload privado local.');
    const fileName = encodeURIComponent(file.name || 'arquivo');
    return { file_uri: `private/local/${makeId('arquivo')}/${fileName}`, local: true };
  },
  /** @param {{ file_uri?: string, expires_in?: number }} options */
  async CreateFileSignedUrl({ file_uri: fileUri, expires_in: expiresIn = 300 } = {}) {
    if (!String(fileUri || '').startsWith('private/')) throw new Error('Referencia privada invalida.');
    const ttl = Number.isFinite(Number(expiresIn)) ? Math.min(Math.max(Number(expiresIn), 1), 3600) : 300;
    return { signed_url: `local://signed/${encodeURIComponent(fileUri)}?expires_in=${ttl}`, local: true };
  },
  async GenerateImage() {
    return { url: '', local: true, message: 'Geracao de imagem externa desativada no modo local.' };
  },
  async ExtractDataFromUploadedFile() {
    return { output: {}, data: {}, local: true, message: 'Extracao externa desativada no modo local.' };
  },
};

export const localBase44 = {
  entities,
  functions,
  integrations: { Core },
  appLogs: {
    async logUserInApp(pageName) {
      try {
        await entities.AuditLog.create({
          usuario: readUser()?.email || 'admin@erp-local.test',
          acao: 'Navegacao',
          modulo: pageName || 'Sistema',
          tipo_auditoria: 'ui',
          entidade: 'AppLog',
          descricao: `Acesso local a ${pageName || 'pagina'}`,
          data_hora: now(),
          local: true,
        });
      } catch (error) { reportLocalClientFailure('Falha ao registrar navegacao local', error, { pageName }); }
      return { success: true, local: true };
    },
  },
  analytics: {
    async track(event = {}) {
      try {
        await entities.AuditLog.create({
          usuario: readUser()?.email || 'admin@erp-local.test',
          acao: 'Analytics',
          modulo: 'Sistema',
          tipo_auditoria: 'ui',
          entidade: 'Analytics',
          descricao: event?.eventName || event?.name || 'Evento local',
          dados_novos: event,
          data_hora: now(),
          local: true,
        });
      } catch (error) { reportLocalClientFailure('Falha ao registrar analytics local', error, { eventName: event?.eventName || event?.name }); }
      return { success: true, local: true };
    },
  },
  users: {
    async inviteUser(email, role = 'user') {
      const user = await entities.User.create({
        email,
        role,
        full_name: email,
        disabled: false,
        is_verified: false,
        convite_local: true,
        group_id: readUser()?.grupo_atual_id || 'local_grupo_cpa',
      });
      return { success: true, local: true, user };
    },
  },
  auth: {
    async me() {
      let user = null;
      let sessionId = null;
      try {
        const authState = readLocalAuthState(safeStorage);
        sessionId = safeStorage.getItem(LOCAL_SESSION_ID_KEY) || authState.sessao_id || null;
        if (authState.logged_in === false) {
          throw createAuthDeniedError({ reason: 'logged_out', type: 'auth_required' });
        }
        user = readUser();
        const userEvaluation = evaluateLocalUserSession(user);
        if (!userEvaluation.allowed) throw createAuthDeniedError(userEvaluation);
        const session = await ensureLocalActiveSession(user);
        const evaluation = evaluateLocalUserSession(user, session);
        if (!evaluation.allowed) throw createAuthDeniedError(evaluation);
        return user;
      } catch (error) {
        recordLocalAuthDenied({ error, user, sessionId });
        throw error;
      }
    },
    async isAuthenticated() {
      try {
        await this.me();
        return true;
      } catch {
        return false;
      }
    },
    async updateMe(updates = {}) {
      const patch = selectLocalSelfUpdateFields(updates);
      assertLocalSelfUpdateContext(patch, readUser(), getEntityStore(loadDb(), 'Empresa'));
      if (patch.contexto_atual === 'grupo') patch.empresa_atual_id = null;
      const user = writeUser(patch);
      try {
        if (patch.contexto_atual) safeStorage.setItem('contexto_atual', patch.contexto_atual);
        if (patch.contexto_atual === 'grupo') safeStorage.removeItem('empresa_atual_id');
        else if (patch.empresa_atual_id) safeStorage.setItem('empresa_atual_id', patch.empresa_atual_id);
        if (patch.grupo_atual_id) safeStorage.setItem('group_atual_id', patch.grupo_atual_id);
      } catch (error) { reportLocalClientFailure('Falha ao atualizar contexto do usuario local', error, { user_id: user?.id }); }
      return user;
    },
    async logout() {
      const authState = readLocalAuthState(safeStorage);
      const sessaoId = safeStorage.getItem(LOCAL_SESSION_ID_KEY) || authState.sessao_id || null;
      await revokeLocalSession(sessaoId, 'Logout');
      markLocalLoggedOut(safeStorage);
      return true;
    },
    redirectToLogin() {
      prepareLocalReauthentication(safeStorage);
      return true;
    },
  },
  __local: {
    reset() {
      safeStorage.removeItem(STORAGE_KEY);
      safeStorage.removeItem(USER_KEY);
      safeStorage.removeItem(DELETED_RECORDS_KEY);
      return loadDb();
    },
    export() {
      return loadDb();
    },
  },
};

localBase44.asServiceRole = localBase44;
