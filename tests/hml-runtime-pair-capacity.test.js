import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkRuntimePairCapacity, withVerifiedRuntimePair } from '../scripts/vps/hml-preview-runtime-pair.mjs';

const pair = {
  candidate: { unpackedBytes: 20 },
  rollback: { unpackedBytes: 10 },
  temporaryArchiveBytes: 15,
};

test('reserva em conjunto o espaço de operações no mesmo volume', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'erp-hml-capacity-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const plan = {
    extraction: { directory, requiredBytes: 50 },
    application: { directory, requiredBytes: 25 },
    backup: { directory, requiredBytes: 40 },
    rollback: { directory, requiredBytes: 15 },
  };

  const [volume] = checkRuntimePairCapacity(plan, pair);
  assert.deepEqual(volume.roles, ['extraction', 'application', 'backup', 'rollback']);
  assert.equal(volume.requiredBytes, '130');
  assert.equal(volume.sufficient, true);
  assert.doesNotMatch(JSON.stringify(volume), /erp-hml-capacity-/);

  const [insufficient] = checkRuntimePairCapacity({
    ...plan, backup: { directory, requiredBytes: Number.MAX_SAFE_INTEGER },
  }, pair);
  assert.equal(insufficient.sufficient, false);
});

test('rejeita plano incompleto e orçamento inferior aos artefatos', () => {
  const directory = tmpdir();
  const role = { directory, requiredBytes: 50 };
  const plan = { extraction: role, application: role, backup: role, rollback: role };
  assert.throws(() => checkRuntimePairCapacity({ ...plan, backup: null }, pair), /HML_VOLUME_PATH_REQUIRED/);
  assert.throws(() => checkRuntimePairCapacity({
    ...plan, extraction: { directory, requiredBytes: 44 },
  }, pair), /HML_VOLUME_BUDGET_BELOW_PACKAGE_SIZE/);
  assert.throws(() => checkRuntimePairCapacity({
    ...plan, application: { directory, requiredBytes: 19 },
  }, pair), /HML_VOLUME_BUDGET_BELOW_PACKAGE_SIZE/);
});

test('recusa pacote divergente e limpa somente a área temporária', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'erp-hml-pair-mismatch-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const candidate = join(directory, 'candidate.tar.gz');
  const rollback = join(directory, 'rollback.zip');
  await writeFile(candidate, 'candidato sintético divergente');
  await writeFile(rollback, 'retorno sintético');
  const before = (await readdir(directory)).sort();

  await assert.rejects(
    withVerifiedRuntimePair(candidate, rollback, () => assert.fail('Par divergente chegou à inspeção'), directory),
    /HML_ARCHIVE_SHA256_MISMATCH/,
  );
  assert.deepEqual((await readdir(directory)).sort(), before);
});
