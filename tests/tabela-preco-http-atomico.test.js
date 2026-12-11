import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  buildTabelaPrecoCreateAtomicPayload,
  buildTabelaPrecoUpdateAtomicPayload,
} from '../src/components/cadastros/tabelaPreco/tabelaPrecoHttpPolicy.js';
import {
  createTabelaPrecoAtomicHttp,
  getTabelaPrecoHttp,
  listTabelaPrecoHttp,
  listTabelaPrecoItensForEdit,
  updateTabelaPrecoAtomicHttp,
} from '../src/api/tabelaPrecoHttp.js';

const GROUP_ID = '11111111-1111-4111-8111-111111111111';
const TABELA_ID = '22222222-2222-4222-8222-222222222222';
const PROD_1 = '33333333-3333-4333-8333-333333333331';
const PROD_2 = '33333333-3333-4333-8333-333333333332';
const PROD_3 = '33333333-3333-4333-8333-333333333333';
const UN_KG = '44444444-4444-4444-8444-444444444441';
const ITEM_1 = '55555555-5555-4555-8555-555555555551';
const ITEM_2 = '55555555-5555-4555-8555-555555555552';

test('buildTabelaPrecoCreateAtomicPayload monta POST atomico com itens[] e respeita RBAC de codigo_tabela_legado', () => {
  const payload = buildTabelaPrecoCreateAtomicPayload(
    {
      nome: 'Tabela 001 Sintetica',
      descricao: 'Tabela padrao',
      vigencia_inicio: '2026-12-01',
      vigencia_fim: '2027-12-31',
      codigo: '001',
      codigo_tabela_legado: 'SCI-001',
    },
    [{ produto_id: PROD_1, unidade_medida_id: UN_KG, preco: '12.50' }],
    { canEditCodigoLegado: false },
  );

  assert.deepEqual(payload, {
    nome: 'Tabela 001 Sintetica',
    descricao: 'Tabela padrao',
    vigencia_inicio: '2026-12-01',
    vigencia_fim: '2027-12-31',
    moeda: 'BRL',
    codigo: '001',
    itens: [{ produto_id: PROD_1, unidade_medida_id: UN_KG, preco: 12.5 }],
  });
  assert.equal('codigo_tabela_legado' in payload, false);

  const withLegacy = buildTabelaPrecoCreateAtomicPayload(
    {
      nome: 'Tabela 001 Sintetica',
      vigencia_inicio: '2026-12-01',
      codigo_tabela_legado: 'SCI-001',
    },
    [],
    { canEditCodigoLegado: true },
  );
  assert.equal(withLegacy.codigo_tabela_legado, 'SCI-001');
});

test('buildTabelaPrecoCreateAtomicPayload rejeita vigencia invertida, preco <= 0 e item duplicado', () => {
  assert.throws(
    () => buildTabelaPrecoCreateAtomicPayload({
      nome: 'Invalida',
      vigencia_inicio: '2026-12-10',
      vigencia_fim: '2026-12-01',
    }),
    /anterior/,
  );
  assert.throws(
    () => buildTabelaPrecoCreateAtomicPayload(
      { nome: 'Preco Zero', vigencia_inicio: '2026-12-01' },
      [{ produto_id: PROD_1, unidade_medida_id: UN_KG, preco: 0 }],
    ),
    /maior que zero/,
  );
  assert.throws(
    () => buildTabelaPrecoCreateAtomicPayload(
      { nome: 'Duplicado', vigencia_inicio: '2026-12-01' },
      [
        { produto_id: PROD_1, unidade_medida_id: UN_KG, preco: 10 },
        { produto_id: PROD_1, unidade_medida_id: UN_KG, preco: 12 },
      ],
    ),
    /duplicado/,
  );
});

test('buildTabelaPrecoUpdateAtomicPayload calcula diff criar/atualizar/inativar sem delete+recreate de intocados', () => {
  const beforeHeader = { id: TABELA_ID, vigencia_inicio: '2026-12-01' };
  const beforeItems = [
    { id: ITEM_1, produto_id: PROD_1, unidade_medida_id: UN_KG, preco: '10.00', ativo: true },
    { id: ITEM_2, produto_id: PROD_2, unidade_medida_id: UN_KG, preco: '20.00', ativo: true },
  ];
  const nextItems = [
    // ITEM_1 updated price
    { id: ITEM_1, produto_id: PROD_1, unidade_medida_id: UN_KG, preco: '11.25' },
    // ITEM_2 removed -> inativar
    // PROD_3 added -> criar
    { produto_id: PROD_3, unidade_medida_id: UN_KG, preco: '35.00' },
  ];

  const payload = buildTabelaPrecoUpdateAtomicPayload(
    beforeHeader,
    { nome: 'Tabela 001 Revisada', vigencia_inicio: '2026-12-01', vigencia_fim: '' },
    beforeItems,
    nextItems,
    { canEditCodigoLegado: false },
  );

  assert.deepEqual(payload, {
    nome: 'Tabela 001 Revisada',
    descricao: null,
    vigencia_inicio: '2026-12-01',
    vigencia_fim: null,
    moeda: 'BRL',
    itens: {
      criar: [{ produto_id: PROD_3, unidade_medida_id: UN_KG, preco: 35 }],
      atualizar: [{ id: ITEM_1, preco: 11.25 }],
      inativar: [ITEM_2],
    },
  });
});

