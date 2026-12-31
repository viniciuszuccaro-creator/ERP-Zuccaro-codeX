import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { buildSensitiveGuardRequest } from '../src/components/lib/sensitiveActionGuardPolicy.js';

test('explicit group/empresa context beats localStorage in sensitive guard', () => {
  const request = buildSensitiveGuardRequest({
    permission: 'financeiro.caixa.baixa-manual',
    groupId: 'grupo-real',
    empresaId: 'empresa-real',
    scopeType: 'empresa',
    storage: {
      getItem: (key) => ({
        contexto_atual: 'grupo',
        group_atual_id: 'grupo-falso',
        empresa_atual_id: 'empresa-falsa',
      }[key] || null),
    },
  });
  assert.equal(request.valid, true);
  assert.equal(request.payload.group_id, 'grupo-real');
  assert.equal(request.payload.empresa_id, 'empresa-real');
  assert.equal(request.payload.scope_type, 'company');
});

test('P0.2 RBAC residual: admin bypass e fail-open removidos', async () => {
  const guard = await readFile(new URL('../base44/functions/_lib/guard/entry.ts', import.meta.url), 'utf8');
  const aprov = await readFile(new URL('../base44/functions/solicitacoesAprovacao/entry.ts', import.meta.url), 'utf8');
  const acoes = await readFile(new URL('../src/components/AcoesRapidasGlobal.jsx', import.meta.url), 'utf8');
  const central = await readFile(new URL('../src/components/comercial/CentralAprovacoesManager.jsx', import.meta.url), 'utf8');
  const desc = await readFile(new URL('../src/components/comercial/AprovacaoDescontos.jsx', import.meta.url), 'utf8');
  const descMgr = await readFile(new URL('../src/components/comercial/AprovacaoDescontosManager.jsx', import.meta.url), 'utf8');
  const permEmp = await readFile(new URL('../src/components/lib/usePermissoesEmpresa.jsx', import.meta.url), 'utf8');
  const local = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const button = await readFile(new URL('../src/components/ui/button.jsx', import.meta.url), 'utf8');

  assert.doesNotMatch(guard, /userRole === 'admin' return true/);
  assert.doesNotMatch(guard, /emitir: 'criar'/);
  assert.match(guard, /emitir\/enviar\/executar permanecem granulares/);
  assert.doesNotMatch(aprov, /user\?\.role === 'admin' return true/);
  assert.match(aprov, /perfil_acesso_id/);
  assert.match(acoes, /if \(loadingPerms \|\| !user\) return false/);
  assert.doesNotMatch(acoes, /user\?\.role === 'admin'/);
  assert.doesNotMatch(central, /user\?\.role === "admin"/);
  assert.doesNotMatch(central, /user\?\.role === "gerente"/);
  assert.doesNotMatch(desc, /user\?\.role === "admin"/);
  assert.doesNotMatch(descMgr, /user\?\.role === "gerente"/);
  assert.doesNotMatch(permEmp, /return 'Aprovar'/);
  assert.doesNotMatch(permEmp, /acesso_consolidado && acao === 'visualizar'/);
  assert.match(permEmp, /Fail-closed: role admin/);
  // isAdmin flag informativa no retorno ainda pode existir; autorizacao usa temPermissao
  assert.match(local, /secao-negada/);
  assert.doesNotMatch(local, /modulo-fallback/);
  assert.match(button, /__groupId/);
});

test('company permission consumer rejects stale rows and chooses the most restrictive exact rule', async () => {
  const source = await readFile(new URL('../src/components/lib/usePermissoesEmpresa.jsx', import.meta.url), 'utf8');
  const constants = source.slice(source.indexOf('const NIVEIS_ACESSO'), source.indexOf('/**'));
  const hook = source.slice(source.indexOf('export function usePermissoesEmpresa'), source.indexOf('/**\n * Componente para proteger'));
  const build = new Function('useUser', 'useContextoVisual', 'useQuery', constants + hook.replace('export function', 'function') + '\nreturn usePermissoesEmpresa();');
  const valid = { usuario_id: 'usuario-a', empresa_id: 'empresa-a', group_id: 'grupo', ativo: true };
  const rules = [
    { ...valid, modulo: 'Comercial', nivel_acesso: 'Aprovar' },
    { ...valid, modulo: 'Comercial', nivel_acesso: 'Visualizar' },
    { ...valid, modulo: 'Financeiro', submodulo: 'Receber', nivel_acesso: 'Aprovar' },
    { ...valid, empresa_id: 'empresa-b', modulo: 'Cadastros', nivel_acesso: 'Aprovar' },
    { ...valid, usuario_id: 'usuario-b', modulo: 'Cadastros', nivel_acesso: 'Aprovar' },
  ];
  const context = {
    contextoCanonico: { scopeType: 'empresa', empresaId: 'empresa-a', groupId: 'grupo' },
    contextoValido: true,
    isLoading: false,
  };
  const user = () => ({ user: { id: 'usuario-a', role: 'admin' } });
  for (const data of [rules, [...rules].reverse()]) {
    const permissions = build(user, () => context, ({ queryKey, enabled }) => {
      assert.deepEqual(queryKey, ['permissoes-empresa', 'usuario-a', 'empresa-a', 'grupo']);
      assert.equal(enabled, true);
      return { data, isSuccess: true };
    });
    assert.equal(permissions.obterNivelAcesso('Comercial'), 'Visualizar');
    assert.equal(permissions.podeVisualizar('Comercial'), true);
    assert.equal(permissions.podeEditar('Comercial'), false);
    assert.equal(permissions.podeAprovar('Financeiro'), false);
    assert.equal(permissions.podeAprovar('Financeiro', 'Receber'), true);
    assert.equal(permissions.podeVisualizar('Cadastros'), false);
  }

  const switching = build(user, () => ({ ...context, isLoading: true }), ({ enabled }) => {
    assert.equal(enabled, false);
    return { data: rules, isSuccess: true };
  });
  assert.equal(switching.isLoading, true);
  assert.equal(switching.podeVisualizar('Comercial'), false);
});

