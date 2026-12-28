import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import * as contextoPolicy from '../src/components/lib/contextoMultiempresaPolicy.js';
import * as realErpHttpSession from '../src/api/erpHttpSession.js';
import { createHttpApiClient } from '../src/api/httpApiClient.js';
import {
  buildHttpDevAdminUser,
  buildHttpSessionUser,
  clearErpHttpSession,
  isHttpMirrorContextCurrent,
  loginErpHttpSession,
  persistErpHttpSession,
  readErpHttpSession,
  refreshErpHttpSessionFromServer,
  resolveRefreshEmpresaId,
  switchErpHttpSessionEmpresa,
} from '../src/api/erpHttpSession.js';

function memoryStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

const GROUP = '33333333-3333-4333-8333-333333333333';
const EMPRESA_A = '44444444-4444-4444-8444-444444444444';
const EMPRESA_B = '55555555-5555-4555-8555-555555555555';
const ACTOR = '22222222-2222-4222-8222-222222222222';

test('troca de empresa com cota cheia reusa o token e envia o novo contexto HTTP', async () => {
  const storage = memoryStorage({ unrelated: 'keep' });
  const token = 'synthetic-token';
  persistErpHttpSession({ accessToken: token, groupId: GROUP, actorId: ACTOR, empresas: [{ id: EMPRESA_A }], storage });
  const setItem = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === 'erp_runtime_scope' && 'token' in JSON.parse(value)) {
      throw new DOMException('quota', 'QuotaExceededError');
    }
    setItem(key, value);
  };
  switchErpHttpSessionEmpresa({ empresaId: EMPRESA_A, storage });
  assert.equal(readErpHttpSession(storage).empresaId, EMPRESA_A);
  assert.equal(readErpHttpSession(storage).token, token);
  assert.equal(storage.getItem('unrelated'), 'keep');
  assert.throws(() => switchErpHttpSessionEmpresa({ empresaId: EMPRESA_B, storage }), /autorizada/);
  const requests = [];
  const client = createHttpApiClient({ baseUrl: '', getScope: () => readErpHttpSession(storage) || {},
    fetchImpl: async (_, init) => {
      requests.push(init.headers);
      return new Response(JSON.stringify({ data: [] }), { headers: { 'Content-Type': 'application/json' } });
    } });
  await client.entities.Cliente.list('-created_date', 20);
  assert.equal(requests.length, 1);
  assert.equal(requests[0]['X-Group-Id'], GROUP);
  assert.equal(requests[0]['X-Empresa-Id'], EMPRESA_A);
  assert.equal(requests[0].Authorization, `Bearer ${token}`);
});

async function loadRealHook(file, dependencies, globals = {}) {
  const source = (await readFile(new URL(file, import.meta.url), 'utf8')).replaceAll('import.meta.env', '({ VITE_ERP_BACKEND: "http" })');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(compiled, { exports, require: id => {
    const canonical = id === '../../../base44/functions/_lib/security/entityGuardPolicy/entry'
      ? `${id}.ts` : id;
    if (canonical === './erpHttpSession.js') return realErpHttpSession;
    assert.ok(canonical in dependencies, `Unmocked dependency ${id}`);
    return dependencies[canonical];
  }, console, localStorage: memoryStorage(), window: { addEventListener() {}, removeEventListener() {} }, ...globals });
  return exports;
}

test('fachada Base44 real em HTTP encaminha entityGuard somente ao BFF, sem fallback em falha', async () => {
  let localCalls = 0; let backendCalls = 0;
  const facade = await loadRealHook('../src/api/base44Client.js', {
    '@base44/sdk': {}, '@/lib/app-params': { appParams: {} },
    './localBase44Client.js': { localApiUser: {}, localBase44: { entities: {}, auth: {}, functions: { invoke: async () => { localCalls++; return 'legacy'; } } } },
    './localAuthSessionPolicy.js': { assertInteractiveAuthAllowed: () => ({ allowed: true }) },
    './localEntityReadApi.js': { runLocalEntityReadFunction: async () => ({ data: [] }) },
    './httpPilotCountBridge.js': {
      countEntitiesTouchesHttpPilot: () => false,
      runHttpPilotAwareCountEntities: async () => ({ data: { counts: {} } }),
    },
    './httpApiClient.js': { createHttpApiClient: () => ({ entities: {}, entityGuard: async payload => { backendCalls++; assert.equal(payload.module, 'Comercial'); throw new Error('Bearer rejected'); } }) },
    './runtimeBackend.js': {
      HTTP_PILOT_ENTITIES: [],
      isHttpExpedicaoEnabled: () => false,
      isHttpClienteListEnabled: () => false,
      resolveErpApiBaseUrl: () => '',
      resolveErpBackendMode: () => 'http',
      resolveHttpPilotEntities: () => [],
    },
  });
  await assert.rejects(facade.base44.functions.invoke('entityGuard', { module: 'Comercial' }), /Bearer rejected/);
  assert.equal(backendCalls, 1); assert.equal(localCalls, 0);
  assert.equal(await facade.base44.functions.invoke('legacyFlow', {}), 'legacy');
  assert.equal(localCalls, 1);
});

test('ProtectedSection real revalida HTTP e não reaproveita aprovação entre perfis/empresas', async () => {
  let user = { id: ACTOR, permissoes: { Comercial: { pedido: ['visualizar'] } } };
  let company = EMPRESA_A;
  const states = []; let cursor = 0; const effects = [];
  const pending = []; const calls = []; const cache = new Map(); const inflight = new Map();
  const react = { createElement: (type, props, ...children) => ({ type, props, children }),
    useRef: () => ({ current: false }),
    useState: initial => { const i = cursor++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = value; }]; },
    useEffect: fn => effects.push(fn),
  };
  const hook = await loadRealHook('../src/components/security/ProtectedSection.jsx', {
    react: { ...react, default: react },
    '@/components/lib/usePermissions': { default: () => ({ isLoading: false, hasPermission: () => true }) },
    '@/api/base44Client': { isHttpBackendMode: true, base44: { functions: { invoke: (name, body) => { assert.equal(name, 'entityGuard'); calls.push(body); return new Promise(resolve => pending.push(resolve)); } }, entities: { AuditLog: { create() {} } } } },
    '@/components/lib/useContextoVisual': { useContextoVisual: () => ({ empresaAtual: { id: company }, grupoAtual: { id: GROUP } }) },
    '@/components/lib/UserContext': { useUser: () => ({ user }) },
    '@/components/ui/dialog': {}, '@/components/ui/button': {},
    '@/components/lib/sensitiveActionGuardPolicy': { getSensitiveGuardState: () => ({ cache, inflight }), isSensitiveGuardAllowed: value => value.data.allowed === true },
  });
  const render = () => { cursor = 0; effects.length = 0; return hook.default({ module: 'Comercial', children: 'PRIVATE' }); };
  const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
  assert.ok(render().props['data-ps-loading'] === true);
  const cleanup = effects[0]();
  pending.shift()({ data: { allowed: true } }); await flush();
  assert.equal(render().children[0], 'PRIVATE');
  const secondCleanup = effects[0](); assert.equal(calls.length, 2); // HTTP never consumes completed TTL approval.
  company = EMPRESA_B; user = { ...user, id: 'another-profile' };
  assert.ok(render().props['data-ps-loading'] === true);
  cleanup(); secondCleanup();
  const oldCleanup = effects[0]();
  // Stop this request before its late ACK; current context must remain unapproved.
  oldCleanup(); company = EMPRESA_A; user = { ...user, id: ACTOR };
  render();
  pending.splice(0).forEach(resolve => resolve({ data: { allowed: true } })); await flush();
  assert.ok(render().props['data-ps-loading'] === true);
});

