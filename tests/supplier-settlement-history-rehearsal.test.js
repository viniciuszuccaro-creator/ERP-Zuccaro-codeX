import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { authorizeSupplierHistory, bindSupplierSettlementHmlWrite, bindSupplierSettlementHmlPreflight, bindSupplierSettlementRehearsal, verifySupplierHistoryLinks } from '../scripts/legado/supplier-settlement-history-rehearsal.mjs';

const groupId = '11111111-1111-4111-8111-111111111111';
const empresaId = '22222222-2222-4222-8222-222222222222';
const actorId = '33333333-3333-4333-8333-333333333333';

function fixture(options = {}) {
  const bytes = Buffer.from(JSON.stringify({
    kind: 'legacy-supplier-settlement-history-review', executable: false,
    createsPayable: false, confirmsPayment: false, sourceArchiveSha256: 'a'.repeat(64),
    destination: { groupId, schema: 'history_test' }, count: 1,
    rows: [{ empresaId, classe: 'BAIXA_HISTORICA_SEM_COMPROVANTE',
      relatorio: 1, fornecedor: 2, nota: 3, dataBaixa: 4, sequenciaHex: '31', valor: '12.30' }],
    ...options.manifest,
  }));
  const expectedSha = createHash('sha256').update(bytes).digest('hex');
  let archived = 0;
  const calls = [];
  const targetPin = { cluster_id: '12345', database_oid: '123', schema_oid: '456', role: 'history_runner' };
  let probes = 0;
  const q = { query: async (text, args) => {
    if (text.includes('current_database()')) {
      assert.match(text, /current_schemas\(false\)::text\[\] AS schemas/);
      return { rows: [{
      db: options.database ?? 'erp_history_rehearsal', schema: 'history_test', restricted: true, can_login: options.canLogin ?? true,
      ...targetPin, login: targetPin.role, schemas: ['history_test', 'pg_catalog'],
      ...(++probes === 2 && options.drift ? options.drift : {}),
      }] };
    }
    if (text.includes('LEFT JOIN fornecedores')) {
      calls.push('verify-links');
      return { rows: [{ ordinal: 1, supplierId: options.supplierId }] };
    }
    if (options.expectedRows && text.includes('legacy_supplier_settlement_history')) {
      assert.equal(args[3], expectedSha);
      assert.deepEqual(JSON.parse(args[4]), options.expectedRows);
    }
    if (text.includes('AS occupied')) {
      calls.push('read-history');
      if (options.expectedRows) assert.deepEqual(JSON.parse(args[4]), options.expectedRows);
      return { rows: [{ existing: options.replay ? 1 : 0, occupied: options.conflict || options.replay ? 1 : 0 }] };
    }
    if (text.includes('INSERT INTO')) { calls.push('insert'); return { rowCount: options.replay ? 0 : 1 }; }
    if (text.includes('UPDATE legacy_supplier_settlement_history h SET archived=true')) {
      calls.push('archive');
      archived = 1;
      return { rowCount: 1 };
    }
    if (text.includes('FILTER')) return { rows: [{ n: options.conflict ? 0 : 1, archived }] };
    return {};
  } };
  return { calls, input: { bytes, targetPin, expectedSha,
    ctx: { groupId, empresaId, actorId },
    db: { withTenantContext: (_, fn) => fn(), withTransaction: fn => fn(q) },
    authorize: async (_, mode, tx) => { assert.equal(tx, q); calls.push(mode); },
    audit: { append: async (entry, tx) => { assert.equal(tx, q); assert.equal(entry.actorId, actorId); calls.push(entry.action); } },
  } };
}

test('rejects a changed hash, payable manifest, or non-rehearsal database', async () => {
  const { input } = fixture();
  assert.throws(() => bindSupplierSettlementRehearsal({ ...input, expectedSha: 'b'.repeat(64) }), /HISTORY_SCOPE_OR_HASH/);
  assert.throws(() => bindSupplierSettlementRehearsal(fixture({ manifest: { createsPayable: true } }).input), /HISTORY_INVALID_MANIFEST/);
  const live = fixture({ database: 'hml344_restore_20261104' });
  await assert.rejects(bindSupplierSettlementRehearsal(live.input)({ mode: 'apply' }), /HISTORY_REHEARSAL_DESTINATION_REQUIRED/);
  assert.deepEqual(live.calls, []);
});

