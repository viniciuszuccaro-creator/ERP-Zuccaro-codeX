// The host adapter must use the approved runtime inspection and swap procedures.
// Observations and restoration receipts must come from trusted local sources.
const candidate = '62352d04fd381681a9f9814dbc44fb14906cc41a';
const baseline = '283178ab0b7eafb0609ebc630be11601546eaa0a';
const candidateDigest = '8570e756f57c672df8c5dd3e68b426907df22469d00ffe30f155ee5af4495619';
const rollbackDigest = '2edeb2bfee7f384d2ca757c2fb5124bae1f31b7b08a15e0ffe12e9398e999aa5';
const sha256 = /^[a-f0-9]{64}$/;
const services = ['api', 'web'];

function requireProof(valid, code) {
  if (!valid) throw new Error(code);
}

function verifyTarget(plan, observed) {
  requireProof(
    typeof plan.targetId === 'string' && plan.targetId.length > 0 &&
      observed.environment === 'TESTE' && observed.targetId === plan.targetId,
    'HML_WRONG_TARGET',
  );
}

function verifyRuntime(observed, expected, aliases) {
  requireProof(observed.apiSha === expected && observed.webSha === expected &&
    observed.healthOk === true && observed.databaseOk === true, 'HML_RUNTIME_UNREADY');
  requireProof(Array.isArray(observed.aliases?.web) && !observed.aliases.web.includes('erp-api'),
    'HML_ALIAS_PLAN');
  for (const service of services) {
    requireProof(aliases[service].every(alias => observed.aliases?.[service]?.includes(alias)),
      'HML_ALIAS_MISSING');
  }
}

export async function executeRuntimeSwitch(operation, plan, host) {
  requireProof(['preflight', 'switch', 'rollback'].includes(operation), 'HML_OPERATION_INVALID');

  // Mutations and their preconditions are covered by the same operator lock.
  const run = async () => {
    requireProof(plan.candidateSha === candidate && plan.rollbackSha === baseline &&
      plan.candidateDigest === candidateDigest && plan.rollbackDigest === rollbackDigest,
    'HML_PLAN_INVALID');
    requireProof(services.every(service => Array.isArray(plan.aliases?.[service])) &&
      plan.aliases.api.includes('erp-api') && !plan.aliases.web.includes('erp-api'),
    'HML_ALIAS_PLAN');

    let observed;
    if (operation === 'rollback') {
      verifyTarget(plan, await host.inspectIdentity());
      const artifacts = await host.inspectArtifacts();
      requireProof(artifacts.candidateDigest === candidateDigest &&
        artifacts.rollbackDigest === rollbackDigest, 'HML_ARTIFACT_MISMATCH');
      await host.prepareRollback();
      try {
        observed = await host.inspect();
      } catch (error) {
        if (['HML_RUNTIME_MARKER_INVALID', 'HML_ALIAS_MISSING'].includes(error?.message)) {
          throw error;
        }
      }
    } else {
      observed = await host.inspect();
    }
    if (observed) {
      verifyTarget(plan, observed);
      requireProof(observed.candidateDigest === candidateDigest &&
        observed.rollbackDigest === rollbackDigest, 'HML_ARTIFACT_MISMATCH');
      requireProof(services.every(service => Array.isArray(observed.aliases?.[service])) &&
        !observed.aliases.web.includes('erp-api'), 'HML_ALIAS_PLAN');
    }
    const aliases = Object.fromEntries(services.map(service => [
      service,
      [...new Set([...plan.aliases[service], ...(observed?.aliases[service] ?? [])])],
    ]));

    async function rollback() {
      // Identity must remain observable when runtime probes are unavailable.
      verifyTarget(plan, await host.inspectIdentity());
      // Attempt both components even when the first restore fails.
      const errors = [];
      for (const service of services) {
        try {
          await host.restore(service, baseline, aliases[service]);
        } catch (error) {
          errors.push(error);
        }
      }
      const restored = await host.inspect();
      verifyTarget(plan, restored);
      verifyRuntime(restored, baseline, aliases);
      requireProof(errors.length === 0, 'HML_ROLLBACK_ACTION_FAILED');
      return { status: 'restored', sha: baseline };
    }

    if (operation === 'rollback') {
      requireProof(!observed || ([candidate, baseline].includes(observed.apiSha) &&
        [candidate, baseline].includes(observed.webSha)), 'HML_WRONG_ROLLBACK_SOURCE');
      return rollback();
    }

    verifyRuntime(observed, baseline, aliases);
    requireProof(observed.capacityOk === true, 'HML_CAPACITY');
    if (operation === 'preflight') {
      await host.verifySwitchCommands?.();
      return { status: 'preflight_ok', sha: baseline };
    }

    const receipt = await host.restorationReceipt();
    requireProof(sha256.test(plan.backupDigest ?? '') && receipt?.isolated === true &&
      receipt.restorationVerified === true && receipt.backupDigest === plan.backupDigest &&
      receipt.targetId === plan.targetId && receipt.rollbackSha === baseline,
    'HML_RESTORATION_REQUIRED');
    const rehearsal = await host.rollbackReceipt();
    requireProof(rehearsal?.operational === true && rehearsal.targetId === plan.targetId &&
      rehearsal.candidateSha === candidate && rehearsal.candidateDigest === candidateDigest &&
      rehearsal.rollbackDigest === plan.rollbackDigest &&
      rehearsal.apiSha === baseline && rehearsal.webSha === baseline &&
      rehearsal.healthOk === true && rehearsal.databaseOk === true &&
      services.every(service => Array.isArray(rehearsal.aliases?.[service]) &&
        aliases[service].every(alias => rehearsal.aliases[service].includes(alias))) &&
      !rehearsal.aliases.web.includes('erp-api'), 'HML_REHEARSAL_REQUIRED');

    await host.prepareSwitch?.();
    try {
      await host.activate('api', candidate, aliases.api);
      await host.activate('web', candidate, aliases.web);
      const switched = await host.inspect();
      verifyTarget(plan, switched);
      verifyRuntime(switched, candidate, aliases);
      return { status: 'switched', sha: candidate };
    } catch (error) {
      try {
        await rollback();
      } catch (rollbackError) {
        throw new AggregateError([error, rollbackError], 'HML_SWITCH_AND_ROLLBACK_FAILED');
      }
      throw new Error('HML_SWITCH_FAILED_ROLLBACK_VERIFIED', { cause: error });
    }
  };

  return operation === 'preflight' ? run() : host.withLock(run);
}

