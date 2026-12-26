/**
 * Recorte 72 — Calendar pt-BR, FilterBar e Select a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Calendar usa locale pt-BR e rótulos de navegação em português', () => {
  const src = readFileSync('src/components/ui/calendar.jsx', 'utf8');
  assert.match(src, /from "date-fns\/locale"/);
  assert.match(src, /locale = ptBR/);
  assert.match(src, /labelPrevious: \(\) => "Mês anterior"/);
  assert.match(src, /labelNext: \(\) => "Próximo mês"/);
  assert.match(src, /labelMonthDropdown: \(\) => "Mês"/);
  assert.match(src, /labelYearDropdown: \(\) => "Ano"/);
  assert.match(src, /aria-hidden/);
});

test('FilterBar importa Button e nomeia filtros', () => {
  const src = readFileSync('src/components/ui/FilterBar.jsx', 'utf8');
  assert.match(src, /import \{ Button \} from "@\/components\/ui\/button"/);
  assert.match(src, /aria-label="Barra de filtros"/);
  assert.match(src, /aria-label=\{filter\.label/);
  assert.match(src, /aria-label="Limpar todos os filtros"/);
  assert.match(src, /<Filter[^>]*aria-hidden/);
});

test('Select chevron/scroll buttons acessíveis', () => {
  const src = readFileSync('src/components/ui/select.jsx', 'utf8');
  assert.match(src, /ChevronDown className="h-4 w-4 opacity-50" aria-hidden/);
  assert.match(src, /aria-label="Rolar opções para cima"/);
  assert.match(src, /aria-label="Rolar opções para baixo"/);
});

test('PedidoTabsNav oculta ícones decorativos', () => {
  const src = readFileSync('src/components/comercial/pedido/PedidoTabsNav.jsx', 'utf8');
  assert.match(src, /<Icon className="w-4 h-4 mr-2" aria-hidden \/>/);
  assert.match(src, /<Check className="w-4 h-4 ml-2 text-green-600" aria-hidden \/>/);
});
