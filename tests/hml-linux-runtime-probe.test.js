import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyLinuxTestIdentity } from "../scripts/vps/hml-linux-runtime-probe.mjs";

const expected = {
  environment: "TESTE",
  targetId: "fixture-teste",
  hostname: "fixture-hml",
  machineIdDigest: "a".repeat(64),
};
const observed = { platform: "linux", hostname: expected.hostname, machineIdDigest: expected.machineIdDigest };

test("identifica TESTE por evidências locais sem expor o identificador da máquina", () => {
  assert.deepEqual(verifyLinuxTestIdentity(expected, observed), { environment: "TESTE", targetId: "fixture-teste" });
});
test("recusa Linux com mesmo nome e outra identidade física", () => {
  assert.throws(() => verifyLinuxTestIdentity(expected, { ...observed, machineIdDigest: "b".repeat(64) }), /HML_WRONG_TARGET/);
});
test("recusa sistema ou nome divergente e perfil fora de TESTE", () => {
  for (const mismatched of [{ ...observed, platform: "win32" }, { ...observed, hostname: "fixture-final" }]) {
    assert.throws(() => verifyLinuxTestIdentity(expected, mismatched), /HML_WRONG_TARGET/);
  }
  assert.throws(() => verifyLinuxTestIdentity({ ...expected, environment: "FINAL" }, observed), /HML_WRONG_TARGET/);
});
