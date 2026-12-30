import { empresaPertenceAoGrupo, normalizeIdentifier, userTemAcessoEmpresa, userTemAcessoGrupo } from '../components/lib/contextoMultiempresaPolicy.js';

const INACTIVE_STATUSES = new Set(['inativo', 'desligado', 'bloqueado', 'inativa', 'suspenso', 'suspensa']);
const AUTH_DENIAL_REASONS = new Set([
  'unauthenticated',
  'logged_out',
  'disabled',
  'inactive',
  'missing_group',
  'missing_company',
  'session_revoked',
  'session_expired',
  'session_absolute_expired',
  'session_owner_mismatch',
  'session_access_version_missing',
  'session_access_changed',
  'session_not_found',
  'company_outside_group',
]);
const AUTH_DENIAL_TYPES = new Set([
  'auth_required',
  'account_disabled',
  'account_inactive',
  'missing_group',
  'missing_company',
]);

/**
 * @typedef {{
 *   getItem?: (key: string) => string | null,
 *   setItem?: (key: string, value: string) => void,
 *   removeItem?: (key: string) => void,
 * }} LocalStorageLike
 */

export const LOCAL_AUTH_STATE_KEY = 'erp_integra_local_auth_state_v1';
export const LOCAL_SESSION_ID_KEY = 'sessao_id';

const stripAccents = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

const stableAccessValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(stableAccessValue).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, stableAccessValue(value[key])]),
    );
  }
  return value ?? null;
};

const hashAccessValue = (value) => {
  const input = JSON.stringify(stableAccessValue(value));
  let first = 0x811c9dc5;
  let second = 0x9e3779b9;
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    first = Math.imul(first ^ code, 0x01000193) >>> 0;
    second = Math.imul(second ^ code, 0x85ebca6b) >>> 0;
  }
  return `${first.toString(16).padStart(8, '0')}${second.toString(16).padStart(8, '0')}`;
};

export const buildLocalAccessVersion = (user, profile) => {
  if (!user?.id || !profile?.id || profile.ativo === false) return null;
  const userGroupId = resolveUserGroupId(user);
  const profileGroupId = profile.group_id || profile.grupo_id || null;
  if (profileGroupId && (!userGroupId || String(profileGroupId) !== String(userGroupId))) return null;
  return `access-v1:${hashAccessValue({
    user: {
      id: user.id,
      perfil_acesso_id: user.perfil_acesso_id || null,
      disabled: user.disabled === true,
      ativo: user.ativo !== false,
      status: stripAccents(user.status),
      pode_operar_em_grupo: user.pode_operar_em_grupo === true,
      pode_ver_todas_empresas: user.pode_ver_todas_empresas === true,
      grupo_padrao_id: user.grupo_padrao_id || null,
      empresa_padrao_id: user.empresa_padrao_id || null,
      grupos_vinculados: user.grupos_vinculados || [],
      empresas_vinculadas: user.empresas_vinculadas || [],
    },
    profile: {
      id: profile.id,
      ativo: profile.ativo !== false,
      group_id: profileGroupId,
      empresa_id: profile.empresa_id || null,
      nivel: profile.nivel || profile.nivel_acesso || null,
      permissoes: profile.permissoes || {},
    },
  })}`;
};

const toEnabledFlag = (value) => value === true
  || value === 1
  || ['true', 'sim', 'ativo', '1'].includes(stripAccents(value));

const latestConfig = (configs) => [...configs].sort((left, right) => (
  new Date(right?.updated_date || right?.created_date || 0).getTime()
  - new Date(left?.updated_date || left?.created_date || 0).getTime()
))[0] || null;

