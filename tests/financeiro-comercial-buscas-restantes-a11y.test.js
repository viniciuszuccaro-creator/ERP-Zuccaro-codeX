/**
 * Recorte 36 — buscas Financeiro/Comercial restantes + Visualizador + SearchInputIsolado.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Financeiro: Conciliação, Multicanal e PDV com busca tipada', () => {
  const conciliacao = readFileSync('src/components/financeiro/PainelConciliacao.jsx', 'utf8');
  const multicanal = readFileSync('src/components/financeiro/VendasMulticanal.jsx', 'utf8');
  const pdv = readFileSync('src/components/financeiro/CaixaPDVCompleto.jsx', 'utf8');
  assert.match(conciliacao, /type="search"/);
  assert.match(conciliacao, /aria-label="Buscar conciliação por histórico ou documento"/);
  assert.match(conciliacao, /placeholder="Buscar por histórico ou documento…"/);
  assert.match(multicanal, /type="search"/);
  assert.match(multicanal, /aria-label="Buscar vendas multicanal por pedido ou cliente"/);
  assert.match(multicanal, /placeholder="Buscar pedido ou cliente…"/);
  assert.doesNotMatch(multicanal, /🔍/);
  assert.match(pdv, /aria-label="Buscar produto no PDV"/);
  assert.match(pdv, /placeholder="Buscar produto…"/);
  assert.match(pdv, /aria-label="Buscar cliente no PDV"/);
  assert.match(pdv, /placeholder="Buscar cliente…"/);
  assert.match(pdv, /role="status"/);
  assert.doesNotMatch(pdv, /🔍 Buscar produto/);
});

test('Comercial: Revenda, TabelaPreço itens e Histórico com busca tipada', () => {
  const revenda = readFileSync('src/components/comercial/ItensRevendaTab.jsx', 'utf8');
  const itens = readFileSync('src/components/comercial/TabelaPrecoItensModal.jsx', 'utf8');
  const hist = readFileSync('src/components/comercial/ClienteHistoricoPedidosSection.jsx', 'utf8');
  assert.match(revenda, /type="search"/);
  assert.match(revenda, /aria-label="Buscar produto de revenda por código ou nome"/);
  assert.match(itens, /placeholder="Buscar produtos na tabela…"/);
  assert.match(itens, /aria-label="Buscar produtos na tabela de preço"/);
  assert.match(hist, /type="search"/);
  assert.match(hist, /aria-label="Buscar histórico de pedidos por código"/);
  assert.match(hist, /placeholder="Buscar por código…"/);
});

test('Cadastros: TabelaPrecoCompleto + VisualizadorUniversal busca tipada', () => {
  const tabela = readFileSync('src/components/cadastros/TabelaPrecoFormCompleto.jsx', 'utf8');
  const vis = readFileSync('src/components/cadastros/VisualizadorUniversalEntidade.jsx', 'utf8');
  assert.match(tabela, /type="search"/);
  assert.match(tabela, /aria-label="Buscar produto para incluir na tabela de preço"/);
  assert.match(tabela, /placeholder="Digite para buscar…"/);
  assert.match(vis, /type="search"/);
  assert.match(vis, /aria-label=\{`Buscar \$\{TITULO\}`\}/);
  assert.match(vis, /placeholder=\{`Buscar \$\{TITULO\}…`\}/);
});

test('SearchInputIsolado: type=search + aria-label padrão', () => {
  const src = readFileSync('src/components/ui/SearchInputIsolado.jsx', 'utf8');
  assert.match(src, /placeholder = "Buscar…"/);
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label=\{ariaLabel\}/);
  assert.match(src, /aria-hidden/);
});
