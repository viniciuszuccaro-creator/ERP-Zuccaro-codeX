const kind = "canonical_client_import_v1";
const outcomes = new Map([
  ["INSERTED", "inserted"],
  ["PREEXISTING_COMPATIBLE", "existing"],
  ["TARGET_CONFLICT", "conflicts"],
]);

function requireReceipt(condition) {
  if (!condition) throw new Error("LEGACY_PROGRESS_RECEIPT_INVALID");
}

// Call only after authorizing the group on the server and reading the committed
// audit ledger. Do not pass local checkpoint files or untrusted upload data.
export function summarizeClientImportProgress({ context, plan, ledger }) {
  const groupId = context?.groupId;
  const manifest = plan?.manifest;
  if (typeof groupId !== "string" || !groupId || context.scopeType !== "grupo" ||
      context.empresaId !== null || manifest?.kind !== kind ||
      manifest.context?.groupId !== groupId || manifest.context?.scopeType !== "grupo" ||
      manifest.context?.empresaId !== null) {
    throw new Error("LEGACY_PROGRESS_SCOPE_REQUIRED");
  }
  requireReceipt(Array.isArray(plan.batches) && plan.batches.length > 0 && Array.isArray(ledger));
  requireReceipt(typeof manifest.runId === "string" && manifest.runId.length > 0 &&
    /^[a-f0-9]{64}$/.test(plan.manifestSha256 ?? ""));
  const planned = new Map(plan.batches.map(batch => [batch.id, batch.items.length]));
  requireReceipt(planned.size === plan.batches.length);
  const committed = new Map();
  const reversed = new Set();

  for (const event of ledger) {
    const receipt = event.afterData;
    requireReceipt(event.groupId === groupId && event.empresaId === null &&
      event.entity === "LegacyClientImportBatch" && event.entityId === receipt?.batchId &&
      receipt.kind === kind && receipt.runId === manifest.runId &&
      receipt.manifestSha256 === plan.manifestSha256 && planned.has(receipt.batchId));

    if (event.action === "inactivate") {
      requireReceipt(!reversed.has(receipt.batchId));
      reversed.add(receipt.batchId);
      continue;
    }

    requireReceipt(event.action === "create" && !committed.has(receipt.batchId) &&
      Array.isArray(receipt.items) && receipt.items.length === planned.get(receipt.batchId));
    const counts = { inserted: 0, existing: 0, conflicts: 0 };
    for (const item of receipt.items) {
      const field = outcomes.get(item.outcome);
      requireReceipt(Boolean(field));
      counts[field]++;
    }
    committed.set(receipt.batchId, counts);
  }

  const totals = { inserted: 0, existing: 0, conflicts: 0, reversed: 0 };
  for (const id of reversed) requireReceipt(committed.has(id));
  for (const [id, counts] of committed) {
    totals.existing += counts.existing;
    totals.conflicts += counts.conflicts;
    if (reversed.has(id)) totals.reversed += counts.inserted;
    else totals.inserted += counts.inserted;
  }

  return {
    scopeType: "grupo",
    groupId,
    runId: manifest.runId,
    manifestSha256: plan.manifestSha256,
    plannedBatches: planned.size,
    committedBatches: committed.size,
    reversedBatches: reversed.size,
    pendingBatches: planned.size - committed.size,
    totals,
  };
}