for (const mode of ['apply', 'preflight']) {
  for (const field of ['relatorio', 'fornecedor', 'nota', 'dataBaixa']) {
    test(`${mode} rejects an overflowing ${field} in row two before the first transaction`, async () => {
      const first = JSON.parse(fixture().input.bytes).rows[0];
      first.supplierLink = { sourceSupplier: first.fornecedor, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId };
      const second = { ...first, sequenciaHex: '32', [field]: 2147483648 };
      second.supplierLink = { ...first.supplierLink, sourceSupplier: second.fornecedor };
      const { input, calls } = fixture({ manifest: { count: 2, rows: [first, second] }, supplierId: actorId });
      input.db.withTransaction = () => assert.fail('overflow opened a transaction');
      const checkpoints = [];
      await assert.rejects(bindSupplierSettlementRehearsal(input)({
        mode, batchSize: 1, onCommitted: c => checkpoints.push(c),
      }), /HISTORY_INVALID_MANIFEST/);
      assert.deepEqual(calls, []);
      assert.deepEqual(checkpoints, []);
    });
  }

  test(`${mode} accepts the PostgreSQL integer maximum without changing the snapshot`, async () => {
    const max = 2147483647;
    const rows = [{ ...JSON.parse(fixture().input.bytes).rows[0],
      relatorio: max, fornecedor: max, nota: max, dataBaixa: max,
      supplierLink: { sourceSupplier: max, sourceSystem: 'EXETPS', legacyCode: String(max), supplierId: actorId } }];
    const { input } = fixture({ manifest: { rows }, supplierId: actorId, expectedRows: rows });
    assert.deepEqual(await bindSupplierSettlementRehearsal(input)({ mode, batchSize: 1 }),
      mode === 'apply' ? { processed: 1, changed: 1 } : { processed: 1, existing: 0, pending: 1 });
  });
}

test('reverse can archive the first committed block of an old partial run with the original manifest hash', async () => {
  const first = JSON.parse(fixture().input.bytes).rows[0];
  const rows = [first, { ...first, sequenciaHex: '32', relatorio: 2147483648 }];
  const { input, calls } = fixture({ manifest: { count: 2, rows }, expectedRows: [first] });
  const checkpoints = [];
  await assert.rejects(bindSupplierSettlementRehearsal(input)({ mode: 'reverse', batchSize: 1, onCommitted: c => {
    checkpoints.push(c);
    throw new Error('INTERRUPTED_AFTER_COMMIT');
  } }), /INTERRUPTED_AFTER_COMMIT/);
  assert.deepEqual(checkpoints, [{ offset: 0, changed: 1 }]);
  assert.deepEqual(calls, ['reverse', 'archive', 'inactivate']);
});

test('fails closed before authorizing the next batch when its destination changes', async () => {
  const row = { empresaId, classe: 'BAIXA_HISTORICA_SEM_COMPROVANTE',
    relatorio: 1, fornecedor: 2, nota: 3, dataBaixa: 4, sequenciaHex: '31', valor: '12.30' };
  for (const drift of [{ cluster_id: '999' }, { database_oid: '999' }, { schema_oid: '999' },
    { login: 'other' }, { schemas: ['history_test', 'public', 'pg_catalog'] }]) {
    const { input, calls } = fixture({ drift, manifest: { count: 2, rows: [row, { ...row, relatorio: 2 }] } });
    const run = bindSupplierSettlementRehearsal(input);
    const checkpoints = [];
    await assert.rejects(run({ mode: 'apply', batchSize: 1, onCommitted: c => checkpoints.push(c) }),
      /HISTORY_REHEARSAL_DESTINATION_REQUIRED/);
    assert.deepEqual(checkpoints, [{ offset: 0, changed: 1 }]);
    assert.deepEqual(calls, ['apply', 'insert', 'create']);
  }
});