export const resolveLocalSingleSessionConfig = ({
  securityConfigs = [],
  systemConfigs = [],
  groupId = null,
  empresaId = null,
} = {}) => {
  if (!groupId) return { enabled: false, source: 'default', configId: null };
  const sameGroup = (item) => String(item?.group_id || item?.grupo_id || '') === String(groupId);
  const companyScoped = (item) => empresaId && String(item?.empresa_id || '') === String(empresaId);
  const groupScoped = (item) => !item?.empresa_id;
  const security = (Array.isArray(securityConfigs) ? securityConfigs : []).filter(sameGroup);
  const mirrors = (Array.isArray(systemConfigs) ? systemConfigs : [])
    .filter((item) => sameGroup(item) && item?.chave === 'seg_sessao_unica');
  const candidates = [
    { record: latestConfig(security.filter(companyScoped)), field: 'sessao_unica', source: 'ConfiguracaoSeguranca:empresa' },
    { record: latestConfig(mirrors.filter(companyScoped)), field: 'ativa', source: 'ConfiguracaoSistema:empresa' },
    { record: latestConfig(security.filter(groupScoped)), field: 'sessao_unica', source: 'ConfiguracaoSeguranca:grupo' },
    { record: latestConfig(mirrors.filter(groupScoped)), field: 'ativa', source: 'ConfiguracaoSistema:grupo' },
  ];
  const selected = candidates.find((candidate) => candidate.record);
  if (!selected) return { enabled: false, source: 'default', configId: null };
  return {
    enabled: toEnabledFlag(selected.record[selected.field]),
    source: selected.source,
    configId: selected.record.id || null,
  };
};

const toDurationMs = (value, multiplier, fallback) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > Number.MAX_SAFE_INTEGER / multiplier) return fallback;
  return parsed * multiplier;
};

export const resolveLocalSessionTimeoutConfig = ({
  securityConfigs = [],
  groupId = null,
  empresaId = null,
} = {}) => {
  const defaultConfig = {
    maxIdleMs: 60 * 60 * 1000,
    maxAbsoluteMs: 24 * 60 * 60 * 1000,
    source: 'default',
    configId: null,
  };
  if (!groupId) return defaultConfig;
  const sameGroup = (item) => String(item?.group_id || item?.grupo_id || '') === String(groupId);
  const security = (Array.isArray(securityConfigs) ? securityConfigs : []).filter(sameGroup);
  const companyConfig = empresaId
    ? latestConfig(security.filter((item) => String(item?.empresa_id || '') === String(empresaId)))
    : null;
  const groupConfig = latestConfig(security.filter((item) => !item?.empresa_id));
  const selected = companyConfig || groupConfig;
  if (!selected) return defaultConfig;
  return {
    maxIdleMs: toDurationMs(selected.timeout_inatividade_minutos, 60 * 1000, defaultConfig.maxIdleMs),
    maxAbsoluteMs: toDurationMs(selected.timeout_absoluto_horas, 60 * 60 * 1000, defaultConfig.maxAbsoluteMs),
    source: companyConfig ? 'ConfiguracaoSeguranca:empresa' : 'ConfiguracaoSeguranca:grupo',
    configId: selected.id || null,
  };
};

/**
 * @param {{
 *   sessions?: Array<Record<string, any>>,
 *   userId?: string | null,
 *   currentSessionId?: string | null,
 *   groupId?: string | null,
 *   enabled?: boolean,
 *   timestamp?: string,
 * }} options
 * @returns {Array<Record<string, any>>}
 */
export const buildLocalSingleSessionRevocations = ({
  sessions = [],
  userId,
  currentSessionId,
  groupId,
  enabled = false,
  timestamp = new Date().toISOString(),
} = {}) => {
  if (!enabled || !userId || !currentSessionId || !groupId) return [];
  return (Array.isArray(sessions) ? sessions : [])
    .filter((session) => (
      session?.ativa === true
      && String(session.usuario_id || '') === String(userId)
      && (
        !session.group_id && !session.grupo_id
        || String(session.group_id || session.grupo_id) === String(groupId)
      )
      && String(session.id || '') !== String(currentSessionId)
    ))
    .map((session) => ({
      ...session,
      ativa: false,
      status: 'Revogada',
      data_hora_encerramento: timestamp,
      motivo_encerramento: 'Sessao unica: novo login',
      updated_date: timestamp,
    }));
};