test('hook real troca Grupo/A/B usando empresas revalidadas sem filtro do cadastro local', async () => {
  const mutations = [];
  const empresas = [EMPRESA_A, EMPRESA_B].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  const session = { token: 'synthetic', groupId: GROUP, actorId: ACTOR, role: 'user', empresas };
  const selected = [];
  const localEntity = new Proxy({}, { get() { throw new Error('Local mirror must not authorize context'); } });
  const hooks = await loadRealHook('../src/components/lib/useContextoGrupoEmpresa.jsx', {
    react: { useState: value => [typeof value === 'function' ? value() : value, () => {}], useEffect() {}, useRef: value => ({ current: value }) },
    '@/api/base44Client': { isHttpBackendMode: true, base44: { entities: localEntity } },
    '@tanstack/react-query': { useQuery: () => ({}), useQueryClient: () => ({ invalidateQueries() {} }),
      useMutation: options => { mutations.push(options); return options; } },
    './contextoMultiempresaPolicy': contextoPolicy,
    './UserContext': { useUser: () => ({ user: null, isLoading: true }) },
    '@/api/erpHttpSession': { HTTP_CONTEXT_CHANGED: 'test',
      readErpHttpSession: () => session,
      refreshErpHttpSessionFromServer: async () => session,
      buildHttpSessionUser: () => ({ pode_operar_em_grupo: true }),
      switchErpHttpSessionEmpresa: ({empresaId}) => selected.push(empresaId),
    },
  });
  hooks.useContextoGrupoEmpresa();
  assert.equal((await mutations[0].mutationFn(GROUP)).id, GROUP);
  for (const id of [EMPRESA_A, EMPRESA_B]) assert.equal((await mutations[1].mutationFn(id)).id, id);
  await assert.rejects(mutations[1].mutationFn(ACTOR), /nao consta nas autorizacoes/);
  await assert.rejects(mutations[0].mutationFn(ACTOR), /não autorizado/);
  assert.deepEqual(selected, [null, EMPRESA_A, EMPRESA_B]);
});

test('troca real distingue falha de sessao e descarta contexto antigo, inclusive A-B-A', async () => {
  const initial = { token: 'synthetic', actorId: ACTOR, groupId: GROUP, empresaId: null, scopeType: 'grupo',
    role: 'user', empresas: [{ id: EMPRESA_A, group_id: GROUP, status: 'Ativa' }] };
  let active = initial; let result = initial; let release; let deferred = false;
  const selected = []; const mutations = []; const listeners = new Set();
  const hooks = await loadRealHook('../src/components/lib/useContextoGrupoEmpresa.jsx', {
    react: { useState: value => [typeof value === 'function' ? value() : value, () => {}], useEffect() {}, useRef: value => ({ current: value }) },
    '@/api/base44Client': { isHttpBackendMode: true, base44: { entities: {} } },
    '@tanstack/react-query': { useQuery: () => ({}), useQueryClient: () => ({ invalidateQueries() {} }),
      useMutation: options => { mutations.push(options); return options; } },
    './contextoMultiempresaPolicy': contextoPolicy,
    './UserContext': { useUser: () => ({ user: null, isLoading: true }) },
    '@/api/erpHttpSession': { HTTP_CONTEXT_CHANGED: 'test', readErpHttpSession: () => active,
      refreshErpHttpSessionFromServer: () => deferred ? new Promise(resolve => { release = resolve; }) : Promise.resolve(result),
      buildHttpSessionUser: () => ({ pode_operar_em_grupo: true }),
      switchErpHttpSessionEmpresa: ({ empresaId }) => selected.push(empresaId) },
  }, { window: { addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn) } });
  hooks.useContextoGrupoEmpresa();
  for (const [mutation, target] of [[mutations[0], GROUP], [mutations[1], EMPRESA_A]]) {
    deferred = false;
    result = null;
    await assert.rejects(mutation.mutationFn(target), /revalidar a sessao/);
    assert.equal(listeners.size, 0);
    for (const change of ['actorId', 'groupId', 'token', 'empresaId', 'roundtrip']) {
      active = initial; result = initial; deferred = true;
      const pending = mutation.mutationFn(target);
      if (change === 'roundtrip') { listeners.forEach(fn => fn()); active = { ...initial }; }
      else active = { ...initial, [change]: 'changed' };
      release(initial);
      await assert.rejects(pending, /Contexto alterado/);
      assert.equal(listeners.size, 0);
    }
  }
  const mutation = mutations[1];
  deferred = false; active = initial;
  result = { ...initial, empresas: [] };
  await assert.rejects(mutation.mutationFn(EMPRESA_A), /nao consta/);
  result = { ...initial, empresas: [{ ...initial.empresas[0], group_id: ACTOR }] };
  await assert.rejects(mutation.mutationFn(EMPRESA_A), /fora do Grupo/);
  result = { ...initial, empresas: [{ ...initial.empresas[0], status: 'Inativa' }] };
  await assert.rejects(mutation.mutationFn(EMPRESA_A), /indisponivel/);
  assert.deepEqual(selected, []);
  result = initial;
  assert.equal((await mutation.mutationFn(EMPRESA_A)).id, EMPRESA_A);
  assert.deepEqual(selected, [EMPRESA_A]);
});

test('consumidores de Cadastros seguem o mesmo perfil revalidado, sem GET de sessão próprio', async () => {
  const groupSession = { token: 'synthetic', groupId: GROUP, empresaId: null, scopeType: 'grupo', actorId: ACTOR,
    empresas: [{ id: EMPRESA_A, group_id: GROUP, status: 'Ativa' }] };
  const companySession = { ...groupSession, empresaId: EMPRESA_A, scopeType: 'empresa' };
  let activeSession = groupSession;
  let verifiedUser = buildHttpSessionUser(groupSession);
  let isLoading = false;
  const effects = [];
  let refreshes = 0;
  const hooks = await loadRealHook('../src/components/lib/useContextoGrupoEmpresa.jsx', {
    react: { useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
      useRef: value => ({current: value}), useEffect: effect => effects.push(effect) },
    './UserContext': { useUser: () => ({user: verifiedUser, isLoading}) },
    './contextoMultiempresaPolicy': contextoPolicy,
    '@/api/base44Client': { isHttpBackendMode: true },
    '@tanstack/react-query': { useQuery: () => ({}), useQueryClient: () => ({}), useMutation: options => options },
    '@/api/erpHttpSession': { readErpHttpSession: () => activeSession, refreshErpHttpSessionFromServer: async () => {
      refreshes++;
      return null;
    } },
  });
  function render() {
    const context = hooks.useContextoGrupoEmpresa();
    effects.splice(0).forEach(effect => effect());
    return context;
  }
  assert.equal(render().grupoAtual?.id, GROUP);
  activeSession = companySession;
  assert.equal(render().grupoAtual, null, 'perfil anterior não pode liberar o contexto novo');
  verifiedUser = buildHttpSessionUser(companySession);
  isLoading = true;
  assert.equal(render().empresaAtual, null);
  isLoading = false;
  assert.equal(render().empresaAtual?.id, EMPRESA_A);
  assert.equal(render().empresaAtual?.id, EMPRESA_A);
  for (const company of [
    {id: EMPRESA_A, group_id: 'outro-grupo', status: 'Ativa'},
    {id: EMPRESA_A, group_id: GROUP, status: 'Inativa'},
  ]) {
    activeSession = {...companySession, empresas: [company]};
    assert.equal(render().empresaAtual, null);
  }
  activeSession = { ...companySession, empresas: [] };
  assert.equal(render().empresaAtual, null);
  activeSession = null;
  assert.equal(render().grupoAtual, null);
  assert.equal(refreshes, 0);
});

