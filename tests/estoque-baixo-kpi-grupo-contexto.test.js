import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { buildMultiempresaReadFilter } from '../src/components/lib/contextoMultiempresaPolicy.js';

const estoqueSrc = readFileSync(new URL('../src/pages/Estoque.jsx', import.meta.url), 'utf8');

test('leitura de produtos da tela Estoque coincide com o leitor contextual no grupo e na empresa', async () => {
  assert.match(estoqueSrc, /getFiltroContexto\('empresa_id', true\)/);
  assert.match(estoqueSrc, /Produto\.filter\(filtroBase, undefined, batchSize, skip\)/);

  const values = new Map();
  const storage = {
    getItem: (key) => values.get(String(key)) ?? null,
    setItem: (key, value) => values.set(String(key), String(value)),
    removeItem: (key) => values.delete(String(key)),
  };
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: storage } });
  const server = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    appType: 'custom',
    logLevel: 'silent',
    server: { middlewareMode: true },
  });
  try {
    const client = (await server.ssrLoadModule(`/src/api/localBase44Client.js?kpi-estoque-grupo=${Date.now()}`)).localBase44;
    client.__local.reset();
    const db = client.__local.export();
    const empresa = db.Empresa[0];
    const outra = db.Empresa.find((row) => row.id !== empresa.id && row.group_id === empresa.group_id);
    assert.ok(outra, 'O grupo sintético precisa de duas empresas.');
    const groupId = empresa.group_id;
    const empresasDoGrupo = db.Empresa.filter((row) => row.group_id === groupId).map((row) => row.id);
    db.Produto = [
      { id: 'so-empresa', descricao: 'Somente empresa', empresa_id: empresa.id, estoque_atual: 1, estoque_minimo: 2, status: 'Ativo' },
      { id: 'com-grupo', descricao: 'Com grupo', group_id: groupId, empresa_id: empresa.id, estoque_atual: 5, estoque_minimo: 1, status: 'Ativo' },
      { id: 'outra-empresa', descricao: 'Outra empresa do grupo', group_id: groupId, empresa_id: outra.id, estoque_atual: 4, estoque_minimo: 1, status: 'Ativo' },
      { id: 'outro-grupo', descricao: 'Outro grupo', group_id: 'grupo-alheio', empresa_id: 'empresa-alheia', estoque_atual: 3, estoque_minimo: 1, status: 'Ativo' },
    ];
    storage.setItem('erp_integra_local_db_v1', JSON.stringify(db));
    storage.setItem('erp_integra_local_user_v1', JSON.stringify({
      id: 'usuario-sintetico',
      role: 'admin',
      mestre_local: true,
      contexto_atual: 'grupo',
      grupo_atual_id: groupId,
      grupos_vinculados: [{ grupo_id: groupId, ativo: true }],
    }));

    const ids = (rows) => rows.map((row) => row.id).sort();
    const lerTela = (filtro) => client.entities.Produto.filter(filtro, undefined, 500, 0);
    const lerContextual = (filtro) => client.functions.invoke('entityListSorted', {
      entityName: 'Produto',
      filter: filtro,
      sortField: 'created_date',
      sortDirection: 'desc',
      limit: 500,
    });

    storage.setItem('contexto_atual', 'grupo');
    storage.setItem('group_atual_id', groupId);
    storage.removeItem('empresa_atual_id');
    const telaGrupo = await lerTela({ group_id: groupId });
    const contextualGrupo = await lerContextual(buildMultiempresaReadFilter({
      groupId,
      empresaId: null,
      ctxField: 'empresa_id',
      shared: false,
      rest: {},
      empresaIdsDoGrupo: empresasDoGrupo,
    }));
    assert.deepEqual(ids(telaGrupo), ['com-grupo', 'outra-empresa']);
    assert.deepEqual(ids(contextualGrupo.data), ids(telaGrupo));
    assert.equal(telaGrupo.some((row) => row.id === 'so-empresa'), false);
    assert.equal(contextualGrupo.data.some((row) => row.id === 'so-empresa'), false);
    assert.equal(telaGrupo.some((row) => row.id === 'outro-grupo'), false);

    storage.setItem('contexto_atual', 'empresa');
    storage.setItem('empresa_atual_id', empresa.id);
    const telaEmpresa = await lerTela({ group_id: groupId, empresa_id: empresa.id });
    const contextualEmpresa = await lerContextual(buildMultiempresaReadFilter({
      groupId,
      empresaId: empresa.id,
      ctxField: 'empresa_id',
      shared: false,
      rest: {},
      empresaIdsDoGrupo: [],
    }));
    assert.deepEqual(ids(telaEmpresa), ['com-grupo']);
    assert.deepEqual(ids(contextualEmpresa.data), ids(telaEmpresa));
    assert.equal(telaEmpresa.some((row) => row.id === 'outra-empresa'), false);
    assert.equal(telaEmpresa.some((row) => row.id === 'outro-grupo'), false);
  } finally {
    await server.close();
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  }
});
