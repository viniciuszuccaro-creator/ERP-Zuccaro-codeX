/**
 * Recorte 44 — EmptyState, NotificationCenter, DashboardCorporativo, BuscaCEP, Conciliação lote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('EmptyState: role=status + ícones aria-hidden', () => {
  const src = readFileSync('src/components/EmptyState.jsx', 'utf8');
  assert.match(src, /role="status"/);
  assert.match(src, /aria-live="polite"/);
  assert.match(src, /aria-hidden/);
});

test('NotificationCenter: botão com aria-label e empty status', () => {
  const src = readFileSync('src/components/NotificationCenter.jsx', 'utf8');
  assert.match(src, /aria-label=\{naoLidas\.length > 0 \? `Notificações, \$\{naoLidas\.length\} não lidas` : 'Notificações'\}/);
  assert.match(src, /data-action="notification-center-abrir"/);
  assert.match(src, /role="status"/);
  assert.match(src, /aria-label=\{`Arquivar notificação \$\{notif\.titulo \|\| ''\}`\.trim\(\)\}/);
  assert.match(src, /<Bell className="w-5 h-5" aria-hidden \/>/);
});

test('DashboardCorporativo: filtros com aria-label e placeholders …', () => {
  const src = readFileSync('src/pages/DashboardCorporativo.jsx', 'utf8');
  assert.match(src, /aria-label="Selecionar período do dashboard corporativo"/);
  assert.match(src, /placeholder="Selecione o período…"/);
  assert.match(src, /aria-label="Filtrar dashboard corporativo por empresa"/);
  assert.match(src, /placeholder="Filtrar por empresa…"/);
  assert.match(src, /<Building2 className="w-8 h-8 text-blue-600"\s+aria-hidden\s*\/>/);
});

test('BuscaCEP + ConciliacaoEmLote + AppLayoutShell: a11y', () => {
  const cep = readFileSync('src/components/comercial/BuscaCEP.jsx', 'utf8');
  const lote = readFileSync('src/components/financeiro/ConciliacaoEmLote.jsx', 'utf8');
  const layout = readFileSync('src/components/layout/AppLayoutShell.jsx', 'utf8');
  assert.match(cep, /htmlFor="busca-cep-input"/);
  assert.match(cep, /inputMode="numeric"/);
  assert.match(cep, /autoComplete="postal-code"/);
  assert.match(cep, /placeholder="00000-000…"/);
  assert.match(cep, /role="note"/);
  assert.doesNotMatch(cep, /💡/);
  assert.match(lote, /type="search"/);
  assert.match(lote, /aria-label="Buscar itens para conciliação em lote"/);
  assert.match(layout, /aria-label="Abrir pesquisa universal"/);
  assert.match(layout, /data-action="layout-pesquisa-universal"/);
});