test('authorizes and audits changed batches, but not replay or conflict', async () => {
  const fresh = fixture();
  assert.deepEqual(await bindSupplierSettlementRehearsal(fresh.input)({ mode: 'apply' }), { processed: 1, changed: 1 });
  assert.deepEqual(fresh.calls, ['apply', 'insert', 'create']);
  const replay = fixture({ replay: true });
  assert.deepEqual(await bindSupplierSettlementRehearsal(replay.input)({ mode: 'apply' }), { processed: 1, changed: 0 });
  assert.deepEqual(replay.calls, ['apply', 'insert']);
  const conflict = fixture({ conflict: true });
  await assert.rejects(bindSupplierSettlementRehearsal(conflict.input)({ mode: 'apply' }), /HISTORY_CONFLICT_OR_ARCHIVED/);
  assert.deepEqual(conflict.calls, ['apply', 'insert']);
});

test('resumes committed rows by source identity and confines writes to supplier history', async () => {
  const { input } = fixture();
  const manifest = JSON.parse(input.bytes);
  manifest.rows.push({ ...manifest.rows[0], sequenciaHex: '3032' });
  manifest.count = manifest.rows.length;
  const bytes = Buffer.from(JSON.stringify(manifest));
  const stored = new Map();
  const audits = [];
  const q = { query: async (sql, args) => {
    if (sql.includes('current_database()')) return { rows: [{
      db: 'erp_history_rehearsal', schema: 'history_test', restricted: true,
      ...input.targetPin, login: input.targetPin.role, schemas: ['history_test', 'pg_catalog'],
    }] };
    if (sql.includes('pg_advisory_xact_lock')) return {};
    assert.ok(sql.includes('legacy_supplier_settlement_history'));
    assert.doesNotMatch(sql, /contas_(?:pagar|receber)|saldo|pagamentos/i);
    assert.deepEqual(args.slice(0, 2), [groupId, empresaId]);
    const rows = JSON.parse(args[4]);
    const keyOf = row => [args[0], args[1], args[2], row.relatorio, row.sequenciaHex].join(':');
    if (sql.includes('INSERT INTO')) {
      let rowCount = 0;
      for (const row of rows) {
        const key = keyOf(row);
        if (stored.has(key)) continue;
        stored.set(key, row);
        rowCount++;
      }
      return { rowCount };
    }
    return { rows: [{ n: rows.filter(row => stored.has(keyOf(row))).length, archived: 0 }] };
  } };
  const bind = () => bindSupplierSettlementRehearsal({ ...input, bytes,
    expectedSha: createHash('sha256').update(bytes).digest('hex'),
    db: { withTenantContext: (_, fn) => fn(), withTransaction: fn => fn(q) },
    authorize: async () => {},
    audit: { append: async entry => audits.push(entry) },
  });
  await assert.rejects(bind()({ mode: 'apply', batchSize: 1, onCommitted: () => {
    throw new Error('INTERRUPTED_AFTER_COMMIT');
  } }), /INTERRUPTED_AFTER_COMMIT/);
  assert.equal(stored.size, 1);
  assert.deepEqual(await bind()({ mode: 'apply', batchSize: 1 }), { processed: 2, changed: 1 });
  assert.deepEqual(await bind()({ mode: 'apply', batchSize: 1 }), { processed: 2, changed: 0 });
  assert.equal(audits.length, 2);
  assert.equal(stored.size, 2);
});

test('checks exact supplier provenance and refuses missing or divergent master links', async () => {
  const links = [{ sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId }];
  const result = supplierId => ({ query: async (sql, args) => {
    assert.match(sql, /^SELECT/);
    assert.match(sql, /f.group_id=\$1/);
    assert.deepEqual(args, [groupId, JSON.stringify(links)]);
    return { rows: [{ ordinal: 1, supplierId }] };
  } });
  assert.equal(await verifySupplierHistoryLinks(result(actorId), groupId, links), 1);
  await assert.rejects(verifySupplierHistoryLinks(result(null), groupId, links), /LINK_MISMATCH/);
  await assert.rejects(verifySupplierHistoryLinks(result(empresaId), groupId, links), /LINK_MISMATCH/);
  await assert.rejects(verifySupplierHistoryLinks(result(actorId), groupId, [...links, ...links]), /LINK_DUPLICATE/);
  await assert.rejects(verifySupplierHistoryLinks(result(actorId), groupId, [{ ...links[0], legacyCode: 2 }]), /LINK_INVALID/);
});

