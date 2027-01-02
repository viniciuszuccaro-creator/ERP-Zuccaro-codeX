import assert from 'node:assert/strict';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createCatalogMcp } from '../scripts/erp-mcp-catalogo.mjs';

const config = {
  ERP_BASE_URL: 'https://erp-hml.example.invalid',
  ERP_GROUP_ID: '11111111-1111-4111-8111-111111111111',
  ERP_EMPRESA_ID: '22222222-2222-4222-8222-222222222222',
  ERP_SERVICE_TOKEN: 'token-sintetico',
};

async function connect(t, upstream) {
  const server = createCatalogMcp(config, upstream);
  const client = new Client({ name: 'teste', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  t.after(async () => { await client.close(); await server.close(); });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return client;
}

test('MCP usa o catálogo do ERP com escopo fixo e expõe somente código e descrição', async (t) => {
  let calls = 0;
  const client = await connect(t, async (url, options) => {
    calls++;
    assert.equal(url.origin, config.ERP_BASE_URL);
    assert.equal(url.pathname, '/api/v1/produtos');
    assert.deepEqual(Object.fromEntries(url.searchParams), { catalogo: 'true', ativo: 'true', codigo: 'SKU-10', limit: '20' });
    assert.equal(options.headers['x-group-id'], config.ERP_GROUP_ID);
    assert.equal(options.headers['x-empresa-id'], config.ERP_EMPRESA_ID);
    assert.equal(options.headers.authorization, 'Bearer token-sintetico');
    assert.equal(options.redirect, 'error');
    return Response.json({ data: [{ codigo: 'SKU-10', descricao: 'Vergalhão', custo: 12 }], meta: { total: 1 } });
  });
  const tools = await client.listTools();
  assert.deepEqual(tools.tools.map(tool => tool.name), ['consultar_catalogo_por_sku']);
  assert.equal(tools.tools[0].annotations.readOnlyHint, true);
  const response = await client.callTool({ name: 'consultar_catalogo_por_sku', arguments: { sku: 'SKU-10' } });
  assert.equal(response.isError, undefined);
  assert.equal(calls, 1);
  assert.deepEqual(JSON.parse(response.content[0].text), {
    produtos: [{ codigo: 'SKU-10', descricao: 'Vergalhão' }], total: 1,
  });
});

test('MCP preserva a recusa do ERP sem repassar o corpo da resposta', async (t) => {
  const client = await connect(t, async () => new Response('diagnóstico interno', { status: 403 }));
  const result = await client.callTool({ name: 'consultar_catalogo_por_sku', arguments: { sku: 'SKU-10' } });
  assert.equal(result.isError, true);
  assert.equal(result.content[0].text, 'ERP_CATALOG_ACCESS_DENIED');
});

test('MCP rejeita origem insegura ou credencial ausente', () => {
  assert.throws(() => createCatalogMcp({ ...config, ERP_BASE_URL: 'http://erp.example.invalid' }), /ERP_CATALOG_ORIGIN_INVALID/);
  assert.throws(() => createCatalogMcp({ ...config, ERP_SERVICE_TOKEN: '' }), /ERP_CATALOG_CONFIG_REQUIRED/);
});