test('UserContext real ignora falha antiga após carregar usuário da Empresa nova', async () => {
  const state = [];
  const effects = [];
  let slot = 0;
  let onContextChange;
  const pending = [];
  const react = {
    createContext: () => ({ Provider: 'provider' }),
    createElement: () => null,
    useState: initial => {
      const index = slot++;
      state[index] = initial;
      return [state[index], value => { state[index] = value; }];
    },
    useRef: initial => ({ current: initial }),
    useEffect: effect => effects.push(effect),
    useContext: () => null,
  };
  const hook = await loadRealHook('../src/components/lib/UserContext.jsx', {
    react: { ...react, default: react },
    '@/api/base44Client': { isHttpBackendMode: true, isApiKeyMode: true,
      isLocalOnlyMode: false, base44: {}, localApiUser: {} },
    '@/api/erpHttpSession': { HTTP_CONTEXT_CHANGED: 'erp-http-context-changed',
      refreshErpHttpSessionFromServer: () => new Promise(resolve => pending.push(resolve)),
      ensureHttpTenantLocalMirror: async () => {},
      buildHttpSessionUser: session => ({ id: session.actorId, empresa_atual_id: session.empresaId }) },
  }, { window: { addEventListener: (_, handler) => { onContextChange = handler; }, removeEventListener() {} } });
  hook.UserProvider({ children: null });
  effects[0]();
  await new Promise(resolve => setImmediate(resolve));
  onContextChange();
  await new Promise(resolve => setImmediate(resolve));
  pending[1]({ token: 'synthetic', actorId: ACTOR, groupId: GROUP, empresaId: EMPRESA_A });
  await new Promise(resolve => setImmediate(resolve));
  pending[0](null);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state[0]?.empresa_atual_id, EMPRESA_A);
  assert.equal(state[1], false);
  assert.equal(state[2], null);
});

async function loadHttpAuthProvider(sessionApi, window) {
  const state = [];
  const effects = [];
  let slot = 0;
  const react = {
    createContext: () => ({ Provider: 'provider' }),
    createElement: (_type, props) => props.value,
    useState: (initial) => {
      const index = slot++;
      state[index] = initial;
      return [state[index], (value) => { state[index] = value; }];
    },
    useRef: (initial) => ({ current: initial }),
    useCallback: (fn) => fn,
    useEffect: (effect) => effects.push(effect),
    useContext: () => null,
  };
  const auth = await loadRealHook('../src/lib/AuthContext.jsx', {
    react: { ...react, default: react },
    '@/api/base44Client': {
      isHttpBackendMode: true,
      isApiKeyMode: true,
      isLocalOnlyMode: false,
      base44: {},
    },
    '@/lib/app-params': { appParams: {} },
    '@base44/sdk/dist/utils/axios-client': { createAxiosClient: () => ({}) },
    '@/api/localAuthSessionPolicy': { assertInteractiveAuthAllowed: () => ({ allowed: true }) },
    '@/api/erpHttpSession': sessionApi,
  }, { window });
  const provider = auth.AuthProvider({ children: null });
  return { provider, state, effects };
}

test('AuthContext real revalida 401 em segundo plano sem spinner global e bloqueia shell', async () => {
  let onContextChange;
  const session = {
    token: 'synthetic',
    groupId: GROUP,
    actorId: ACTOR,
    empresaId: EMPRESA_A,
    empresas: [{ id: EMPRESA_A }],
    permissoes: {},
  };
  let active = session;
  let revoked = false;
  const { provider, state, effects } = await loadHttpAuthProvider({
    loginErpHttpSession: async () => { throw new Error('login nao usado neste teste'); },
    readErpHttpSession: () => active,
    clearErpHttpSession: () => { active = null; },
    refreshErpHttpSessionFromServer: async () => {
      if (revoked) {
        active = null;
        return null;
      }
      return session;
    },
    ensureHttpTenantLocalMirror: async () => {},
    buildHttpSessionUser: () => ({ id: ACTOR }),
  }, {
    addEventListener: (_event, handler) => { onContextChange = handler; },
    removeEventListener() {},
  });
  assert.equal(await provider.checkUserAuth(), true);
  assert.equal(state[1], true);
  assert.equal(state[2], false);
  effects[1]();
  revoked = true;
  onContextChange();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(state[1], false);
  assert.equal(state[2], false);
});

async function authAfterEmpresaSwitch(t) {
  const window = Object.assign(new EventTarget(), { localStorage: memoryStorage() });
  const api = await loadRealHook('../src/api/erpHttpSession.js', {
    './runtimeBackend.js': {},
  }, { window, localStorage: window.localStorage, Event, setTimeout });
  const expiresAt = Date.now() + 3600_000;
  const session = {
    accessToken: 'synthetic', groupId: GROUP, actorId: ACTOR, role: 'user', expiresAt,
    empresaId: EMPRESA_A, empresas: [{ id: EMPRESA_A, razao_social: 'CPA' }, { id: EMPRESA_B, razao_social: '3Z' }],
  };
  api.persistErpHttpSession(session);
  const { provider, state, effects } = await loadHttpAuthProvider({
    ...api,
    refreshErpHttpSessionFromServer: async () => api.readErpHttpSession(),
    ensureHttpTenantLocalMirror: async () => {},
  }, window);
  await provider.checkAppState();
  assert.equal(state[2], false);
  assert.equal(state[3], false);
  assert.equal(state[0].empresa_atual_id, EMPRESA_A);
  const unsubscribe = effects[1]();
  t.after(unsubscribe);
  api.switchErpHttpSessionEmpresa({ empresaId: EMPRESA_B });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(state[0].empresa_atual_id, EMPRESA_B);
  assert.equal(state[1], true);
  const events = [];
  window.addEventListener(api.HTTP_CONTEXT_CHANGED, (event) => events.push(event.type));
  return { api, provider, state, events, session, storage: window.localStorage };
}

test('AuthContext após CPA → 3Z encerra sessão expirada sem recarregar e só após a leitura', async (t) => {
  const { api, state, events, session, storage } = await authAfterEmpresaSwitch(t);
  assert.equal(api.readErpHttpSession(null, { now: session.expiresAt }), null);
  assert.equal(storage.getItem('erp_runtime_scope'), null);
  assert.equal(storage.getItem('base44_access_token'), null);
  assert.equal(api.readErpHttpSession(), null);
  assert.deepEqual(events, []);
  assert.equal(state[1], true);
  await new Promise((resolve) => setTimeout(resolve, 0));
  const [user, isAuthenticated, isLoadingAuth, isLoadingPublicSettings, , authError] = state;
  assert.equal(isAuthenticated, false);
  assert.equal(user, null);
  assert.equal(isLoadingAuth, false);
  assert.equal(isLoadingPublicSettings, false);
  assert.equal(authError.type, 'auth_required');
  assert.deepEqual(events, [api.HTTP_CONTEXT_CHANGED]);

  const isolated = memoryStorage();
  api.persistErpHttpSession({ ...session, storage: isolated });
  assert.equal(api.readErpHttpSession(isolated, { now: session.expiresAt }), null);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(events.length, 1);
});

test('AuthContext após CPA → 3Z não recebe aviso de expiração antigo sobre uma nova sessão', async (t) => {
  const { api, provider, state, events, session } = await authAfterEmpresaSwitch(t);
  assert.equal(api.readErpHttpSession(null, { now: session.expiresAt }), null);
  api.persistErpHttpSession({ ...session, accessToken: 'synthetic-new', expiresAt: session.expiresAt + 3600_000 });
  assert.equal(await provider.checkUserAuth(), true);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(events, []);
  assert.equal(api.readErpHttpSession().token, 'synthetic-new');
  assert.equal(state[0].empresa_atual_id, EMPRESA_A);
  assert.equal(state[1], true);
});

test('expiração durante revalidação em primeiro plano libera o formulário de login', async (t) => {
  const { api, provider, state, session } = await authAfterEmpresaSwitch(t);
  api.persistErpHttpSession({ ...session, empresaId: EMPRESA_B, expiresAt: Date.now() - 1 });
  await provider.checkUserAuth();
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(state[1], false);
  assert.equal(state[2], false);
  assert.equal(state[3], false);
  assert.equal(state[5].type, 'auth_required');
});

test('falha de leitura do storage após expiração não mantém a interface autenticada', async (t) => {
  const { api, state, session, storage, events } = await authAfterEmpresaSwitch(t);
  assert.equal(api.readErpHttpSession(null, { now: session.expiresAt }), null);
  const getItem = storage.getItem;
  storage.getItem = () => {
    storage.getItem = getItem;
    throw new Error('storage indisponível');
  };
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(events, [api.HTTP_CONTEXT_CHANGED]);
  assert.equal(state[1], false);
  assert.equal(state[2], false);
});