test('validates manifest-bound supplier links before writing a batch', async () => {
  const row = { empresaId, classe: 'BAIXA_HISTORICA_SEM_COMPROVANTE', relatorio: 1,
    fornecedor: 2, nota: 3, dataBaixa: 4, sequenciaHex: '31', valor: '12.30',
    supplierLink: { sourceSupplier: 2, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId } };
  const manifest = { rows: [row] };
  const valid = fixture({ manifest, supplierId: actorId });
  await bindSupplierSettlementRehearsal(valid.input)({ mode: 'apply' });
  assert.deepEqual(valid.calls, ['apply', 'verify-links', 'insert', 'create']);
  const mismatch = fixture({ manifest, supplierId: null });
  await assert.rejects(bindSupplierSettlementRehearsal(mismatch.input)({ mode: 'apply' }), /LINK_MISMATCH/);
  assert.deepEqual(mismatch.calls, ['apply', 'verify-links']);
  const wrongOrigin = fixture({ manifest: { rows: [{ ...row, fornecedor: 3 }] } });
  assert.throws(() => bindSupplierSettlementRehearsal(wrongOrigin.input), /LINK_COVERAGE/);
  const divergentRows = fixture({ manifest: { count: 2, rows: [
    row, { ...row, sequenciaHex: '32', supplierLink: { ...row.supplierLink, supplierId: empresaId } },
  ] } });
  assert.throws(() => bindSupplierSettlementRehearsal(divergentRows.input), /LINK_MISMATCH/);
  assert.deepEqual(divergentRows.calls, []);

});


test('preflight reconciles exact history and verifies supplier links without writes or checkpoints', async () => {
  const manifest = JSON.parse(fixture().input.bytes);
  manifest.rows[0].supplierLink = { sourceSupplier: 2, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId };
  const runOptions = { mode: 'preflight', onCommitted: () => assert.fail('preflight checkpoint') };
  for (const replay of [false, true]) {
    const { input, calls } = fixture({ manifest, supplierId: actorId, replay });
    const transact = input.db.withTransaction;
    input.db.withTransaction = (fn, options) => {
      assert.deepEqual(options, { readOnlySnapshot: true });
      return transact(fn);
    };
    assert.deepEqual(await bindSupplierSettlementRehearsal(input)(runOptions), {
      processed: 1, existing: Number(replay), pending: Number(!replay),
    });
    assert.deepEqual(calls, ['apply', 'verify-links', 'read-history']);
  }

  const conflict = fixture({ manifest, supplierId: actorId, conflict: true });
  await assert.rejects(bindSupplierSettlementRehearsal(conflict.input)(runOptions), /HISTORY_CONFLICT_OR_ARCHIVED/);
  assert.deepEqual(conflict.calls, ['apply', 'verify-links', 'read-history']);
  await assert.rejects(bindSupplierSettlementRehearsal(fixture().input)(runOptions), /HISTORY_SUPPLIER_LINK_COVERAGE/);
});

test('preflight counts both UUID spellings of the same company and excludes another company', async () => {
  const company = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const manifest = JSON.parse(fixture().input.bytes);
  const row = { ...manifest.rows[0], empresaId: company,
    supplierLink: { sourceSupplier: 2, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId } };
  manifest.rows = [row, { ...row, empresaId: company.toUpperCase(), sequenciaHex: '32' },
    { ...row, empresaId, sequenciaHex: '33' }];
  manifest.count = manifest.rows.length;

  const valid = fixture({ manifest, supplierId: actorId });
  valid.input.ctx.empresaId = company;
  assert.deepEqual(await bindSupplierSettlementRehearsal(valid.input)({ mode: 'preflight' }),
    { processed: 2, existing: 0, pending: 2 });
  assert.deepEqual(valid.calls, ['apply', 'verify-links', 'read-history']);

  const divergent = fixture({ manifest: { ...manifest, rows: [
    row, { ...manifest.rows[1], supplierLink: { ...row.supplierLink, supplierId: empresaId } },
    manifest.rows[2],
  ] } });
  divergent.input.ctx.empresaId = company;
  assert.throws(() => bindSupplierSettlementRehearsal(divergent.input), /HISTORY_SUPPLIER_LINK_MISMATCH/);
  assert.deepEqual(divergent.calls, []);
});

