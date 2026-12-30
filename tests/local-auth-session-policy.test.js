import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import {
  assertInteractiveAuthAllowed,
  buildLocalAccessVersion,
  buildLocalAuthDeniedAuditRecord,
  buildLocalSingleSessionRevocations,
  createAuthDeniedError,
  evaluateLocalUserSession,
  markLocalLoggedOut,
  prepareLocalReauthentication,
  readLocalAuthState,
  resolveUserEmpresaId,
  resolveUserGroupId,
  resolveLocalSingleSessionConfig,
  resolveLocalSessionTimeoutConfig,
  writeLocalAuthState,
} from '../src/api/localAuthSessionPolicy.js';
import { createLocalStorageAdapter } from '../src/api/localStorageAdapter.js';

const admin = {
  id: 'local-admin-user',
  disabled: false,
  ativo: true,
  pode_operar_em_grupo: true,
  grupo_atual_id: 'local_grupo_cpa',
  empresa_atual_id: 'local_empresa_3z',
};

const adminProfile = {
  id: 'local_perfil_admin',
  ativo: true,
  group_id: 'local_grupo_cpa',
  permissoes: { Sistema: { Seguranca: ['visualizar', 'executar'] } },
};

test('Gate 1 local authentication matrix fails closed with auditable reasons', async (t) => {
  const activeSession = {
    usuario_id: admin.id,
    ativa: true,
    status: 'Ativa',
    data_hora_ultimo_acesso: '2026-09-16T11:59:30.000Z',
    max_idle_ms: 60_000,
  };
  const cases = [
    { name: 'active user', user: admin, session: activeSession, expected: { allowed: true, reason: null, type: null } },
    { name: 'missing user', user: null, expected: { allowed: false, reason: 'unauthenticated', type: 'auth_required' } },
    { name: 'disabled account', user: { ...admin, disabled: true }, expected: { allowed: false, reason: 'disabled', type: 'account_disabled' } },
    { name: 'inactive account', user: { ...admin, ativo: false }, expected: { allowed: false, reason: 'inactive', type: 'account_inactive' } },
    { name: 'dismissed account', user: { ...admin, status: 'Desligado' }, expected: { allowed: false, reason: 'inactive', type: 'account_inactive' } },
    {
      name: 'missing group',
      user: { ...admin, grupo_atual_id: null, grupo_padrao_id: null, group_id: null, grupos_vinculados: [] },
      expected: { allowed: false, reason: 'missing_group', type: 'missing_group' },
    },
    {
      name: 'missing company',
      user: { ...admin, pode_operar_em_grupo: false, empresa_atual_id: null, empresa_padrao_id: null, empresas_vinculadas: [] },
      expected: { allowed: false, reason: 'missing_company', type: 'missing_company' },
    },
    {
      name: 'session owned by another user',
      user: admin,
      session: { ...activeSession, usuario_id: 'outro-usuario' },
      expected: { allowed: false, reason: 'session_owner_mismatch', type: 'auth_required' },
    },
    {
      name: 'revoked session',
      user: admin,
      session: { ...activeSession, ativa: false, status: 'Revogada' },
      expected: { allowed: false, reason: 'session_revoked', type: 'auth_required' },
    },
    {
      name: 'expired session',
      user: admin,
      session: { ...activeSession, data_hora_ultimo_acesso: '2020-01-01T00:00:00.000Z' },
      expected: { allowed: false, reason: 'session_expired', type: 'auth_required' },
      nowMs: Date.parse('2020-01-01T01:00:00.000Z'),
    },
    {
      name: 'absolute session lifetime expired',
      user: admin,
      session: {
        ...activeSession,
        data_hora_inicio: '2020-01-01T00:00:00.000Z',
        data_hora_ultimo_acesso: '2020-01-01T01:59:30.000Z',
        max_absolute_ms: 60 * 60 * 1000,
      },
      expected: { allowed: false, reason: 'session_absolute_expired', type: 'auth_required' },
      nowMs: Date.parse('2020-01-01T02:00:00.000Z'),
    },
  ];

  for (const scenario of cases) {
    await t.test(scenario.name, () => {
      const result = evaluateLocalUserSession(
        scenario.user,
        scenario.session || null,
        scenario.nowMs || Date.parse('2026-09-16T12:00:00.000Z'),
      );
      assert.equal(result.allowed, scenario.expected.allowed);
      assert.equal(result.reason, scenario.expected.reason);
      assert.equal(result.type, scenario.expected.type);
      if (result.allowed) {
        assert.equal(result.groupId, 'local_grupo_cpa');
        assert.equal(result.empresaId, 'local_empresa_3z');
        return;
      }
      const record = buildLocalAuthDeniedAuditRecord({
        error: createAuthDeniedError(result),
        user: scenario.user,
        sessionId: scenario.session ? 'sessao-gate-1' : null,
        id: `audit-${scenario.name}`,
        timestamp: '2026-09-16T12:00:00.000Z',
      });
      assert.deepEqual(record.dados_novos, { motivo: scenario.expected.reason, tipo: scenario.expected.type });
      assert.equal(record.sucesso, false);
    });
  }
});

