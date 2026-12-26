import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { authorizeSupplierHistory, bindSupplierSettlementHmlWrite } from './supplier-settlement-history-rehearsal.mjs';

let pool;
try {
  const [mode, manifestPath, pinPath, approvalPath, expectedApprovalSha] = process.argv.slice(2);
  const databaseUrl = process.env.SUPPLIER_HISTORY_DATABASE_URL;
  if (process.argv.length !== 7 || !['apply', 'reverse'].includes(mode)
      || !/^[a-f0-9]{64}$/.test(expectedApprovalSha) || !/^postgres(?:ql)?:\/\//.test(databaseUrl ?? '')) {
    throw new Error('HISTORY_HML_WRITE_ARGUMENTS');
  }
  const [bytes, pinText, approvalBytes] = await Promise.all([
    readFile(manifestPath), readFile(pinPath, 'utf8'), readFile(approvalPath),
  ]);
  const { targetPin, ctx, manifestSha256: expectedSha, accessDeltaSha256: accessDeltaSha, backupSha256: backupSha } =
    JSON.parse(pinText);
  if (typeof targetPin?.schema !== 'string' || !/^[a-z_][a-z0-9_]{0,62}$/.test(targetPin.schema)
      || !ctx || typeof ctx !== 'object') {
    throw new Error('HISTORY_HML_WRITE_PIN_INVALID');
  }
  const require = createRequire(new URL('../../server/package.json', import.meta.url));
  const { Pool } = require('pg');
  const { createPoolDbClient } = await import('../../server/dist/db/client.js');
  const { PostgresRbacGuard } = await import('../../server/dist/db/rbacGuard.js');
  const { PostgresTenantGuard } = await import('../../server/dist/db/tenantGuard.js');
  const { PostgresAuditRepository } = await import('../../server/dist/audit/auditRepository.js');
  pool = new Pool({ connectionString: databaseUrl, max: 1, connectionTimeoutMillis: 5000,
    options: `-c search_path=${targetPin.schema},pg_catalog -c statement_timeout=30000 -c lock_timeout=3000` });
  const db = createPoolDbClient(pool);
  const tenant = new PostgresTenantGuard(db);
  const rbac = new PostgresRbacGuard(db);
  const run = bindSupplierSettlementHmlWrite({
    db, audit: new PostgresAuditRepository(db), ctx, bytes, expectedSha, targetPin,
    approvalBytes, expectedApprovalSha, accessDeltaSha, backupSha,
    authorize: (scope, actionMode, tx) => authorizeSupplierHistory({ tenant, rbac }, scope, actionMode, tx),
  });
  const result = await run({ mode });
  console.log(JSON.stringify({ status: 'HISTORY_HML_WRITE_COMPLETE', mode, manifestSha256: expectedSha, ...result }));
} catch (error) {
  const reason = [error?.message, error?.code].find(value => typeof value === 'string'
    && /^(?:HISTORY_[A-Z_]+|TENANT_MISMATCH|[A-Z0-9]{5})$/.test(value));
  console.error(reason ?? 'HISTORY_HML_WRITE_FAILED');
  process.exitCode = 1;
} finally {
  await pool?.end();
}
