import { createHash } from 'node:crypto';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const isUuid = value => typeof value === 'string' && uuid.test(value);
const digest = /^[a-f0-9]{64}$/;
const historyClass = 'BAIXA_HISTORICA_SEM_COMPROVANTE';
const pgIntMax = 2_147_483_647;
const entity = 'LegacySupplierSettlementHistory';

export async function authorizeSupplierHistory({ tenant, rbac }, scope, mode, tx) {
  const actions = { preflight: 'visualizar', apply: 'importar', reverse: 'estornar' };
  if (!Object.hasOwn(actions, mode)) throw new Error('HISTORY_HML_AUTHORIZATION_MODE');
  await tenant.assertEmpresaInGroup(scope.groupId, scope.empresaId, tx);
  await rbac.assertAllowed(scope, 'Financeiro', 'historico_baixas_fornecedores', actions[mode],
    { allowGlobalWildcard: false, executor: tx });
}

// O cruzamento aprovado carrega o código literal e o UUID esperado, por Grupo.
export async function verifySupplierHistoryLinks(q, groupId, links) {
  if (typeof groupId !== 'string' || !uuid.test(groupId) || !Array.isArray(links) || !links.length
      || links.some(link => !link || typeof link.sourceSystem !== 'string' || !link.sourceSystem.trim()
        || typeof link.legacyCode !== 'string' || !link.legacyCode.trim()
        || !isUuid(link.supplierId))) {
    throw new Error('HISTORY_SUPPLIER_LINK_INVALID');
  }
  const identities = links.map(link => JSON.stringify([link.sourceSystem, link.legacyCode]));
  if (new Set(identities).size !== identities.length) throw new Error('HISTORY_SUPPLIER_LINK_DUPLICATE');
  const { rows } = await q.query(`SELECT i.ordinal::int AS ordinal, f.id::text AS "supplierId"
    FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS i(link, ordinal)
    LEFT JOIN fornecedores f ON f.group_id=$1
      AND f.source_system=i.link->>'sourceSystem'
      AND f.codigo_legado=i.link->>'legacyCode'
    ORDER BY i.ordinal`, [groupId, JSON.stringify(links)]);
  if (rows.length !== links.length || rows.some((row, index) =>
    row.ordinal !== index + 1 || !isUuid(row.supplierId)
      || row.supplierId.toLowerCase() !== links[index].supplierId.toLowerCase())) {
    throw new Error('HISTORY_SUPPLIER_LINK_MISMATCH');
  }
  return rows.length;
}

export function bindSupplierSettlementRehearsal(options) {
  return bindSupplierSettlement(options, false);
}

export function bindSupplierSettlementHmlPreflight(options) {
  const run = bindSupplierSettlement(options, true);
  return async ({ batchSize, mode = 'preflight' } = {}) => {
    if (mode !== 'preflight') throw new Error('HISTORY_HML_READ_ONLY');
    return run({ mode, batchSize });
  };
}

export function bindSupplierSettlementHmlWrite(options) {
  const { approvalBytes, expectedApprovalSha, accessDeltaSha, backupSha, targetPin, ctx, expectedSha } = options;
  if (!Buffer.isBuffer(approvalBytes) || !digest.test(expectedApprovalSha)
      || sha(approvalBytes) !== expectedApprovalSha || !digest.test(accessDeltaSha) || !digest.test(backupSha)
      || typeof options.audit?.append !== 'function') {
    throw new Error('HISTORY_HML_APPROVAL_REQUIRED');
  }
  const approval = JSON.parse(approvalBytes.toString());
  const targetFields = ['db', 'schema', 'role', 'cluster_id', 'database_oid', 'schema_oid'];
  if (approval.approved !== true || approval.manifestSha256 !== expectedSha
      || approval.accessDeltaSha256 !== accessDeltaSha || approval.backupSha256 !== backupSha
      || approval.actorId !== ctx.actorId || approval.groupId !== ctx.groupId
      || !Array.isArray(approval.empresaIds) || !approval.empresaIds.includes(ctx.empresaId)
      || !['apply', 'reverse'].includes(approval.mode)
      || !targetFields.every(key => approval.target?.[key] === targetPin?.[key])) {
    throw new Error('HISTORY_HML_APPROVAL_SCOPE');
  }
  const run = bindSupplierSettlement(options, true);
  return async ({ mode, batchSize, onCommitted } = {}) => {
    if (mode !== approval.mode) throw new Error('HISTORY_HML_APPROVAL_SCOPE');
    return run({ mode, batchSize, onCommitted });
  };
}