test('linked group and company ids resolve from active vinculos', () => {
  assert.equal(resolveUserGroupId({ grupos_vinculados: [{ grupo_id: 'g1', ativo: true }] }), 'g1');
  assert.equal(resolveUserEmpresaId({ empresas_vinculadas: [{ empresa_id: 'e1', ativo: false }, { empresa_id: 'e2', ativo: true }] }), 'e2');
});

test('auth state logout and api-key interactive gate', () => {
  const mem = new Map();
  const storage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: (k) => { mem.delete(k); },
  };
  writeLocalAuthState({ logged_in: true, sessao_id: 's1' }, storage);
  assert.equal(readLocalAuthState(storage).logged_in, true);
  markLocalLoggedOut(storage);
  assert.equal(readLocalAuthState(storage).logged_in, false);
  assert.equal(readLocalAuthState(storage).sessao_id, null);

  prepareLocalReauthentication(storage);
  assert.equal(readLocalAuthState(storage).logged_in, true);
  assert.equal(readLocalAuthState(storage).sessao_id, null);

  assert.equal(assertInteractiveAuthAllowed({ isLocalOnlyMode: true, hasApiKey: true, hasUserToken: false }).allowed, true);
  assert.equal(assertInteractiveAuthAllowed({ isLocalOnlyMode: false, hasApiKey: true, hasUserToken: false }).allowed, false);
  assert.equal(assertInteractiveAuthAllowed({ isLocalOnlyMode: false, hasApiKey: true, hasUserToken: true }).allowed, true);
});

test('access version is stable and changes with profile permissions or user scope', () => {
  const version = buildLocalAccessVersion(admin, adminProfile);
  const reorderedProfile = {
    ...adminProfile,
    permissoes: { Sistema: { Seguranca: ['executar', 'visualizar'] } },
  };
  assert.equal(buildLocalAccessVersion(admin, reorderedProfile), version);
  assert.notEqual(
    buildLocalAccessVersion(admin, { ...adminProfile, permissoes: { Sistema: { Seguranca: ['visualizar'] } } }),
    version,
  );
  assert.notEqual(buildLocalAccessVersion({ ...admin, pode_operar_em_grupo: false }, adminProfile), version);
  assert.equal(buildLocalAccessVersion(admin, { ...adminProfile, ativo: false }), null);
  assert.equal(buildLocalAccessVersion(admin, { ...adminProfile, group_id: 'outro-grupo' }), null);
  assert.equal(buildLocalAccessVersion({ ...admin, perfil_acesso_id: null }, null), null);
});

test('session access binding fails closed when version is absent or changed', () => {
  const accessVersion = buildLocalAccessVersion(admin, adminProfile);
  const session = {
    usuario_id: admin.id,
    ativa: true,
    status: 'Ativa',
    data_hora_ultimo_acesso: '2026-09-16T11:59:30.000Z',
    max_idle_ms: 60_000,
  };
  const nowMs = Date.parse('2026-09-16T12:00:00.000Z');

  assert.deepEqual(
    evaluateLocalUserSession(admin, session, nowMs, accessVersion),
    { allowed: false, reason: 'session_access_version_missing', type: 'auth_required' },
  );
  assert.deepEqual(
    evaluateLocalUserSession(admin, { ...session, access_version: 'access-v1:old' }, nowMs, accessVersion),
    { allowed: false, reason: 'session_access_changed', type: 'auth_required' },
  );
  assert.equal(
    evaluateLocalUserSession(admin, { ...session, access_version: accessVersion }, nowMs, accessVersion).allowed,
    true,
  );

  const audit = buildLocalAuthDeniedAuditRecord({
    error: createAuthDeniedError({ reason: 'session_access_changed', type: 'auth_required' }),
    user: admin,
    sessionId: 'sessao-access',
    id: 'audit-access',
    timestamp: '2026-09-16T12:00:00.000Z',
  });
  assert.deepEqual(audit.dados_novos, { motivo: 'session_access_changed', tipo: 'auth_required' });
});