test('permissões HTTP do hook real usam perfil servidor mesmo com espelho local vazio', async () => {
  const hook = await loadRealHook('../src/components/lib/usePermissions.jsx', {
    './UserContext': { useUser: () => ({ user: { id: ACTOR, permissoes: { Comercial: { pedido: ['visualizar'] } } } }) },
    '@tanstack/react-query': { useQuery: options => { assert.equal(options.enabled, false); return { data: { permissoes: {} } }; } },
    '@/api/base44Client': { isHttpBackendMode: true },
    '../../../base44/functions/_lib/security/entityGuardPolicy/entry.ts': { normalizeGuardAction: action => action === 'ver' ? 'visualizar' : action },
  });
  const permissions = hook.default();
  assert.equal(permissions.hasPermission('Comercial', null, 'ver'), true);
  assert.equal(permissions.hasPermission('Comercial', 'pedido', 'aprovar'), false);
  assert.equal(permissions.hasPermission('Fiscal', null, 'ver'), false);
});

test('owner canônico abre paths reais de Configurações/Segurança no hook frontend', async () => {
  const permissoes = JSON.parse(await readFile(new URL('../scripts/vps/owner-admin-permissoes.json', import.meta.url), 'utf8'));
  const hook = await loadRealHook('../src/components/lib/usePermissions.jsx', {
    './UserContext': { useUser: () => ({ user: { id: ACTOR, role: 'admin', permissoes } }) },
    '@tanstack/react-query': { useQuery: () => ({ data: { permissoes: {} } }) },
    '@/api/base44Client': { isHttpBackendMode: true },
    '../../../base44/functions/_lib/security/entityGuardPolicy/entry.ts': { normalizeGuardAction: action => action === 'ver' ? 'visualizar' : action },
  });
  const permissions = hook.default();
  for (const section of [['Configurações', 'Gerais'], ['Configurações', 'Fiscal'], ['Configurações', 'Integrações'], ['Configurações', 'IA'], ['Configurações', 'ConflictPolicy'], ['Configurações', 'Notificações'], ['Segurança'], ['Segurança', 'Monitoramento'], ['Segurança', 'Monitoramento', 'AcessoRealtime'], ['Segurança', 'Backup']]) assert.equal(permissions.hasPermission('Sistema', section, 'visualizar'), true, section.join('.'));
  assert.equal(permissions.hasPermission('Sistema', 'Auditoria', 'excluir'), false);
});

test('owner Fiscal: seção canônica nfe + aliases UI Notas Fiscais / NotaFiscal', async () => {
  const permissoes = JSON.parse(await readFile(new URL('../scripts/vps/owner-admin-permissoes.json', import.meta.url), 'utf8'));
  const hook = await loadRealHook('../src/components/lib/usePermissions.jsx', {
    './UserContext': { useUser: () => ({ user: { id: ACTOR, role: 'admin', permissoes } }) },
    '@tanstack/react-query': { useQuery: () => ({ data: { permissoes: {} } }) },
    '@/api/base44Client': { isHttpBackendMode: true },
    '../../../base44/functions/_lib/security/entityGuardPolicy/entry.ts': { normalizeGuardAction: action => action === 'ver' ? 'visualizar' : action },
  });
  const permissions = hook.default();
  assert.equal(permissions.hasPermission('Fiscal', null, 'visualizar'), true);
  for (const section of ['nfe', 'NotaFiscal', 'Notas Fiscais', 'tabelas_fiscais', 'Configuração Fiscal', 'sped', 'SPED Fiscal', 'obrigacoes', 'DRE Gerencial']) {
    assert.equal(permissions.hasPermission('Fiscal', section, 'visualizar'), true, section);
  }
  assert.equal(permissions.hasPermission('Fiscal', 'nfe', 'emitir'), true);
  assert.equal(permissions.hasPermissionKey('Fiscal.nfe.emitir'), true);
  assert.equal(permissions.hasPermissionKey('Fiscal.Notas Fiscais.visualizar'), true);
  assert.equal(permissions.hasPermission('Fiscal', 'SecaoInexistente', 'visualizar'), false);
});

test('owner Compras/Estoque/Expedição/Financeiro: títulos UI resolvem seções canônicas', async () => {
  const permissoes = JSON.parse(await readFile(new URL('../scripts/vps/owner-admin-permissoes.json', import.meta.url), 'utf8'));
  const hook = await loadRealHook('../src/components/lib/usePermissions.jsx', {
    './UserContext': { useUser: () => ({ user: { id: ACTOR, role: 'admin', permissoes } }) },
    '@tanstack/react-query': { useQuery: () => ({ data: { permissoes: {} } }) },
    '@/api/base44Client': { isHttpBackendMode: true },
    '../../../base44/functions/_lib/security/entityGuardPolicy/entry.ts': { normalizeGuardAction: action => action === 'ver' ? 'visualizar' : action },
  });
  const permissions = hook.default();
  for (const [mod, section] of [
    ['Compras', 'ordens_compra'], ['Compras', 'Ordens de Compra'], ['Compras', 'Recebimento NF-e'],
    ['Estoque', 'requisicoes'], ['Estoque', 'Requisições Almox.'], ['Estoque', 'movimentacoes'],
    ['Expedição', 'entregas'], ['Expedição', 'Separação'], ['Expedição', 'roteirizacao'], ['Expedição', 'Rotas e Mapa'],
    ['Financeiro', 'caixa'], ['Financeiro', 'Caixa Central'], ['Financeiro', 'contas_receber'],
  ]) {
    assert.equal(permissions.hasPermission(mod, section, 'visualizar'), true, `${mod}.${section}`);
  }
  assert.equal(permissions.hasPermission('Compras', 'SecaoFantasma', 'visualizar'), false);
});

test('owner Cadastros: ContatoB2B/Departamento/PerfilAcesso aliases canônicos', async () => {
  const permissoes = JSON.parse(await readFile(new URL('../scripts/vps/owner-admin-permissoes.json', import.meta.url), 'utf8'));
  const hook = await loadRealHook('../src/components/lib/usePermissions.jsx', {
    './UserContext': { useUser: () => ({ user: { id: ACTOR, role: 'admin', permissoes } }) },
    '@tanstack/react-query': { useQuery: () => ({ data: { permissoes: {} } }) },
    '@/api/base44Client': { isHttpBackendMode: true },
    '../../../base44/functions/_lib/security/entityGuardPolicy/entry.ts': { normalizeGuardAction: action => action === 'ver' ? 'visualizar' : action },
  });
  const permissions = hook.default();
  assert.equal(permissions.hasPermission('Cadastros', 'ContatoB2B', 'visualizar'), true);
  assert.equal(permissions.hasPermission('Cadastros', 'SegmentoCliente', 'visualizar'), true);
  assert.equal(permissions.hasPermission('Cadastros', 'Departamento', 'visualizar'), true);
  assert.equal(permissions.hasPermission('Cadastros', 'Organizacional', 'visualizar'), true);
  assert.equal(permissions.hasPermissionKey('Cadastros.ContatoB2B.visualizar'), true);
  assert.equal(permissions.hasPermissionKey('Sistema.acessos.visualizar'), true);
  assert.equal(permissions.hasPermission('Cadastros', 'EntidadeFantasma', 'visualizar'), false);
});



test('admin de Grupo preserva visão consolidada; troca A/B/Grupo não fabrica empresa', async () => {
  const storage = memoryStorage();
  const empresas = [EMPRESA_A, EMPRESA_B].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    role: 'admin', empresas, scopeType: 'grupo', storage });
  const fetchImpl = async () => ({ ok: true, json: async () => ({ data: { profiles: [{
    id: ACTOR, group_id: GROUP, empresa_id: null, role: 'admin', empresas,
    permissoes: { Comercial: { pedido: ['visualizar', 'criar'] } },
  }] } }) });
  let session = await refreshErpHttpSessionFromServer({ storage, fetchImpl, baseUrl: '' });
  assert.equal(session.empresaId, null);
  assert.equal(buildHttpSessionUser(session).contexto_atual, 'grupo');
  for (const empresaId of [EMPRESA_A, EMPRESA_B, null]) {
    switchErpHttpSessionEmpresa({ storage, empresaId });
    session = await refreshErpHttpSessionFromServer({ storage, fetchImpl, baseUrl: '' });
    assert.equal(session.empresaId, empresaId);
    assert.equal(buildHttpSessionUser(session).contexto_atual, empresaId ? 'empresa' : 'grupo');
    assert.deepEqual(session.permissoes, { Comercial: { pedido: ['visualizar', 'criar'] } });
  }
});

