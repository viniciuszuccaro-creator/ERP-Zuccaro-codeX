import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  normalizeSecurityConfig,
  validateSecurityConfig,
} from '../src/components/sistema/configuracao-seguranca/configuracaoSegurancaPolicy.js';

test('security configuration keeps safe defaults and rejects weak policies', () => {
  const defaults = normalizeSecurityConfig({});
  assert.equal(defaults.jwt_ativo, true);
  assert.equal(defaults.politica_senha.tamanho_minimo, 8);
  assert.deepEqual(validateSecurityConfig(defaults), []);

  const weak = normalizeSecurityConfig({
    jwt_validade_access_minutos: 1,
    tentativas_login_max: 1,
    politica_senha: { tamanho_minimo: 4 },
  });
  assert.equal(validateSecurityConfig(weak).length, 3);
});

test('operational audit call sites no longer swallow AuditLog failures', async () => {
  const sanitizer = await readFile(new URL('../src/components/lib/sanitizeOnWrite.jsx', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../src/components/lib/uiAudit.jsx', import.meta.url), 'utf8');
  const local = await readFile(new URL('../src/api/localBase44Client.js', import.meta.url), 'utf8');
  const caixa = await readFile(new URL('../src/components/financeiro/CaixaCentralLiquidacao.jsx', import.meta.url), 'utf8');
  const cobranca = await readFile(new URL('../src/components/financeiro/GerarCobrancaModal.jsx', import.meta.url), 'utf8');
  const link = await readFile(new URL('../src/components/financeiro/GeradorLinkPagamento.jsx', import.meta.url), 'utf8');
  const liquidar = await readFile(new URL('../src/components/financeiro/caixa-central/LiquidarReceberPagar.jsx', import.meta.url), 'utf8');
  const seguranca = await readFile(new URL('../src/components/sistema/ConfiguracaoSeguranca.jsx', import.meta.url), 'utf8');
  const senhaTab = await readFile(new URL('../src/components/sistema/configuracao-seguranca/PasswordSecurityTab.jsx', import.meta.url), 'utf8');
  const pedido = await readFile(new URL('../src/components/comercial/pedido/PedidoTabsContainer.jsx', import.meta.url), 'utf8');
  const events = await readFile(new URL('../base44/functions/auditEntityEvents/entry.ts', import.meta.url), 'utf8');
  const invite = await readFile(new URL('../base44/functions/adminInviteUser/entry.ts', import.meta.url), 'utf8');
  const inviteUi = await readFile(new URL('../src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx', import.meta.url), 'utf8');
  const exportAco = await readFile(new URL('../base44/functions/exportEstoqueAco/entry.ts', import.meta.url), 'utf8');
  const emitirBoleto = await readFile(new URL('../base44/functions/emitirBoleto/entry.ts', import.meta.url), 'utf8');
  const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const stock = await readFile(new URL('../base44/functions/applyOrderStockMovements/entry.ts', import.meta.url), 'utf8');
  const upsert = await readFile(new URL('../base44/functions/upsertConfig/entry.ts', import.meta.url), 'utf8');
  const cnpj = await readFile(new URL('../base44/functions/ConsultarCNPJ/entry.ts', import.meta.url), 'utf8');
  const portal = await readFile(new URL('../base44/functions/portalToken/entry.ts', import.meta.url), 'utf8');
  const whatsapp = await readFile(new URL('../base44/functions/onEntityWhatsappNotify/entry.ts', import.meta.url), 'utf8');
  const security = await readFile(new URL('../base44/functions/securityAlerts/entry.ts', import.meta.url), 'utf8');
  const layout = await readFile(new URL('../src/Layout.jsx', import.meta.url), 'utf8');
  const liqUi = await readFile(new URL('../src/components/financeiro/AuditoriaLiquidacoes.jsx', import.meta.url), 'utf8');
  const formasUi = await readFile(new URL('../src/components/financeiro/AuditoriaFormasPagamento.jsx', import.meta.url), 'utf8');

  assert.match(sanitizer, /SENSITIVE_AUDIT_KEY/);
  assert.match(sanitizer, /protegido: true/);
  assert.match(sanitizer, /linha_digitavel/);
  assert.match(ui, /persistOperationalAudit/);
  assert.match(ui, /Falha ao persistir auditoria operacional/);
  assert.match(local, /sanitizeAuditPayload\(before\)/);
  assert.match(local, /correlacao_id/);
  assert.match(caixa, /persistOperationalAudit/);
  assert.match(cobranca, /persistOperationalAudit/);
  assert.match(link, /persistOperationalAudit/);
  assert.match(liquidar, /persistOperationalAudit/);
  assert.match(seguranca, /persistOperationalAudit/);
  assert.match(seguranca, /<PasswordSecurityTab/);
  assert.match(senhaTab, /Seguranca\.bruteforce\.bloquearIpSuspeito/);
  assert.doesNotMatch(caixa, /catch \{\}/);
  assert.doesNotMatch(cobranca, /catch \{\}/);
  assert.doesNotMatch(link, /catch \{\}/);
  assert.doesNotMatch(liquidar, /catch \{\}/);
  assert.doesNotMatch(seguranca, /catch \{\}/);
  assert.match(pedido, /Nao foi possivel validar credito/);
  assert.match(events, /protegido: true/);
  assert.match(events, /Falha ao registrar auditoria/);
  assert.match(events, /ok: false, skipped: true/);
  assert.match(events, /group_id: group_id \|\| null/);
  assert.doesNotMatch(invite, /catch \{\}/);
  assert.match(invite, /requireEntityGuard/);
  assert.match(invite, /section: 'Controle de Acesso'/);
  assert.match(invite, /action: 'criar'/);
  assert.match(invite, /Empresa fora do grupo informado/);
  assert.match(invite, /email_hash/);
  assert.doesNotMatch(invite, /dados_novos:\s*\{\s*email,/);
  assert.match(invite, /asServiceRole\.entities\.AuditLog\.create/);
  assert.match(inviteUi, /functions\.invoke\("adminInviteUser"/);
  assert.doesNotMatch(inviteUi, /base44\.users\.inviteUser/);
  assert.match(local, /case 'adminInviteUser'/);
  assert.match(local, /section: 'Controle de Acesso'/);
  assert.match(local, /const user = await entities\.User\.create/);
  assert.doesNotMatch(exportAco, /catch \{\}/);
  assert.match(exportAco, /group_id: groupId/);
  assert.match(exportAco, /Falha ao registrar auditoria da exportacao/);
  assert.equal(packageJson.dependencies.jspdf, '^4.2.1');
  assert.match(exportAco, /npm:jspdf@4\.2\.1/);
  assert.match(emitirBoleto, /npm:jspdf@4\.2\.1/);
  assert.doesNotMatch(stock, /catch \(_\) \{\}/);
  assert.match(stock, /Falha ao auditar bloqueio RBAC/);
  assert.match(upsert, /Falha ao auditar update por ID/);
  assert.match(upsert, /Falha ao auditar update por chave/);
  assert.match(upsert, /Falha ao auditar criacao de config/);
  assert.doesNotMatch(cnpj, /catch \(_\) \{\}/);
  assert.match(cnpj, /group_id: groupIdCtx/);
  assert.doesNotMatch(portal, /catch \{\}/);
  assert.match(portal, /Falha ao auditar/);
  assert.doesNotMatch(whatsapp, /\}\s*catch \{\}/);
  assert.match(security, /if \(!gid \|\| gid !== groupId\) return false/);
  assert.match(security, /adminInGroup/);
  assert.match(layout, /filterInContext\('AuditLog'/);
  assert.match(layout, /group_id: grupoAtual\?\.id \|\| empresaAtual\?\.group_id/);
  assert.match(liqUi, /filterInContext\('AuditLog'/);
  assert.doesNotMatch(liqUi, /base44\.entities\.AuditLog\.filter/);
  assert.match(formasUi, /filterInContext\('AuditLog'/);
  assert.doesNotMatch(formasUi, /FormaPagamento\.list\(\)/);
});

test('layout audits React Query v5 cache failures without exposing request payloads', async () => {
  const layout = await readFile(new URL('../src/Layout.jsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/components/layout/AppLayoutShell.jsx', import.meta.url), 'utf8');

  assert.match(layout, /getQueryCache\(\)\.subscribe/);
  assert.match(layout, /getMutationCache\(\)\.subscribe/);
  assert.match(layout, /auditCacheError\(event\.action\.error, 'query'\)/);
  assert.doesNotMatch(layout, /event\.query\.queryHash/);
  assert.match(layout, /event\.mutation\.mutationId/);
  assert.match(layout, /AppLayoutShell/);
  assert.doesNotMatch(layout, /auditCacheError\([^\n]+queryKey/);
  assert.match(shell, /section=\{null\}/);
  assert.match(shell, /className="min-h-screen h-full flex w-full/);
});

test('sidebar keeps its public controls typed after internal decomposition', async () => {
  const sidebar = await readFile(new URL('../src/components/ui/sidebar.jsx', import.meta.url), 'utf8');
  const context = await readFile(new URL('../src/components/ui/sidebar-context.jsx', import.meta.url), 'utf8');
  const menu = await readFile(new URL('../src/components/ui/sidebar-menu.jsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/components/layout/AppLayoutShell.jsx', import.meta.url), 'utf8');

  assert.match(sidebar, /SIDEBAR_COOKIE_NAME/);
  assert.match(sidebar, /SIDEBAR_KEYBOARD_SHORTCUT/);
  assert.match(sidebar, /SidebarMenuButton,/);
  assert.match(context, /useSidebar must be used within a SidebarProvider/);
  assert.match(menu, /sidebarMenuButtonVariants/);
  assert.match(menu, /TooltipContent/);
  assert.match(shell, /<SidebarProvider>/);
  assert.doesNotMatch(shell, /ComponentType<any>/);
});

test('error audit preserves diagnostic categories without persisting raw error text or stack', async () => {
  const worker = await readFile(new URL('../base44/functions/auditError/entry.ts', import.meta.url), 'utf8');
  const start = worker.indexOf('const ERROR_LABELS');
  const end = worker.indexOf('// Centraliza', start);
  assert.ok(start >= 0 && end > start);
  const summarize = new Function(worker.slice(start, end) + '\nreturn summarizeError;')();
  const fixture = {
    message: 'erro com informação privada',
    stack: 'stack com informação privada',
    metadata: { source: 'query', status: 403, reason: { detail: 'informação privada' } },
  };
  assert.deepEqual(summarize(fixture), {
    source: 'query', status: 403, messageLength: fixture.message.length, stackLength: fixture.stack.length,
  });
  assert.equal(summarize({ metadata: { source: 'informação privada' } }).source, null);
  assert.doesNotMatch(worker, /descricao:.*body\?\.message|dados_novos:.*body\?\.stack/);
});

test('error audit writes only after verifying the requested tenant membership', async () => {
  const { validateGuardContext } = await import('../base44/functions/_lib/security/entityGuardPolicy/entry.ts');
  const { evaluateMfaScopeAccess } = await import('../base44/functions/_lib/security/totpVerificationPolicy/entry.ts');
  const source = await readFile(new URL('../base44/functions/auditError/entry.ts', import.meta.url), 'utf8');
  const writes = [];
  let handler;
  const entities = {
    GrupoEmpresarial: { filter: async ({ id }) => [{ id }] },
    Empresa: { filter: async ({ id }) => [{ id, group_id: id === 'elsewhere' ? 'g2' : 'g1' }] },
    AuditLog: { create: async record => writes.push(record) },
  };
  new Function('createClientFromRequest', 'validateGuardContext', 'evaluateMfaScopeAccess', 'Deno',
    source.slice(source.indexOf('const ERROR_LABELS')))(
    () => ({ auth: { me: async () => ({ id: 'actor', grupo_atual_id: 'g1', empresa_atual_id: 'e1' }) }, asServiceRole: { entities } }),
    validateGuardContext, evaluateMfaScopeAccess, { serve: callback => { handler = callback; } },
  );
  const send = (body) => handler(new Request('http://example.test', { method: 'POST', body: JSON.stringify(body) }));
  assert.equal((await send({ group_id: 'g2' })).status, 403);
  assert.equal((await send({ group_id: 'g1', empresa_id: 'elsewhere' })).status, 403);
  assert.equal((await send({ group_id: 'g1', empresa_id: { id: 'e1' } })).status, 400);
  assert.equal(writes.length, 0);
  assert.equal((await send({ group_id: 'g1', empresa_id: 'e1' })).status, 200);
  assert.equal(writes[0].group_id, 'g1');
  assert.equal(writes[0].empresa_id, 'e1');
});

test('layout requires a persisted audit receipt and rejects the local simulation receipt', async () => {
  const layout = await readFile(new URL('../src/Layout.jsx', import.meta.url), 'utf8');
  const start = layout.indexOf('async function sendLayoutErrorAudit(');
  const end = layout.indexOf('const navigationItems', start);
  assert.ok(start >= 0 && end > start);
  const build = new Function('base44', layout.slice(start, end) + '\nreturn sendLayoutErrorAudit;');
  const results = [{ data: { ok: true, local: true } }, { data: { ok: false } }, { data: { ok: true } }];
  const calls = [];
  const send = build({
    auth: { isAuthenticated: async () => true },
    functions: { invoke: async (name, payload) => { calls.push([name, payload]); return results.shift(); } },
  });
  const payload = { metadata: { source: 'query' } };
  await assert.rejects(send(payload), /não confirmou a gravação/);
  await assert.rejects(send(payload), /não confirmou a gravação/);
  await assert.doesNotReject(send(payload));
  assert.deepEqual(calls, Array.from({ length: 3 }, () => ['auditError', payload]));
});

test('layout discards an audit event if its context changes during authentication', async () => {
  const layout = await readFile(new URL('../src/Layout.jsx', import.meta.url), 'utf8');
  const start = layout.indexOf('async function sendLayoutErrorAudit(');
  const end = layout.indexOf('const navigationItems', start);
  const build = new Function('base44', layout.slice(start, end) + '\nreturn sendLayoutErrorAudit;');
  let resolveAuthentication;
  let invocations = 0;
  const auth = new Promise(resolve => { resolveAuthentication = resolve; });
  const send = build({
    auth: { isAuthenticated: () => auth },
    functions: { invoke: async () => { invocations++; return { data: { ok: true } }; } },
  });
  let isCurrent = true;
  const pending = send({ group_id: 'original' }, () => isCurrent);
  isCurrent = false;
  resolveAuthentication(true);
  await pending;
  assert.equal(invocations, 0);
});

test('convite Base44 consulta a empresa exata depois de autorizar e antes de enviar', async () => {
  const source = await readFile(new URL('../base44/functions/adminInviteUser/entry.ts', import.meta.url), 'utf8');
  const { normalizeInvitationEmail } = await import('../base44/functions/_lib/security/guardCallPolicy/invitationEmail.js');
  const { completeGuardCallScope } = await import('../base44/functions/_lib/security/guardCallPolicy/entry.ts');
  const effects = [];
  let companyGroup = 'g';
  let denied = false;
  let receipt;
  let handler;
  const base44 = {
    auth: { me: async () => ({ id: 'operator' }) },
    users: { inviteUser: async () => { effects.push('invite'); return receipt; } },
    asServiceRole: { entities: {
      Empresa: { filter: async (...args) => {
        assert.deepEqual(args, [{ id: 'e' }, undefined, 1]);
        effects.push('company');
        return [{ id: 'e', grupo_id: companyGroup }];
      } },
      AuditLog: { create: async () => { effects.push('audit'); } },
    } },
  };
  new Function('Deno', 'createClientFromRequest', 'completeGuardCallScope', 'requireEntityGuard', 'normalizeInvitationEmail',
    source.replace(/^import .*\n/gm, ''))(
    { serve: (fn) => { handler = fn; } }, () => base44, completeGuardCallScope, async () => {
      effects.push('guard');
      return denied ? new Response(null, { status: 403 }) : null;
    }, normalizeInvitationEmail,
  );
  const run = () => handler(new Request('https://example.test/invite', {
    method: 'POST', body: JSON.stringify({ email: 'fixture@example.test', group_id: 'g', empresa_id: 'e' }),
  }));
  assert.equal((await run()).status, 200);
  assert.deepEqual(effects.splice(0), ['guard', 'company', 'invite', 'audit']);
  for (const refusal of [false, { ok: false }, { success: false, error: 'internal fixture' }]) {
    receipt = refusal;
    const response = await run();
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'O serviço recusou o convite' });
    assert.deepEqual(effects.splice(0), ['guard', 'company', 'invite']);
  }
  companyGroup = 'outro';
  assert.equal((await run()).status, 403);
  assert.deepEqual(effects.splice(0), ['guard', 'company']);
  denied = true;
  assert.equal((await run()).status, 403);
  assert.deepEqual(effects, ['guard']);
});
