/**
 * Recorte 38 — pages Empresas/Site/Hub/Chatbot + forms Financeiro a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Empresas + OrcamentoSite: buscas tipadas e contato tipado', () => {
  const empresas = readFileSync('src/pages/Empresas.jsx', 'utf8');
  const site = readFileSync('src/pages/OrcamentoSite.jsx', 'utf8');
  assert.match(empresas, /type="search"/);
  assert.match(empresas, /aria-label="Buscar empresa por nome ou documento"/);
  assert.match(empresas, /placeholder="Buscar empresa…"/);
  assert.match(site, /type="search"/);
  assert.match(site, /aria-label="Buscar produtos do catálogo do site"/);
  assert.match(site, /placeholder="Buscar produtos…"/);
  assert.match(site, /type="email"/);
  assert.match(site, /type="tel"/);
  assert.match(site, /placeholder="CPF\/CNPJ…"/);
});

test('HubAtendimento + ChatbotAtendimento: busca/mensagem a11y', () => {
  const hub = readFileSync('src/pages/HubAtendimento.jsx', 'utf8');
  const bot = readFileSync('src/pages/ChatbotAtendimento.jsx', 'utf8');
  assert.match(hub, /type="search"/);
  assert.match(hub, /aria-label="Buscar atendimento por cliente ou assunto"/);
  assert.match(hub, /placeholder="Buscar cliente, assunto…"/);
  assert.match(hub, /aria-label="Mensagem do atendente"/);
  assert.match(hub, /placeholder="Digite sua mensagem… \(Enter para enviar\)"/);
  assert.match(bot, /aria-label="Mensagem do chatbot"/);
  assert.match(bot, /placeholder="Digite sua mensagem…"/);
  assert.match(bot, /role="status"/);
});

test('Financeiro ContaPagar/Receber/Movimento: placeholders …', () => {
  const pagarDados = readFileSync('src/components/financeiro/ContaPagarDadosGerais.jsx', 'utf8');
  const receberVinc = readFileSync('src/components/financeiro/ContaReceberVinculosSection.jsx', 'utf8');
  const pagarVinc = readFileSync('src/components/financeiro/ContaPagarVinculosSection.jsx', 'utf8');
  const receberForm = readFileSync('src/components/financeiro/ContaReceberForm.jsx', 'utf8');
  const pagarForm = readFileSync('src/components/financeiro/ContaPagarForm.jsx', 'utf8');
  const mov = readFileSync('src/components/financeiro/AdicionarMovimentoForm.jsx', 'utf8');
  const caixa = readFileSync('src/components/financeiro/CaixaCentral.jsx', 'utf8');
  const liq = readFileSync('src/components/financeiro/DetalhesLiquidacao.jsx', 'utf8');
  assert.match(pagarDados, /placeholder="Selecione o fornecedor…"/);
  assert.match(pagarDados, /placeholder="Selecione a empresa…"/);
  assert.match(receberVinc, /placeholder="Nenhum pedido vinculado…"/);
  assert.match(pagarVinc, /placeholder="Nenhuma OC vinculada…"/);
  assert.match(receberForm, /placeholder="Observações adicionais…"/);
  assert.match(pagarForm, /placeholder="Observações sobre pagamento…"/);
  assert.match(mov, /placeholder="Descreva o movimento…"/);
  assert.match(mov, /placeholder="Nº NF, Pedido, Cupom…"/);
  assert.match(caixa, /placeholder="Informações adicionais…"/);
  assert.match(liq, /placeholder="Informações adicionais sobre a liquidação…"/);
  assert.doesNotMatch(pagarDados, /placeholder="Selecione o fornecedor\.\.\."/);
});