test('refresh HTTP iniciado no Grupo não desfaz Empresa selecionada durante resposta atrasada', async () => {
  const storage = memoryStorage();
  const empresas = [EMPRESA_A, EMPRESA_B].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    role: 'admin', empresas, scopeType: 'grupo', storage });
  let completeFetch;
  const fetchImpl = () => new Promise(resolve => { completeFetch = resolve; });
  const pendingRefresh = refreshErpHttpSessionFromServer({ storage, fetchImpl, baseUrl: '' });
  switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_A });
  completeFetch({ ok: true, json: async () => ({ data: { profiles: [{
    id: ACTOR, group_id: GROUP, empresa_id: null, role: 'admin', empresas,
    permissoes: { Cadastros: { Fornecedor: ['visualizar'] } },
  }] } }) });
  const session = await pendingRefresh;
  assert.equal(session.empresaId, EMPRESA_A);
  assert.equal(session.scopeType, 'empresa');
  assert.equal(readErpHttpSession(storage).empresaId, EMPRESA_A);
  assert.equal(buildHttpSessionUser(session).contexto_atual, 'empresa');
});

test('falha de refresh antigo não apaga a Empresa escolhida enquanto ele aguardava', async () => {
  const storage = memoryStorage();
  const empresas = [EMPRESA_A].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    role: 'admin', empresas, scopeType: 'grupo', storage });
  let failFetch;
  const pendingRefresh = refreshErpHttpSessionFromServer({ storage,
    fetchImpl: () => new Promise((_, reject) => { failFetch = reject; }), baseUrl: '' });
  switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_A });
  failFetch(new Error('network unavailable'));
  assert.equal(await pendingRefresh, null);
  assert.equal(readErpHttpSession(storage)?.empresaId, EMPRESA_A);
});

test('401 do Bearer ativo revoga sessão mesmo após troca de Empresa', async () => {
  const storage = memoryStorage();
  const empresas = [EMPRESA_A].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  persistErpHttpSession({ accessToken: 'token-revogado', actorId: ACTOR, groupId: GROUP,
    role: 'admin', empresas, scopeType: 'grupo', storage });
  let finish;
  const pending = refreshErpHttpSessionFromServer({ storage, baseUrl: '',
    fetchImpl: () => new Promise(resolve => { finish = resolve; }) });
  switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_A });
  finish({ ok: false, status: 401, json: async () => ({}) });
  assert.equal(await pending, null);
  assert.equal(readErpHttpSession(storage), null);
});

test('401 de Bearer anterior não revoga login novo', async () => {
  const storage = memoryStorage();
  persistErpHttpSession({ accessToken: 'token-antigo', actorId: ACTOR, groupId: GROUP,
    role: 'admin', scopeType: 'grupo', storage });
  let finish;
  const pending = refreshErpHttpSessionFromServer({ storage, baseUrl: '',
    fetchImpl: () => new Promise(resolve => { finish = resolve; }) });
  persistErpHttpSession({ accessToken: 'token-novo', actorId: ACTOR, groupId: GROUP,
    role: 'admin', scopeType: 'grupo', storage });
  finish({ ok: false, status: 401, json: async () => ({}) });
  assert.equal(await pending, null);
  assert.equal(readErpHttpSession(storage)?.token, 'token-novo');
});

test('espelho assíncrono não grava contexto capturado antes da troca de Empresa', async () => {
  const storage = memoryStorage();
  const empresas = [EMPRESA_A].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    role: 'admin', empresas, scopeType: 'grupo', storage });
  const captured = { token: 'synthetic-token', actorId: ACTOR,
    groupId: GROUP, empresaId: null, storage };
  assert.equal(isHttpMirrorContextCurrent(captured), true);
  switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_A });
  assert.equal(isHttpMirrorContextCurrent(captured), false);
  assert.equal(readErpHttpSession(storage)?.empresaId, EMPRESA_A);
});

test('refresh HTTP da Empresa A não reverte troca para Empresa B no mesmo Grupo', async () => {
  const storage = memoryStorage();
  const empresas = [EMPRESA_A, EMPRESA_B].map(id => ({ id, group_id: GROUP, status: 'Ativa' }));
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    empresaId: EMPRESA_A, role: 'admin', empresas, scopeType: 'empresa', storage });
  let completeFetch;
  const pendingRefresh = refreshErpHttpSessionFromServer({ storage,
    fetchImpl: () => new Promise(resolve => { completeFetch = resolve; }), baseUrl: '' });
  switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_B });
  completeFetch({ ok: true, json: async () => ({ data: { profiles: [{
    id: ACTOR, group_id: GROUP, empresa_id: null, role: 'admin', empresas, permissoes: {},
  }] } }) });
  assert.equal((await pendingRefresh).empresaId, EMPRESA_B);
  assert.equal(readErpHttpSession(storage).empresaId, EMPRESA_B);
});

test('admin exclusivo de filial não recebe operação no Grupo nem outra empresa', async () => {
  const storage = memoryStorage();
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    role: 'admin', empresaId: EMPRESA_A, scopeType: 'grupo', storage });
  const session = await refreshErpHttpSessionFromServer({ storage, baseUrl: '', fetchImpl: async () => ({
    ok: true, json: async () => ({ data: { profiles: [{ id: ACTOR, group_id: GROUP,
      empresa_id: EMPRESA_A, role: 'admin', empresas: [{id: EMPRESA_A, group_id: GROUP, status: 'Ativa'}],
      permissoes: { Comercial: { pedido: ['visualizar'] } },
    }] } }),
  }) });
  assert.equal(session.empresaId, EMPRESA_A);
  assert.equal(buildHttpSessionUser(session).pode_operar_em_grupo, false);
  assert.throws(() => switchErpHttpSessionEmpresa({ storage, empresaId: null }), /Grupo/);
  assert.throws(() => switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_B }), /não autorizada/);
});

test('HML: user com empresa_id NULL opera no próprio Grupo sem promover a admin', async () => {
  const storage = memoryStorage();
  const empresas = [
    { id: EMPRESA_A, group_id: GROUP, razao_social: 'CPA Filial A', status: 'Ativa' },
    { id: EMPRESA_B, group_id: GROUP, razao_social: 'CPA Filial B', status: 'Ativa' },
  ];
  const OTHER_GROUP = '66666666-6666-4666-8666-666666666666';
  const OTHER_EMPRESA = '77777777-7777-4777-8777-777777777777';

  // Login real HML: perfil user, empresa_id null, duas empresas aprovadas.
  const loginStorage = memoryStorage();
  const origLocal = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: loginStorage });
  let login;
  try {
    login = await loginErpHttpSession({
      email: 'operador@cpa.example',
      password: 'senha-forte-123',
      baseUrl: '',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return {
            data: {
              access_token: 'tok-hml-user',
              expires_in: 3600,
              user: { id: ACTOR, email: 'operador@cpa.example' },
              profiles: [{
                id: ACTOR,
                group_id: GROUP,
                group_name: 'Grupo CPA',
                empresa_id: null,
                role: 'user',
                full_name: 'Operador CPA',
                empresas,
                permissoes: { Cadastros: { Cliente: ['visualizar'] } },
              }],
            },
          };
        },
      }),
    });
  } finally {
    if (origLocal === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: origLocal });
  }

  assert.equal(login.role, 'user');
  assert.equal(login.scopeType, 'grupo');
  assert.equal(login.empresaId, null);
  assert.equal(login.user.pode_operar_em_grupo, true);
  assert.equal(login.user.role, 'user');
  assert.equal(login.user.grupo_atual_id, GROUP);
  assert.equal(login.user.empresa_atual_id, null);

  // Sessão ativa em empresa → volta ao Grupo (próprio) e troca entre empresas autorizadas.
  persistErpHttpSession({
    accessToken: 'tok-hml-user',
    actorId: ACTOR,
    groupId: GROUP,
    groupName: 'Grupo CPA',
    empresaId: EMPRESA_A,
    role: 'user',
    empresas,
    profileEmpresaId: null,
    scopeType: 'empresa',
    storage,
  });
  const ui = buildHttpSessionUser({
    ...readErpHttpSession(storage),
    profileEmpresaId: null,
    permissoes: { Cadastros: { Cliente: ['visualizar'] } },
  });
  assert.equal(ui.pode_operar_em_grupo, true);
  assert.equal(ui.role, 'user');

  const asGroup = switchErpHttpSessionEmpresa({ storage, empresaId: null });
  assert.equal(asGroup.scopeType, 'grupo');
  assert.equal(asGroup.empresaId, null);

  const asB = switchErpHttpSessionEmpresa({ storage, empresaId: EMPRESA_B });
  assert.equal(asB.empresaId, EMPRESA_B);

  assert.throws(
    () => switchErpHttpSessionEmpresa({ storage, empresaId: OTHER_EMPRESA }),
    /não autorizada/,
  );

  // Refresh preserva visão Grupo para perfil user com empresa_id null.
  persistErpHttpSession({
    accessToken: 'tok-hml-user',
    actorId: ACTOR,
    groupId: GROUP,
    empresaId: null,
    role: 'user',
    empresas,
    profileEmpresaId: null,
    scopeType: 'grupo',
    storage,
  });
  const refreshed = await refreshErpHttpSessionFromServer({
    storage,
    baseUrl: '',
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        data: {
          user: { email: 'operador@cpa.example' },
          profiles: [{
            id: ACTOR,
            group_id: GROUP,
            group_name: 'Grupo CPA',
            empresa_id: null,
            role: 'user',
            empresas,
            permissoes: { Cadastros: { Cliente: ['visualizar'] } },
          }],
        },
      }),
    }),
  });
  assert.equal(refreshed.scopeType, 'grupo');
  assert.equal(refreshed.empresaId, null);
  assert.equal(buildHttpSessionUser(refreshed).pode_operar_em_grupo, true);
  assert.notEqual(refreshed.groupId, OTHER_GROUP);
});