test('rejects a company UUID supplied as an array before any transaction', () => {
  const manifest = JSON.parse(fixture().input.bytes);
  manifest.rows.push({ ...manifest.rows[0], empresaId: [empresaId], sequenciaHex: '32' });
  manifest.count = manifest.rows.length;
  const invalid = fixture({ manifest });
  invalid.input.db.withTransaction = () => assert.fail('invalid manifest must not open a transaction');
  assert.throws(() => bindSupplierSettlementRehearsal(invalid.input), /HISTORY_INVALID_MANIFEST/);
  assert.deepEqual(invalid.calls, []);
});

test('supplier UUID matches PostgreSQL lowercase output without rewriting the source link', async () => {
  const supplierId = 'abcdefab-abcd-4abc-8abc-abcdefabcdef';
  const link = { sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: supplierId.toUpperCase() };
  const original = JSON.stringify([link]);
  const result = id => ({ query: async (_, args) => {
    assert.deepEqual(args, [groupId, original]);
    return { rows: [{ ordinal: 1, supplierId: id }] };
  } });
  assert.equal(await verifySupplierHistoryLinks(result(supplierId), groupId, [link]), 1);
  for (const id of [null, [supplierId], actorId]) {
    await assert.rejects(verifySupplierHistoryLinks(result(id), groupId, [link]), /HISTORY_SUPPLIER_LINK_MISMATCH/);
  }
});

test('preflight matches mixed-case supplier UUIDs in one block and keeps literal snapshots', async () => {
  const supplierId = 'abcdefab-abcd-4abc-8abc-abcdefabcdef';
  const row = JSON.parse(fixture().input.bytes).rows[0];
  const link = { sourceSupplier: 2, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId };
  const rows = [{ ...row, supplierLink: link },
    { ...row, sequenciaHex: '32', supplierLink: { ...link, supplierId: supplierId.toUpperCase() } }];
  const { input, calls } = fixture({ manifest: { count: 2, rows }, supplierId, expectedRows: rows });
  assert.deepEqual(await bindSupplierSettlementRehearsal(input)({ mode: 'preflight' }),
    { processed: 2, existing: 0, pending: 2 });
  assert.deepEqual(calls, ['apply', 'verify-links', 'read-history']);
  for (const delta of [{ sourceSystem: 'exetps' }, { legacyCode: '2' }, { supplierId: actorId }]) {
    const changed = { ...rows[1], supplierLink: { ...link, ...delta } };
    const invalid = fixture({ manifest: { count: 2, rows: [rows[0], changed] } });
    assert.throws(() => bindSupplierSettlementRehearsal(invalid.input), /HISTORY_SUPPLIER_LINK_MISMATCH/);
  }
  for (const id of [null, [supplierId]]) {
    const invalid = fixture({ manifest: { rows: [{ ...row, supplierLink: { ...link, supplierId: id } }] } });
    assert.throws(() => bindSupplierSettlementRehearsal(invalid.input), /HISTORY_SUPPLIER_LINK_INVALID/);
  }
});

test('HML preflight checks physical destination before reading links and records no write', async () => {
  const manifest = JSON.parse(fixture().input.bytes);
  manifest.rows[0].supplierLink = { sourceSupplier: 2, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId };
  const database = 'hml_isolated_trial';
  const { input, calls } = fixture({ manifest, database, supplierId: actorId });
  const transact = input.db.withTransaction;
  input.db.withTransaction = (fn, options) => {
    assert.deepEqual(options, { readOnlySnapshot: true });
    return transact(q => fn({ query: (sql, args) => {
      if (sql.includes('to_regclass')) {
        assert.deepEqual(args, ['history_test']);
        calls.push('check-schema');
        return { rows: [{ present: false }] };
      }
      return q.query(sql, args);
    } }));
  };
  input.authorize = async (_, mode) => { calls.push(mode); };
  const targetPin = { ...input.targetPin, db: database, schema: 'history_test' };
  const run = bindSupplierSettlementHmlPreflight({ ...input, targetPin });
  await assert.rejects(run({ mode: 'apply' }), /HISTORY_HML_READ_ONLY/);
  assert.deepEqual(await run(), { processed: 1, existing: 0, pending: 1 });
  assert.deepEqual(calls, ['apply', 'verify-links', 'check-schema']);
  calls.length = 0;
  await assert.rejects(bindSupplierSettlementHmlPreflight({
    ...input, targetPin: { ...targetPin, database_oid: '999' },
  })(), /HISTORY_HML_DESTINATION_REQUIRED/);
  assert.deepEqual(calls, []);
});

