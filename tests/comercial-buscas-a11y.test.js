/**
 * Recorte 35 — buscas Comercial/Fiscal + selects FormaPagamento a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Clientes/Pedidos/Entrega/Retirada: buscas tipadas', () => {
  const clientes = readFileSync('src/components/comercial/ClientesTabOptimized.jsx', 'utf8');
  const pedidos = readFileSync('src/components/comercial/PedidosTab.jsx', 'utf8');
  const entrega = readFileSync('src/components/comercial/PedidosEntregaTab.jsx', 'utf8');
  const retirada = readFileSync('src/components/comercial/PedidosRetiradaTab.jsx', 'utf8');
  assert.match(clientes, /type="search"/);
  assert.match(clientes, /aria-label="Buscar clientes por nome, documento, telefone, vendedor, região ou cidade"/);
  assert.match(clientes, /placeholder="Buscar por nome, razão, CPF, CNPJ, telefone, vendedor, região, cidade…"/);
  assert.match(pedidos, /placeholder="Buscar por número, cliente, vendedor, tipo, origem, status…"/);
  assert.match(pedidos, /aria-label="Buscar pedidos por número, cliente, vendedor, tipo, origem ou status"/);
  assert.doesNotMatch(pedidos, /nÃºmero/);
  assert.match(entrega, /type="search"/);
  assert.match(entrega, /aria-label="Buscar pedidos de entrega por pedido ou cliente"/);
  assert.match(retirada, /type="search"/);
  assert.match(retirada, /aria-label="Buscar pedidos de retirada por pedido ou cliente"/);
});

test('SelecionarProduto Form/Modal + Comissoes: busca tipada', () => {
  const form = readFileSync('src/components/comercial/SelecionarProdutoForm.jsx', 'utf8');
  const modal = readFileSync('src/components/comercial/SelecionarProdutoModal.jsx', 'utf8');
  const comissoes = readFileSync('src/components/comercial/ComissoesTab.jsx', 'utf8');
  for (const src of [form, modal]) {
    assert.match(src, /type="search"/);
    assert.match(src, /aria-label="Buscar produto por código ou descrição"/);
    assert.match(src, /placeholder="Buscar por código ou descrição…"/);
  }
  assert.match(comissoes, /type="search"/);
  assert.match(comissoes, /aria-label="Buscar comissões por vendedor, pedido, cliente, status ou aprovador"/);
  assert.match(comissoes, /placeholder="Buscar por vendedor, pedido, cliente, status, aprovador…"/);
});

test('NotasFiscaisTabView: busca tipada + empty status', () => {
  const src = readFileSync('src/components/comercial/notas-fiscais/NotasFiscaisTabView.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label="Buscar notas fiscais por cliente, número, série, chave, documento, tipo ou pedido"/);
  assert.match(src, /placeholder="Buscar por cliente, número, série, chave, CPF\/CNPJ, tipo, pedido…"/);
  assert.match(src, /aria-label="Filtrar status das notas fiscais"/);
  assert.match(src, /role="status"/);
});

test('FormaPagamentoFormCompleto: selects gateway/banco com …', () => {
  const src = readFileSync('src/components/cadastros/FormaPagamentoFormCompleto.jsx', 'utf8');
  assert.match(src, /placeholder="Selecione o gateway…"/);
  assert.match(src, /placeholder="Selecione o banco…"/);
  assert.doesNotMatch(src, /placeholder="Selecione o gateway\.\.\."/);
});