test('persistErpHttpSession espelha cnpj das empresas do perfil (edit Cadastros)', () => {
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok',
    groupId: GROUP,
    actorId: ACTOR,
    role: 'admin',
    empresas: [
      { id: EMPRESA_A, group_id: GROUP, razao_social: 'A', nome_fantasia: 'A', cnpj: '67.370.123/0001-99', status: 'Ativa' },
      { id: EMPRESA_B, group_id: GROUP, razao_social: 'B', cnpj: '05431234000188', status: 'Ativa' },
    ],
    storage,
  });
  const session = readErpHttpSession(storage);
  assert.equal(session.empresas.length, 2);
  assert.equal(session.empresas[0].cnpj, '67.370.123/0001-99');
  assert.equal(session.empresas[1].cnpj, '05431234000188');
});

test('persist/readErpHttpSession guarda token + tenant + role + expiresAt', () => {
  const storage = memoryStorage();
  const expiresAt = new Date(Date.now() + 3600_000).toISOString();
  persistErpHttpSession({
    accessToken: 'tok_abc',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    email: 'a@b.com',
    role: 'admin',
    fullName: 'Proprietario',
    expiresAt,
    storage,
  });
  const session = readErpHttpSession(storage);
  assert.equal(session.token, 'tok_abc');
  assert.equal(session.groupId, GROUP);
  assert.equal(session.actorId, ACTOR);
  assert.equal(session.role, 'admin');
  assert.equal(session.fullName, 'Proprietario');
  assert.equal(session.expiresAt, expiresAt);
  clearErpHttpSession(storage);
  assert.equal(readErpHttpSession(storage), null);
});

test('buildHttpSessionUser libera admin só quando role=admin no perfil', () => {
  const admin = buildHttpSessionUser({
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    email: 'vinicius.zuccaro@gmail.com',
    role: 'admin',
    fullName: 'Vinicius Zuccaro',
    groupName: 'Grupo CPA',
    empresas: [
      { id: EMPRESA_A, razao_social: 'CPA', nome_fantasia: 'CPA ferro e aço', status: 'Ativa' },
      { id: EMPRESA_B, razao_social: '3Z', nome_fantasia: '3Z LTDA', status: 'Ativa' },
    ],
    permissoes: { Sistema: { acessos: ['visualizar'] } },
  });
  assert.equal(admin.role, 'admin');
  assert.equal(admin.perfil_acesso_id, `http_perfil_${ACTOR}`);
  assert.deepEqual(admin.permissoes, { Sistema: { acessos: ['visualizar'] } });
  assert.equal(admin.pode_ver_todas_empresas, true);
  assert.equal(admin.full_name, 'Vinicius Zuccaro');
  assert.equal(admin.empresa_atual_id, EMPRESA_A);
  assert.equal(admin.empresas_vinculadas.length, 2);
  assert.equal(admin.empresas_vinculadas[1].empresa_id, EMPRESA_B);

  const synth = buildHttpSessionUser({
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    email: 'gate-d.synth@dev.synthetic.local',
    role: 'user',
    fullName: 'Synth DEV',
    permissoes: { Comercial: { pedido: ['visualizar'] } },
  });
  assert.equal(synth.role, 'user');
  assert.equal(synth.perfil_acesso_id, `http_perfil_${ACTOR}`);
  assert.deepEqual(synth.permissoes, { Comercial: { pedido: ['visualizar'] } });
  assert.equal(synth.pode_ver_todas_empresas, false);
  assert.equal(synth.full_name, 'Synth DEV');
});

test('buildHttpDevAdminUser permanece alias de buildHttpSessionUser (sem forçar admin)', () => {
  const user = buildHttpDevAdminUser({
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    email: 'gate-d.synth@dev.synthetic.local',
    role: 'user',
  });
  assert.equal(user.role, 'user');
  assert.equal(user.perfil_acesso_id, `http_perfil_${ACTOR}`);
});

test('sessão expirada é limpa (fail-closed)', () => {
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok_exp',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    role: 'admin',
    expiresAt: new Date(Date.now() - 1000).toISOString(),
    storage,
  });
  assert.equal(readErpHttpSession(storage, { now: Date.now() }), null);
  assert.equal(storage.getItem('erp_runtime_scope'), null);
  assert.equal(storage.getItem('base44_access_token'), null);
});

test('armazenamento adulterado (JSON inválido / role / uuid) é limpo', () => {
  const badJson = memoryStorage({ erp_runtime_scope: '{not-json' });
  assert.equal(readErpHttpSession(badJson), null);

  const badRole = memoryStorage();
  badRole.setItem('erp_runtime_scope', JSON.stringify({
    token: 'tok',
    groupId: GROUP,
    actorId: ACTOR,
    empresaId: EMPRESA_A,
    role: 'superadmin',
  }));
  assert.equal(readErpHttpSession(badRole), null);

  const badUuid = memoryStorage();
  badUuid.setItem('erp_runtime_scope', JSON.stringify({
    token: 'tok',
    groupId: 'not-a-uuid',
    actorId: ACTOR,
    role: 'admin',
  }));
  assert.equal(readErpHttpSession(badUuid), null);

  const badEmpresa = memoryStorage();
  badEmpresa.setItem('erp_runtime_scope', JSON.stringify({
    token: 'tok',
    groupId: GROUP,
    actorId: ACTOR,
    empresaId: 'empresa-adulterada',
    role: 'user',
  }));
  assert.equal(readErpHttpSession(badEmpresa), null);
});

test('troca de empresa atualiza sessão HTTP preservando token e expiração', () => {
  const storage = memoryStorage();
  const expiresAt = new Date(Date.now() + 7200_000).toISOString();
  persistErpHttpSession({
    accessToken: 'tok_switch',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    email: 'owner@example.com',
    role: 'admin',
    expiresAt,
    empresas: [
      { id: EMPRESA_A, razao_social: 'A', status: 'Ativa' },
      { id: EMPRESA_B, razao_social: 'B', status: 'Ativa' },
    ],
    storage,
  });
  const switched = switchErpHttpSessionEmpresa({ empresaId: EMPRESA_B, storage });
  assert.equal(switched.empresaId, EMPRESA_B);
  assert.equal(switched.token, 'tok_switch');
  assert.equal(switched.groupId, GROUP);
  assert.equal(switched.expiresAt, expiresAt);
  assert.equal(readErpHttpSession(storage).empresaId, EMPRESA_B);
});

