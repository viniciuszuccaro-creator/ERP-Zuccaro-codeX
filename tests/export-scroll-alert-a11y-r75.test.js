/**
 * Recorte 75 — ExportMenu pt-BR, ScrollBar, Alert e Radio NF-e.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('ExportMenu mensagens ao usuário com acentuação', () => {
  const src = readFileSync('src/components/ui/ExportMenu.jsx', 'utf8');
  assert.match(src, /title = "Relatório"/);
  assert.match(src, /Selecione grupo\/empresa e confirme permissão para exportar\./);
  assert.match(src, /Não há dados para exportar/);
  assert.match(src, /Não foi possível abrir a janela de impressão\./);
  assert.doesNotMatch(src, /Nao ha dados para exportar/);
  assert.doesNotMatch(src, /permissao para exportar/);
});

test('ScrollBar nomeada por orientação', () => {
  const src = readFileSync('src/components/ui/scroll-area.jsx', 'utf8');
  assert.match(src, /"Rolagem vertical"/);
  assert.match(src, /"Rolagem horizontal"/);
});

test('Alert usa aria-live conforme variante', () => {
  const src = readFileSync('src/components/ui/alert.jsx', 'utf8');
  assert.match(src, /role="alert"/);
  assert.match(src, /aria-live=\{variant === "destructive" \? "assertive" : "polite"\}/);
});

test('GerarNFeModal RadioGroup e ícones; BoletosList toast', () => {
  const nfe = readFileSync('src/components/comercial/GerarNFeModal.jsx', 'utf8');
  const boletos = readFileSync('src/components/portal/BoletosList.jsx', 'utf8');
  assert.match(nfe, /aria-label="Escopo de emissão da NF-e"/);
  assert.match(nfe, /FileText className="w-5 h-5 text-blue-600" aria-hidden/);
  assert.match(nfe, /Layers className="w-5 h-5 text-purple-600" aria-hidden/);
  assert.match(boletos, /Não foi possível copiar o PIX/);
});