test('tabelaPrecoHttp exige sessao/grupo e envia POST/PATCH/GET no contrato oficial', async () => {
  await assert.rejects(
    () => createTabelaPrecoAtomicHttp({ nome: 'X' }, { getScope: () => ({ token: '', groupId: GROUP_ID }) }),
    (err) => err.status === 401 && err.code === 'AUTH_REQUIRED',
  );
  await assert.rejects(
    () => updateTabelaPrecoAtomicHttp('not-a-uuid', { nome: 'X' }, { getScope: () => ({ token: 't', groupId: GROUP_ID }) }),
    (err) => err.status === 422 && err.code === 'VALIDATION_ERROR',
  );

  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined });
    return {
      ok: true,
      status: init.method === 'POST' ? 201 : 200,
      json: async () => ({ data: { id: TABELA_ID, codigo: '001', nome: 'Tabela 001' } }),
    };
  };
  const opts = { baseUrl: 'https://api.sintetico.test', getScope: () => ({ token: 'tok', groupId: GROUP_ID }), fetchImpl };

  const created = await createTabelaPrecoAtomicHttp({ nome: 'Tabela 001', itens: [] }, opts);
  const updated = await updateTabelaPrecoAtomicHttp(TABELA_ID, { nome: 'Tabela 001', itens: { criar: [], atualizar: [], inativar: [] } }, opts);
  const loaded = await getTabelaPrecoHttp(TABELA_ID, opts);

  assert.equal(created.id, TABELA_ID);
  assert.equal(updated.id, TABELA_ID);
  assert.equal(loaded.id, TABELA_ID);
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    'POST https://api.sintetico.test/api/v1/tabelas-preco',
    `PATCH https://api.sintetico.test/api/v1/tabelas-preco/${TABELA_ID}`,
    `GET https://api.sintetico.test/api/v1/tabelas-preco/${TABELA_ID}`,
  ]);
  assert.equal(calls[0].headers['X-Group-Id'], GROUP_ID);
  assert.equal(calls[0].headers['Cache-Control'], 'no-store');
});

test('TabelaPrecoFormCompleto liga gravacao atomica HTTP opt-in sem remover fluxo legado', async () => {
  const source = await readFile(
    new URL('../src/components/cadastros/TabelaPrecoFormCompleto.jsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /VITE_ERP_HTTP_TABELA_PRECO === 'true'/);
  assert.match(source, /createTabelaPrecoAtomicHttp/);
  assert.match(source, /updateTabelaPrecoAtomicHttp/);
  assert.match(source, /buildTabelaPrecoUpdateAtomicPayload/);
});

test('lista oficial de Preços preserva paginação, busca, escopo e zero confirmado', async () => {
  const controller = new AbortController();
  const options = {
    baseUrl: 'https://erp.example.test',
    getScope: () => ({ token: 'sintetico', groupId: GROUP_ID, empresaId: PROD_1 }),
    fetchImpl: async (url, request) => {
      const route = new URL(url);
      assert.equal(route.pathname, '/api/v1/tabelas-preco');
      assert.deepEqual(Object.fromEntries(route.searchParams), {
        limit: '20', offset: '20', search: '001', order_by: 'codigo', order_dir: 'asc',
      });
      assert.equal(request.headers['X-Empresa-Id'], PROD_1);
      assert.equal(request.signal, controller.signal);
      return Response.json({ data: [], meta: { total: 0, hasMore: false } });
    },
  };
  assert.deepEqual(await listTabelaPrecoHttp({
    limit: 20, offset: 20, search: '001', orderBy: 'codigo', orderDir: 'asc', signal: controller.signal,
  }, options), { items: [], total: 0, hasMore: false });
});

test('lista oficial de Preços distingue falha e resposta incompleta de zero', async () => {
  const options = {
    baseUrl: 'https://erp.example.test',
    getScope: () => ({ token: 'sintetico', groupId: GROUP_ID, empresaId: PROD_1 }),
  };
  await assert.rejects(listTabelaPrecoHttp({}, {
    ...options, fetchImpl: async () => Response.json({ error: { code: 'UNAVAILABLE' } }, { status: 503 }),
  }), { status: 503, code: 'UNAVAILABLE' });
  await assert.rejects(listTabelaPrecoHttp({}, {
    ...options, fetchImpl: async () => Response.json({ data: [] }),
  }), { status: 502, code: 'TABELA_PRECO_INVALID_RESPONSE' });
});


test('editor carrega todas as páginas oficiais e recusa baseline inconsistente', async () => {
  const items = Array.from({ length: 201 }, (_, index) => ({
    id: `55555555-5555-4555-8555-${String(index).padStart(12, '0')}`,
  }));
  const offsets = [];
  const options = {
    baseUrl: 'https://erp.example.test',
    getScope: () => ({ token: 'synthetic', actorId: ITEM_1, groupId: GROUP_ID, empresaId: PROD_1 }),
    fetchImpl: async (url) => {
      const request = new URL(url);
      const offset = Number(request.searchParams.get('offset'));
      assert.equal(request.pathname, `/api/v1/tabelas-preco/${TABELA_ID}/itens`);
      assert.equal(request.searchParams.get('ativo'), 'true');
      offsets.push(offset);
      return Response.json({
        data: items.slice(offset, offset + 200),
        meta: { limit: 200, offset, total: 201, hasMore: offset === 0 },
      });
    },
  };
  assert.deepEqual(await listTabelaPrecoItensForEdit(TABELA_ID, options), items);
  assert.deepEqual(offsets, [0, 200]);
  await assert.rejects(listTabelaPrecoItensForEdit(TABELA_ID, {
    ...options,
    fetchImpl: async () => Response.json({
      data: [], meta: { limit: 200, offset: 0, total: 1, hasMore: true },
    }),
  }), { status: 502, code: 'TABELA_PRECO_INVALID_RESPONSE' });
});