test('single-session configuration prefers company then group without crossing scope', () => {
  const resolved = resolveLocalSingleSessionConfig({
    groupId: 'g1',
    empresaId: 'e1',
    securityConfigs: [
      { id: 'security-group', group_id: 'g1', empresa_id: null, sessao_unica: false },
    ],
    systemConfigs: [
      { id: 'mirror-company', chave: 'seg_sessao_unica', group_id: 'g1', empresa_id: 'e1', ativa: true },
      { id: 'external', chave: 'seg_sessao_unica', group_id: 'g2', empresa_id: 'e1', ativa: false },
    ],
  });
  assert.deepEqual(resolved, {
    enabled: true,
    source: 'ConfiguracaoSistema:empresa',
    configId: 'mirror-company',
  });

  const primary = resolveLocalSingleSessionConfig({
    groupId: 'g1',
    empresaId: 'e1',
    securityConfigs: [
      { id: 'security-company', group_id: 'g1', empresa_id: 'e1', sessao_unica: false },
    ],
    systemConfigs: [
      { id: 'mirror-company', chave: 'seg_sessao_unica', group_id: 'g1', empresa_id: 'e1', ativa: true },
    ],
  });
  assert.deepEqual(primary, {
    enabled: false,
    source: 'ConfiguracaoSeguranca:empresa',
    configId: 'security-company',
  });

  const groupFallback = resolveLocalSingleSessionConfig({
    groupId: 'g1',
    empresaId: 'e1',
    securityConfigs: [
      { id: 'security-group', group_id: 'g1', empresa_id: null, sessao_unica: true },
    ],
  });
  assert.deepEqual(groupFallback, {
    enabled: true,
    source: 'ConfiguracaoSeguranca:grupo',
    configId: 'security-group',
  });
});

test('single-session policy revokes only competing sessions from the same user and group', () => {
  const timestamp = '2026-09-16T15:00:00.000Z';
  const revoked = buildLocalSingleSessionRevocations({
    enabled: true,
    userId: 'u1',
    currentSessionId: 'current',
    groupId: 'g1',
    timestamp,
    sessions: [
      { id: 'current', usuario_id: 'u1', group_id: 'g1', ativa: true },
      { id: 'same-scope', usuario_id: 'u1', group_id: 'g1', ativa: true },
      { id: 'legacy-unscoped', usuario_id: 'u1', ativa: true },
      { id: 'other-group', usuario_id: 'u1', group_id: 'g2', ativa: true },
      { id: 'other-user', usuario_id: 'u2', group_id: 'g1', ativa: true },
      { id: 'closed', usuario_id: 'u1', group_id: 'g1', ativa: false },
    ],
  });

  assert.equal(revoked.length, 2);
  assert.deepEqual(revoked[0], {
    id: 'same-scope',
    usuario_id: 'u1',
    group_id: 'g1',
    ativa: false,
    status: 'Revogada',
    data_hora_encerramento: timestamp,
    motivo_encerramento: 'Sessao unica: novo login',
    updated_date: timestamp,
  });
  assert.equal(revoked[1].id, 'legacy-unscoped');
  assert.equal(revoked[1].status, 'Revogada');
  assert.deepEqual(buildLocalSingleSessionRevocations({
    enabled: false,
    userId: 'u1',
    currentSessionId: 'current',
    groupId: 'g1',
    sessions: [{ id: 'other', usuario_id: 'u1', group_id: 'g1', ativa: true }],
  }), []);
});

