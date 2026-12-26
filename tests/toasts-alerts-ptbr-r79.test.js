/**
 * Recorte 79 — toasts/alerts/confirms fora do núcleo de Cadastros (R78),
 * com acentuação pt-BR. Reservados Codex sem diff.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

test('amostras financeiro/chatbot/expedição/sistema acentuadas', () => {
  const pagar = readFileSync('src/components/financeiro/GerarLinkPagamentoModal.jsx', 'utf8');
  const chat = readFileSync('src/components/chatbot/TranscricaoAudio.jsx', 'utf8');
  const fiscal = readFileSync('src/components/fiscal/MotorFiscalInteligente.jsx', 'utf8');
  const log = readFileSync('src/components/comercial/LogisticaEntregaTab.jsx', 'utf8');
  const occ = readFileSync('src/components/logistica/RegistroOcorrenciaLogistica.jsx', 'utf8');
  const seg = readFileSync('src/components/sistema/ConfiguracaoSeguranca.jsx', 'utf8');
  const pix = readFileSync('src/components/portal/DocumentosCliente.jsx', 'utf8');

  assert.match(pagar, /Gerar link de pagamento para este título\? Esta ação será auditada\./);
  assert.match(chat, /confirme permissão para transcrever áudio/);
  assert.match(fiscal, /IA validando operação fiscal \(apenas sugestão\)\.\.\./);
  assert.match(fiscal, /IA não emite NF/);
  assert.match(log, /Configure o endereço de entrega primeiro/);
  assert.match(occ, /Confirma registrar esta ocorrência logística\?/);
  assert.match(seg, /configurações de segurança/);
  assert.match(pix, /Código PIX copiado/);
  assert.doesNotMatch(pagar, /Esta acao sera auditada/);
  assert.doesNotMatch(chat, /permissao para transcrever audio/);
});

test('lote não toca caminhos reservados ao Codex', () => {
  const names = execSync('git diff --name-only', { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  const reserved = names.filter((n) =>
    /VisualizadorUniversalEntidadeV24|\/Relatorios\.jsx$|\/Expedicao\.jsx$|^server\/|^src\/api\//.test(n)
  );
  assert.deepEqual(reserved, []);
});
