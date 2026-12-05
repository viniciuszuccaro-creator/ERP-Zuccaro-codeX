/**
 * Recorte 46 — ações de listagem (ícones), OP, Chatbot selects, Assinatura.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Entregas / Comissões / Orçamentos / Contas a Pagar: ícones com aria-label', () => {
  const entregas = readFileSync('src/components/expedicao/EntregasListagem.jsx', 'utf8');
  const comissoes = readFileSync('src/components/comercial/ComissoesTab.jsx', 'utf8');
  const orc = readFileSync('src/components/comercial/OrcamentosTab.jsx', 'utf8');
  const pagar = readFileSync('src/components/financeiro/contas-pagar/TabelaPagar.jsx', 'utf8');
  assert.match(entregas, /aria-label="Visualizar"/);
  assert.match(entregas, /aria-label="Editar"/);
  assert.match(entregas, /aria-label="Processar logística reversa \/ devolução"/);
  assert.match(comissoes, /aria-label="Imprimir Comissão"/);
  assert.match(comissoes, /aria-label="Aprovar"/);
  assert.match(comissoes, /aria-label="Gerar Pagamento"/);
  assert.match(orc, /aria-label="Limpar filtros"/);
  assert.match(orc, /aria-label=\{proposalMode \? 'Abrir orçamento sintético' : 'Editar'\}/);
  assert.match(pagar, /aria-label="Imprimir"/);
  assert.match(pagar, /aria-label="Pagar"/);
});

test('Cadastros gestores + Chatbot templates/canais: a11y', () => {
  const gate = readFileSync('src/components/cadastros/GestorGatewaysPagamento.jsx', 'utf8');
  const tmpl = readFileSync('src/components/chatbot/TemplatesMensagens.jsx', 'utf8');
  const canais = readFileSync('src/components/chatbot/ConfiguracaoCanais.jsx', 'utf8');
  assert.match(gate, /aria-label="Editar"/);
  assert.match(gate, /aria-label="Excluir"/);
  assert.match(tmpl, /aria-label="Filtrar templates por categoria"/);
  assert.match(tmpl, /aria-label="Categoria do novo template"/);
  assert.match(canais, /aria-label="Modo de atendimento do canal"/);
  assert.match(canais, /aria-label="Modelo de IA do canal"/);
});

test('FormularioOrdemProducao: selects/labels vinculados', () => {
  const src = readFileSync('src/components/producao/FormularioOrdemProducao.jsx', 'utf8');
  assert.match(src, /htmlFor="op-tipo-producao"/);
  assert.match(src, /aria-label="Tipo de produção"/);
  assert.match(src, /aria-label="Empresa de produção"/);
  assert.match(src, /aria-label="Prioridade da ordem de produção"/);
  assert.match(src, /aria-label="Status da ordem de produção"/);
  assert.match(src, /option value="">Selecione…<\/option>/);
});

test('AssinaturaEletronicaModal: htmlFor + tipagem', () => {
  const src = readFileSync('src/components/AssinaturaEletronicaModal.jsx', 'utf8');
  assert.match(src, /htmlFor="assinatura-nome-completo"/);
  assert.match(src, /htmlFor="assinatura-cpf"/);
  assert.match(src, /htmlFor="assinatura-email"/);
  assert.match(src, /htmlFor="assinatura-cargo"/);
  assert.match(src, /aria-label="CPF do signatário"/);
  assert.match(src, /placeholder="000\.000\.000-00…"/);
  assert.equal((src.match(/type="email"/g) || []).length, 1);
});
