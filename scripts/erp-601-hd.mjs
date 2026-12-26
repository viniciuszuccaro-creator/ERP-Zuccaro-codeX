// Node >= 22.13. Sem shell, sem acesso ao banco ou a segredos da VPS.
import { execFile } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const exec = promisify(execFile);
const repo = 'viniciuszuccaro-creator/ERP-Zuccaro-codeX';
const route = 'repos/' + repo + '/issues/601/comments';
const issue = 'https://api.github.com/repos/' + repo + '/issues/601';
const origin = 'https://hml-erp.cpaferroeaco.com.br';
const owner = 251593534;
const day = 86400000;
const fromOwner = c => c.user?.id === owner && c.user.type === 'User';
const onQueue = c => c.issue_url === issue && typeof c.body === 'string' && Number.isSafeInteger(c.id);

export function readCoordinator(value) {
  if (value === undefined) return null;
  const match = /^(User|Bot):([1-9][0-9]*)$/.exec(value);
  const id = Number(match?.[2]);
  if (!Number.isSafeInteger(id) || id === owner) throw Error('Identidade de coordenação inválida');
  return { type: match[1], id };
}

export function pending(comments, now, coordinator = null) {
  const queue = comments.filter(onQueue);
  const requests = queue.filter(c => {
    if (!fromOwner(c) && !(coordinator && c.user?.id === coordinator.id && c.user?.type === coordinator.type)) return false;
    const age = now - Date.parse(c.created_at);
    return c.created_at === c.updated_at && age >= 0 && age < day && c.body.split(/\r?\n/)[0] === '[ERP-601 HD SAUDE]';
  }).sort((a,b) => b.id - a.id);
  const req = requests[0];
  if (!req || queue.some(c => fromOwner(c) && c.id > req.id && c.body.startsWith('[HD-601 ' + req.id + '] '))) return null;
  return req.id;
}

export async function health(get = fetch) {
  async function read(path) {
    const r = await get(origin + path, { redirect: 'error', signal: AbortSignal.timeout(10000), cache: 'no-store' });
    if (r.status !== 200 || !/^application\/json\b/i.test(r.headers.get('content-type') || '')) throw Error('HTTP');
    return r.json();
  }
  const [h,r] = await Promise.all([read('/health'),read('/ready')]);
  if (h.environment !== 'hml' || h.status !== 'ok' || r.database !== 'ok' || r.status !== 'ready' ||
      typeof h.version !== 'string' || !/^[0-9a-f]{40}$/.test(h.version) || r.version !== h.version) throw Error('HML');
  return h.version;
}

async function gh(...args) {
  const r = await exec('gh', ['api','--hostname','github.com', ...args],
    { timeout: 30000, maxBuffer: 8388608, windowsHide: true, env: {...process.env, GH_PROMPT_DISABLED:'1'} });
  return JSON.parse(r.stdout);
}
async function latest(coordinator) {
  const since = new Date(Date.now() - day - 60000).toISOString();
  const comments = [];
  for (let page = 1; ; page++) {
    const rows = await gh(route + '?per_page=100&since=' + encodeURIComponent(since) + '&page=' + page);
    if (!Array.isArray(rows)) throw Error('PR');
    comments.push(...rows);
    if (rows.length < 100) return pending(comments,Date.now(),coordinator);
  }
}
export async function tick(check = latest, probe = health, post = body => gh(route,'-f','body=' + body)) {
  const id = await check();
  if (!id) return 'sem tarefa';
  let status;
  try { status = 'API e banco prontos na HML em ' + await probe() + '. Sem teste de tela ou aceite.'; }
  catch { status = 'Não foi possível confirmar saúde e versão da HML. HD deve verificar localmente.'; }
  if (id !== await check()) return 'superado';
  const receipt = await post('[HD-601 ' + id + '] ' + status);
  return 'recibo ' + receipt.id;
}
export async function exclusive(work) {
  // Só trava local do sistema operacional. Nenhum conteúdo da PR é gravado.
  const lock = new DatabaseSync(join(tmpdir(), 'erp-zuccaro-601-hd.sqlite'));
  try {
    try { lock.exec('BEGIN IMMEDIATE'); }
    catch (err) {
      if (err.errcode === 5) return 'outra instância ativa'; // SQLITE_BUSY
      throw err;
    }
    return await work();
  } finally {
    lock.close();
  }
}
export async function runMode(mode, runOne, wait = delay) {
  if (!['--check','--once','--watch'].includes(mode)) throw Error('Escolha --check, --once ou --watch');
  if (mode === '--check') return runOne();
  return exclusive(async () => {
    do {
      await runOne();
      if (mode === '--watch') await wait(180000);
    } while (mode === '--watch');
  });
}
if (process.argv[1] === '-' && import.meta.url.includes('[eval') && process.argv.slice(2).some(x=>x.startsWith('--'))) {
  throw Error('Use o arquivo erp-601-hd.mjs salvo e conferido. Entrada padrão não suportada.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  let startup = process.argv[3];
  if (startup !== undefined && (mode !== '--watch' || !/^[a-f0-9]{32}$/.test(startup))) {
    throw Error('Identificador de inicialização inválido');
  }
  const coordinator = readCoordinator(process.env.ERP_601_HD_COORDINATOR);
  const check = () => latest(coordinator);
  const result = await runMode(mode, async () => {
    try {
      if ((await gh('user')).id !== owner) throw Error('conta');
      if (mode === '--check') console.log('pendência', await check(), 'API HML', await health());
      else {
        console.log(await tick(check));
        if (startup) {
          await writeFile(join(tmpdir(), 'erp-601-' + startup + '.ready'), String(process.pid), { flag:'wx', mode:0o600 });
          startup = undefined;
        }
      }
    } catch {
      console.error('Verifique localmente gh, conta, acesso à PR e conexão HML.');
      if (mode !== '--watch') process.exitCode = 1;
    }
  });
  if (result === 'outra instância ativa') {
    console.error('Confira o monitor ativo conforme docs/EQUIPE_601.md.');
    process.exitCode = 2;
  }
}
