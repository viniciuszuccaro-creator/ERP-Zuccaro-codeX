import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executeRuntimeSwitch } from '../scripts/vps/hml-runtime-switch.mjs';

function fixture() {
  const plan = {
    targetId: 'test-instance',
    candidateSha: '62352d04fd381681a9f9814dbc44fb14906cc41a',
    rollbackSha: '283178ab0b7eafb0609ebc630be11601546eaa0a',
    candidateDigest: '8570e756f57c672df8c5dd3e68b426907df22469d00ffe30f155ee5af4495619',
    rollbackDigest: '2edeb2bfee7f384d2ca757c2fb5124bae1f31b7b08a15e0ffe12e9398e999aa5',
    backupDigest: 'b'.repeat(64),
    aliases: { api: ['erp-api'], web: ['erp-web'] },
  };
  const observed = {
    ...plan, environment: 'TESTE', capacityOk: true, healthOk: true, databaseOk: true,
    apiSha: plan.rollbackSha, webSha: plan.rollbackSha, aliases: { api: ['erp-api', 'api-local'], web: ['erp-web', 'web-local'] },
  };
  const actions = [];
  const host = {
    inspect: async () => ({ ...observed }),
    inspectArtifacts: async () => ({ candidateDigest: observed.candidateDigest, rollbackDigest: observed.rollbackDigest }),
    prepareRollback: async () => {},
    inspectIdentity: async () => ({ environment: observed.environment, targetId: observed.targetId }),
    withLock: async run => run(),
    restorationReceipt: async () => ({ ...plan, isolated: true, restorationVerified: true }),
    rollbackReceipt: async () => ({ ...observed, operational: true }),
    activate: async (service, sha, aliases) => {
      actions.push('activate:' + service);
      observed[service + 'Sha'] = sha;
      observed.aliases = { ...observed.aliases, [service]: aliases };
    },
    restore: async (service, sha, aliases) => {
      actions.push('restore:' + service);
      observed[service + 'Sha'] = sha;
      observed.aliases = { ...observed.aliases, [service]: aliases };
      observed.healthOk = true;
    },
  };
  return { plan, observed, actions, host };
}

test('preflight observacional valida o baseline e a capacidade', async () => {
  const { plan, observed, actions, host } = fixture();
  host.withLock = async () => assert.fail('preflight modificou o executor');
  assert.equal((await executeRuntimeSwitch('preflight', plan, host)).status, 'preflight_ok');
  host.verifySwitchCommands = async () => { throw new Error('HML_COMMAND_NOT_EXECUTABLE'); };
  await assert.rejects(executeRuntimeSwitch('preflight', plan, host), /HML_COMMAND_NOT_EXECUTABLE/);
  observed.capacityOk = false;
  await assert.rejects(executeRuntimeSwitch('preflight', plan, host), /HML_CAPACITY/);
  assert.deepEqual(actions, []);
});

for (const [change, code] of [
  [f => { f.observed.targetId = 'another-instance'; }, /HML_WRONG_TARGET/],
  [f => { f.observed.apiSha = f.plan.candidateSha; }, /HML_RUNTIME_UNREADY/],
  [f => { f.observed.candidateDigest = 'c'.repeat(64); }, /HML_ARTIFACT_MISMATCH/],
  [f => { f.host.restorationReceipt = async () => null; }, /HML_RESTORATION_REQUIRED/],
  [f => { f.host.rollbackReceipt = async () => null; }, /HML_REHEARSAL_REQUIRED/],
]) {
  test('pré-condição bloqueia a troca: ' + code.source, async () => {
    const f = fixture();
    change(f);
    await assert.rejects(executeRuntimeSwitch('switch', f.plan, f.host), code);
    assert.deepEqual(f.actions, []);
  });
}

for (const failure of ['api', 'web', 'health']) {
  test('falha parcial recupera API e web: ' + failure, async () => {
    const { plan, observed, actions, host } = fixture();
    const activate = host.activate;
    host.activate = async (service, sha, aliases) => {
      await activate(service, sha, aliases);
      if (service === failure) throw Error('falha simulada');
      if (failure === 'health') observed.healthOk = false;
    };
    await assert.rejects(executeRuntimeSwitch('switch', plan, host), /ROLLBACK_VERIFIED/);
    assert.deepEqual(actions.slice(-2), ['restore:api', 'restore:web']);
    assert.equal(observed.apiSha, plan.rollbackSha);
    assert.equal(observed.webSha, plan.rollbackSha);
    assert.deepEqual(observed.aliases, { api: ['erp-api', 'api-local'], web: ['erp-web', 'web-local'] });
  });
}

test('recibo do ensaio exige listas de aliases e reserva erp-api à API', async () => {
  for (const web of ['erp-web web-local', ['erp-web', 'web-local', 'erp-api']]) {
    const { plan, actions, host } = fixture();
    const receipt = await host.rollbackReceipt();
    host.rollbackReceipt = async () => ({ ...receipt, aliases: { ...receipt.aliases, web } });

    await assert.rejects(executeRuntimeSwitch('switch', plan, host), /HML_REHEARSAL_REQUIRED/);
    assert.deepEqual(actions, []);
  }
});