test('session timeout configuration prefers company, falls back to group and validates durations', () => {
  const company = resolveLocalSessionTimeoutConfig({
    groupId: 'g1',
    empresaId: 'e1',
    securityConfigs: [
      { id: 'group', group_id: 'g1', empresa_id: null, timeout_inatividade_minutos: 30, timeout_absoluto_horas: 12 },
      { id: 'company', group_id: 'g1', empresa_id: 'e1', timeout_inatividade_minutos: 15, timeout_absoluto_horas: 8 },
      { id: 'external', group_id: 'g2', empresa_id: 'e1', timeout_inatividade_minutos: 1, timeout_absoluto_horas: 1 },
    ],
  });
  assert.deepEqual(company, {
    maxIdleMs: 15 * 60 * 1000,
    maxAbsoluteMs: 8 * 60 * 60 * 1000,
    source: 'ConfiguracaoSeguranca:empresa',
    configId: 'company',
  });

  const group = resolveLocalSessionTimeoutConfig({
    groupId: 'g1',
    empresaId: 'e1',
    securityConfigs: [
      { id: 'group', group_id: 'g1', empresa_id: null, timeout_inatividade_minutos: 30, timeout_absoluto_horas: 12 },
    ],
  });
  assert.equal(group.source, 'ConfiguracaoSeguranca:grupo');
  assert.equal(group.maxIdleMs, 30 * 60 * 1000);
  assert.equal(group.maxAbsoluteMs, 12 * 60 * 60 * 1000);

  const invalid = resolveLocalSessionTimeoutConfig({
    groupId: 'g1',
    securityConfigs: [
      { id: 'invalid', group_id: 'g1', timeout_inatividade_minutos: 0, timeout_absoluto_horas: -1 },
    ],
  });
  assert.equal(invalid.maxIdleMs, 60 * 60 * 1000);
  assert.equal(invalid.maxAbsoluteMs, 24 * 60 * 60 * 1000);
});

test('denied authentication audit keeps controlled reason and scope without raw error data', () => {
  const error = createAuthDeniedError({ reason: 'session_revoked', type: 'auth_required' });
  error.stack = 'sensitive stack';
  const record = buildLocalAuthDeniedAuditRecord({
    error,
    user: { ...admin, full_name: 'Vinicius' },
    sessionId: 'sessao-1',
    id: 'audit-1',
    timestamp: '2026-09-16T12:00:00.000Z',
  });

  assert.equal(record.usuario, 'Vinicius');
  assert.equal(record.group_id, 'local_grupo_cpa');
  assert.equal(record.empresa_id, 'local_empresa_3z');
  assert.equal(record.registro_id, 'sessao-1');
  assert.deepEqual(record.dados_novos, { motivo: 'session_revoked', tipo: 'auth_required' });
  assert.equal(record.sucesso, false);
  assert.doesNotMatch(JSON.stringify(record), /sensitive stack/);
});

test('denied authentication audit replaces unknown provider details with safe values', () => {
  const record = buildLocalAuthDeniedAuditRecord({
    error: { status: 403, message: 'token=secret-value', authType: 'provider_internal' },
    id: 'audit-2',
  });

  assert.equal(record.usuario, 'Usuario nao autenticado');
  assert.deepEqual(record.dados_novos, { motivo: 'auth_required', tipo: 'auth_required' });
  assert.doesNotMatch(JSON.stringify(record), /secret-value|provider_internal/);
});

test('local storage adapter tolerates optional writes and confirms strict writes', () => {
  const previousWindow = globalThis.window;
  const values = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
  };

  try {
    const storage = createLocalStorageAdapter();
    storage.setItem('optional', 'ok');
    storage.setItemStrict('session', 'confirmed');
    assert.equal(storage.getItem('optional'), 'ok');
    assert.equal(storage.getItem('session'), 'confirmed');
    storage.removeItem('optional');
    assert.equal(storage.getItem('optional'), null);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }

  const unavailable = createLocalStorageAdapter();
  assert.doesNotThrow(() => unavailable.setItem('optional', 'ignored'));
  assert.throws(() => unavailable.setItemStrict('session', 'blocked'), /indisponivel/);
});

