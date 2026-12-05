/**
 * Recorte 80 — useToast title/description pt-BR + NotificationCenter tabs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

test('NotificationCenter tabs nomeadas', () => {
  const src = readFileSync('src/components/NotificationCenter.jsx', 'utf8');
  assert.match(src, /aria-label="Filtro de notificações"/);
  assert.match(src, /Não lidas \(\{naoLidas\.length\}\)/);
  assert.match(src, /Todas \(\{notificacoes\.length\}\)/);
});

test('amostras useToast com acentuação', () => {
  const pagar = readFileSync('src/components/financeiro/ContasPagarTab.jsx', 'utf8');
  const corte = readFileSync('src/components/producao/OtimizadorCorte.jsx', 'utf8');
  const caixa = readFileSync('src/components/financeiro/CaixaCentralLiquidacao.jsx', 'utf8');
  assert.match(pagar, /baixa múltipla/);
  assert.match(pagar, /Sem permissão para baixa múltipla/);
  assert.match(corte, /contexto válido e confirme permissão/);
  assert.match(caixa, /Sem permissão para abrir este módulo do Caixa/);
  assert.doesNotMatch(pagar, /baixa multipla/);
  assert.doesNotMatch(caixa, /modulo do Caixa/);
});

test('lote não toca caminhos reservados', () => {
  const names = execSync('git diff --name-only', { encoding: 'utf8' }).split('\n').filter(Boolean);
  const reserved = names.filter((n) =>
    /VisualizadorUniversalEntidadeV24|\/Relatorios\.jsx$|\/Expedicao\.jsx$|^server\/|^src\/api\//.test(n)
  );
  assert.deepEqual(reserved, []);
});
