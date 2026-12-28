import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { executeRuntimeSwitch } from './hml-runtime-switch.mjs';

const usage = 'Uso: node scripts/vps/hml-runtime-switch-cli.mjs <preflight|switch|rollback> <plano.json absoluto> <adaptador.mjs absoluto>';

async function readPlan(path) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.uid !== process.getuid() ||
        (stat.mode & 0o077) !== 0 || stat.size > 65536) {
      throw new Error('HML_PRIVATE_PLAN');
    }
    return JSON.parse(await file.readFile('utf8'));
  } finally {
    await file.close();
  }
}

async function run(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage);
    return;
  }
  const [operation, planPath, adapterPath] = args;
  if (process.platform !== 'linux' || args.length !== 3 ||
      !['preflight', 'switch', 'rollback'].includes(operation) ||
      !isAbsolute(planPath) || !isAbsolute(adapterPath) || !adapterPath.endsWith('.mjs')) {
    console.error(usage);
    process.exitCode = 2;
    return;
  }
  const plan = await readPlan(planPath);
  const { createHost } = await import(pathToFileURL(adapterPath).href);
  if (typeof createHost !== 'function') throw new Error('HML_ADAPTER_CONTRACT');
  const host = await createHost();
  const result = await executeRuntimeSwitch(operation, plan, host);
  console.log(JSON.stringify(result));
}

try {
  await run(process.argv.slice(2));
} catch (error) {
  const code = /^HML_[A-Z_]+$/.test(error?.message) ? error.message : 'HML_EXECUTION_FAILED';
  console.error(code);
  process.exitCode = 1;
}