test('local auth stack binds session and refuses api-key browser bypass', async () => {
  const policy = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const client = await readFile(new URL('../src/api/base44Client.js', import.meta.url), 'utf8');
  const auth = await readFile(new URL('../src/lib/AuthContext.jsx', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const route = await readFile(new URL('../src/components/ProtectedRoute.jsx', import.meta.url), 'utf8');
  const sessoes = await readFile(new URL('../src/components/sistema/GerenciadorSessoes.jsx', import.meta.url), 'utf8');

  assert.match(policy, /ensureLocalActiveSession/);
  assert.match(policy, /markLocalLoggedOut/);
  assert.match(policy, /evaluateLocalUserSession\(user, session, Date\.now\(\), accessVersion, sessionTimeout\)/);
  assert.match(policy, /max_absolute_ms: sessionTimeout\.maxAbsoluteMs/);
  assert.match(policy, /access_version: accessVersion/);
  assert.match(policy, /revokeLocalSessionRecord\(db, session, 'Alteracao de acesso'\)/);
  assert.match(policy, /enforceLocalSingleSession/);
  assert.match(policy, /regra: 'seg_sessao_unica'/);
  assert.match(policy, /!user\.perfil_acesso_id && isMasterLocalUser\(user\)/);
  assert.match(policy, /async logout\(\)/);
  assert.match(client, /assertInteractiveAuthAllowed/);
  assert.doesNotMatch(client, /isAuthenticated = async \(\) => true/);
  assert.match(auth, /authChecked/);
  assert.match(auth, /checkUserAuth/);
  assert.match(auth, /api_key_not_interactive|API key nao autentica/);
  assert.match(route, /authChecked/);
  assert.match(app, /if \(!isAuthenticated\)/);
  assert.match(app, /account_inactive/);
  assert.doesNotMatch(sessoes, /localStorage\.getItem\('group_atual_id'\)/);
  assert.match(sessoes, /filterInContext/);
});

test('autoedição local aceita preferências e seleção de contexto e preserva atributos de autorização', async () => {
  const { selectLocalSelfUpdateFields } = await import('../src/api/localAuthSessionPolicy.js');
  const allowed = {
    preferencias_notificacoes: { som_notificacao: false }, configuracoes_sistema: { tema: 'Escuro' },
    contexto_atual: 'empresa', grupo_atual_id: 'g1', empresa_atual_id: 'e1', ultima_empresa_id: 'e1',
  };
  assert.deepEqual(selectLocalSelfUpdateFields({
    ...allowed, id: 'outro', role: 'admin', mestre_local: true,
    perfil_acesso_id: 'privilegiado', empresas_vinculadas: ['e2'],
  }), allowed);
  assert.deepEqual(selectLocalSelfUpdateFields(null), {});
});

test('seleção de contexto local exige vínculos registrados para grupo e empresa', async () => {
  const { assertLocalSelfUpdateContext } = await import('../src/api/localAuthSessionPolicy.js');
  const user = {
    grupo_atual_id: 'g1', contexto_atual: 'empresa', empresa_atual_id: 'e1',
    empresas_vinculadas: [{ empresa_id: 'e2', ativo: false }, 'e3'],
  };
  const companies = [
    { id: 'e1', group_id: 'g1' }, { id: 'e2', group_id: 'g1' }, { id: 'e3', group_id: 'g1' },
    { id: 'e4', group_id: 'g2' },
  ];
  assert.throws(() => assertLocalSelfUpdateContext({ contexto_atual: 'grupo', grupo_atual_id: 'g2' }, user, companies), /não autorizado/);
  assert.throws(() => assertLocalSelfUpdateContext({ empresa_atual_id: 'e2' }, user, companies), /não autorizada/);
  assert.throws(() => assertLocalSelfUpdateContext({ empresa_atual_id: 'e4' }, user, companies), /não autorizada/);
  assert.doesNotThrow(() => assertLocalSelfUpdateContext({ contexto_atual: 'empresa', empresa_atual_id: 'e3' }, user, companies));
  assert.doesNotThrow(() => assertLocalSelfUpdateContext({ configuracoes_sistema: {} }, user, companies));
  const restricted = { ...user, contexto_atual: 'grupo', pode_operar_em_grupo: false };
  assert.throws(() => assertLocalSelfUpdateContext({ grupo_atual_id: 'g1' }, restricted, companies), /não autorizado/);
  assert.doesNotThrow(() => assertLocalSelfUpdateContext({ contexto_atual: 'empresa', empresa_atual_id: 'e3' }, restricted, companies));
});

test('contexto local de grupo ignora a empresa anterior e seu valor padrão', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const getCurrentEmpresaId =');
  const end = source.indexOf('const getCurrentContext', start);
  assert.ok(start >= 0 && end > start);
  const storage = new Map([['contexto_atual', 'grupo'], ['empresa_atual_id', 'anterior']]);
  const getCompany = new Function('safeStorage', 'readUser', source.slice(start, end) + '\nreturn getCurrentEmpresaId;')(
    { getItem: key => storage.get(key) },
    () => ({ empresa_atual_id: 'anterior', empresa_padrao_id: 'padrao' }),
  );
  assert.equal(getCompany(), null);
  storage.set('contexto_atual', 'empresa');
  assert.equal(getCompany(), 'anterior');
  assert.match(source, /patch.contexto_atual === 'grupo'\) safeStorage.removeItem\('empresa_atual_id'\)/);
});

