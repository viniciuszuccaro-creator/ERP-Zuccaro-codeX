/**
 * Recorte 74 — Progress/Slider/OTP defaults + ExportButton a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Progress tem aria-label e aria-valuetext padrão', () => {
  const src = readFileSync('src/components/ui/progress.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Progresso"\}/);
  assert.match(src, /aria-valuetext=\{ariaValueText \?\? `\$\{rounded\}%`\}/);
  assert.match(src, /role="progressbar"/);
});

test('Slider tem aria-label padrão', () => {
  const src = readFileSync('src/components/ui/slider.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Controle deslizante"\}/);
});

test('InputOTP nomeado e separador decorativo', () => {
  const src = readFileSync('src/components/ui/input-otp.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Código de verificação"\}/);
  assert.match(src, /role="separator" aria-hidden/);
  assert.match(src, /<Minus aria-hidden \/>/);
});

test('ExportButton a11y e mensagens com acentuação', () => {
  const src = readFileSync('src/components/ExportButton.jsx', 'utf8');
  assert.match(src, /aria-label="Exportar dados"/);
  assert.match(src, /Download className="w-4 h-4 mr-2" aria-hidden/);
  assert.match(src, /Exportação bloqueada por permissão ou contexto/);
  assert.doesNotMatch(src, /Exportacao bloqueada por permissao/);
});

test('ExportButton codifica cabeçalhos e valores CSV pelo mesmo utilitário', () => {
  const src = readFileSync('src/components/ExportButton.jsx', 'utf8');
  assert.match(src, /headers\.map\(encodeCsvCell\)/);
  assert.match(src, /headers\.map\(header => encodeCsvCell\(row\[header\]\)\)/);
});

test('WizardPedido Progress nomeado', () => {
  const src = readFileSync('src/components/comercial/WizardPedidoLateral.jsx', 'utf8');
  assert.match(src, /aria-label="Progresso do wizard do pedido"/);
});
