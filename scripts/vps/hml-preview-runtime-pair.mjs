import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileManifest } from './package-hml-runtime.mjs';

const candidate = {
  sha: '3c193c584ef0cd4a6090f8e82c955f467a55a371',
  archiveSha256: 'be012caef6fd0c7da55bb1fbe12752d8284ec538f1165b21eeb8b4fd4fdcecbb',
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

export async function withVerifiedRuntimePair(candidateTar, rollbackZip, inspect) {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-hml-runtime-pair-'));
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
      candidate: inspectRuntime(candidateCopy, path.join(workspace, 'candidate'), candidate.sha),
      rollback: inspectRuntime(rollbackTar, path.join(workspace, 'rollback'), rollback.sha),
    }, workspace);
  } finally {
    fs.rmSync(workspace, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [candidateTar, rollbackZip, extra] = process.argv.slice(2);
  if (!candidateTar || !rollbackZip || extra !== undefined) {
    console.error('Usage: node scripts/vps/hml-preview-runtime-pair.mjs <candidate.tar.gz> <rollback.zip>');
    process.exit(2);
  }

  await withVerifiedRuntimePair(candidateTar, rollbackZip, result => console.log(JSON.stringify(result)));
}
