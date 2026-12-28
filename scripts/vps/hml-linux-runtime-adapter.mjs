import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { access, mkdir, open, realpath, rmdir } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";
import { inspectLinuxRuntimePair, inspectLinuxTestIdentity } from "./hml-linux-runtime-probe.mjs";

const exec = promisify(execFile);
const shaPattern = /^[0-9a-f]{40}$/;
const services = ["api", "web"];
const dockerSocket = "unix:///var/run/docker.sock";

async function readPrivateJson(path) {
  if (typeof path !== "string" || !isAbsolute(path)) throw new Error("HML_PRIVATE_PROFILE");
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.uid !== process.getuid() ||
        (stat.mode & 0o077) !== 0 || stat.size > 65536) {
      throw new Error("HML_PRIVATE_PROFILE");
    }
    return JSON.parse(await file.readFile("utf8"));
  } finally {
    await file.close();
  }
}

function proxyOrigin(value) {
  const url = new URL(value);
  const loopback = url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      !(url.protocol === "https:" || (loopback && url.protocol === "http:"))) {
    throw new Error("HML_PROXY_ORIGIN");
  }
  return url.origin;
}

async function verifyPinnedCommand(command) {
  const { executable, args, sha256 } = command ?? {};
  if (typeof executable !== "string" || !isAbsolute(executable) ||
      !Array.isArray(args) || args.some(arg => typeof arg !== "string") ||
      !/^[0-9a-f]{64}$/.test(sha256 ?? "") ||
      await realpath(executable) !== executable) {
    throw new Error("HML_COMMAND_PROFILE");
  }
  const file = await open(executable, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || ![0, process.getuid()].includes(stat.uid) ||
        (stat.mode & 0o022) !== 0 || stat.size > 1048576 ||
        createHash("sha256").update(await file.readFile()).digest("hex") !== sha256) {
      throw new Error("HML_COMMAND_DIGEST");
    }
    try {
      await access(executable, constants.X_OK);
    } catch (cause) {
      throw new Error("HML_COMMAND_NOT_EXECUTABLE", { cause });
    }
  } finally {
    await file.close();
  }
}

async function invokePinnedCommand(command, sha, aliases) {
  if (!shaPattern.test(sha)) throw new Error("HML_COMMAND_PROFILE");
  await verifyPinnedCommand(command);
  await exec(command.executable, command.args, {
    timeout: 120_000,
    maxBuffer: 512 * 1024,
    env: { ...process.env, DOCKER_HOST: dockerSocket, DOCKER_CONTEXT: "",
      ERP_HML_EXPECTED_SHA: sha, ERP_HML_ALIASES_JSON: JSON.stringify(aliases) },
  });
}

