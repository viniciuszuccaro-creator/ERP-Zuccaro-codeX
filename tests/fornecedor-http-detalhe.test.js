import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  buildFornecedorHttpDetailSections,
  formatCepFornecedor,
  formatDocumentoFornecedor,
} from '../src/components/cadastros/fornecedor/fornecedorHttpDetalheModel.js';

test('formatDocumentoFornecedor formata CPF/CNPJ e preserva fallback sem fabricar dado', () => {
  assert.equal(formatDocumentoFornecedor('12345678901'), '123.456.789-01');
  assert.equal(formatDocumentoFornecedor('11222333000181'), '11.222.333/0001-81');
  assert.equal(formatDocumentoFornecedor(''), '—');
  assert.equal(formatDocumentoFornecedor(null), '—');
});

test('formatCepFornecedor formata CEP de 8 digitos e trata ausencia', () => {
  assert.equal(formatCepFornecedor('01310100'), '01310-100');
  assert.equal(formatCepFornecedor(''), '—');
});

test('buildFornecedorHttpDetailSections expoe todos os campos migrados do contrato HTTP de Fornecedor', () => {
  const sample = {
    codigo: 'FOR-0001',
    codigo_legado: 'SCI-42',
    source_system: 'SCI',
    tipo_pessoa: 'Pessoa Juridica',
    cpf_cnpj: '11222333000181',
    nome: 'Fornecedor Sintetico LTDA',
    razao_social: 'Fornecedor Sintetico Industria e Comercio LTDA',
    nome_fantasia: 'Sintetico Acos',
    tipo_fornecedor: 'Materia-Prima',
    categoria: 'Aco',
    status_fornecedor: 'Ativo',
    status: 'Ativo',
    email: 'vendas@sintetico.test',
    telefone: '1133334444',
    whatsapp: '11999998888',
    contato_responsavel: 'Contato Sintetico',
    endereco: 'Rua Sintetica, 100',
    bairro: 'Distrito Industrial',
    cidade: 'Sao Paulo',
    estado: 'SP',
    cep: '01310100',
    endereco_cobranca: {
      endereco: 'Av. Cobranca Sintetica, 200',
      bairro: 'Centro',
      cidade: 'Campinas',
      estado: 'SP',
      cep: '13010000',
    },
  };

  const sections = buildFornecedorHttpDetailSections(sample);
  assert.deepEqual(
    sections.map((s) => s.id),
    ['identificacao', 'classificacao', 'contato', 'endereco', 'endereco_cobranca'],
  );

  const byField = Object.fromEntries(
    sections.flatMap((s) => s.fields.map(([key, _label, value]) => [key, value])),
  );
  assert.equal(byField.codigo, 'FOR-0001');
  assert.equal(byField.codigo_legado, 'SCI-42');
  assert.equal(byField.source_system, 'SCI');
  assert.equal(byField.tipo_pessoa, 'Pessoa Juridica');
  assert.equal(byField.cpf_cnpj, '11.222.333/0001-81');
  assert.equal(byField.nome, 'Fornecedor Sintetico LTDA');
  assert.equal(byField.razao_social, 'Fornecedor Sintetico Industria e Comercio LTDA');
  assert.equal(byField.nome_fantasia, 'Sintetico Acos');
  assert.equal(byField.tipo_fornecedor, 'Materia-Prima');
  assert.equal(byField.categoria, 'Aco');
  assert.equal(byField.status_fornecedor, 'Ativo');
  assert.equal(byField.status, 'Ativo');
  assert.equal(byField.email, 'vendas@sintetico.test');
  assert.equal(byField.telefone, '1133334444');
  assert.equal(byField.whatsapp, '11999998888');
  assert.equal(byField.contato_responsavel, 'Contato Sintetico');
  assert.equal(byField.endereco, 'Rua Sintetica, 100');
  assert.equal(byField.bairro, 'Distrito Industrial');
  assert.equal(byField.cidade, 'Sao Paulo');
  assert.equal(byField.estado, 'SP');
  assert.equal(byField.cep, '01310-100');
  assert.equal(byField.cobranca_endereco, 'Av. Cobranca Sintetica, 200');
  assert.equal(byField.cobranca_bairro, 'Centro');
  assert.equal(byField.cobranca_cidade, 'Campinas');
  assert.equal(byField.cobranca_estado, 'SP');
  assert.equal(byField.cobranca_cep, '13010-000');
});

test('buildFornecedorHttpDetailSections indica endereco_cobranca ausente sem fabricar valores', () => {
  const sections = buildFornecedorHttpDetailSections({
    codigo: 'FOR-0002',
    nome: 'Fornecedor PF',
    status: 'Ativo',
    endereco_cobranca: null,
  });
  const cobranca = sections.find((s) => s.id === 'endereco_cobranca');
  assert.ok(cobranca);
  assert.deepEqual(cobranca.fields, [['cobranca_ausente', 'Situação', 'Não informado']]);
});

test('VisualizadorUniversalEntidadeV24 usa FornecedorHttpDetalheDialog em modo leitura HTTP', async () => {
  const viewer = await readFile(
    new URL('../src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx', import.meta.url),
    'utf8',
  );
  assert.match(viewer, /import FornecedorHttpDetalheDialog from '@\/components\/cadastros\/fornecedor\/FornecedorHttpDetalheDialog'/);
  assert.match(viewer, /<FornecedorHttpDetalheDialog[\s\S]*open=\{showSupplierDetail\}/);
});
