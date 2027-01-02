import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const readConfig = z.object({
  ERP_BASE_URL: z.string().url(),
  ERP_GROUP_ID: z.string().uuid(),
  ERP_EMPRESA_ID: z.string().uuid(),
  ERP_SERVICE_TOKEN: z.string().regex(/^[\x21-\x7e]+$/),
});
const skuInput = z.string().trim().min(1).max(100).regex(/^[^\u0000-\u001f\u007f]+$/);
const catalogPage = z.object({
  data: z.array(z.object({
    codigo: z.string(),
    descricao: z.string(),
  })).max(20),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

export function createPartnerCatalogReader(environment, fetchImpl = fetch) {
  const config = readConfig.safeParse(environment);
  if (!config.success) throw new Error('ERP_CATALOG_CONFIG_REQUIRED');
  const { ERP_BASE_URL, ERP_GROUP_ID, ERP_EMPRESA_ID, ERP_SERVICE_TOKEN } = config.data;
  const base = new URL(ERP_BASE_URL);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname);
  if ((base.protocol !== 'https:' && !(loopback && base.protocol === 'http:'))
      || base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
    throw new Error('ERP_CATALOG_ORIGIN_INVALID');
  }

  return async (sku) => {
    sku = skuInput.parse(sku);
    try {
      const endpoint = new URL('/api/v1/produtos', base);
      endpoint.search = new URLSearchParams({ catalogo: 'true', ativo: 'true', codigo: sku, limit: '20' }).toString();
      const response = await fetchImpl(endpoint, {
        headers: {
          accept: 'application/json',
          authorization: `Bearer ${ERP_SERVICE_TOKEN}`,
          'x-group-id': ERP_GROUP_ID,
          'x-empresa-id': ERP_EMPRESA_ID,
        },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        await response.body?.cancel();
        const code = [401, 403, 409].includes(response.status)
          ? 'ERP_CATALOG_ACCESS_DENIED' : 'ERP_CATALOG_UNAVAILABLE';
        return { error: code };
      }
      const page = catalogPage.parse(await response.json());
      if (page.data.some(({ codigo }) => codigo.toLowerCase() !== sku.toLowerCase())) {
        throw new Error('Unexpected catalog response');
      }
      return { produtos: page.data, total: page.meta.total };
    } catch {
      return { error: 'ERP_CATALOG_UNAVAILABLE' };
    }
  };
}

export function createCatalogMcp(environment, fetchImpl = fetch) {
  const readCatalog = createPartnerCatalogReader(environment, fetchImpl);
  const server = new McpServer({ name: 'erp-zuccaro-catalogo', version: '0.1.0' });
  server.registerTool('consultar_catalogo_por_sku', {
    description: 'Consulta o SKU exato no catálogo autorizado do ERP. Esta consulta não inclui preço nem disponibilidade.',
    inputSchema: { sku: skuInput },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async ({ sku }) => {
    const result = await readCatalog(sku);
    return result.error
      ? { isError: true, content: [{ type: 'text', text: result.error }] }
      : { content: [{ type: 'text', text: JSON.stringify(result) }] };
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await createCatalogMcp(process.env).connect(new StdioServerTransport());
  } catch (error) {
    const message = ['ERP_CATALOG_CONFIG_REQUIRED', 'ERP_CATALOG_ORIGIN_INVALID'].includes(error?.message)
      ? error.message : 'ERP_CATALOG_START_FAILED';
    console.error(message);
    process.exitCode = 1;
  }
}