const firstActiveId = (list, idField) => {
  const match = (Array.isArray(list) ? list : []).find((item) => item && item[idField] && item.ativo !== false);
  return match?.[idField] || null;
};

/** @param {LocalStorageLike | null | undefined} storage @param {string} key */
const safeGetItem = (storage, key) => {
  try {
    return storage?.getItem?.(key) ?? null;
  } catch {
    return null;
  }
};

/** @param {LocalStorageLike | null | undefined} storage @param {string} key @param {string} value */
const safeSetItem = (storage, key, value) => {
  try {
    storage?.setItem?.(key, value);
  } catch {
    /* ignore quota/private mode */
  }
};

/** @param {LocalStorageLike | null | undefined} storage @param {string} key */
const safeRemoveItem = (storage, key) => {
  try {
    storage?.removeItem?.(key);
  } catch {
    /* ignore */
  }
};

export const resolveUserGroupId = (user = {}) => {
  const source = user || {};
  return source.grupo_atual_id
    || source.grupo_padrao_id
    || source.group_id
    || source.grupo_id
    || firstActiveId(source.grupos_vinculados, 'grupo_id')
    || firstActiveId(source.grupos_vinculados, 'group_id')
    || null;
};

export const resolveUserEmpresaId = (user = {}) => {
  const source = user || {};
  return source.empresa_atual_id
    || source.empresa_padrao_id
    || source.empresa_id
    || firstActiveId(source.empresas_vinculadas, 'empresa_id')
    || null;
};

export const createAuthDeniedError = (evaluation = {}) => {
  const error = /** @type {Error & { status: number, authType: string, authReason: string }} */ (
    new Error(evaluation.reason || 'auth_required')
  );
  error.status = 403;
  error.authType = evaluation.type || 'auth_required';
  error.authReason = evaluation.reason || 'auth_required';
  return error;
};

/**
 * @param {{
 *   error?: { authReason?: string, authType?: string, message?: string },
 *   user?: {
 *     id?: string,
 *     full_name?: string,
 *     email?: string,
 *     grupo_atual_id?: string,
 *     grupo_padrao_id?: string,
 *     group_id?: string,
 *     grupo_id?: string,
 *     empresa_atual_id?: string,
 *     empresa_padrao_id?: string,
 *     empresa_id?: string,
 *     grupos_vinculados?: Array<Record<string, unknown>>,
 *     empresas_vinculadas?: Array<Record<string, unknown>>,
 *   } | null,
 *   sessionId?: string | null,
 *   id?: string,
 *   timestamp?: string,
 * }} options
 */
export const buildLocalAuthDeniedAuditRecord = ({
  error,
  user,
  sessionId = null,
  id,
  timestamp = new Date().toISOString(),
} = {}) => {
  const reasonCandidate = String(error?.authReason || error?.message || 'auth_required');
  const typeCandidate = String(error?.authType || 'auth_required');
  const reason = AUTH_DENIAL_REASONS.has(reasonCandidate) ? reasonCandidate : 'auth_required';
  const type = AUTH_DENIAL_TYPES.has(typeCandidate) ? typeCandidate : 'auth_required';

  return {
    id,
    usuario: user?.full_name || user?.email || 'Usuario nao autenticado',
    usuario_id: user?.id || null,
    acao: 'Bloqueio',
    modulo: 'Sistema Local',
    tipo_auditoria: 'seguranca',
    entidade: 'SessaoUsuario',
    registro_id: sessionId || null,
    descricao: 'Tentativa de autenticacao local negada',
    empresa_id: resolveUserEmpresaId(user),
    group_id: resolveUserGroupId(user),
    dados_novos: { motivo: reason, tipo: type },
    sucesso: false,
    local: true,
    created_date: timestamp,
    updated_date: timestamp,
    data_hora: timestamp,
  };
};