test('troca e retorno explícito preservam aliases e marcadores', async () => {
  const { plan, observed, host } = fixture();
  assert.equal((await executeRuntimeSwitch('switch', plan, host)).sha, plan.candidateSha);
  assert.equal(observed.apiSha, plan.candidateSha);
  assert.equal(observed.webSha, plan.candidateSha);
  assert.equal((await executeRuntimeSwitch('rollback', plan, host)).sha, plan.rollbackSha);
  assert.deepEqual(observed.aliases, { api: ['erp-api', 'api-local'], web: ['erp-web', 'web-local'] });
});

test('retorno explícito recusa revisão fora da janela', async () => {
  const { plan, observed, actions, host } = fixture();
  observed.webSha = 'another-release';
  await assert.rejects(executeRuntimeSwitch('rollback', plan, host), /HML_WRONG_ROLLBACK_SOURCE/);
  assert.deepEqual(actions, []);
});

test('falha no retorno da API ainda tenta recuperar a web', async () => {
  const { plan, observed, actions, host } = fixture();
  const activate = host.activate;
  host.activate = async (service, sha, aliases) => {
    await activate(service, sha, aliases);
    if (service === 'web') throw Error('falha na troca da web');
  };
  const restore = host.restore;
  host.restore = async (service, sha, aliases) => {
    if (service === 'api') throw Error('falha ao recuperar API');
    await restore(service, sha, aliases);
  };
  await assert.rejects(executeRuntimeSwitch('switch', plan, host), /HML_SWITCH_AND_ROLLBACK_FAILED/);
  assert.equal(actions.at(-1), 'restore:web');
  assert.equal(observed.apiSha, plan.candidateSha);
  assert.equal(observed.webSha, plan.rollbackSha);
});

test('recusa erp-api no contêiner web antes da troca', async () => {
  const { plan, observed, actions, host } = fixture();
  observed.aliases.web = ['erp-web', 'erp-api'];
  await assert.rejects(executeRuntimeSwitch('switch', plan, host), /HML_ALIAS_PLAN/);
  assert.deepEqual(actions, []);
});


test('retorno não confirma prontidão se a web ganhar o alias reservado da API', async () => {
  const { plan, observed, host } = fixture();
  const restore = host.restore;
  host.restore = async (service, sha, aliases) => {
    await restore(service, sha, aliases);
    if (service === 'web') observed.aliases.web = [...observed.aliases.web, 'erp-api'];
  };

  await assert.rejects(executeRuntimeSwitch('rollback', plan, host), /HML_ALIAS_PLAN/);
});

test('sonda indisponivel durante a troca ainda permite restaurar ambos', async () => {
  const f = fixture();
  const inspect = f.host.inspect;
  f.host.inspect = async () => {
    if (f.actions.includes('activate:api') && !f.actions.includes('restore:web')) {
      throw new Error('sonda temporariamente indisponivel');
    }
    return inspect();
  };
  await assert.rejects(executeRuntimeSwitch('switch', f.plan, f.host), /ROLLBACK_VERIFIED/);
  assert.deepEqual(f.actions.slice(-2), ['restore:api', 'restore:web']);
});

test('identidade divergente impede acoes de retorno', async () => {
  const f = fixture();
  f.host.inspectIdentity = async () => ({ environment: 'TESTE', targetId: 'outro-host' });
  await assert.rejects(executeRuntimeSwitch('rollback', f.plan, f.host), /HML_WRONG_TARGET/);
  assert.deepEqual(f.actions, []);
});


test('retorno explícito restaura API e web quando a sondagem inicial falha', async () => {
  const { plan, actions, host } = fixture();
  const inspect = host.inspect;
  host.inspect = async () => {
    if (actions.length === 0) throw new Error('runtime indisponível');
    return inspect();
  };
  assert.deepEqual(await executeRuntimeSwitch('rollback', plan, host), {
    status: 'restored', sha: plan.rollbackSha,
  });
  assert.deepEqual(actions, ['restore:api', 'restore:web']);
});

test('artefato ou comando divergente impede retorno com runtime indisponível', async () => {
  for (const [configure, expected] of [
    [host => { host.inspectArtifacts = async () => ({}); }, /HML_ARTIFACT_MISMATCH/],
    [host => { host.prepareRollback = async () => { throw new Error('HML_COMMAND_DIGEST'); }; }, /HML_COMMAND_DIGEST/],
  ]) {
    const { plan, actions, host } = fixture();
    host.inspect = async () => { throw new Error('runtime indisponível'); };
    configure(host);
    await assert.rejects(executeRuntimeSwitch('rollback', plan, host), expected);
    assert.deepEqual(actions, []);
  }
});