test('troca de empresa rejeita UUID fabricado fora da lista do servidor', () => {
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok_switch',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    role: 'admin',
    empresas: [{ id: EMPRESA_A, razao_social: 'A', status: 'Ativa' }],
    storage,
  });
  assert.throws(
    () => switchErpHttpSessionEmpresa({ empresaId: EMPRESA_B, storage }),
    /não autorizada/,
  );
});

test('loginErpHttpSession persiste expires_in e monta admin/comum conforme role HTTP', async () => {
  const adminBody = {
    data: {
      access_token: 'tok_admin',
      token_type: 'bearer',
      expires_in: 3600,
      user: { id: '11111111-1111-4111-8111-111111111111', email: 'admin@example.com' },
      profiles: [{
        id: ACTOR,
        group_id: GROUP,
        empresa_id: EMPRESA_A,
        role: 'admin',
        full_name: 'Admin Real',
      }],
    },
  };
  const commonBody = {
    data: {
      access_token: 'tok_user',
      token_type: 'bearer',
      expires_in: 1800,
      user: { id: '11111111-1111-4111-8111-111111111112', email: 'user@example.com' },
      profiles: [{
        id: ACTOR,
        group_id: GROUP,
        empresa_id: EMPRESA_B,
        role: 'user',
        full_name: 'Usuario Comum',
      }],
    },
  };

  const adminStorage = memoryStorage();
  const origLocal = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: adminStorage,
  });
  try {
    const admin = await loginErpHttpSession({
      email: 'admin@example.com',
      password: 'senha-forte-123',
      baseUrl: '',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() { return adminBody; },
      }),
    });
    assert.equal(admin.role, 'admin');
    assert.equal(admin.user.role, 'admin');
    assert.ok(admin.expiresAt);
    assert.equal(readErpHttpSession(adminStorage).role, 'admin');
    assert.equal(readErpHttpSession(adminStorage).empresaId, EMPRESA_A);

    clearErpHttpSession(adminStorage);
    const common = await loginErpHttpSession({
      email: 'user@example.com',
      password: 'senha-forte-123',
      baseUrl: '',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() { return commonBody; },
      }),
    });
    assert.equal(common.role, 'user');
    assert.equal(common.user.role, 'user');
    assert.equal(common.user.perfil_acesso_id, `http_perfil_${ACTOR}`);
    assert.equal(common.empresaId, EMPRESA_B);
    assert.equal(readErpHttpSession(adminStorage).role, 'user');
  } finally {
    if (origLocal === undefined) {
      delete globalThis.localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: origLocal,
      });
    }
  }
});

test('login refuses profiles whose company is inactive or belongs to another group', async () => {
  for (const empresa of [
    { id: EMPRESA_A, group_id: GROUP, status: 'Inativa' },
    { id: EMPRESA_A, group_id: EMPRESA_B, status: 'Ativa' },
  ]) {
    await assert.rejects(loginErpHttpSession({
      email: 'operator@example.invalid',
      password: 'fixture-password',
      baseUrl: '',
      fetchImpl: async () => Response.json({ data: {
        access_token: 'fixture-token',
        expires_in: 3600,
        profiles: [{ id: ACTOR, group_id: GROUP, empresa_id: EMPRESA_A, empresas: [empresa] }],
      } }),
    }), /Login sem perfil ativo no ERP/);
  }
});

test('login novo invalida carga antiga; tentativa substituída não persiste nem emite evento', async () => {
  const storage = memoryStorage();
  const originalStorage = globalThis.localStorage;
  const originalWindow = globalThis.window;
  const events = [];
  globalThis.localStorage = storage;
  globalThis.window = { dispatchEvent: (event) => events.push(event.type) };
  const response = {
    ok: true,
    status: 200,
    json: async () => ({
      data: {
        access_token: 'login-novo',
        expires_in: 3600,
        profiles: [{ id: ACTOR, group_id: GROUP, empresa_id: EMPRESA_A, role: 'user' }],
      },
    }),
  };
  try {
    await assert.rejects(
      loginErpHttpSession({
        email: 'sintetico@example.test',
        password: 'senha',
        baseUrl: '',
        fetchImpl: async () => response,
        shouldAccept: () => false,
      }),
      /substituída/,
    );
    assert.equal(readErpHttpSession(storage), null);
    assert.deepEqual(events, []);
    await loginErpHttpSession({
      email: 'sintetico@example.test',
      password: 'senha',
      baseUrl: '',
      fetchImpl: async () => response,
      shouldAccept: () => true,
    });
    assert.equal(readErpHttpSession(storage)?.token, 'login-novo');
    assert.deepEqual(events, ['erp-http-context-changed']);
  } finally {
    if (originalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = originalStorage;
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test('refreshErpHttpSessionFromServer rejeita token inválido e limpa storage', async () => {
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok_fake',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    role: 'admin',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    storage,
  });
  const origLocal = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    const result = await refreshErpHttpSessionFromServer({
      storage,
      baseUrl: '',
      fetchImpl: async () => ({ ok: false, status: 401, async json() { return { error: { code: 'AUTH_INVALID' } }; } }),
    });
    assert.equal(result, null);
    assert.equal(readErpHttpSession(storage), null);
  } finally {
    if (origLocal === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: origLocal });
  }
});

test('refreshErpHttpSessionFromServer aplica role/permissoes do servidor (não do localStorage)', async () => {
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok_ok',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    role: 'admin', // adulterado localmente
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    storage,
  });
  const origLocal = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    const result = await refreshErpHttpSessionFromServer({
      storage,
      baseUrl: '',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return {
            data: {
              access_token: 'tok_ok',
              user: { id: '11111111-1111-4111-8111-111111111111', email: 'user@example.com' },
              profiles: [{
                id: ACTOR,
                group_id: GROUP,
                empresa_id: EMPRESA_A,
                role: 'user',
                full_name: 'Comum',
                permissoes: { Comercial: { pedido: ['visualizar'] } },
              }],
            },
          };
        },
      }),
    });
    assert.equal(result.role, 'user');
    assert.deepEqual(result.permissoes, { Comercial: { pedido: ['visualizar'] } });
    assert.equal(readErpHttpSession(storage).role, 'user');
  } finally {
    if (origLocal === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: origLocal });
  }
});

test('resolveRefreshEmpresaId: vínculo explícito do perfil prevalece sobre preferência local', () => {
  assert.equal(resolveRefreshEmpresaId({
    profile: { group_id: GROUP, empresa_id: EMPRESA_B },
    profiles: [{ group_id: GROUP, empresa_id: EMPRESA_B }],
    preferredEmpresaId: EMPRESA_A,
  }), EMPRESA_B);
});

test('resolveRefreshEmpresaId: perfil de grupo só preserva preferência autorizada no mesmo grupo', () => {
  assert.equal(resolveRefreshEmpresaId({
    profile: { group_id: GROUP, empresa_id: null },
    profiles: [
      { group_id: GROUP, empresa_id: null },
      { group_id: GROUP, empresa_id: EMPRESA_A },
    ],
    preferredEmpresaId: EMPRESA_A,
  }), EMPRESA_A);
  assert.equal(resolveRefreshEmpresaId({
    profile: { group_id: GROUP, empresa_id: null },
    profiles: [{ group_id: GROUP, empresa_id: null }],
    preferredEmpresaId: EMPRESA_A,
  }), null);
});

test('refresh does not restore an explicitly inactive or foreign company', () => {
  for (const empresa of [
    { id: EMPRESA_B, group_id: GROUP, status: 'Inativa' },
    { id: EMPRESA_B, group_id: EMPRESA_A, status: 'Ativa' },
  ]) {
    const profile = { group_id: GROUP, empresa_id: EMPRESA_B, empresas: [empresa] };
    assert.equal(resolveRefreshEmpresaId({ profile, profiles: [profile], preferredEmpresaId: EMPRESA_B }), null);
    assert.equal(resolveRefreshEmpresaId({
      profile: { ...profile, empresa_id: null }, profiles: [profile], preferredEmpresaId: EMPRESA_B,
    }), null);
  }
});

