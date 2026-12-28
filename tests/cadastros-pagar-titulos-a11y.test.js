/**
 * Recorte 29 — limpar busca Cadastros + lista vazia Pagar + títulos do pedido a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Cadastros: botões Limpar busca com aria-label e data-action', () => {
  const src = readFileSync('src/pages/Cadastros.jsx', 'utf8');
  assert.match(src, /aria-label="Limpar busca universal de Cadastros"/);
  assert.match(src, /data-action="cadastros-limpar-busca"/);
  assert.match(src, /data-action="cadastros-limpar-busca-vazia"/);
});

test('TabelaPagar: lista vazia com role=status', () => {
  const src = readFileSync('src/components/financeiro/contas-pagar/TabelaPagar.jsx', 'utf8');
  assert.match(src, /data-testid="financeiro-pagar-lista-vazia"/);
  assert.match(src, /role="status"/);
  assert.match(src, /aria-live="polite"/);
});

test('PedidoTitulosHttp: aria-busy, labels htmlFor e Carregando…', () => {
  const src = readFileSync('src/components/comercial/pedido/PedidoTitulosHttp.jsx', 'utf8');
  assert.match(src, /aria-busy=\{busy \? 'true' : undefined\}/);
  assert.match(src, /pedido-titulos-carregando/);
  assert.match(src, /Carregando títulos…/);
  assert.match(src, /htmlFor=\{`pedido-titulo-\$\{key\}`\}/);
  assert.match(src, /htmlFor="pedido-titulo-baixa-parcela"/);
  assert.match(src, /htmlFor="pedido-titulo-baixa-valor"/);
  assert.match(src, /aria-labelledby="pedido-titulos-heading"/);
  assert.match(src, /data-action="pedido-consultar-titulos"/);
  assert.match(src, /data-action="pedido-registrar-baixa"/);
});
