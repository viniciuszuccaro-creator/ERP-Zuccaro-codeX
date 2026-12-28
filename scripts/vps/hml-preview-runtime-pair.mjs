import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileManifest } from './package-hml-runtime.mjs';

const candidate = {
  sha: '62352d04fd381681a9f9814dbc44fb14906cc41a',
  archiveSha256: '8570e756f57c672df8c5dd3e68b426907df22469d00ffe30f155ee5af4495619',
};

const rollback = {
  sha: '283178ab0b7eafb0609ebc630be11601546eaa0a',
  archiveSha256: '2edeb2bfee7f384d2ca757c2fb5124bae1f31b7b08a15e0ffe12e9398e999aa5',
};

function verifyArchive(file, expected) {
  const digest = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  assert.equal(digest, expected, 'HML_ARCHIVE_SHA256_MISMATCH');
}

function inspectRuntime(tar, root, sha) {
  fs.mkdirSync(root, { mode: 0o700 });
  execFileSync('tar', ['--extract', '--gzip', '--no-same-owner', '--no-same-permissions', '--file', tar, '--directory', root]);
  const files = fileManifest(root).filter(file => file.path !== 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
  const marker = JSON.parse(fs.readFileSync(path.join(root, 'web/.well-known/erp-version.json'), 'utf8'));

  assert.equal(manifest.sha, sha, 'HML_MANIFEST_SHA_MISMATCH');
  assert.equal(manifest.sourceState, 'PUBLISHED_CLEAN', 'HML_SOURCE_NOT_PUBLISHED');
  assert.equal(manifest.databaseOrSecretsIncluded, false, 'HML_PACKAGE_CONTAINS_DATA');
  assert.equal(manifest.migrationsExecuted, false, 'HML_PACKAGE_MIGRATIONS_EXECUTED');
  assert.deepEqual(files, manifest.files, 'HML_PACKAGE_FILES_MISMATCH');
  assert.equal(marker.dataInBuild, false, 'HML_WEB_CONTAINS_DATA');
  assert.deepEqual([marker.sha, marker.apiSha, marker.webSha], [sha, sha, sha], 'HML_VERSION_PAIR_MISMATCH');

  return { sha, files: files.length, unpackedBytes: files.reduce((sum, file) => sum + file.bytes, 0) };
}

export async function withVerifiedRuntimePair(candidateTar, rollbackZip, inspect, extractionRoot = os.tmpdir()) {
  const workspace = fs.mkdtempSync(path.join(extractionRoot, 'erp-hml-runtime-pair-'));
  try {
    const candidateCopy = path.join(workspace, 'candidate.tar.gz');
    const rollbackCopy = path.join(workspace, 'rollback.zip');
    fs.copyFileSync(candidateTar, candidateCopy);
    fs.copyFileSync(rollbackZip, rollbackCopy);
    verifyArchive(candidateCopy, candidate.archiveSha256);
    verifyArchive(rollbackCopy, rollback.archiveSha256);

    const rollbackTar = path.join(workspace, `hml-runtime-${rollback.sha}.tar.gz`);
    const tarName = path.basename(rollbackTar);
    const bytes = execFileSync('unzip', ['-p', rollbackCopy, tarName], { maxBuffer: 16 * 1024 * 1024 });
    fs.writeFileSync(rollbackTar, bytes, { mode: 0o600 });
    const sidecar = execFileSync('unzip', ['-p', rollbackCopy, `hml-runtime-${rollback.sha}.sha256`], { encoding: 'utf8' });
    const [tarDigest, sidecarName] = sidecar.trim().split(/\s+/);
    assert.match(tarDigest, /^[a-f0-9]{64}$/, 'HML_ROLLBACK_SIDECAR_INVALID');
    assert.equal(sidecarName, tarName, 'HML_ROLLBACK_SIDECAR_NAME_MISMATCH');
    verifyArchive(rollbackTar, tarDigest);

    return await inspect({
      status: 'PACKAGE_PAIR_VERIFIED',
      temporaryArchiveBytes: fs.statSync(candidateCopy).size + fs.statSync(rollbackCopy).size + bytes.length,
      candidate: { ...inspectRuntime(candidateCopy, path.join(workspace, 'candidate'), candidate.sha), archiveSha256: candidate.archiveSha256 },
      rollback: { ...inspectRuntime(rollbackTar, path.join(workspace, 'rollback'), rollback.sha), archiveSha256: rollback.archiveSha256 },
    }, workspace);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

// Required byte budgets come from the approved operation, including database
// backup and any overlapping writes. Paths stay in the private input.
export function checkRuntimePairCapacity(plan, pair = null) {
  const candidateBytes = pair?.candidate.unpackedBytes ?? 0;
  const rollbackBytes = pair?.rollback.unpackedBytes ?? 0;
  const volumes = new Map();
  for (const role of ['extraction', 'application', 'backup', 'rollback']) {
    const { directory, requiredBytes } = plan?.[role] ?? {};
    assert.ok(typeof directory === 'string' && path.isAbsolute(directory), 'HML_VOLUME_PATH_REQUIRED');
    assert.ok(Number.isSafeInteger(requiredBytes) && requiredBytes > 0, 'HML_VOLUME_BUDGET_REQUIRED');
    const minimum = {
      extraction: candidateBytes + rollbackBytes + (pair?.temporaryArchiveBytes ?? 0),
      application: candidateBytes,
      rollback: rollbackBytes,
      backup: 1,
    }[role];
    assert.ok(requiredBytes >= minimum, 'HML_VOLUME_BUDGET_BELOW_PACKAGE_SIZE');

    const status = fs.statSync(directory, { bigint: true });
    assert.ok(status.isDirectory(), 'HML_VOLUME_PATH_NOT_DIRECTORY');
    const disk = fs.statfsSync(directory, { bigint: true });
    const availableBytes = disk.bavail * disk.bsize;
    const volume = volumes.get(status.dev) ?? { roles: [], requiredBytes: 0n, availableBytes };
    volume.roles.push(role);
    volume.requiredBytes += BigInt(requiredBytes);
    if (availableBytes < volume.availableBytes) volume.availableBytes = availableBytes;
    volumes.set(status.dev, volume);
  }

  return [...volumes.values()].map(({ roles, requiredBytes, availableBytes }) => ({
    roles,
    requiredBytes: String(requiredBytes),
    availableBytes: String(availableBytes),
    sufficient: availableBytes >= requiredBytes,
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [candidateTar, rollbackZip, capacityPlan, extra] = process.argv.slice(2);
  if (!candidateTar || !rollbackZip || extra !== undefined) {
    console.error('Usage: node scripts/vps/hml-preview-runtime-pair.mjs <candidate.tar.gz> <rollback.zip> [private-capacity-plan.json]');
    process.exit(2);
  }

  const plan = capacityPlan ? JSON.parse(fs.readFileSync(capacityPlan, 'utf8')) : null;
  if (capacityPlan) {
    const minimumArchiveBytes = fs.statSync(candidateTar).size + fs.statSync(rollbackZip).size;
    const precheck = checkRuntimePairCapacity(plan, {
      candidate: { unpackedBytes: 0 },
      rollback: { unpackedBytes: 0 },
      temporaryArchiveBytes: minimumArchiveBytes,
    });
    if (precheck.some(volume => !volume.sufficient)) {
      console.log(JSON.stringify({ status: 'HML_CAPACITY_INSUFFICIENT', capacity: precheck }));
      process.exit(1);
    }
  }

  const result = await withVerifiedRuntimePair(candidateTar, rollbackZip, pair => pair, plan?.extraction.directory);
  const capacity = plan ? checkRuntimePairCapacity(plan, result) : null;
  console.log(JSON.stringify({ ...result, ...(capacity ? { capacity } : {}) }));
  if (capacity?.some(volume => !volume.sufficient)) process.exitCode = 1;
}