test('HML write requires exact approval for mode, target, manifest, backup and access delta', async () => {
  const manifest = JSON.parse(fixture().input.bytes);
  manifest.rows[0].supplierLink = { sourceSupplier: 2, sourceSystem: 'EXETPS', legacyCode: '00002', supplierId: actorId };
  const db = 'hml_isolated_trial';
  const { input, calls } = fixture({ manifest, database: db, supplierId: actorId });
  const targetPin = { ...input.targetPin, db, schema: 'history_test' };
  const accessDeltaSha = 'c'.repeat(64);
  const backupSha = 'd'.repeat(64);
  const approvalBytes = Buffer.from(JSON.stringify({
    approved: true, target: targetPin, manifestSha256: input.expectedSha,
    accessDeltaSha256: accessDeltaSha, backupSha256: backupSha,
    actorId, groupId, empresaIds: [empresaId], mode: 'apply',
  }));
  const expectedApprovalSha = createHash('sha256').update(approvalBytes).digest('hex');
  const options = { ...input, targetPin, accessDeltaSha, backupSha, approvalBytes, expectedApprovalSha };
  assert.throws(() => bindSupplierSettlementHmlWrite({ ...options, expectedApprovalSha: 'e'.repeat(64) }),
    /HISTORY_HML_APPROVAL_REQUIRED/);
  for (const changes of [{ backupSha: 'e'.repeat(64) }, { accessDeltaSha: 'e'.repeat(64) },
    { targetPin: { ...targetPin, role: 'other' } }, { ctx: { ...input.ctx, empresaId: actorId } }]) {
    assert.throws(() => bindSupplierSettlementHmlWrite({ ...options, ...changes }), /HISTORY_HML_APPROVAL_SCOPE/);
  }
  const tenant = { async assertEmpresaInGroup(group, company) {
    assert.equal(group, groupId);
    assert.equal(company, empresaId);
  } };
  const rbac = { async assertAllowed(scope, module, section, action, policy) {
    assert.equal(scope.actorId, actorId);
    assert.equal(module, 'Financeiro');
    assert.equal(section, 'historico_baixas_fornecedores');
    assert.equal(policy.allowGlobalWildcard, false);
    assert.ok(policy.executor?.query);
    if (action !== 'visualizar') throw new Error('RBAC_DENIED');
  } };
  const authorize = (scope, mode, tx) => authorizeSupplierHistory({ tenant, rbac }, scope, mode, tx);
  await assert.rejects(bindSupplierSettlementHmlWrite({ ...options, authorize })({ mode: 'apply' }), /RBAC_DENIED/);
  assert.deepEqual(calls, []);
  const tx = { query() {} };
  await authorize(input.ctx, 'preflight', tx);
  await assert.rejects(authorize(input.ctx, 'reverse', tx), /RBAC_DENIED/);
  const run = bindSupplierSettlementHmlWrite(options);
  await assert.rejects(run({ mode: 'reverse' }), /HISTORY_HML_APPROVAL_SCOPE/);
  assert.deepEqual(calls, []);
  assert.deepEqual(await run({ mode: 'apply' }), { processed: 1, changed: 1 });
  assert.deepEqual(calls, ['apply', 'verify-links', 'insert', 'create']);
  const locked = fixture({ manifest, database: db, supplierId: actorId, canLogin: false });
  await assert.rejects(bindSupplierSettlementHmlWrite({ ...options, ...locked.input, targetPin })({ mode: 'apply' }),
    /HISTORY_HML_DESTINATION_REQUIRED/);
  assert.deepEqual(locked.calls, []);
});
