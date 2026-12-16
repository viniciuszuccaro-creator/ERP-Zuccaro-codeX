import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {
  requiresLegacyProductClassification,
  toProdutoHttpPayload,
} from '../src/components/cadastros/produto/produtoHttpPolicy.js';

test('toProdutoHttpPayload preserva codigo_barras em create/update e permite limpar em update', () => {
  const created = toProdutoHttpPayload({
    descricao: 'Vergalhao CA-50 10mm Sintetico',
    codigo_barras: '  7891234567890  ',
    tipo_item: 'Revenda',
  });
  assert.equal(created.codigo_barras, '7891234567890');

  const createdWithoutBarcode = toProdutoHttpPayload({
    descricao: 'Vergalhao sem EAN',
    codigo_barras: '   ',
  });
  assert.equal('codigo_barras' in createdWithoutBarcode, false);

  const cleared = toProdutoHttpPayload({
    descricao: 'Vergalhao CA-50 10mm Sintetico',
    codigo_barras: '',
  }, { update: true });
  assert.equal(cleared.codigo_barras, null);
});

test('toProdutoHttpPayload aceita produto migrado de Revenda com classificacao opcional nula', () => {
  const payload = toProdutoHttpPayload({
    codigo: 'REV-0042',
    codigo_barras: '7890000000421',
    descricao: 'Arame Recozido 18 Sintetico',
    tipo_item: 'Revenda',
    unidade_principal: 'KG',
    unidade_medida: 'KG',
    unidades_secundarias: [],
    setor_atividade_id: null,
    grupo_produto_id: null,
    marca_id: null,
    multiplo_venda: 1,
    quantidade_minima_venda: 0,
  }, { update: true });

  assert.equal(payload.codigo, 'REV-0042');
  assert.equal(payload.codigo_barras, '7890000000421');
  assert.equal(payload.descricao, 'Arame Recozido 18 Sintetico');
  assert.equal('setor_atividade_id' in payload, false);
  assert.equal('grupo_produto_id' in payload, false);
  assert.equal('marca_id' in payload, false);
});

test('requiresLegacyProductClassification dispensa classificacao legada apenas em edicao HTTP de produto existente', () => {
  assert.equal(requiresLegacyProductClassification(true, '11111111-1111-4111-8111-111111111111'), false);
  assert.equal(requiresLegacyProductClassification(true, null), true);
  assert.equal(requiresLegacyProductClassification(true, undefined), true);
  assert.equal(requiresLegacyProductClassification(false, '11111111-1111-4111-8111-111111111111'), true);
});

test('ProdutoFormV22_Completo usa requiresLegacyProductClassification e mantem codigo_barras controlado', async () => {
  const source = await readFile(
    new URL('../src/components/cadastros/ProdutoFormV22_Completo.jsx', import.meta.url),
    'utf8',
  );
  assert.match(source, /if\s*\(\s*requiresLegacyProductClassification\(produtoHttp,\s*produto\?\.id\)\s*\)/);
  assert.match(source, /value=\{formData\.codigo_barras \|\| ''\}/);
});
