import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { simulateWhatsappDelivery } from '../base44/functions/_lib/notificationService/whatsappSimulation.js';

test('simulação de WhatsApp nunca confirma envio ou cria identificador de mensagem', () => {
  assert.deepEqual(simulateWhatsappDelivery(), {
    sucesso: false,
    modo: 'simulado',
    status: 'simulado',
    enviado: false,
    messageId: null,
  });
  const engine = readFileSync('src/components/sistema/WhatsAppBusinessEngine.jsx', 'utf8');
  assert.match(engine, /return simulateWhatsappDelivery\(\)/);
  assert.doesNotMatch(engine, /HistoricoCliente\.create|console\.log|status: 'enviado'/);
  const provider = readFileSync('base44/functions/whatsappSend/entry.ts', 'utf8');
  assert.match(provider, /const result = simulateWhatsappDelivery\(\)/);
  assert.match(provider, /WhatsApp MFA indisponivel/);
});

test('telas de simulação identificam a operação sem apresentar recibo de entrega', () => {
  for (const file of [
    'src/components/integracoes/TesteWhatsApp.jsx',
    'src/components/expedicao/ConfigWhatsApp.jsx',
    'src/components/integracoes/ConfigWhatsAppBusiness.jsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /Simulação concluída/);
    assert.match(source, /Nenhuma mensagem foi enviada/);
    assert.doesNotMatch(source, /entregue: true|Mensagem de teste enviada com sucesso \(simulado\)/);
  }
});
