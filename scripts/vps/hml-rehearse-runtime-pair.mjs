import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { withVerifiedRuntimePair } from './hml-preview-runtime-pair.mjs';

async function runtime(root, sha) {
  const load = file => import(pathToFileURL(path.join(root, 'api/dist', file)));
  const { createApp } = await load('app.js');
  const { loadConfig } = await load('config/env.js');
  const { createDbClient } = await load('db/client.js');
  const config = loadConfig({ NODE_ENV: 'test', ERP_ENV: 'dev', APP_VERSION: sha, REQUIRE_DATABASE: 'false' });
  const { app } = createApp({ config, db: createDbClient(config) });

  const webRoot = path.join(root, 'web');
  const require = createRequire(path.join(root, 'api/package.json'));
  const express = require('express');
  const web = express();
  web.use('/.well-known', express.static(path.join(webRoot, '.well-known')));
  web.use(express.static(webRoot));
  return { app, web, webRoot, sha };
}

async function receipt(active, api, web, phase) {
  const request = (server, route) => fetch(
    `http://127.0.0.1:${server.address().port}${route}`,
    { signal: AbortSignal.timeout(5000), redirect: 'error' },
  );
  const health = await request(api, '/health');
  assert.equal(health.status, 200);
  await health.arrayBuffer();
  const meta = await request(api, '/api/v1/meta');
  assert.equal(meta.status, 200);
  const metadata = await meta.json();
  assert.equal(metadata.config.version, active.sha, 'HML_SERVED_API_SHA');
  const marker = await request(web, '/.well-known/erp-version.json');
  assert.equal(marker.status, 200);
  const versions = await marker.json();
  assert.deepEqual([versions.apiSha, versions.webSha], [active.sha, active.sha], 'HML_SERVED_WEB_SHA');
  const index = await request(web, '/');
  assert.equal(index.status, 200);
  const html = await index.text();
  assert.equal(html, await readFile(path.join(active.webRoot, 'index.html'), 'utf8'));
  const entry = html.match(/<script[^>]+src="(\/assets\/[^"]+)"/)?.[1];
  assert.ok(entry, 'HML_WEB_ENTRY_MISSING');
  const asset = await request(web, entry);
  assert.equal(asset.status, 200);
  assert.deepEqual(Buffer.from(await asset.arrayBuffer()), await readFile(path.join(active.webRoot, entry.slice(1))));
  const ready = await request(api, '/ready');
  await ready.arrayBuffer();
  return { phase, apiSha: active.sha, webSha: versions.webSha, health: health.status, readyWithoutDatabase: ready.status };
}

const [tar, zip, extra] = process.argv.slice(2);
if (!tar || !zip || extra !== undefined) {
  console.error('Usage: node scripts/vps/hml-rehearse-runtime-pair.mjs <candidate.tar.gz> <rollback.zip>');
  process.exit(2);
}

await withVerifiedRuntimePair(tar, zip, async (pair, workspace) => {
  const rollback = await runtime(path.join(workspace, 'rollback'), pair.rollback.sha);
  const candidate = await runtime(path.join(workspace, 'candidate'), pair.candidate.sha);
  let active = rollback;
  const api = createServer((req, res) => active.app(req, res));
  const web = createServer((req, res) => active.web(req, res));
  const servers = [api, web];
  try {
    await Promise.all(servers.map(server => once(server.listen(0, '127.0.0.1'), 'listening')));
    const baseline = await receipt(active, api, web, 'baseline');
    let switched;
    let returned;
    try {
      active = candidate;
      switched = await receipt(active, api, web, 'candidate');
    } finally {
      active = rollback;
      returned = await receipt(active, api, web, 'return');
    }
    console.log(JSON.stringify({
      status: 'ISOLATED_RUNTIME_PAIR_REHEARSED',
      receipts: [baseline, switched, returned],
      databaseConfigured: false,
      authenticatedAccessChecked: false,
    }));
  } finally {
    await Promise.all(servers.map(server => new Promise(resolve => server.close(resolve))));
  }
});
