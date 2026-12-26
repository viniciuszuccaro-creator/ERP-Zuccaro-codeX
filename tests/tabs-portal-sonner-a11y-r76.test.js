/**
 * Recorte 76 — TabsList, PortalTabsNav, Sonner e video a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('TabsList tem aria-label padrão Abas', () => {
  const src = readFileSync('src/components/ui/tabs.jsx', 'utf8');
  assert.match(src, /aria-label=\{ariaLabel \?\? "Abas"\}/);
});

test('PortalTabsNav nomeia lista e abas (mobile icon-only)', () => {
  const src = readFileSync('src/components/portal/PortalTabsNav.jsx', 'utf8');
  assert.match(src, /aria-label="Navegação do portal do cliente"/);
  assert.match(src, /aria-label=\{label\}/);
  assert.match(src, /<Icon className="w-4 h-4" aria-hidden \/>/);
  assert.match(src, /value: "dashboard"/);
  assert.match(src, /label: "Meus Pedidos"/);
});

test('Sonner closeButtonAriaLabel em pt-BR', () => {
  const src = readFileSync('src/components/ui/sonner.jsx', 'utf8');
  assert.match(src, /closeButtonAriaLabel="Fechar notificação"/);
});

test('Ponto biométrico video nomeado; ícones decorativos', () => {
  const ponto = readFileSync('src/components/rh/PontoEletronicoBiometrico.jsx', 'utf8');
  const mov = readFileSync('src/components/financeiro/AdicionarMovimentoForm.jsx', 'utf8');
  const dash = readFileSync('src/components/cadastros/DashboardProdutosProducao.jsx', 'utf8');
  assert.match(ponto, /aria-label="Pré-visualização da câmera para captura facial"/);
  assert.match(ponto, /CheckCircle className="w-4 h-4 mr-2" aria-hidden/);
  assert.match(mov, /ArrowUpCircle className="w-4 h-4 text-green-600" aria-hidden/);
  assert.match(dash, /ArrowUpRight className="w-4 h-4 mr-2" aria-hidden/);
});
