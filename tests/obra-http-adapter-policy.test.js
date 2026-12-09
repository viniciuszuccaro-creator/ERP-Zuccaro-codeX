import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  listClienteObrasHttp,
  getClienteObraHttp,
  createClienteObraHttp,
  updateClienteObraHttp,
  linkObraEmpresaHttp,
  unlinkObraEmpresaHttp,
  restoreObraEmpresaHttp,
} from '../src/api/obraHttp.js';
import {
  buildObraCreatePayload,
  buildObraUpdatePayload,
  buildObrasQueryKey,
} from '../src/components/comercial/obras/obraHttpPolicy.js';

const CLIENTE_ID = '11111111-1111-4111-8111-111111111111';
const OBRA_ID = '22222222-2222-4222-8222-222222222222';
const LOCAL_1 = '33333333-3333-4333-8333-333333333333';
const LOCAL_2 = '44444444-4444-4444-8444-444444444444';
const EMPRESA_ID = '55555555-5555-4555-8555-555555555555';
const GROUP_ID = '66666666-6666-4666-8666-666666666666';

test('buildObraCreatePayload exige nome, cliente_local_id persistido, 1 principal e sem duplicidade', () => {
  const payload = buildObraCreatePayload({
    nome: '  Obra Sintetica Norte  ',
    observacao: 'Entrega programada',
    locais: [
      { cliente_local_id: LOCAL_1, uso_na_obra: 'FISICO', principal: true },
      { cliente_local_id: LOCAL_2, uso_na_obra: 'ENTREGA', principal: false },
    ],
  });
  assert.equal(payload.nome, 'Obra Sintetica Norte');
  assert.equal(payload.locais.length, 2);
  assert.equal(payload.locais[0].principal, true);

  assert.throws(() => buildObraCreatePayload({ nome: '', locais: [{ cliente_local_id: LOCAL_1, uso_na_obra: 'FISICO', principal: true }] }));
  assert.throws(() => buildObraCreatePayload({ nome: 'Obra', locais: [] }));
  assert.throws(() => buildObraCreatePayload({
    nome: 'Obra',
    locais: [
      { cliente_local_id: LOCAL_1, uso_na_obra: 'FISICO', principal: true },
      { cliente_local_id: LOCAL_2, uso_na_obra: 'ENTREGA', principal: true },
    ],
  }), /exatamente um endereço principal/i);
  assert.throws(() => buildObraCreatePayload({
    nome: 'Obra',
    locais: [
      { cliente_local_id: LOCAL_1, uso_na_obra: 'FISICO', principal: true },
      { cliente_local_id: LOCAL_1, uso_na_obra: 'FISICO', principal: false },
    ],
  }), /duplicados/i);
});

test('buildObraUpdatePayload gera diff minimo e valida status', () => {
  const patch = buildObraUpdatePayload(
    { nome: 'Obra A', status: 'ATIVA', observacao: 'Antiga' },
    { nome: 'Obra A Editada', status: 'PAUSADA', observacao: 'Antiga' },
  );
  assert.deepEqual(patch, { nome: 'Obra A Editada', status: 'PAUSADA' });
  assert.throws(() => buildObraUpdatePayload({ nome: 'A', status: 'ATIVA' }, { nome: 'A', status: 'ATIVA' }), /Nenhuma alteração/i);
  assert.throws(() => buildObraUpdatePayload({ nome: 'A', status: 'ATIVA' }, { status: 'INVALIDO' }), /Status inválido/i);
});

test('buildObrasQueryKey isola cache por usuario, grupo, empresa, cliente e filtros', () => {
  const k1 = buildObrasQueryKey({ userId: 'u1', groupId: GROUP_ID, empresaId: EMPRESA_ID, clienteId: CLIENTE_ID, search: 'Norte' });
  const k2 = buildObrasQueryKey({ userId: 'u1', groupId: GROUP_ID, empresaId: '', clienteId: CLIENTE_ID, search: 'Norte' });
  assert.notDeepEqual(k1, k2);
});

