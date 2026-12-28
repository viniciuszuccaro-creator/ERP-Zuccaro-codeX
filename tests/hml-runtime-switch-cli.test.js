import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../scripts/vps/hml-runtime-switch-cli.mjs', import.meta.url));

test('CLI Linux valida o plano privado e recusa troca sem restauração', {
  skip: process.platform !== 'linux',
}, t => {
  const root = mkdtempSync(join(tmpdir(), 'erp-hml-switch-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const planPath = join(root, 'plan.json');
  const adapterPath = join(root, 'host.mjs');
  const plan = {
    targetId: 'fixture-teste',
    candidateSha: '62352d04fd381681a9f9814dbc44fb14906cc41a',
    rollbackSha: '283178ab0b7eafb0609ebc630be11601546eaa0a',
    candidateDigest: '8570e756f57c672df8c5dd3e68b426907df22469d00ffe30f155ee5af4495619',
    rollbackDigest: '2edeb2bfee7f384d2ca757c2fb5124bae1f31b7b08a15e0ffe12e9398e999aa5',
    aliases: { api: ['erp-api'], web: ['erp-web'] },
  };
  writeFileSync(planPath, JSON.stringify(plan), { mode: 0o600 });
  const state = {
    ...plan, environment: 'TESTE', capacityOk: true, healthOk: true, databaseOk: true,
    apiSha: plan.rollbackSha, webSha: plan.rollbackSha,
  };
  writeFileSync(adapterPath, [
    'export function createHost() { return {',
    'inspect: async () => (' + JSON.stringify(state) + '),',
    'withLock: async run => run(),',
    'restorationReceipt: async () => null,',
    'activate: async () => { throw Error("a troca deveria ser bloqueada"); },',
    '}; }',
  ].join('\n'));
  const run = operation => spawnSync(process.execPath, [entry, operation, planPath, adapterPath],
    { encoding: 'utf8' });

  const preflight = run('preflight');
  assert.equal(preflight.status, 0, preflight.stderr);
  assert.deepEqual(JSON.parse(preflight.stdout), { status: 'preflight_ok', sha: plan.rollbackSha });

  const refused = run('switch');
  assert.equal(refused.status, 1);
  assert.equal(refused.stderr.trim(), 'HML_RESTORATION_REQUIRED');

  chmodSync(planPath, 0o644);
  const publicPlan = run('preflight');
  assert.equal(publicPlan.status, 1);
  assert.equal(publicPlan.stderr.trim(), 'HML_PRIVATE_PLAN');
});