/** @param {LocalStorageLike | null | undefined} storage */
export const readLocalAuthState = (storage = globalThis?.localStorage) => {
  const raw = safeGetItem(storage, LOCAL_AUTH_STATE_KEY);
  if (!raw) {
    return { logged_in: true, bootstrapped: false };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      logged_in: parsed?.logged_in !== false,
      sessao_id: parsed?.sessao_id || safeGetItem(storage, LOCAL_SESSION_ID_KEY) || null,
      bootstrapped: true,
    };
  } catch {
    return { logged_in: true, bootstrapped: false };
  }
};

/** @param {{ logged_in?: boolean, sessao_id?: string | null }} state @param {LocalStorageLike | null | undefined} storage */
export const writeLocalAuthState = (state = {}, storage = globalThis?.localStorage) => {
  const next = {
    logged_in: state.logged_in !== false,
    sessao_id: state.sessao_id || null,
    updated_at: new Date().toISOString(),
  };
  safeSetItem(storage, LOCAL_AUTH_STATE_KEY, JSON.stringify(next));
  if (next.sessao_id) safeSetItem(storage, LOCAL_SESSION_ID_KEY, next.sessao_id);
  else safeRemoveItem(storage, LOCAL_SESSION_ID_KEY);
  return next;
};

/** @param {LocalStorageLike | null | undefined} storage */
export const markLocalLoggedOut = (storage = globalThis?.localStorage) => (
  writeLocalAuthState({ logged_in: false, sessao_id: null }, storage)
);

/** @param {LocalStorageLike | null | undefined} storage */
export const prepareLocalReauthentication = (storage = globalThis?.localStorage) => (
  writeLocalAuthState({ logged_in: true, sessao_id: null }, storage)
);

/**
 * @param {Record<string, any> | null | undefined} user
 * @param {Record<string, any> | null} session
 * @param {number} nowMs
 * @param {string | null} currentAccessVersion
 * @param {{ maxIdleMs?: number, maxAbsoluteMs?: number } | null} sessionLimits
 */
export const evaluateLocalUserSession = (
  user,
  session = null,
  nowMs = Date.now(),
  currentAccessVersion = null,
  sessionLimits = null,
) => {
  if (!user || !user.id) {
    return { allowed: false, reason: 'unauthenticated', type: 'auth_required' };
  }

  if (user.disabled === true) {
    return { allowed: false, reason: 'disabled', type: 'account_disabled' };
  }

  const status = stripAccents(user.status);
  if (user.ativo === false || INACTIVE_STATUSES.has(status)) {
    return { allowed: false, reason: 'inactive', type: 'account_inactive' };
  }

  const groupId = resolveUserGroupId(user);
  if (!groupId) {
    return { allowed: false, reason: 'missing_group', type: 'missing_group' };
  }

  const empresaId = resolveUserEmpresaId(user);
  if (!user.pode_operar_em_grupo && !empresaId) {
    return { allowed: false, reason: 'missing_company', type: 'missing_company' };
  }

  if (session) {
    if (String(session.usuario_id || '') !== String(user.id || '')) {
      return { allowed: false, reason: 'session_owner_mismatch', type: 'auth_required' };
    }

    const sessionStatus = stripAccents(session.status);
    if (session.ativa === false || sessionStatus === 'encerrada' || sessionStatus === 'revogada') {
      return { allowed: false, reason: 'session_revoked', type: 'auth_required' };
    }

    if (currentAccessVersion) {
      if (!session.access_version) {
        return { allowed: false, reason: 'session_access_version_missing', type: 'auth_required' };
      }
      if (String(session.access_version) !== String(currentAccessVersion)) {
        return { allowed: false, reason: 'session_access_changed', type: 'auth_required' };
      }
    }

    const startedAt = new Date(session.data_hora_inicio || 0).getTime();
    const maxAbsoluteMs = Number(sessionLimits?.maxAbsoluteMs || session.max_absolute_ms || 24 * 60 * 60 * 1000);
    if (Number.isFinite(startedAt) && startedAt > 0 && nowMs - startedAt > maxAbsoluteMs) {
      return { allowed: false, reason: 'session_absolute_expired', type: 'auth_required' };
    }

    const lastAccess = new Date(session.data_hora_ultimo_acesso || session.data_hora_inicio || 0).getTime();
    const maxIdleMs = Number(sessionLimits?.maxIdleMs || session.max_idle_ms || 60 * 60 * 1000);
    if (Number.isFinite(lastAccess) && lastAccess > 0 && nowMs - lastAccess > maxIdleMs) {
      return { allowed: false, reason: 'session_expired', type: 'auth_required' };
    }
  }

  return {
    allowed: true,
    reason: null,
    type: null,
    groupId,
    empresaId: empresaId || null,
  };
};