test('refresh: reassociação A→B ignora empresa local revogada', async () => {
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok_reassoc',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    role: 'user',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    storage,
  });
  const origLocal = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    const result = await refreshErpHttpSessionFromServer({
      storage,
      baseUrl: '',
      preferredActorId: ACTOR,
      preferredGroupId: GROUP,
      preferredEmpresaId: EMPRESA_A,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return {
            data: {
              access_token: 'tok_reassoc',
              user: { id: '11111111-1111-4111-8111-111111111111', email: 'user@example.com' },
              profiles: [{
                id: ACTOR,
                group_id: GROUP,
                empresa_id: EMPRESA_B,
                role: 'user',
                full_name: 'Reassociado',
                permissoes: {},
              }],
            },
          };
        },
      }),
    });
    assert.equal(result.empresaId, EMPRESA_B);
    assert.equal(readErpHttpSession(storage).empresaId, EMPRESA_B);
  } finally {
    if (origLocal === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: origLocal });
  }
});

test('refresh: fallback para outro grupo não transporta empresa antiga', async () => {
  const GROUP_B = '66666666-6666-4666-8666-666666666666';
  const ACTOR_B = '77777777-7777-4777-8777-777777777777';
  const storage = memoryStorage();
  persistErpHttpSession({
    accessToken: 'tok_cross',
    groupId: GROUP,
    empresaId: EMPRESA_A,
    actorId: ACTOR,
    role: 'user',
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    storage,
  });
  const origLocal = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    const result = await refreshErpHttpSessionFromServer({
      storage,
      baseUrl: '',
      preferredActorId: ACTOR,
      preferredGroupId: GROUP,
      preferredEmpresaId: EMPRESA_A,
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        async json() {
          return {
            data: {
              access_token: 'tok_cross',
              user: { id: '11111111-1111-4111-8111-111111111111', email: 'user@example.com' },
              // Perfil antigo do grupo G/empresa A sumiu; só resta perfil noutro grupo.
              profiles: [{
                id: ACTOR_B,
                group_id: GROUP_B,
                empresa_id: EMPRESA_B,
                role: 'user',
                full_name: 'Outro Grupo',
                permissoes: {},
              }],
            },
          };
        },
      }),
    });
    assert.equal(result.groupId, GROUP_B);
    assert.equal(result.actorId, ACTOR_B);
    assert.equal(result.empresaId, EMPRESA_B);
    assert.notEqual(result.empresaId, EMPRESA_A);
    assert.equal(readErpHttpSession(storage).empresaId, EMPRESA_B);
  } finally {
    if (origLocal === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: origLocal });
  }
});

test('revalidações simultâneas compartilham leitura sem guardar permissões para a próxima', async () => {
  const storage = memoryStorage();
  persistErpHttpSession({ accessToken: 'synthetic-token', actorId: ACTOR, groupId: GROUP,
    role: 'admin', scopeType: 'grupo', storage });
  let requests = 0;
  const options = { storage, baseUrl: '', fetchImpl: async () => {
    requests++;
    return { ok: true, json: async () => ({ data: { profiles: [{
      id: ACTOR, group_id: GROUP, empresa_id: null, role: 'user', permissoes: {},
    }] } }) };
  } };
  const [first, second] = await Promise.all([
    refreshErpHttpSessionFromServer(options), refreshErpHttpSessionFromServer(options),
  ]);
  assert.equal(first.role, 'user');
  assert.equal(second.role, 'user');
  assert.equal(requests, 1);
  await refreshErpHttpSessionFromServer(options);
  assert.equal(requests, 2);
});

test('switch and refresh select a company-specific profile over a group profile', async () => {
  const storage = memoryStorage();
  const companyActor = '77777777-7777-4777-8777-777777777777';
  const empresa = { id: EMPRESA_B, group_id: GROUP, razao_social: 'B', status: 'Ativa' };
  const groupProfile = { id: ACTOR, group_id: GROUP, empresa_id: null, role: 'admin', empresas: [empresa] };
  const companyProfile = { id: companyActor, group_id: GROUP, empresa_id: EMPRESA_B,
    role: 'user', empresas: [empresa], permissoes: { CRM: { interacoes: ['visualizar'] } } };
  const profiles = [groupProfile, companyProfile];
  const persistGroup = () => persistErpHttpSession({
    accessToken: 'fixture-identity', groupId: GROUP, empresaId: EMPRESA_B,
    actorId: ACTOR, role: 'admin', empresas: [empresa], storage,
  });

  persistGroup();
  assert.throws(() => switchErpHttpSessionEmpresa({
    empresaId: EMPRESA_B, profiles: [...profiles, { ...companyProfile, id: EMPRESA_A }], storage,
  }), /mais de um perfil/);
  for (const unavailable of [{ ...empresa, status: 'Inativa' }, { ...empresa, group_id: EMPRESA_A }]) {
    assert.throws(() => switchErpHttpSessionEmpresa({
      empresaId: EMPRESA_B, profiles: [groupProfile, { ...companyProfile, empresas: [unavailable] }], storage,
    }), /não autorizada/);
    assert.equal(readErpHttpSession(storage).actorId, ACTOR);
  }
  const switched = switchErpHttpSessionEmpresa({ empresaId: EMPRESA_B, profiles, storage });
  assert.equal(switched.actorId, companyActor);
  assert.equal(switched.role, 'user');
  assert.equal(switched.profileEmpresaId, EMPRESA_B);

  persistGroup();
  const refreshed = await refreshErpHttpSessionFromServer({
    storage, baseUrl: '', fetchImpl: async () => Response.json({ data: { profiles } }),
  });
  assert.equal(refreshed.actorId, companyActor);
  assert.equal(refreshed.empresaId, EMPRESA_B);
  assert.deepEqual(refreshed.permissoes, companyProfile.permissoes);

  const empresaA = { ...empresa, id: EMPRESA_A, razao_social: 'A' };
  const groupWithBoth = { ...groupProfile, empresas: [empresaA, empresa] };
  const revalidatedProfiles = [groupWithBoth, companyProfile];
  const companyUser = buildHttpSessionUser({ ...refreshed, profiles: revalidatedProfiles });
  assert.equal(companyUser.pode_operar_em_grupo, true);
  assert.deepEqual(companyUser.empresas_vinculadas.map(e => e.empresa_id), [EMPRESA_B]);
  assert.deepEqual(companyUser.empresas_para_troca.map(e => e.id).sort(), [EMPRESA_A, EMPRESA_B].sort());
  assert.throws(() => switchErpHttpSessionEmpresa({
    empresaId: null, profiles: [companyProfile], storage,
  }), /sem autorização/);
  const backToGroup = switchErpHttpSessionEmpresa({ empresaId: null, profiles: revalidatedProfiles, storage });
  assert.equal(backToGroup.actorId, ACTOR);
  assert.equal(backToGroup.profileEmpresaId, null);
  assert.equal(backToGroup.scopeType, 'grupo');
  switchErpHttpSessionEmpresa({ empresaId: EMPRESA_B, profiles: revalidatedProfiles, storage });
  const directToA = switchErpHttpSessionEmpresa({ empresaId: EMPRESA_A, profiles: revalidatedProfiles, storage });
  assert.equal(directToA.actorId, ACTOR);
  assert.equal(directToA.empresaId, EMPRESA_A);

  const profileA = { ...companyProfile, id: ACTOR, empresa_id: EMPRESA_A, empresas: [empresaA] };
  const verifiedUser = buildHttpSessionUser({
    ...refreshed, actorId: ACTOR, empresaId: EMPRESA_A, profileEmpresaId: EMPRESA_A,
    empresas: [empresaA], profiles: [profileA, companyProfile],
  });
  assert.deepEqual(verifiedUser.empresas_vinculadas.map(e => e.empresa_id), [EMPRESA_A]);
  assert.deepEqual(verifiedUser.empresas_para_troca.map(e => e.id), [EMPRESA_A, EMPRESA_B]);
});
