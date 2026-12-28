import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { clienteLocalBatchRemainder } from './clienteLocalBatchRemainder.js';

const wiring = "    authorization: { guard: rbacGuard, moduleName: 'Cadastros', section: 'setor_atividade' },\n";

/** Peel only the Setor authorization wiring, retaining the entire prior app. */
// Exact #1156 wiring. Historical route checks compare the complete remaining source.
const accessManagementWiring = [
  "import { mountIaContextualRoutes } from './api/iaContextualRoutes.js';\nimport { IaContextualService, type IaProvider } from './services/iaContextualService.js';\nimport { readAccessMembershipOverview } from './services/accessMembershipOverview.js';\nimport { mountAccessMembershipRoutes } from './api/accessMembershipRoutes.js';\n",
  "  accessReviewProvider?: Required<Pick<IaProvider, 'explainAccessReview'>>;\n",
  "  if (!useMemory && config.erpEnv === 'hml' && config.authMode === 'supabase_user' && options.tenantContextEnabled === true) {\n    mountAccessMembershipRoutes(app, db, rbacGuard, config.accessMembershipProvisioningEnabled === true);\n    if (options.accessReviewProvider) {\n      const service = new IaContextualService(auditRepo, tenantGuard, rbacGuard, options.accessReviewProvider,\n        ctx => db.withTransaction(async executor => {\n          await rbacGuard.assertAllowed(ctx, 'Sistema', ['Controle de Acesso'], 'visualizar', { allowGlobalWildcard: false, executor });\n          await rbacGuard.assertAllowed(ctx, 'IA', 'acessos_revisao', 'visualizar', { allowGlobalWildcard: false, executor });\n          return readAccessMembershipOverview(executor, ctx);\n        }, { readOnlySnapshot: true }));\n      mountIaContextualRoutes(app, service, true);\n    }\n  }\n",
];

export function accessManagementRemainder(file, text) {
  if (file === 'server/src/app.ts' && /mountAccessMembershipRoutes|accessReviewProvider|readAccessMembershipOverview/.test(text)) {
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    if (text.includes('accessReviewPath')) {
      const cacheWiring = [
        "  if (options.accessReviewProvider) {",
        "    app.post(accessReviewPath, (_req, res, next) => {",
        "      res.setHeader('Cache-Control', 'no-store');",
        "      next();",
        "    });",
        "  }",
        "",
      ].join(eol);
      assert.equal(text.split(cacheWiring).length, 2, 'exact opt-in access review cache wiring');
      text = text.replace(cacheWiring, '').replace(
        "import { accessReviewPath, mountIaContextualRoutes }",
        "import { mountIaContextualRoutes }",
      );
    }
    for (const hunk of accessManagementWiring) {
      const exact = hunk.replaceAll('\n', eol);
      assert.equal(text.split(exact).length, 2, 'exact opt-in access management wiring');
      text = text.replace(exact, '');
    }
  }
  return text;
}

export function setorRbacRemainder(file, text) {
  text = accessManagementRemainder(file, text);
  if (file === 'server/src/app.ts' && /mountSupplierSettlementHistoryRead|supplierSettlementHistoryEnabled/.test(text)) {
    const wire = [
      "import { mountSupplierSettlementHistoryRead } from './api/supplierSettlementHistoryRead.js';",
      '  supplierSettlementHistoryEnabled?: boolean;',
      "  if (!useMemory && config.erpEnv === 'hml' && config.authMode === 'supabase_user' && options.tenantContextEnabled === true && options.supplierSettlementHistoryEnabled === true) mountSupplierSettlementHistoryRead(app, db, rbacGuard);",
    ];
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    for (const line of wire) {
      const exact = eol + line + eol;
      assert.equal(text.split(exact).length, 2, 'exact opt-in supplier history wiring');
      text = text.replace(exact, eol);
    }
  }
  if (file === 'server/src/app.ts' && /mountPedidoFinanceiroRoutes|pedidoFinanceiroEnabled/.test(text)) {
    const wire = [
      "import { mountPedidoFinanceiroRoutes } from './api/pedidoFinanceiroRoutes.js';",
      '  pedidoFinanceiroEnabled?: boolean;',
      "  if (!useMemory && config.authMode === 'supabase_user' && options.tenantContextEnabled === true && options.pedidoFinanceiroEnabled === true) mountPedidoFinanceiroRoutes(app, db, rbacGuard);",
    ];
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    for (const line of wire) {
      const exact = eol + line + eol;
      assert.equal(text.split(exact).length, 2, 'exact opt-in financial wiring');
      text = text.replace(exact, eol);
    }
  }
  if (file === 'server/src/app.ts' && text.includes('mountLegacyClientReviewRead')) {
    const reviewed = [
      "import { mountLegacyClientReviewRead } from './api/legacyClientReviewRoute.js';",
      "  if (!useMemory && config.authMode === 'supabase_user' && options.tenantContextEnabled === true) mountLegacyClientReviewRead(app, db, rbacGuard);",
    ];
    for (const line of reviewed) {
      const match = new RegExp('^' + line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\r?\\n', 'gm');
      assert.equal([...text.matchAll(match)].length, 1, `${file}: exact authenticated review wiring`);
      text = text.replace(match, '');
    }
  }
  text = clienteLocalBatchRemainder(file, text);
  if (file !== 'server/src/app.ts' || !text.includes('authorization:')) return text;
  const source = text.replace(/\r\n/g, '\n');
  assert.equal(source.split(wiring).length, 2, 'exact Setor RBAC wiring count');
  const before = source.replace(wiring, '');
  assert.equal(createHash('sha256').update(before).digest('hex'),
    '02beb8fa89e094d2ba47af98550818caebb4b8488ce14498788aa4c0f37186ae',
    'entire app before Setor RBAC');
  return text.includes('\r\n') ? before.replace(/\n/g, '\r\n') : before;
}
