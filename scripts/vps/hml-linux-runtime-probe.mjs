import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { hostname } from "node:os";
import { checkRuntimePairCapacity, withVerifiedRuntimePair } from "./hml-preview-runtime-pair.mjs";

export function verifyLinuxTestIdentity(expected, observed) {
  if (expected?.environment !== "TESTE" || typeof expected.targetId !== "string" ||
      !expected.targetId || typeof expected.hostname !== "string" ||
      !expected.hostname || !/^[a-f0-9]{64}$/.test(expected.machineIdDigest ?? "") ||
      observed.platform !== "linux" || observed.hostname !== expected.hostname ||
      observed.machineIdDigest !== expected.machineIdDigest) {
    throw new Error("HML_WRONG_TARGET");
  }
  return { environment: "TESTE", targetId: expected.targetId };
}

export function inspectLinuxTestIdentity(expected) {
  const machineId = readFileSync("/etc/machine-id", "utf8").trim();
  if (!/^[a-f0-9]{32}$/.test(machineId)) throw new Error("HML_MACHINE_ID_INVALID");
  return verifyLinuxTestIdentity(expected, {
    platform: process.platform,
    hostname: hostname(),
    machineIdDigest: createHash("sha256").update(machineId).digest("hex"),
  });
}

// Run from the Linux host using the private identity and volume plan approved
// by HML. This probe extracts artifacts temporarily, but touches no services.
export async function inspectLinuxRuntimePair({ identity, candidateTar, rollbackZip, capacityPlan }) {
  const observedIdentity = inspectLinuxTestIdentity(identity);
  const temporaryArchiveBytes = statSync(candidateTar).size + statSync(rollbackZip).size;
  const initialCapacity = checkRuntimePairCapacity(capacityPlan, {
    candidate: { unpackedBytes: 0 },
    rollback: { unpackedBytes: 0 },
    temporaryArchiveBytes,
  });
  if (initialCapacity.some(volume => !volume.sufficient)) throw new Error("HML_CAPACITY");

  // The verifier's temporary files consume space. Check the full budget only
  // after its temporary directory has been removed.
  const pair = await withVerifiedRuntimePair(candidateTar, rollbackZip,
    verified => verified, capacityPlan.extraction.directory);
  const capacity = checkRuntimePairCapacity(capacityPlan, pair);
  if (capacity.some(volume => !volume.sufficient)) throw new Error("HML_CAPACITY");
  return { ...observedIdentity, capacity, pair };
}
