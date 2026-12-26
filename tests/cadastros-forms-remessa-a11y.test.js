/**
 * Recorte 33 — Gateways/Filial/forms Cadastros + Remessa + Produto selects a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('GestorGatewaysPagamento: busca tipada + ícone aria-hidden', () => {
  const src = readFileSync('src/components/cadastros/GestorGatewaysPagamento.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label="Buscar gateway de pagamento"/);
  assert.match(src, /placeholder="Buscar gateway…"/);
  assert.match(src, /data-action="cadastros-gateways-busca"/);
  assert.match(src, /<CreditCard className="[^"]+"\s+aria-hidden\s*\/>/);
});

test('FilialForm: labels htmlFor + CNPJ tipado + placeholders …', () => {
  const src = readFileSync('src/components/cadastros/FilialForm.jsx', 'utf8');
  assert.match(src, /htmlFor="filial-razao-social"/);
  assert.match(src, /id="filial-cnpj"[\s\S]{0,120}?inputMode="numeric"/);
  assert.match(src, /placeholder="00\.000\.000\/0001-00…"/);
  assert.match(src, /placeholder="Selecione a matriz…"/);
});

test('Segmento/Departamento/TabelaPreco/Marca: placeholders … e ids', () => {
  const segmento = readFileSync('src/components/cadastros/SegmentoClienteForm.jsx', 'utf8');
  const depto = readFileSync('src/components/cadastros/DepartamentoForm.jsx', 'utf8');
  const tabela = readFileSync('src/components/cadastros/TabelaPrecoForm.jsx', 'utf8');
  const marca = readFileSync('src/components/cadastros/MarcaForm.jsx', 'utf8');
  assert.match(segmento, /htmlFor="segmento-nome"/);
  assert.match(segmento, /placeholder="Metalúrgicas, Construtoras, Varejo…"/);
  assert.match(depto, /htmlFor="departamento-nome"/);
  assert.match(depto, /placeholder="Comercial, TI, RH…"/);
  assert.match(tabela, /htmlFor="tabela-preco-nome"/);
  assert.match(tabela, /placeholder="Ex\.: Atacado SP, Varejo Nacional…"/);
  assert.match(marca, /htmlFor="marca-site"/);
  assert.match(marca, /type="url"/);
  assert.match(marca, /placeholder="https:\/\/…"/);
});

test('ProdutoForm + Remessa: selects com …', () => {
  const produto = readFileSync('src/components/cadastros/ProdutoFormV22_Completo.jsx', 'utf8');
  const remessa = readFileSync('src/components/financeiro/GestaoRemessaRetorno.jsx', 'utf8');
  assert.match(produto, /placeholder="Selecione…"/);
  assert.doesNotMatch(produto, /placeholder="Selecione\.\.\."/);
  assert.match(produto, /placeholder="Descrição detalhada para SEO…"/);
  assert.match(remessa, /htmlFor="remessa-banco"/);
  assert.match(remessa, /aria-label="Selecionar banco da remessa"/);
  assert.match(remessa, /placeholder="Selecione o banco…"/);
});