export function createLinuxRuntimeHost(profile, dependencies = {}) {
  const identify = dependencies.identify ?? inspectLinuxTestIdentity;
  const probe = dependencies.probe ?? inspectLinuxRuntimePair;
  const fetchJson = dependencies.fetchJson ?? (async url => {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: "error",
      cache: "no-store", headers: { "Cache-Control": "no-cache" } });
    if (!response.ok) throw new Error("HML_PROXY_PROBE_FAILED");
    return response.json();
  });
  const networkInfo = dependencies.networkInfo ?? (async name => {
    const { stdout } = await exec("docker", ["--host", dockerSocket, "container", "inspect", "--format",
      "{{json .NetworkSettings.Networks}}", name], {
      timeout: 5000, maxBuffer: 512 * 1024, env: { ...process.env, DOCKER_CONTEXT: "" },
    });
    return JSON.parse(stdout);
  });
  const runCommand = dependencies.runCommand ?? invokePinnedCommand;
  const verifyCommand = dependencies.verifyCommand ?? verifyPinnedCommand;
  const readReceipt = dependencies.readReceipt ?? readPrivateJson;
  const wait = dependencies.wait ?? delay;
  const origin = proxyOrigin(profile.origin);

  if (typeof profile.lockPath !== "string" || !isAbsolute(profile.lockPath) ||
      typeof profile.network !== "string" || !profile.network ||
      !services.every(service => /^[a-zA-Z0-9][a-zA-Z0-9_.-]*$/.test(profile.containers?.[service] ?? "")) ||
      profile.containers.api === profile.containers.web) {
    throw new Error("HML_ADAPTER_PROFILE");
  }

  const inspectIdentity = () => identify(profile.identity);
  let artifacts;
  let expectedRuntimeSha;
  let locked = false;

  async function inspectRuntime() {
    const [meta, marker, , ready, ...networks] = await Promise.all([
      fetchJson(origin + "/api/v1/meta"),
      fetchJson(origin + "/.well-known/erp-version.json"),
      fetchJson(origin + "/health"),
      fetchJson(origin + "/ready"),
      ...services.map(service => networkInfo(profile.containers[service])),
    ]);
    const apiSha = meta?.config?.version;
    const webSha = marker?.webSha;
    if (!shaPattern.test(apiSha ?? "") || !shaPattern.test(webSha ?? "") ||
        marker.environment !== "hml" || marker.apiSha !== webSha || marker.sha !== webSha) {
      throw new Error("HML_RUNTIME_MARKER_INVALID");
    }
    const aliases = Object.fromEntries(services.map((service, index) => {
      const endpoint = networks[index]?.[profile.network];
      const names = endpoint?.Aliases === null ? [] : endpoint?.Aliases;
      if (!Array.isArray(names)) throw new Error("HML_ALIAS_MISSING");
      return [service, names.filter(name => name !== profile.containers[service] || name === "erp-api")];
    }));
    return { apiSha, webSha, aliases, healthOk: true, databaseOk: ready?.database === "ok" };
  }

  async function inspectArtifacts() {
    inspectIdentity();
    artifacts ??= await probe(profile);
    return {
      candidateDigest: artifacts.pair.candidate.archiveSha256,
      rollbackDigest: artifacts.pair.rollback.archiveSha256,
    };
  }

  async function inspect() {
    const identity = inspectIdentity();
    const digests = await inspectArtifacts();
    const attempts = expectedRuntimeSha ? 20 : 1;
    for (let index = 0; index < attempts; index++) {
      try {
        const runtime = await inspectRuntime();
        if (!expectedRuntimeSha || (runtime.apiSha === expectedRuntimeSha &&
            runtime.webSha === expectedRuntimeSha && runtime.databaseOk)) {
          return { ...identity, ...runtime, capacityOk: true, ...digests };
        }
      } catch (error) {
        if (index + 1 === attempts) throw error;
      }
      if (index + 1 < attempts) await wait(1000);
    }
    throw new Error("HML_RUNTIME_UNREADY");
  }

  async function apply(action, service, sha, aliases) {
    if (!locked || !services.includes(service) || !Array.isArray(aliases)) throw new Error("HML_SWITCH_LOCK");
    inspectIdentity();
    const expected = action === "activate" ? artifacts?.pair.candidate.sha : artifacts?.pair.rollback.sha;
    if (sha !== expected) throw new Error("HML_COMMAND_PROFILE");
    await runCommand(profile.commands?.[action]?.[service], sha, aliases);
    expectedRuntimeSha = sha;
  }

  async function verifyServiceCommand(action, service) {
    try {
      await verifyCommand(profile.commands?.[action]?.[service]);
    } catch (cause) {
      const code = /^HML_COMMAND_[A-Z_]+$/.test(cause?.message)
        ? cause.message
        : "HML_COMMAND_PROFILE";
      throw new Error(`${code}: commands.${action}.${service}`, { cause });
    }
  }

  async function verifySwitchCommands() {
    for (const action of ["activate", "restore"]) {
      for (const service of services) {
        await verifyServiceCommand(action, service);
      }
    }
  }

  return {
    inspectIdentity,
    inspectArtifacts,
    inspect,
    async prepareRollback() {
      if (!locked) throw new Error("HML_SWITCH_LOCK");
      for (const service of services) {
        await verifyServiceCommand("restore", service);
      }
    },
    async prepareSwitch() {
      if (!locked) throw new Error("HML_SWITCH_LOCK");
      await verifySwitchCommands();
    },
    verifySwitchCommands,
    restorationReceipt: () => readReceipt(profile.restorationReceipt),
    rollbackReceipt: () => readReceipt(profile.rollbackReceipt),
    activate: (service, sha, aliases) => apply("activate", service, sha, aliases),
    restore: (service, sha, aliases) => apply("restore", service, sha, aliases),
    async withLock(run) {
      inspectIdentity();
      await mkdir(profile.lockPath, { mode: 0o700 });
      locked = true;
      artifacts = undefined;
      expectedRuntimeSha = undefined;
      try {
        return await run();
      } finally {
        locked = false;
        await rmdir(profile.lockPath);
      }
    },
  };
}

export async function createHost() {
  return createLinuxRuntimeHost(await readPrivateJson(process.env.ERP_HML_LINUX_PROFILE));
}
