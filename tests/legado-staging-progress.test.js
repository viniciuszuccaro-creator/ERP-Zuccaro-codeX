import assert from "node:assert/strict";
import { test } from "node:test";
import { readClientImportProgress, summarizeClientImportProgress } from "../scripts/legado/staging-progress.mjs";

function fixture() {
  const context = { groupId: "grupo-a", empresaId: null, scopeType: "grupo" };
  const manifest = { kind: "canonical_client_import_v1", runId: "run-1", context };
  const manifestSha256 = "a".repeat(64);
  const plan = { manifest, manifestSha256, batches: [{ id: "batch-a", items: [1, 2, 3] }, { id: "batch-b", items: [4] }] };
  const applied = {
    groupId: context.groupId, empresaId: null, entity: "LegacyClientImportBatch",
    entityId: "batch-a", action: "create",
    afterData: {
      kind: manifest.kind, runId: manifest.runId, batchId: "batch-a", manifestSha256,
      items: [{ outcome: "INSERTED", nativeKey: "0007" },
        { outcome: "PREEXISTING_COMPATIBLE" }, { outcome: "TARGET_CONFLICT" }],
    },
  };
  return { context, plan, applied };
}

test("expõe somente totais confirmados e lotes pendentes", () => {
  const { context, plan, applied } = fixture();
  const summary = summarizeClientImportProgress({ context, plan, ledger: [applied] });
  assert.equal(summary.scopeType, "grupo");
  assert.equal(summary.groupId, "grupo-a");
  assert.equal(summary.committedBatches, 1);
  assert.equal(summary.pendingBatches, 1);
  assert.deepEqual(summary.totals, { inserted: 1, existing: 1, conflicts: 1, reversed: 0 });
  assert.doesNotMatch(JSON.stringify(summary), /0007|nativeKey/);
});

test("classifica reversão sem somar a inserção novamente", () => {
  const { context, plan, applied } = fixture();
  const summary = summarizeClientImportProgress({ context, plan,
    ledger: [{ ...applied, action: "inactivate" }, applied] });
  assert.equal(summary.reversedBatches, 1);
  assert.deepEqual(summary.totals, { inserted: 0, existing: 1, conflicts: 1, reversed: 1 });
});

test("rejeita leitura de uma empresa ou grupo fora do escopo do manifesto", () => {
  const { context, plan, applied } = fixture();
  for (const invalid of [{ ...context, groupId: "grupo-b" }, { ...context, empresaId: "empresa-a" }]) {
    assert.throws(() => summarizeClientImportProgress({ context: invalid, plan, ledger: [applied] }),
      /LEGACY_PROGRESS_SCOPE_REQUIRED/);
  }
});

test("rejeita recibo externo, duplicado, divergente ou reversão órfã", () => {
  const { context, plan, applied } = fixture();
  for (const ledger of [
    [{ ...applied, groupId: "grupo-b" }],
    [applied, applied],
    [{ ...applied, afterData: { ...applied.afterData, manifestSha256: "b".repeat(64) } }],
    [{ ...applied, action: "inactivate" }],
  ]) {
    assert.throws(() => summarizeClientImportProgress({ context, plan, ledger }),
      /LEGACY_PROGRESS_RECEIPT_INVALID/);
  }
});

test("autoriza antes da consulta e vincula grupo e IDs de lote", async () => {
  const { context, plan, applied } = fixture();
  const actions = [];
  const query = { async query(sql, params) {
    actions.push("query");
    assert.match(sql, /WHERE group_id = \$1 AND empresa_id IS NULL/);
    assert.match(sql, /entity_id = ANY\(\$2::text\[\]\)/);
    assert.doesNotMatch(sql, /nativeKey|payload|SELECT \*/);
    assert.deepEqual(params, ["grupo-a", ["batch-a", "batch-b"]]);
    return { rows: [applied] };
  } };
  const result = await readClientImportProgress({ context, plan, query, authorize: async (scope, tx) => {
    actions.push("authorize");
    assert.equal(scope.groupId, "grupo-a");
    assert.equal(tx, query);
    return true;
  } });
  assert.deepEqual(actions, ["authorize", "query"]);
  assert.equal(result.pendingBatches, 1);
  assert.equal(result.totals.inserted, 1);
});

test("não consulta o ledger quando a autorização é negada", async () => {
  const { context, plan } = fixture();
  const query = { query() { assert.fail("consulta não autorizada"); } };
  await assert.rejects(readClientImportProgress({ context, plan, query, authorize: async () => false }),
    /LEGACY_PROGRESS_FORBIDDEN/);
});
