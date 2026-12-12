// MCP HTTP sem estado. Processo independente da API, restrito à homologação.
import { createServer } from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { open } from 'node:fs/promises';
import { constants } from 'node:fs';
import { pathToFileURL } from 'node:url';

const versions = ['2025-11-25', '2025-06-18', '2025-03-26'];
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const digest = value => createHash('sha256').update(value).digest();
const object = x => Boolean(x && typeof x === 'object' && !Array.isArray(x));
const shapes = {
  hml_saude: 'Verifica a saúde, a prontidão do banco e a versão da API HML.',
  hml_clientes_habilitados: 'Total de clientes elegíveis para operação na empresa vinculada à credencial. Sem dados cadastrais.',
};

export async function readGrant(file) {
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const s = await handle.stat();
    if (!s.isFile() || (s.mode & 0o077) || s.size > 16384 || s.uid !== process.getuid()) {
      throw Error('Credencial inválida');
    }
    return JSON.parse(await handle.readFile('utf8'));
  } finally {
    await handle.close();
  }
}

function authorize(header, grant) {
  const key = /^Bearer ([A-Za-z0-9_-]{43,128})$/.exec(header || '')?.[1];
  if (!key || !object(grant) || typeof grant.keyHash !== 'string' || typeof grant.apiToken !== 'string' || !/^[a-f0-9]{64}$/.test(grant.keyHash)
    || grant.environment !== 'hml' || !Number.isSafeInteger(grant.validUntil)
    || grant.validUntil <= Date.now() || !uuid.test(grant.profile)
    || !uuid.test(grant.group) || !uuid.test(grant.company)
    || !/^[A-Za-z0-9._~-]{16,8192}$/.test(grant.apiToken || '')
    || key === grant.apiToken) return false;
  return timingSafeEqual(digest(key), Buffer.from(grant.keyHash,'hex'));
}

async function lookup(name, grant, origin, trace, get) {
  const signal = AbortSignal.timeout(8000);
  async function api(path, authorized = false) {
    const headers = { accept: 'application/json', 'x-request-id': trace };
    if (authorized) Object.assign(headers, {
      authorization: 'Bearer ' + grant.apiToken, 'x-actor-id': grant.profile,
      'x-group-id': grant.group, 'x-empresa-id': grant.company,
    });
    const response = await get(origin + path, { method: 'GET', headers, signal, redirect: 'error', cache: 'no-store' });
    if (response.status !== 200 || !/^application\/json\b/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel();
      throw Error('Consulta recusada');
    }
    return response.json();
  }
  const health = await api('/health');
  if (health.environment !== 'hml' || health.status !== 'ok' || !/^[0-9a-f]{40}$/.test(health.version)) {
    throw Error('Destino divergente');
  }
  if (name === 'hml_saude') {
    const ready = await api('/ready');
    if (ready.status !== 'ready' || ready.database !== 'ok' || ready.version !== health.version) throw Error('Sem prontidão');
    return { ambiente: 'hml', api: 'ok', banco: 'ok', versao: health.version };
  }
  // O filtro comum é de Grupo. Apenas operacao=true exige o vínculo elegível na Empresa.
  const page = await api('/api/v1/clientes?operacao=true&ativo=true&limit=1&offset=0', true);
  const n = page.meta?.total;
  if (!Number.isSafeInteger(n) || n < 0 || page.meta.limit !== 1 || page.meta.offset !== 0
    || !Array.isArray(page.data) || page.data.length !== Math.min(n,1)) throw Error('Página inválida');
  if (n > 0) {
    const link = page.data[0]?.empresa_operacao;
    if (link?.group_id !== grant.group || link.empresa_id !== grant.company
      || link.elegivel_operacao !== true) throw Error('Vínculo divergente');
  }
  return { ambiente: 'hml', clientes_habilitados: n };
}