/** API key sozinha nao autentica sessao interativa no browser. */
export const assertInteractiveAuthAllowed = ({
  isLocalOnlyMode = false,
  hasApiKey = false,
  hasUserToken = false,
} = {}) => {
  if (isLocalOnlyMode) return { allowed: true, reason: null };
  if (hasApiKey && !hasUserToken) {
    return {
      allowed: false,
      reason: 'api_key_not_interactive',
      type: 'auth_required',
    };
  }
  return { allowed: true, reason: null };
};

const SELF_UPDATE_FIELDS = new Set([
  'preferencias_notificacoes', 'configuracoes_sistema',
  'contexto_atual', 'grupo_atual_id', 'empresa_atual_id', 'ultima_empresa_id',
]);

export function selectLocalSelfUpdateFields(updates) {
  return Object.fromEntries(Object.entries(updates ?? {}).filter(([key]) => SELF_UPDATE_FIELDS.has(key)));
}


export function assertLocalSelfUpdateContext(patch, user, companies) {
  const contextKeys = ['contexto_atual', 'grupo_atual_id', 'empresa_atual_id', 'ultima_empresa_id'];
  if (!contextKeys.some(key => Object.hasOwn(patch, key))) return;

  const groupId = normalizeIdentifier(Object.hasOwn(patch, 'grupo_atual_id') ? patch.grupo_atual_id : user?.grupo_atual_id ?? user?.grupo_padrao_id ?? user?.group_id);
  const scope = Object.hasOwn(patch, 'contexto_atual') ? patch.contexto_atual : user?.contexto_atual ?? 'empresa';
  if (!userTemAcessoGrupo(user, groupId) || !['grupo', 'empresa'].includes(scope)
    || (scope === 'grupo' && Object.hasOwn(patch, 'contexto_atual') && user?.pode_operar_em_grupo === false)) {
    throw new Error('Grupo ou contexto não autorizado.');
  }

  if (Object.hasOwn(patch, 'empresa_atual_id')
    || (scope === 'empresa' && (Object.hasOwn(patch, 'contexto_atual') || Object.hasOwn(patch, 'grupo_atual_id')))) {
    const companyId = normalizeIdentifier(Object.hasOwn(patch, 'empresa_atual_id') ? patch.empresa_atual_id : user?.empresa_atual_id ?? user?.empresa_padrao_id);
    const company = companies.find(record => normalizeIdentifier(record.id) === companyId);
    if (!company || !userTemAcessoEmpresa({ ...user, grupo_atual_id: groupId }, company)) {
      throw new Error('Empresa não autorizada para este usuário.');
    }
  }
  if (Object.hasOwn(patch, 'ultima_empresa_id')) {
    const companyId = normalizeIdentifier(patch.ultima_empresa_id);
    const company = companies.find(record => normalizeIdentifier(record.id) === companyId);
    if (!company || !empresaPertenceAoGrupo(company, groupId)) throw new Error('Empresa fora do grupo ativo.');
  }
}
