/**
 * Recorte 45 — Agenda, Hub Atendimento, Aprovação Descontos, Kanban, Portal, Plano Contas, Financeiro.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Agenda: navegação período com aria-label', () => {
  const src = readFileSync('src/pages/Agenda.jsx', 'utf8');
  assert.match(src, /aria-label="Período anterior da agenda"/);
  assert.match(src, /aria-label="Próximo período da agenda"/);
  assert.match(src, /aria-label="Ir para hoje na agenda"/);
});

test('HubAtendimento: filtros e composer acessíveis', () => {
  const src = readFileSync('src/pages/HubAtendimento.jsx', 'utf8');
  assert.match(src, /aria-label="Filtrar canal do atendimento"/);
  assert.match(src, /aria-label="Filtrar prioridade do atendimento"/);
  assert.match(src, /aria-label="Anexar arquivo"/);
  assert.match(src, /aria-label="Abrir respostas rápidas"/);
  assert.match(src, /aria-label="Enviar mensagem"/);
  assert.match(src, /aria-label="Remover anexo"/);
  assert.doesNotMatch(src, /🔴 Urgente/);
});

test('AprovacaoDescontos + Kanban + PlanoDeContasTree', () => {
  const aprov = readFileSync('src/components/comercial/AprovacaoDescontos.jsx', 'utf8');
  const kanban = readFileSync('src/components/producao/KanbanProducaoInteligente.jsx', 'utf8');
  const plano = readFileSync('src/components/fiscal/PlanoDeContasTree.jsx', 'utf8');
  assert.match(aprov, /htmlFor="aprovacao-descontos-vendedor"/);
  assert.match(aprov, /type="search"/);
  assert.match(aprov, /placeholder="Filtrar por vendedor…"/);
  assert.match(aprov, /placeholder="Filtrar por cliente…"/);
  assert.match(kanban, /aria-label="Filtrar kanban de produção por empresa"/);
  assert.match(plano, /aria-label=\{`Editar conta \$\{conta\.codigo_conta \|\| conta\.descricao_conta \|\| ''\}`\.trim\(\)\}/);
});

test('Portal notificações + modais financeiro + paginação + extrato', () => {
  const portal = readFileSync('src/components/portal/NotificacoesPortal.jsx', 'utf8');
  const gerar = readFileSync('src/components/financeiro/GerarCobrancaModal.jsx', 'utf8');
  const sim = readFileSync('src/components/financeiro/SimularPagamentoModal.jsx', 'utf8');
  const conc = readFileSync('src/components/financeiro/ConciliacaoBancaria.jsx', 'utf8');
  const pag = readFileSync('src/components/ui/PaginationControls.jsx', 'utf8');
  const extrato = readFileSync('src/components/financeiro/ExtratoBancarioImportDialog.jsx', 'utf8');
  assert.match(portal, /aria-label=\{notificacoes\.length > 0 \? `Notificações do portal, \$\{notificacoes\.length\} não lidas` : 'Notificações do portal'\}/);
  assert.match(portal, /role="status"/);
  assert.match(gerar, /aria-label="Fechar geração de cobrança"/);
  assert.match(sim, /aria-label="Fechar simulação de pagamento"/);
  assert.match(conc, /aria-label="Fechar conciliação manual"/);
  assert.match(pag, /<ChevronsLeft className="h-4 w-4" aria-hidden \/>/);
  assert.match(extrato, /title="Contas anteriores" aria-label="Contas anteriores"/);
  assert.match(extrato, /title="Proximos vinculos" aria-label="Proximos vinculos"/);
  assert.doesNotMatch(extrato, /onClick=\{\(\)= aria-label/);
});