test('normalização da conta comum preserva vínculos inativos sem herdar defaults administrativos', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeLocalUser =');
  const end = source.indexOf('const ensureLocalTopology', start);
  assert.ok(start >= 0 && end > start);
  const normalize = new Function('isMasterLocalUser', 'localApiUser', 'uniqueByString',
    source.slice(start, end) + '\nreturn normalizeLocalUser;')(
    user => user.id === 'master', { id: 'master', _app_role: 'admin' },
    values => Array.from(new Set(values.filter(Boolean))),
  );
  const result = normalize({
    id: 'fixture', group_id: 'g', empresa_id: 'e',
    empresas_vinculadas: [{ id: 'e2', ativo: false }],
    grupos_vinculados: [{ id: 'g2', ativo: false }],
  });
  assert.equal(result._app_role, undefined);
  assert.equal(result.pode_ver_todas_empresas, false);
  assert.equal(result.pode_operar_em_grupo, false);
  assert.equal(result.grupo_atual_id, 'g');
  assert.deepEqual(result.empresas_vinculadas.map(({ empresa_id, ativo }) => [empresa_id, ativo]), [['e2', false]]);
  assert.deepEqual(result.grupos_vinculados.map(({ grupo_id, ativo }) => [grupo_id, ativo]), [['g2', false]]);
  assert.equal(normalize({ id: 'master' }).pode_ver_todas_empresas, true);
});

test('carga local preserva o escopo explícito e os vínculos inativos de usuários importados', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeSnapshotRecord =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  assert.ok(start >= 0 && end > start);
  const normalize = new Function('stripSegredosMigracao', source.slice(start, end) + '\nreturn normalizeSnapshotRecord;')(
    ({ senha_hash: _secret, ...record }) => record,
  );
  const user = { id: 'fixture', group_id: 'g2', empresas_vinculadas: [{ empresa_id: 'e2', ativo: false }] };
  const topology = { groupId: 'g1', groupIds: ['g1', 'g2'], empresaIds: ['e1', 'e2'] };
  assert.deepEqual(normalize('User', { ...user, senha_hash: 'omitido' }, topology), user);
  assert.deepEqual(normalize('User', { id: 'sem-escopo' }, topology), { id: 'sem-escopo' });
  assert.match(source, /normalizeLocalUser\(isMasterLocalUser\(currentStoredUser\) \? /);
});

test('normalização da carga mantém cada perfil no grupo declarado na origem', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeSnapshotRecord =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  const normalize = new Function(source.slice(start, end) + '\nreturn normalizeSnapshotRecord;')();
  const topology = { groupId: 'g1', groupIds: ['g1', 'g2'] };
  const profile = { id: 'fixture', nome_perfil: 'Comercial', grupo_id: 'g2', ativo: false };
  assert.deepEqual(normalize('PerfilAcesso', profile, topology), { ...profile, nome: 'Comercial' });
  const legacy = { id: 'legado', nome: 'Legado', group_id: 'grupo_001' };
  assert.deepEqual(normalize('PerfilAcesso', legacy, topology), legacy);
  assert.deepEqual(normalize('PerfilAcesso', { id: 'sem-grupo' }, topology), { id: 'sem-grupo', nome: undefined });
});

test('empresas importadas mantêm o grupo informado sem herdar o grupo principal', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeSnapshotRecord =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  const normalize = new Function(source.slice(start, end) + '\nreturn normalizeSnapshotRecord;')();
  const topology = { groupId: 'g1', groupIds: ['g1', 'g2'] };
  const company = { id: 'e2', group_id: 'g2', grupo_id: 'g2' };
  assert.deepEqual(normalize('Empresa', company, topology), company);
  assert.deepEqual(normalize('Empresa', { id: 'sem-grupo' }, topology), { id: 'sem-grupo' });
});

test('topologia importada escolhe empresas somente no grupo selecionado', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const selectImportedTopology =');
  const end = source.indexOf('const normalizeSnapshotRecord', start);
  const select = new Function('getEntityStore', 'empresaPertenceAoGrupo',
    source.slice(start, end) + '\nreturn selectImportedTopology;')(
    (db, key) => db[key],
    (company, groupId) => company.group_id === groupId,
  );
  const groups = [{ id: 'g1', imported_from_base44: true }, { id: 'g2', imported_from_base44: true }];
  const otherCompany = { id: 'e2', group_id: 'g2', imported_from_base44: true };
  const ownCompany = { id: 'e1', group_id: 'g1', imported_from_base44: true };
  const topology = select({ GrupoEmpresarial: groups, Empresa: [otherCompany, ownCompany] });
  assert.equal(topology.empresaId, 'e1');
  assert.deepEqual(topology.empresaIds, ['e1']);
  assert.equal(select({ GrupoEmpresarial: groups, Empresa: [otherCompany] }).empresaId, null);
});

