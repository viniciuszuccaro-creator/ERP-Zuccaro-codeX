import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chmod, mkdtemp, realpath, rm, rmdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createLinuxRuntimeHost } from "../scripts/vps/hml-linux-runtime-adapter.mjs";
import { executeRuntimeSwitch } from "../scripts/vps/hml-runtime-switch.mjs";

test("adaptador Linux recupera API e web com sondas HTTP ou contêiner indisponíveis", async t => {
  const root = await mkdtemp(join(tmpdir(), "erp-linux-adapter-"));
  t.after(() => rmdir(root));
  const candidate = { sha: "62352d04fd381681a9f9814dbc44fb14906cc41a", archiveSha256: "8570e756f57c672df8c5dd3e68b426907df22469d00ffe30f155ee5af4495619" };
  const rollback = { sha: "283178ab0b7eafb0609ebc630be11601546eaa0a", archiveSha256: "2edeb2bfee7f384d2ca757c2fb5124bae1f31b7b08a15e0ffe12e9398e999aa5" };
  const aliases = { api: ["erp-api"], web: [] };
  const plan = { targetId: "fixture", candidateSha: candidate.sha, rollbackSha: rollback.sha,
    candidateDigest: candidate.archiveSha256, rollbackDigest: rollback.archiveSha256,
    aliases, backupDigest: "b".repeat(64) };
  const identity = { targetId: plan.targetId, environment: "TESTE" };
  const observed = { api: rollback.sha, web: rollback.sha };
  const profile = {
    identity, origin: "http://127.0.0.1", lockPath: join(root, "lock"),
    network: "fixture-network", containers: { api: "api", web: "web" },
    restorationReceipt: "restoration", rollbackReceipt: "rehearsal",
    commands: { activate: { api: ["api"], web: ["web"] }, restore: { api: ["api"], web: ["web"] } },
  };
  const actions = [];
  let httpDown = false;
  let webMissing = false;
  let refuseRollbackWeb = true;
  let rollbackArtifactValid = true;
  const makeHost = () => createLinuxRuntimeHost(profile, {
    identify: () => identity,
    verifyCommand: async command => {
      if (refuseRollbackWeb && command === profile.commands.restore.web) throw Error("HML_COMMAND_DIGEST");
    },
    probe: async () => ({ pair: { candidate, rollback: rollbackArtifactValid
      ? rollback
      : { ...rollback, archiveSha256: "0".repeat(64) } } }),
    networkInfo: async name => {
      if (name === "web" && webMissing) throw Error("contêiner web ausente");
      return { "fixture-network": { Aliases: name === "web" ? null : [name, ...aliases[name]] } };
    },
    fetchJson: async url => {
      if (httpDown) throw Error("sonda indisponível");
      if (url.endsWith("/meta")) return { config: { version: observed.api } };
      if (url.endsWith("erp-version.json")) return { environment: "hml", sha: observed.web,
        apiSha: observed.web, webSha: observed.web };
      return { database: "ok" };
    },
    runCommand: async ([service], sha, serviceAliases) => {
      assert.deepEqual(serviceAliases, aliases[service]);
      observed[service] = sha;
      actions.push([service, sha]);
      if (service === "api" && sha === candidate.sha) {
        httpDown = true;
        throw Error("falha após troca parcial");
      }
      if (service === "web" && sha === rollback.sha) {
        httpDown = false;
        webMissing = false;
      }
    },
    readReceipt: async name => name === "restoration"
      ? { ...plan, isolated: true, restorationVerified: true }
      : { ...plan, operational: true, apiSha: rollback.sha, webSha: rollback.sha,
        healthOk: true, databaseOk: true },
    wait: async () => {},
  });

  const host = makeHost();
  await assert.rejects(executeRuntimeSwitch("preflight", plan, host), /HML_COMMAND_DIGEST: commands\.restore\.web/);
  refuseRollbackWeb = false;
  assert.equal((await executeRuntimeSwitch("preflight", plan, host)).sha, rollback.sha);
  refuseRollbackWeb = true;
  assert.deepEqual(actions, []);
  await assert.rejects(host.activate("api", candidate.sha, aliases.api), /HML_SWITCH_LOCK/);
  await assert.rejects(executeRuntimeSwitch("switch", plan, host), /HML_COMMAND_DIGEST/);
  assert.deepEqual(actions, []);
  refuseRollbackWeb = false;
  rollbackArtifactValid = false;
  await assert.rejects(executeRuntimeSwitch("switch", plan, host), /HML_ARTIFACT_MISMATCH/);
  assert.deepEqual(actions, []);
  rollbackArtifactValid = true;
  await assert.rejects(executeRuntimeSwitch("switch", plan, host), /HML_SWITCH_FAILED_ROLLBACK_VERIFIED/);
  assert.deepEqual(actions, [["api", candidate.sha], ["api", rollback.sha], ["web", rollback.sha]]);
  assert.deepEqual(observed, { api: rollback.sha, web: rollback.sha });
  const restored = await host.inspect();
  assert.equal(restored.databaseOk, true);
  assert.deepEqual(restored.aliases, aliases);

  // Explicit rollback from a new process has no cached probe and starts with HTTP down.
  httpDown = true;
  observed.api = candidate.sha;
  actions.length = 0;
  rollbackArtifactValid = false;
  await assert.rejects(executeRuntimeSwitch("rollback", plan, makeHost()), /HML_ARTIFACT_MISMATCH/);
  assert.deepEqual(actions, []);
  rollbackArtifactValid = true;
  refuseRollbackWeb = true;
  await assert.rejects(executeRuntimeSwitch("rollback", plan, makeHost()), /HML_COMMAND_DIGEST/);
  assert.deepEqual(actions, []);
  refuseRollbackWeb = false;
  httpDown = false;
  webMissing = true;
  const recoveryHost = makeHost();
  assert.equal((await executeRuntimeSwitch("rollback", plan, recoveryHost)).sha, rollback.sha);
  assert.deepEqual(actions, [["api", rollback.sha], ["web", rollback.sha]]);
  const recovered = await recoveryHost.inspect();
  assert.equal(recovered.apiSha, rollback.sha);
  assert.equal(recovered.webSha, rollback.sha);
  assert.equal(recovered.databaseOk, true);
  assert.deepEqual(recovered.aliases, aliases);
});

test("prepara retorno com verificação real dos comandos antes de executá-los", async t => {
  const root = await realpath(await mkdtemp(join(tmpdir(), "erp-linux-command-")));
  t.after(() => rm(root, { recursive: true, force: true }));
  const executable = join(root, "restore");
  const contents = "#!/bin/sh\nexit 1\n";
  await writeFile(executable, contents, { mode: 0o700 });
  const command = {
    executable,
    args: [],
    sha256: createHash("sha256").update(contents).digest("hex"),
  };
  const restore = { api: command, web: command };
  const host = createLinuxRuntimeHost({
    origin: "http://127.0.0.1",
    lockPath: join(root, "lock"),
    network: "fixture-network",
    containers: { api: "api", web: "web" },
    commands: { restore },
  }, { identify: () => ({ environment: "TESTE", targetId: "fixture" }) });

  await host.withLock(() => host.prepareRollback());
  await chmod(executable, 0o600);
  await assert.rejects(host.withLock(() => host.prepareRollback()), /HML_COMMAND_NOT_EXECUTABLE/);
  await chmod(executable, 0o700);
  restore.web = { ...command, sha256: "0".repeat(64) };
  await assert.rejects(host.withLock(() => host.prepareRollback()), /HML_COMMAND_DIGEST/);
});
