import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  buildFornecedorHttpPatch,
  createFornecedorHttpDraft,
} from '../src/components/cadastros/fornecedor/fornecedorHttpDetalheModel.js';
import { patchFornecedorHttp } from '../src/api/fornecedorHttpWrite.js';

const SUPPLIER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const GROUP_ID = '11111111-1111-4111-8111-111111111111';
const EMPRESA_ID = '22222222-2222-4222-8222-222222222222';

const baseSupplier = {
  id: SUPPLIER_ID,
  revision: 3,
  codigo: 'FOR-0003',
  codigo_legado: 'SCI-03',
  source_system: 'SCI',
  tipo_pessoa: 'Pessoa Juridica',
  cpf_cnpj: '11222333000181',
  nome: 'Fornecedor Base',
  razao_social: 'Fornecedor Base LTDA',
  nome_fantasia: 'Base',
  email: 'contato@base.test',
  telefone: '1133334444',
  whatsapp: '',
  contato_responsavel: 'Maria',
  endereco: 'Rua A, 10',
  bairro: 'Centro',
  cidade: 'Sao Paulo',
  estado: 'SP',
  cep: '01310100',
  endereco_cobranca: {
    endereco: 'Av B, 20',
    bairro: 'Bela Vista',
    cidade: 'Sao Paulo',
    estado: 'SP',
    cep: '01311000',
  },
  tipo_fornecedor: 'Materia-Prima',
  categoria: 'Aco',
};

test('buildFornecedorHttpPatch retorna null sem mudancas e gera diff minimo com expectedRevision', () => {
  const draft = createFornecedorHttpDraft(baseSupplier);
  assert.equal(buildFornecedorHttpPatch(baseSupplier, draft), null);

  draft.nome_fantasia = '  Base Novo  ';
  draft.estado = 'rj';
  draft.endereco_cobranca.cidade = 'Campinas';
  const patch = buildFornecedorHttpPatch(baseSupplier, draft);
  assert.deepEqual(patch, {
    expectedRevision: 3,
    changes: {
      nome_fantasia: 'Base Novo',
      estado: 'RJ',
      endereco_cobranca: { cidade: 'Campinas' },
    },
  });
});

test('buildFornecedorHttpPatch respeita RBAC por campo (contato e cobranca) e permite limpar cobranca', () => {
  const draft = createFornecedorHttpDraft(baseSupplier);
  draft.nome_fantasia = 'Permitido';
  draft.email = 'bloqueado@base.test';
  draft.bairro = 'Outro';
  draft.endereco_cobranca.cidade = 'Sorocaba';

  const restricted = buildFornecedorHttpPatch(baseSupplier, draft, {
    canEditContato: false,
    canEditBilling: false,
  });
  assert.deepEqual(restricted, {
    expectedRevision: 3,
    changes: { nome_fantasia: 'Permitido' },
  });

  const clearBilling = createFornecedorHttpDraft(baseSupplier);
  clearBilling.endereco_cobranca = { endereco: '', bairro: '', cidade: '', estado: '', cep: '' };
  const cleared = buildFornecedorHttpPatch(baseSupplier, clearBilling);
  assert.deepEqual(cleared, {
    expectedRevision: 3,
    changes: { endereco_cobranca: null },
  });
});

test('patchFornecedorHttp exige contexto de Grupo, token e revisao, e preserva 409/403 do servidor', async () => {
  await assert.rejects(
    () => patchFornecedorHttp(SUPPLIER_ID, { expectedRevision: 3, changes: { nome: 'X' } }, {
      getScope: () => ({ token: '', groupId: GROUP_ID, empresaId: null }),
    }),
    (err) => err.status === 401 && err.code === 'AUTH_REQUIRED',
  );

  await assert.rejects(
    () => patchFornecedorHttp(SUPPLIER_ID, { expectedRevision: 3, changes: { nome: 'X' } }, {
      getScope: () => ({ token: 'tok', groupId: GROUP_ID, empresaId: EMPRESA_ID }),
    }),
    (err) => err.status === 403 && err.code === 'FORNECEDOR_GROUP_SCOPE_REQUIRED',
  );

  const calls = [];
  const ok = await patchFornecedorHttp(SUPPLIER_ID, { expectedRevision: 3, changes: { nome: 'Novo' } }, {
    baseUrl: 'https://api.sintetico.test',
    getScope: () => ({ token: 'tok-ok', groupId: GROUP_ID, empresaId: null }),
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        status: 200,
        json: async () => ({ data: { ...baseSupplier, nome: 'Novo', revision: 4 } }),
      };
    },
  });
  assert.equal(ok.revision, 4);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `https://api.sintetico.test/api/v1/fornecedores/${SUPPLIER_ID}`);
  assert.equal(calls[0].init.method, 'PATCH');
  assert.equal(calls[0].init.headers['X-Group-Id'], GROUP_ID);
  assert.equal('X-Empresa-Id' in calls[0].init.headers, false);

  await assert.rejects(
    () => patchFornecedorHttp(SUPPLIER_ID, { expectedRevision: 3, changes: { nome: 'Conflito' } }, {
      baseUrl: 'https://api.sintetico.test',
      getScope: () => ({ token: 'tok-ok', groupId: GROUP_ID, empresaId: null }),
      fetchImpl: async () => ({
        ok: false,
        status: 409,
        json: async () => ({ error: { code: 'FORNECEDOR_REVISION_CONFLICT', message: 'Supplier revision changed' } }),
      }),
    }),
    (err) => err.status === 409 && err.code === 'FORNECEDOR_REVISION_CONFLICT',
  );
});

test('FornecedorHttpDetalheDialog condiciona edicao a flag, contexto de Grupo, RBAC e trata 409', async () => {
  const source = await readFile(
    new URL('../src/components/cadastros/fornecedor/FornecedorHttpDetalheDialog.jsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /VITE_ERP_HTTP_FORNECEDOR_EDIT === "true"/);
  assert.match(source, /FORNECEDOR_REVISION_CONFLICT/);
  assert.match(source, /patchFornecedorHttp/);
  assert.match(source, /Recarregar/);
});