test('carga local deriva grupo apenas da empresa identificada e preserva escopos declarados', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeSnapshotRecord =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  const normalize = new Function(source.slice(start, end) + '\nreturn normalizeSnapshotRecord;')();
  const topology = { groupId: 'g1', companiesById: new Map([['e2', { grupo_id: 'g2' }]]) };
  assert.deepEqual(normalize('Produto', { id: 'p', empresa_id: 'e2' }, topology),
    { id: 'p', empresa_id: 'e2', group_id: 'g2' });
  assert.deepEqual(normalize('Produto', { id: 'p', empresa_id: 'desconhecida' }, topology),
    { id: 'p', empresa_id: 'desconhecida' });
  assert.deepEqual(normalize('Produto', { id: 'p', grupo_id: 'grupo_legado' }, topology),
    { id: 'p', grupo_id: 'grupo_legado' });
});

test('índice da carga usa somente empresas incluídas e mantém os campos existentes em atualizações parciais', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const buildSnapshotCompanyIndex =');
  const end = source.indexOf('const normalizeSnapshotRecord', start);
  const build = new Function('isRecordDeletedLocally', source.slice(start, end) + '\nreturn buildSnapshotCompanyIndex;')(
    (_entity, id) => id === 'removida',
  );
  const stored = [{ id: 'e1', group_id: 'g1' }, { id: 'removida', group_id: 'g1' }];
  const incoming = [{ id: 'e1', nome: 'Atualizada' }, { id: 'removida', group_id: 'g2' }];
  assert.deepEqual(build(stored, incoming).get('e1'), { id: 'e1', group_id: 'g1', nome: 'Atualizada' });
  assert.equal(build(stored, incoming).has('removida'), false);
  assert.equal(build(stored, []).get('e1').nome, undefined);
  assert.match(source, /buildSnapshotCompanyIndex\(getEntityStore\(db, 'Empresa'\), rowsForImport\('Empresa'\)\)/);
});

test('carga local descarta cadastros com grupo conflitante sem reatribuir o registro', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeSnapshotRecord =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  const normalize = new Function(source.slice(start, end) + '\nreturn normalizeSnapshotRecord;')();
  const topology = { companiesById: new Map([['e2', { group_id: 'g2' }]]) };
  assert.equal(normalize('Produto', { id: 'p', empresa_id: 'e2', group_id: 'g1' }, topology), null);
  assert.equal(normalize('Produto', { id: 'p', grupo_id: 'g2', group_id: 'g1' }, topology), null);
  assert.deepEqual(normalize('Produto', { id: 'p', empresa_id: 'e2', grupo_id: 'g2' }, topology),
    { id: 'p', empresa_id: 'e2', grupo_id: 'g2' });
});

test('carga parcial valida o registro final antes de substituir o cadastro salvo', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const merge = source.slice(source.indexOf('const mergeSnapshotRecords ='), source.indexOf('const selectImportedTopology ='));
  const normalize = source.slice(source.indexOf('const normalizeSnapshotRecord ='), source.indexOf('export const hydrateLocalBase44FromSnapshot'));
  const run = new Function('getEntityStore', 'isRecordDeletedLocally', 'now',
    merge + normalize + '\nreturn { mergeSnapshotRecords, normalizeSnapshotRecord };')(
    (db, name) => db[name], () => false, () => '2026-01-01',
  );
  const before = { id: 'p', empresa_id: 'e2', group_id: 'g2', nome: 'Original' };
  const db = { Produto: [before] };
  const topology = { companiesById: new Map([['e2', { group_id: 'g2' }]]) };
  const prepare = (row, stored) => run.normalizeSnapshotRecord('Produto', row, topology, stored);
  assert.deepEqual(run.mergeSnapshotRecords(db, 'Produto', [{ id: 'p', group_id: 'g1' }], prepare),
    { created: 0, updated: 0, scopeConflicts: 1 });
  assert.deepEqual(db.Produto[0], before);
  assert.deepEqual(run.mergeSnapshotRecords(db, 'Produto', [
    { id: 'p', empresa_id: 'e1', group_id: 'g1', nome: 'Outro grupo' },
  ], prepare), { created: 0, updated: 0, scopeConflicts: 1 });
  assert.deepEqual(db.Produto[0], before);
  assert.deepEqual(run.mergeSnapshotRecords(db, 'Produto', [{ id: 'p', nome: 'Atualizado' }], prepare),
    { created: 0, updated: 1 });
  assert.equal(db.Produto[0].group_id, 'g2');
  assert.equal(db.Produto[0].nome, 'Atualizado');
});

