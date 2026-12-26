/**
 * Recorte 41 — buscas Estoque tabs, Portal e Produção a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Estoque: Solicitações, Recebimento, Requisições e Lotes tipados', () => {
  const sol = readFileSync('src/components/estoque/SolicitacoesTab.jsx', 'utf8');
  const rec = readFileSync('src/components/estoque/RecebimentoTab.jsx', 'utf8');
  const req = readFileSync('src/components/estoque/RequisicoesAlmoxarifadoTab.jsx', 'utf8');
  const lotes = readFileSync('src/components/estoque/ControleLotesValidade.jsx', 'utf8');
  for (const [src, label] of [
    [sol, 'Buscar solicitações de estoque por produto, número, solicitante, setor ou status'],
    [rec, 'Buscar recebimentos por número, fornecedor, NF, responsável, produto ou status'],
    [req, 'Buscar requisições de almoxarifado por número, solicitante, setor, produto ou status'],
    [lotes, 'Buscar lotes por produto ou lote'],
  ]) {
    assert.match(src, /type="search"/);
    assert.match(src, new RegExp(`aria-label="${label}"`));
  }
  assert.match(sol, /placeholder="Buscar por produto, nº solicitação, solicitante, setor, status, aprovador…"/);
  assert.match(lotes, /placeholder="Buscar produto ou lote…"/);
});

test('Portal: Pedidos, FAQ, Documentos e Downloads tipados', () => {
  const pedidos = readFileSync('src/components/portal/PedidosCliente.jsx', 'utf8');
  const faq = readFileSync('src/components/portal/FAQAjuda.jsx', 'utf8');
  const docs = readFileSync('src/components/portal/DocumentosCliente.jsx', 'utf8');
  const dl = readFileSync('src/components/portal/DownloadsDocumentos.jsx', 'utf8');
  assert.match(pedidos, /type="search"/);
  assert.match(pedidos, /aria-label="Buscar pedidos do portal por número"/);
  assert.match(faq, /aria-label="Buscar dúvidas no FAQ do portal"/);
  assert.match(faq, /placeholder="Buscar dúvidas…"/);
  assert.match(docs, /aria-label="Buscar documentos do portal"/);
  assert.match(dl, /aria-label="Buscar downloads por número ou chave"/);
  assert.match(dl, /aria-label="Filtrar tipo de documento para download"/);
});

test('Produção SeletorProdutos: busca tipada e UTF-8 código', () => {
  const src = readFileSync('src/components/producao/SeletorProdutosProducao.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label="Buscar produto de produção por nome, código ou bitola"/);
  assert.match(src, /placeholder="Buscar produto, código ou bitola…"/);
  assert.doesNotMatch(src, /cÃ³digo/);
  assert.match(src, /aria-label="Filtrar tipo de produto de produção"/);
});