export function bridge({ origin, credentials, get = fetch, audit = record => console.log(JSON.stringify(record)) }) {
  const target = new URL(origin);
  if (target.protocol !== 'https:' || target.origin !== origin || target.port) throw Error('Origem HTTPS HML inválida');
  let busy = 0;
  return createServer({ maxHeaderSize: 16384, requestTimeout: 15000, headersTimeout: 10000 }, async (req,res) => {
    const trace = randomUUID();
    const record = { at: new Date().toISOString(), trace, action: 'mcp' };
    function send(code, data, outcome = code) {
      audit({ ...record, outcome });
      res.writeHead(code, { 'Content-Type':'application/json', 'Cache-Control':'no-store', 'X-Request-Id':trace });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    }
    if (req.url !== '/mcp') return send(404);
    if (req.headers.host !== target.host || (req.headers.origin !== undefined && req.headers.origin !== origin)) return send(403);
    if (req.method !== 'POST') { res.setHeader('Allow','POST'); return send(405); }
    if (busy >= 6) return send(429);
    busy++;
    try {
      const grant = await credentials();
      if (!authorize(req.headers.authorization,grant)) {
        res.setHeader('WWW-Authenticate','Bearer realm="erp-hml"');
        return send(401);
      }
      Object.assign(record, { profile:grant.profile, group:grant.group, company:grant.company });
      if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return send(415);
      const version = req.headers['mcp-protocol-version'];
      if (version && !versions.includes(version)) return send(400);
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 16384) return send(413);
        chunks.push(chunk);
      }
      let q;
      try { q = JSON.parse(Buffer.concat(chunks).toString()); } catch { return send(400); }
      if (!object(q) || q.jsonrpc !== '2.0' || typeof q.method !== 'string') return send(400);
      if (!Object.hasOwn(q,'id')) return send(q.method.startsWith('notifications/') ? 202 : 400);
      if (!Number.isSafeInteger(q.id) && !(typeof q.id === 'string' && q.id.length <= 128)) return send(400);
      const rpc = { jsonrpc:'2.0', id:q.id };
      const ok = (result, outcome) => send(200, { ...rpc, result }, outcome);
      const reject = (code,message) => send(200, { ...rpc, error:{ code,message } }, code);
      if (q.method === 'initialize') {
        const v = q.params?.protocolVersion;
        return ok({ protocolVersion:versions.includes(v) ? v : versions[0],
          capabilities:{ tools:{ listChanged:false } }, serverInfo:{ name:'erp-zuccaro-hml',version:'1.0.0' } });
      }
      if (q.method === 'ping') return ok({});
      if (q.method === 'tools/list') return ok({ tools:Object.entries(shapes).map(([name,description]) => ({
        name, description, inputSchema:{ type:'object', properties:{}, additionalProperties:false },
        annotations:{ readOnlyHint:true, destructiveHint:false, idempotentHint:true },
      })) });
      if (q.method !== 'tools/call') return reject(-32601,'Método indisponível');
      const name = q.params?.name;
      const args = q.params?.arguments === undefined ? {} : q.params.arguments;
      if (typeof name !== 'string' || !Object.hasOwn(shapes,name) || !object(args) || Object.keys(args).length) {
        return reject(-32602,'Consulta ou parâmetros inválidos');
      }
      record.action = name;
      try {
        const value = await lookup(name,grant,origin,trace,get);
        const current = await credentials();
        if (!authorize(req.headers.authorization,current) || current.profile !== grant.profile
          || current.company !== grant.company || current.group !== grant.group || current.apiToken !== grant.apiToken) {
          throw Error('Credencial alterada');
        }
        return ok({ content:[{ type:'text',text:JSON.stringify(value) }] },'ok');
      } catch {
        return ok({ isError:true, content:[{ type:'text',text:'Consulta indisponível. Confira a autorização e a HML.' }] },'recusado');
      }
    } catch {
      if (!res.headersSent) send(503);
    } finally {
      busy--;
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.env.ERP_MCP_GRANT;
  if (!file?.startsWith('/')) throw Error('Informe o caminho absoluto da credencial protegida');
  bridge({ origin:process.env.ERP_HML_ORIGIN, credentials:() => readGrant(file) }).listen(18761,'127.0.0.1');
}