test('carga local valida o campo de empresa específico do cadastro', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const normalizeSnapshotRecord =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  const normalize = new Function(source.slice(start, end) + '\nreturn normalizeSnapshotRecord;')();
  const topology = { companiesById: new Map([['e1', { group_id: 'g1' }], ['e2', { group_id: 'g2' }]]) };
  const supplier = { id: 'f', empresa_dona_id: 'e2' };
  assert.deepEqual(normalize('Fornecedor', supplier, topology, {}, 'empresa_dona_id'),
    { ...supplier, group_id: 'g2' });
  assert.equal(normalize('Fornecedor', { ...supplier, empresa_id: 'e1' }, topology, {}, 'empresa_dona_id'), null);
  assert.equal(normalize('Fornecedor', { ...supplier, group_id: 'g1' }, topology, {}, 'empresa_dona_id'), null);
});

test('importação com conflitos continua disponível para reprocessamento', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('const recordSnapshotCompletion =');
  const end = source.indexOf('export const hydrateLocalBase44FromSnapshot', start);
  assert.ok(start >= 0 && end > start);
  const record = new Function(source.slice(start, end) + '\nreturn recordSnapshotCompletion;')();
  const values = new Map();
  const storage = {
    setItem: (key, value) => values.set(key, value),
    getItem: key => values.get(key),
    removeItem: key => values.delete(key),
  };
  record(storage, 'import-key', 'snapshot', 0);
  assert.equal(values.get('import-key'), 'snapshot');
  record(storage, 'import-key', 'outro-snapshot', 1);
  assert.equal(values.get('import-key'), 'snapshot');
  record(storage, 'import-key', 'snapshot', 1);
  assert.equal(values.has('import-key'), false);
});

test('download do snapshot mantém o timeout durante a leitura do corpo e libera o timer', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('export const hydrateLocalBase44FromSnapshot');
  const end = source.indexOf('  const snapshotId', start);
  assert.ok(start >= 0 && end > start);
  const download = source.slice(start, end).replace('export const', 'const');
  let expire;
  let cleared = false;
  const window = {
    setTimeout: callback => { expire = callback; return 1; },
    clearTimeout: handle => { assert.equal(handle, 1); cleared = true; },
  };
  const fetch = async (_, { signal }) => ({
    ok: true,
    json: async () => {
      assert.equal(cleared, false);
      expire();
      signal.throwIfAborted();
    },
  });
  const hydrate = new Function('window', 'fetch', 'console',
    download + 'return { imported: true }; }; return hydrateLocalBase44FromSnapshot;'
  )(window, fetch, { warn() {} });
  assert.deepEqual(await hydrate({ sourceUrl: '/backup.json' }), {
    imported: false, reason: 'snapshot-error',
  });
  assert.equal(cleared, true);
});

test('snapshot malformado é recusado antes de carregar o banco local', async () => {
  const source = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const start = source.indexOf('export const hydrateLocalBase44FromSnapshot');
  const end = source.indexOf('  const db = loadDb();', start);
  assert.ok(start >= 0 && end > start);
  const hydrate = new Function('window', 'fetch',
    source.slice(start, end).replace('export const', 'const')
      + 'return { imported: true }; }; return hydrateLocalBase44FromSnapshot;'
  )({ setTimeout, clearTimeout }, async (snapshot) => ({ ok: true, json: async () => snapshot }));
  for (const snapshot of [
    { error: 'backup indisponível' },
    { entities: [] },
    { entities: { Cliente: {} } },
    { entities: { Cliente: [null] } },
    { entities: { Cliente: ['cliente'] } },
    { entities: { Cliente: [[]] } },
  ]) {
    assert.deepEqual(await hydrate({ sourceUrl: snapshot }), { imported: false, reason: 'invalid-snapshot' });
  }
  assert.deepEqual(await hydrate({ sourceUrl: { entities: { Cliente: [], Produto: [{ id: 'p1' }] } } }), { imported: true });
});
