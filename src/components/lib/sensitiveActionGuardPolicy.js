const PAGE_MODULES = {
  CRM: 'CRM',
  Comercial: 'Comercial',
  Estoque: 'Estoque',
  Compras: 'Compras',
  Financeiro: 'Financeiro',
  Fiscal: 'Fiscal',
  RH: 'RH',
  Expedicao: 'Expedição',
  Producao: 'Produção',
};

const fallbackGuardState = {};
const subscribedGuardHosts = new WeakSet();

const readStorage = (storage, key) => {
  try {
    return storage?.getItem?.(key) || null;
  } catch {
    return null;
  }
};

/**
 * @param {{
 *   permission?: string,
 *   actionName?: string,
 *   path?: string,
 *   storage?: Pick<Storage, 'getItem'>|null,
 *   groupId?: string|null,
 *   empresaId?: string|null,
 *   scopeType?: string|null
 * }} [options]
 */
export function buildSensitiveGuardRequest({
  permission,
  actionName,
  path = '',
  storage,
  groupId: groupIdProp = null,
  empresaId: empresaIdProp = null,
  scopeType: scopeTypeProp = null,
} = {}) {
  const permissionParts = String(permission || '').split('.').filter(Boolean);
  const actionParts = String(actionName || '').split('.').filter(Boolean);
  const page = String(path).split('/').filter(Boolean).pop() || '';
  // Preferir contexto explicito; localStorage so como fallback legado
  const scopeType = scopeTypeProp === 'grupo' || scopeTypeProp === 'group'
    ? 'group'
    : (scopeTypeProp === 'empresa' || scopeTypeProp === 'company'
      ? 'company'
      : (readStorage(storage, 'contexto_atual') === 'grupo' ? 'group' : 'company'));
  const groupId = groupIdProp || readStorage(storage, 'group_atual_id');
  const empresaId = empresaIdProp || readStorage(storage, 'empresa_atual_id');
  const module = permissionParts[0] || actionParts[0] || PAGE_MODULES[page] || 'Sistema';
  const action = permissionParts.length > 1
    ? permissionParts[permissionParts.length - 1]
    : (actionParts.length > 1 ? actionParts[actionParts.length - 1] : 'executar');
  const sectionParts = permissionParts.length > 2
    ? permissionParts.slice(1, -1)
    : actionParts.slice(1, -1);

  const scopedCompanyId = scopeType === 'company' ? empresaId : null;
  return {
    valid: Boolean(groupId && (scopeType === 'group' || empresaId)),
    key: JSON.stringify([module, sectionParts.join('.'), action, scopeType, groupId, scopedCompanyId]),
    payload: {
      module,
      section: sectionParts.join('.') || null,
      action,
      empresa_id: scopedCompanyId,
      group_id: groupId,
      scope_type: scopeType,
    },
  };
}

export const isSensitiveGuardAllowed = (response) => response?.data?.allowed === true;

/**
 * @param {(Window & {
 *   __entityGuardCache?: Map<string, {allowed: boolean, ts: number}>,
 *   __entityGuardInflight?: Map<string, Promise<boolean>>
 * })|null} host
 * @param {string} [contextChangedEvent]
 */
export function getSensitiveGuardState(host = typeof window !== 'undefined' ? window : null, contextChangedEvent) {
  const target = host || fallbackGuardState;
  if (contextChangedEvent && host?.addEventListener && !subscribedGuardHosts.has(host)) {
    subscribedGuardHosts.add(host);
    host.addEventListener(contextChangedEvent, () => {
      target.__entityGuardCache = new Map();
      target.__entityGuardInflight = new Map();
    });
  }
  target.__entityGuardCache ||= new Map();
  target.__entityGuardInflight ||= new Map();
  return {
    cache: target.__entityGuardCache,
    inflight: target.__entityGuardInflight,
  };
}