test('protected button closes on permission errors and only accepts explicit approval', async () => {
  const source = await readFile(new URL('../src/components/ui/button.jsx', import.meta.url), 'utf8');
  const start = source.indexOf('  let isAllowed =');
  const end = source.indexOf('  const passProps =', start);
  assert.ok(start >= 0 && end > start);
  const evaluate = new Function('perm', 'hasPermissionKey', 'isLoading', source.slice(start, end) + '\nreturn isAllowed;');
  const check = (permission, hasPermissionKey, isLoading = false) =>
    evaluate(permission, hasPermissionKey, isLoading);

  assert.equal(check('Sistema.Controle de Acesso.editar', () => true), true);
  assert.equal(check('Sistema.Controle de Acesso.editar', () => {
    assert.fail('O botão deve aguardar o carregamento das permissões');
  }, true), false);
  assert.equal(check('Sistema.Controle de Acesso.editar', () => false), false);
  assert.equal(check('Sistema.Controle de Acesso.editar', () => undefined), false);
  assert.equal(check('Sistema.Controle de Acesso.editar', () => { throw Error('Permissões indisponíveis'); }), false);
  assert.equal(check(undefined, () => { throw Error('O botão comum não consulta permissões'); }), true);
});

test('protected click cancels the browser default before awaiting authorization', async () => {
  const source = await readFile(new URL('../src/components/ui/button.jsx', import.meta.url), 'utf8');
  const start = source.indexOf('function withUIAudit(');
  const end = source.indexOf('export { Button,', start);
  const state = { cache: new Map(), inflight: new Map() };
  const pendingDecisions = [];
  const buildWrapper = new Function(
    'getSensitiveGuardState', 'HTTP_CONTEXT_CHANGED', 'buildSensitiveGuardRequest',
    'base44', 'isSensitiveGuardAllowed', 'uiAuditWrap', 'toast',
    source.slice(start, end) + '\nreturn withUIAudit;',
  );
  let auditedClicks = 0;
  const wrap = buildWrapper(
    () => state, 'test-context-change', () => ({ valid: true, key: 'test', payload: {} }),
    { functions: { invoke: () => new Promise(resolve => pendingDecisions.push(resolve)) } },
    response => response.allowed,
    (_action, handler) => (...args) => { auditedClicks++; return handler(...args); },
    { error: () => {} },
  );
  let clicks = 0;
  let cancelled = false;
  const event = { preventDefault: () => { cancelled = true; } };
  const props = { __sensitive: true, onClick: () => { clicks++; } };
  const pendingClick = { current: false };
  const result = wrap(props, pendingClick).onClick(event);
  const repeated = wrap(props, pendingClick).onClick(event);
  assert.equal(pendingDecisions.length, 1);

  assert.equal(cancelled, true);
  assert.equal(clicks, 0);
  pendingDecisions.shift()({ allowed: true });
  await Promise.all([result, repeated]);
  assert.equal(clicks, 1);
  assert.equal(auditedClicks, 1);
  assert.equal(pendingClick.current, false);

  state.cache.clear();
  cancelled = false;
  const denied = wrap({ __sensitive: true, onClick: () => { clicks++; } }).onClick(event);
  assert.equal(cancelled, true);
  pendingDecisions.shift()({ allowed: false });
  await denied;
  assert.equal(clicks, 1);
  assert.equal(auditedClicks, 1);
});

test('shared permission key resolver fails closed when permission cannot be evaluated', async () => {
  const source = await readFile(new URL('../src/components/lib/usePermissions.jsx', import.meta.url), 'utf8');
  const start = source.indexOf('  const hasPermissionKey =');
  const end = source.indexOf('  const isAdmin =', start);
  const build = new Function('parsePermissionKey', 'hasPermission', source.slice(start, end) + '\nreturn hasPermissionKey;');
  const parsed = () => ({ module: 'Estoque', section: 'Produto', action: 'editar' });
  assert.equal(build(parsed, () => true)('Estoque.Produto.editar'), true);
  assert.equal(build(parsed, () => 'true')('Estoque.Produto.editar'), false);
  assert.equal(build(parsed, () => { throw Error('indisponível'); })('Estoque.Produto.editar'), false);
  assert.equal(build(() => { throw Error('chave inválida'); }, () => true)('inválida'), false);
});
