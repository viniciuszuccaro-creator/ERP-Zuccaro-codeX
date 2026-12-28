import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { readPackagedAccessReviewMode, readPackagedFornecedorMode } from '../scripts/vps/hml-bootstrap.mjs';
import { fileManifest, isPublishedIntegrationSource, packageRuntime, runtimeDependencies } from '../scripts/vps/package-hml-runtime.mjs';

function temporary(fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-hml-package-'));
  try { fn(root); }
  finally {
    assert.ok(root.startsWith(path.join(os.tmpdir(), 'erp-hml-package-')));
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('HML package manifest is deterministic, hashes content and refuses secrets/native binaries', () => temporary(root => {
  fs.mkdirSync(path.join(root, 'api'));
  fs.writeFileSync(path.join(root, 'api/app.js'), 'synthetic module');
  const first = fileManifest(root);
  assert.equal(first.length, 1); assert.equal(first[0].path, 'api/app.js');
  assert.deepEqual(fileManifest(root), first);
  fs.writeFileSync(path.join(root, 'api/app.js'), 'changed synthetic module');
  assert.notEqual(fileManifest(root)[0].sha256, first[0].sha256);
  for (const name of ['.env', '.env.hml', 'config.private.json', 'module.node', 'helper.exe', 'native.so']) {
    const file = path.join(root, name); fs.writeFileSync(file, 'synthetic');
    assert.throws(() => fileManifest(root), /PRIVATE_OR_NATIVE_FILE_DENIED/);
    fs.unlinkSync(file);
  }
}));

test('HML dependencies use exact installed production versions and reject platform-specific packages', () => temporary(root => {
  const server = path.join(root, 'server'); fs.mkdirSync(path.join(server, 'node_modules/example'), { recursive: true });
  const lock = { packages: { '': {}, 'node_modules/example': { version: '1.0.0' },
    'node_modules/development': { version: '2.0.0', dev: true } } };
  const write = () => fs.writeFileSync(path.join(server, 'package-lock.json'), JSON.stringify(lock));
  write(); fs.writeFileSync(path.join(server, 'node_modules/example/package.json'), JSON.stringify({ version: '1.0.0' }));
  assert.deepEqual(runtimeDependencies(root).map(v => v.key), ['node_modules/example']);
  lock.packages['node_modules/example'].version = '1.0.1'; write();
  assert.throws(() => runtimeDependencies(root), /DEPENDENCY_VERSION_MISMATCH/);
  lock.packages['node_modules/example'] = { version: '1.0.0', os: ['win32'] }; write();
  assert.throws(() => runtimeDependencies(root), /PLATFORM_DEPENDENCY_REQUIRES_LINUX_BUILD/);
}));

test('HML access review cannot be included in a release package', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'erp-hml-access-review-'));
  t.after(() => fs.rmdirSync(root));
  const destination = path.join(root, 'candidate');
  for (const integration of [false, true]) {
    await assert.rejects(packageRuntime(destination, { accessReview: true, integration }),
      /ACCESS_REVIEW_FLAG_REQUIRES_VALIDATION/);
    assert.equal(fs.existsSync(destination), false);
  }
});

test('HML supplier read mode requires a marker matching the release SHA', () => temporary(root => {
  const sha = 'a'.repeat(40);
  const marker = path.join(root, 'fornecedor-read.json');
  assert.equal(readPackagedFornecedorMode(root, sha), false);
  fs.writeFileSync(marker, JSON.stringify({ sha }));
  assert.equal(readPackagedFornecedorMode(root, sha), true);
  assert.throws(() => readPackagedFornecedorMode(root, 'b'.repeat(40)), /HML_FORNECEDOR_RELEASE_MISMATCH/);
}));

test('exact published source survives receipt commits but rejects later runtime changes', () => temporary(root => {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Synthetic');
  git('config', 'user.email', 'synthetic@example.invalid');
  const commit = (file, text) => {
    fs.writeFileSync(path.join(root, file), text);
    git('add', file);
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  const source = commit('app.js', 'first');
  const receipt = commit('STATUS_DO_PROJETO.md', 'receipt');
  fs.mkdirSync(path.join(root, 'docs'));
  const legacyMap = commit('docs/LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md', 'queue receipt');
  const unrelatedDoc = commit('docs/release-policy.md', 'unrelated policy');
  const runtimeChange = commit('app.js', 'second');
  assert.equal(isPublishedIntegrationSource(root, source, source), true);
  assert.equal(isPublishedIntegrationSource(root, source, receipt), true);
  assert.equal(isPublishedIntegrationSource(root, source, legacyMap), true);
  assert.equal(isPublishedIntegrationSource(root, source, unrelatedDoc), false);
  assert.equal(isPublishedIntegrationSource(root, legacyMap, runtimeChange), false);
  assert.equal(isPublishedIntegrationSource(root, runtimeChange, receipt), false);
  git('checkout', '--detach', source);
  git('mv', 'app.js', 'STATUS_DO_PROJETO.md');
  git('commit', '-qm', 'runtime renamed to receipt');
  assert.equal(isPublishedIntegrationSource(root, source, git('rev-parse', 'HEAD')), false);

}));

test('HML access review requires a validation marker for the running release', () => temporary(root => {
  const sha = 'a'.repeat(40);
  const marker = path.join(root, 'access-review.json');
  assert.equal(readPackagedAccessReviewMode(root, sha), false);
  fs.writeFileSync(marker, JSON.stringify({ sha, validation: true }));
  assert.equal(readPackagedAccessReviewMode(root, sha), true);
  assert.throws(() => readPackagedAccessReviewMode(root, 'b'.repeat(40)), /HML_ACCESS_REVIEW_RELEASE_MISMATCH/);
  fs.writeFileSync(marker, JSON.stringify({ sha, validation: false }));
  assert.throws(() => readPackagedAccessReviewMode(root, sha), /HML_ACCESS_REVIEW_RELEASE_MISMATCH/);
}));