test('obraHttp exige sessao/grupo, exige empresa quando operacional=true e chama rotas oficiais', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : null });
    return {
      ok: true,
      status: 200,
      json: async () => (init.method === 'GET' && (url.endsWith('/obras') || url.includes('/obras?'))
        ? { data: [{ id: OBRA_ID, codigo: '000001' }], meta: { total: 1, limit: 20, offset: 0, hasMore: false } }
        : { data: { id: OBRA_ID, codigo: '000001' } }),
    };
  };

  await assert.rejects(
    () => listClienteObrasHttp(CLIENTE_ID, { operacional: true }, {
      baseUrl: 'https://api.test',
      getScope: () => ({ token: 'tok', groupId: GROUP_ID, empresaId: '' }),
      fetchImpl,
    }),
    (err) => err.status === 403 && err.code === 'EMPRESA_SCOPE_REQUIRED',
  );

  const opts = {
    baseUrl: 'https://api.test',
    getScope: () => ({ token: 'tok', groupId: GROUP_ID, empresaId: EMPRESA_ID }),
    fetchImpl,
  };

  await listClienteObrasHttp(CLIENTE_ID, { search: 'Norte', limit: 20, offset: 0, operacional: true }, opts);
  await createClienteObraHttp(CLIENTE_ID, { nome: 'Obra', locais: [{ cliente_local_id: LOCAL_1, uso_na_obra: 'FISICO', principal: true }] }, opts);
  await updateClienteObraHttp(CLIENTE_ID, OBRA_ID, { nome: 'Obra 2' }, opts);
  await getClienteObraHttp(CLIENTE_ID, OBRA_ID, opts);
  await linkObraEmpresaHttp(CLIENTE_ID, OBRA_ID, EMPRESA_ID, opts);
  await unlinkObraEmpresaHttp(CLIENTE_ID, OBRA_ID, EMPRESA_ID, opts);
  await restoreObraEmpresaHttp(CLIENTE_ID, OBRA_ID, EMPRESA_ID, opts);

  assert.equal(calls.length, 7);
  assert.match(calls[0].url, /\/api\/v1\/clientes\/.*\/obras\?search=Norte&limit=20&offset=0&operacional=true$/);
  assert.equal(calls[1].method, 'POST');
  assert.equal(calls[2].method, 'PATCH');
  assert.equal(calls[3].method, 'GET');
  assert.equal(calls[4].method, 'POST');
  assert.match(calls[4].url, /\/empresas\/55555555/);
  assert.equal(calls[5].method, 'DELETE');
  assert.equal(calls[6].method, 'POST');
  assert.match(calls[6].url, /\/restore$/);
});

test('ObraClienteHttpPanel preserva fail-closed e releitura pelo ID apos salvar', () => {
  const src = readFileSync('src/components/comercial/obras/ObraClienteHttpPanel.jsx', 'utf8');
  assert.match(src, /canCreate = false/);
  assert.match(src, /canEdit = false/);
  assert.match(src, /canLinkEmpresa = false/);
  assert.match(src, /getClienteObraHttp\(clienteId, savedId\)/);
  assert.match(src, /cliente_local_id: selectedLocalId/);
});

test('CentralCliente360Panel conecta ObraClienteHttpPanel sob RBAC fail-closed e zera estado ao trocar contexto', () => {
  const src = readFileSync('src/components/comercial/CentralCliente360Panel.jsx', 'utf8');
  assert.match(src, /import ObraClienteHttpPanel from '@\/components\/comercial\/obras\/ObraClienteHttpPanel'/);
  assert.match(src, /data-action="central360-gerenciar-obras"/);
  assert.match(src, /hasPermission\('Cadastros', 'obra', 'visualizar'\)/);
  assert.match(src, /canCreate=\{!permissionsLoading && hasPermission\('Cadastros', 'obra', 'criar'\)\}/);
  assert.match(src, /canEdit=\{!permissionsLoading && hasPermission\('Cadastros', 'obra', 'editar'\)\}/);
  assert.match(src, /canLinkEmpresa=\{!permissionsLoading && hasPermission\('Cadastros', 'obra', 'vincular-empresa'\)\}/);
  assert.match(src, /empresasDisponiveis=\{.*\.filter\(\(link\) => link\.empresa_id\)\.map\(\(link\) => \(\{ \.\.\.link, id: link\.empresa_id \}\)\)\}/);
  assert.match(src, /setShowObrasManager\(false\)/);
  assert.match(src, /locaisCliente=\{blocks\.locais\?\.items \|\| \[\]\}/);
});