function bindSupplierSettlement({ db, audit, authorize, ctx, bytes, expectedSha, targetPin }, hmlPreflight) {
  if (sha(bytes) !== expectedSha || !db.withTenantContext || typeof authorize !== 'function'
      || ![ctx.actorId, ctx.groupId, ctx.empresaId].every(id => typeof id === 'string' && uuid.test(id))) {
    throw new Error('HISTORY_SCOPE_OR_HASH');
  }
  const scope = Object.freeze({ ...ctx });
  const m = JSON.parse(bytes.toString());
  if (m.kind !== 'legacy-supplier-settlement-history-review' || m.executable !== false
      || m.createsPayable !== false || m.confirmsPayment !== false
      || m.destination?.groupId !== scope.groupId || !digest.test(m.sourceArchiveSha256)
      || !Array.isArray(m.rows) || m.rows.length !== m.count || !m.rows.length
      || m.rows.some(r => !r || typeof r.empresaId !== 'string' || !uuid.test(r.empresaId)
        || r.classe !== historyClass
        || ![r.relatorio, r.fornecedor, r.nota, r.dataBaixa].every(n => Number.isSafeInteger(n) && n > 0)
        || !/^([0-9A-F]{2}){1,25}$/.test(r.sequenciaHex)
        || typeof r.valor !== 'string' || !/^\d+(?:\.\d+)?$/.test(r.valor) || !/[1-9]/.test(r.valor))
      || new Set(m.rows.map(r => `${r.relatorio}:${r.sequenciaHex}`)).size !== m.rows.length) {
    throw new Error('HISTORY_INVALID_MANIFEST');
  }
  // Compare UUID identity without changing manifest bytes, snapshots or the bound scope.
  const companyId = scope.empresaId.toLowerCase();
  const rows = m.rows.filter(r => r.empresaId.toLowerCase() === companyId);
  const linksRequired = m.rows.some(row => Object.hasOwn(row, 'supplierLink'));
  if (linksRequired) {
    const byNativeSupplier = new Map();
    for (const row of m.rows) {
      const link = row.supplierLink;
      if (!link || link.sourceSupplier !== row.fornecedor) throw new Error('HISTORY_SUPPLIER_LINK_COVERAGE');
      if (!isUuid(link.supplierId)) throw new Error('HISTORY_SUPPLIER_LINK_INVALID');
      const key = JSON.stringify([row.empresaId.toLowerCase(), row.fornecedor]);
      const identity = JSON.stringify([link.sourceSystem, link.legacyCode, link.supplierId.toLowerCase()]);
      if (byNativeSupplier.has(key) && byNativeSupplier.get(key) !== identity) {
        throw new Error('HISTORY_SUPPLIER_LINK_MISMATCH');
      }
      byNativeSupplier.set(key, identity);
    }
  }
  if (!rows.length) throw new Error('HISTORY_COMPANY_NOT_PRESENT');
  const pin = { ...targetPin };
  if (hmlPreflight && (typeof pin.db !== 'string' || !pin.db || pin.db === 'erp_history_rehearsal'
      || typeof pin.schema !== 'string' || !pin.schema || ['public', 'pg_catalog', 'information_schema'].includes(pin.schema))) {
    throw new Error('HISTORY_HML_PIN_REQUIRED');
  }
  const expectedDatabase = hmlPreflight ? pin.db : 'erp_history_rehearsal';
  const expectedSchema = hmlPreflight ? pin.schema : m.destination.schema;
  const physicalKeys = ['cluster_id', 'database_oid', 'schema_oid'];
  if (!physicalKeys.every(key => typeof pin[key] === 'string' && /^[1-9]\d*$/.test(pin[key]))
      || typeof pin.role !== 'string' || !pin.role) {
    throw new Error('HISTORY_REHEARSAL_PIN_REQUIRED');
  }

  async function transact(mode, block) {
    const requestId = 'supplier-history:' + sha(JSON.stringify([expectedSha, scope.empresaId, mode,
      block.map(r => [r.relatorio, r.sequenciaHex])]));
    const context = { ...scope, requestId };
    return db.withTenantContext(context, () => db.withTransaction(async q => {
      const { rows: [target] } = await q.query(
        `SELECT current_database() AS db, current_schema() AS schema,
          NOT (rolsuper OR rolbypassrls) AS restricted, rolcanlogin AS can_login,
          current_user AS role, session_user AS login,
          current_schemas(false)::text[] AS schemas, d.oid::text AS database_oid, n.oid::text AS schema_oid,
          (pg_catalog.pg_control_system()).system_identifier::text AS cluster_id
        FROM pg_catalog.pg_roles, pg_catalog.pg_database d, pg_catalog.pg_namespace n
        WHERE rolname = current_user AND d.datname = current_database() AND n.nspname = current_schema()`);
      if (target?.db !== expectedDatabase || target.schema !== expectedSchema || !target.restricted
          || (hmlPreflight && target.can_login !== true)
          || target.role !== pin.role || target.login !== pin.role
          || target.schemas?.length !== 2 || target.schemas[0] !== expectedSchema || target.schemas[1] !== 'pg_catalog'
          || physicalKeys.some(key => target[key] !== pin[key])) {
        throw new Error(hmlPreflight ? 'HISTORY_HML_DESTINATION_REQUIRED' : 'HISTORY_REHEARSAL_DESTINATION_REQUIRED');
      }
      await authorize(context, mode === 'preflight' ? 'apply' : mode, q);
      if (linksRequired) {
        const links = new Map();
        for (const { supplierLink } of block) {
          const key = JSON.stringify([supplierLink.sourceSystem, supplierLink.legacyCode]);
          if (links.has(key) && links.get(key).supplierId.toLowerCase() !== supplierLink.supplierId.toLowerCase()) {
            throw new Error('HISTORY_SUPPLIER_LINK_MISMATCH');
          }
          links.set(key, supplierLink);
        }
        await verifySupplierHistoryLinks(q, scope.groupId, [...links.values()]);
      }
      const args = [scope.groupId, scope.empresaId, m.sourceArchiveSha256, expectedSha, JSON.stringify(block)];
      const input = `WITH input AS (SELECT r, (r->>'relatorio')::int rel, r->>'sequenciaHex' seq
        FROM jsonb_array_elements($5::jsonb) AS r)`;
      const match = `h.group_id=$1 AND h.empresa_id=$2 AND h.source_archive_sha256=$3
        AND h.source_report=i.rel AND h.source_sequence_hex=i.seq`;
      const exact = 'h.manifest_sha256=$4 AND h.source_snapshot=i.r';
      const reconcile = () => q.query(`${input}
        SELECT count(*)::int AS n, count(*) FILTER (WHERE h.archived)::int AS archived
        FROM input i JOIN legacy_supplier_settlement_history h ON ${match} AND ${exact}`, args);
      if (mode === 'preflight') {
        if (hmlPreflight) {
          const { rows: [table] } = await q.query(
            `SELECT to_regclass(format('%I.legacy_supplier_settlement_history', $1::text)) IS NOT NULL AS present`,
            [expectedSchema],
          );
          if (!table.present) return 0;
        }
        const { rows: [state] } = await q.query(`${input}
          SELECT count(*) FILTER (WHERE ${exact} AND NOT h.archived)::int AS existing,
            count(*)::int AS occupied
          FROM input i JOIN legacy_supplier_settlement_history h ON ${match}`, args);
        if (state.occupied !== state.existing) throw new Error('HISTORY_CONFLICT_OR_ARCHIVED');
        return state.existing;
      }
      await q.query("SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))", [entity, scope.groupId]);
      let changed;
      if (mode === 'apply') {
        changed = (await q.query(`${input} INSERT INTO legacy_supplier_settlement_history
          (group_id,empresa_id,source_archive_sha256,source_report,source_sequence_hex,supplier_legacy_code,
           fiscal_note_number,legacy_settlement_marker,original_title_amount,manifest_sha256,source_snapshot)
          SELECT $1,$2,$3,rel,seq,(r->>'fornecedor')::int,(r->>'nota')::int,(r->>'dataBaixa')::int,
            (r->>'valor')::numeric,$4,r FROM input ON CONFLICT DO NOTHING`, args)).rowCount;
        const { rows: [state] } = await reconcile();
        if (state.n !== block.length || state.archived) throw new Error('HISTORY_CONFLICT_OR_ARCHIVED');
      } else {
        const { rows: [state] } = await reconcile();
        if (state.n !== block.length) throw new Error('HISTORY_REVERSAL_MISMATCH');
        changed = (await q.query(`${input} UPDATE legacy_supplier_settlement_history h SET archived=true
          FROM input i WHERE ${match} AND ${exact} AND NOT h.archived`, args)).rowCount;
        if ((await reconcile()).rows[0].archived !== block.length) throw new Error('HISTORY_REVERSAL_INCOMPLETE');
      }
      if (changed) await audit.append({ ...context, entity, action: mode === 'apply' ? 'create' : 'inactivate',
        afterData: { manifestSha256: expectedSha, count: changed, archived: mode === 'reverse' } }, q);
      return changed;
    }, mode === 'preflight' ? { readOnlySnapshot: true } : undefined));
  }
  return async ({ mode, batchSize = 1000, onCommitted = () => {} }) => {
    if (!['apply', 'reverse', 'preflight'].includes(mode) || !Number.isInteger(batchSize) || batchSize < 1 || batchSize > 1000) {
      throw new Error('HISTORY_INVALID_RUN_OPTIONS');
    }
    // A reversão de lotes antigos parcialmente aplicados precisa do manifesto original.
    if (mode !== 'reverse' && m.rows.some(r =>
      [r.relatorio, r.fornecedor, r.nota, r.dataBaixa].some(n => n > pgIntMax))) {
      throw new Error('HISTORY_INVALID_MANIFEST');
    }
    if ((hmlPreflight || mode === 'preflight') && !linksRequired) throw new Error('HISTORY_SUPPLIER_LINK_COVERAGE');
    let total = 0;
    for (let offset = 0; offset < rows.length; offset += batchSize) {
      const count = await transact(mode, rows.slice(offset, offset + batchSize));
      total += count;
      if (mode !== 'preflight') await onCommitted({ offset, changed: count });
    }
    if (mode === 'preflight') {
      return { processed: rows.length, existing: total, pending: rows.length - total };
    }
    return { processed: rows.length, changed: total };
  };
}
