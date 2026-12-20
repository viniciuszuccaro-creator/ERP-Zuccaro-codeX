import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolverClienteSemHomonio,
  criarSessaoHubCopiloto,
} from '../src/components/atendimento/hubCopilotoTransportePolicy.js';

const cliA1 = { id: 'c1', group_id: 'g1', empresa_id: 'e1', nome: 'Carlos Silva', whatsapp: '11999990001' };
const cliA2 = { id: 'c2', group_id: 'g1', empresa_id: 'e1', nome: 'Carlos Silva', whatsapp: '11999990002' };
const cliB = { id: 'c3', group_id: 'g1', empresa_id: 'e2', nome: 'Maria Souza', whatsapp: '11988880003' };

test('homônimos: mesmo nome sem ID bloqueia e devolve candidatos; com ID resolve', () => {
  const amb = resolverClienteSemHomonio([cliA1, cliA2], { nome: 'Carlos Silva', groupId: 'g1', empresaId: 'e1' });
  assert.equal(amb.ok, false);
  assert.equal(amb.candidatos.length, 2);

  const ok = resolverClienteSemHomonio([cliA1, cliA2], { clienteId: 'c2', groupId: 'g1', empresaId: 'e1' });
  assert.equal(ok.ok, true);
  assert.equal(ok.cliente.id, 'c2');
});

test('troca de cliente e destinatário: bloqueia destinatário do cliente anterior', async () => {
  const sessao = criarSessaoHubCopiloto({
    groupId: 'g1',
    empresaId: 'e1',
    cliente: cliA1,
    destinatario: { cliente_id: 'c1', destino: '11999990001' },
  });
  sessao.atualizarRascunho('Proposta #10');
  sessao.aprovarRascunho({ operadorId: 'op1' });
  assert.equal(sessao.podeEnviar().ok, true);

  // Troca para o homônimo c2 mantendo destinatário antigo de c1 -> deve falhar
  sessao.trocarCliente({ cliente: cliA2, destinatario: { cliente_id: 'c1', destino: '11999990001' } });
  sessao.atualizarRascunho('Proposta #10');
  sessao.aprovarRascunho({ operadorId: 'op1' });
  const r = await sessao.enviarComTransporteSimulado(async () => ({ ok: true }));
  assert.equal(r.enviado, false);
  assert.match(r.motivo, /outro cliente/);
});

test('troca de empresa limpa cliente, destinatário e aprovação', () => {
  const sessao = criarSessaoHubCopiloto({
    groupId: 'g1',
    empresaId: 'e1',
    cliente: cliA1,
    destinatario: { cliente_id: 'c1', destino: '11999990001' },
  });
  sessao.atualizarRascunho('Oi');
  sessao.aprovarRascunho({ operadorId: 'op1' });
  sessao.trocarEmpresa({ groupId: 'g1', empresaId: 'e2' });
  assert.equal(sessao.aprovadoParaTextoAtual(), false);
  assert.equal(sessao.getEstado().cliente, null);
  assert.equal(sessao.podeEnviar().ok, false);
});

test('aprovação acompanha o texto atual do rascunho', () => {
  const sessao = criarSessaoHubCopiloto({
    groupId: 'g1',
    empresaId: 'e1',
    cliente: cliA1,
    destinatario: { cliente_id: 'c1', destino: '11999990001' },
  });
  sessao.atualizarRascunho('Valor R$ 1.000,00');
  sessao.aprovarRascunho({ operadorId: 'op1' });
  assert.equal(sessao.aprovadoParaTextoAtual(), true);

  sessao.atualizarRascunho('Valor R$ 900,00');
  assert.equal(sessao.aprovadoParaTextoAtual(), false);
  assert.equal(sessao.podeEnviar().ok, false);
});

test('resposta tardia do copiloto após troca de cliente é descartada', async () => {
  const sessao = criarSessaoHubCopiloto({
    groupId: 'g1',
    empresaId: 'e1',
    cliente: cliA1,
    destinatario: { cliente_id: 'c1', destino: '11999990001' },
  });
  const seqAntiga = sessao.getEstado().seq;
  const promessaTardia = new Promise((resolve) => setTimeout(() => resolve({ texto: 'Texto de c1' }), 20));
  sessao.trocarCliente({ cliente: cliA2, destinatario: { cliente_id: 'c2', destino: '11999990002' } });
  const resp = await promessaTardia;
  const res = sessao.aplicarRespostaSimulada({ seq: seqAntiga, groupId: 'g1', empresaId: 'e1', clienteId: 'c1', texto: resp.texto });
  assert.equal(res.aplicada, false);
  assert.equal(res.stale, true);
  assert.equal(sessao.getEstado().rascunho, '');
});

test('revogação antes e durante o envio bloqueia transporte simulado', async () => {
  const sessao = criarSessaoHubCopiloto({
    groupId: 'g1',
    empresaId: 'e1',
    cliente: cliA1,
    destinatario: { cliente_id: 'c1', destino: '11999990001' },
  });
  sessao.atualizarRascunho('Confirmando pedido');
  sessao.aprovarRascunho({ operadorId: 'op1' });
  sessao.revogarAprovacao();
  assert.equal(sessao.podeEnviar().ok, false);

  sessao.aprovarRascunho({ operadorId: 'op1' });
  const r = await sessao.enviarComTransporteSimulado(async () => {
    sessao.revogarAprovacao();
    return { status: 200 };
  });
  assert.equal(r.enviado, false);
  assert.equal(r.stale, true);
});

test('transferência para atendimento humano preserva empresa, cliente, documento e rascunho', () => {
  const sessao = criarSessaoHubCopiloto({ groupId: 'g1', empresaId: 'e2', cliente: cliB });
  sessao.atualizarRascunho('Cliente pediu alteração de entrega');
  const { conversa, mensagem } = sessao.transferirParaHumano({ motivo: 'Solicitação comercial', documentoNumero: 'PED-99' });
  assert.equal(conversa.empresa_id, 'e2');
  assert.equal(conversa.group_id, 'g1');
  assert.equal(conversa.cliente_id, 'c3');
  assert.equal(conversa.tipo_atendimento, 'Humano');
  assert.equal(conversa.status, 'Aguardando');
  assert.match(mensagem.mensagem, /PED-99/);
  assert.match(mensagem.mensagem, /alteração de entrega/);
});
