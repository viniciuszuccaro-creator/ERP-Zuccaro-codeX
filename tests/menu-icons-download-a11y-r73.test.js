/**
 * Recorte 73 — ícones decorativos de menu + Download pt-BR.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('accordion/dropdown/menubar/context-menu ocultam ícones decorativos', () => {
  const accordion = readFileSync('src/components/ui/accordion.jsx', 'utf8');
  const dropdown = readFileSync('src/components/ui/dropdown-menu.jsx', 'utf8');
  const menubar = readFileSync('src/components/ui/menubar.jsx', 'utf8');
  const context = readFileSync('src/components/ui/context-menu.jsx', 'utf8');

  assert.match(accordion, /ChevronDown[\s\S]*?aria-hidden/);
  assert.match(dropdown, /ChevronRight className="ml-auto h-4 w-4" aria-hidden/);
  assert.match(dropdown, /Check className="h-4 w-4" aria-hidden/);
  assert.match(dropdown, /Circle className="h-2 w-2 fill-current" aria-hidden/);
  assert.match(menubar, /ChevronRight className="ml-auto h-4 w-4" aria-hidden/);
  assert.match(menubar, /Check className="h-4 w-4" aria-hidden/);
  assert.match(menubar, /Circle className="h-4 w-4 fill-current" aria-hidden/);
  assert.match(context, /ChevronRight className="ml-auto h-4 w-4" aria-hidden/);
  assert.match(context, /Check className="h-4 w-4" aria-hidden/);
  assert.match(context, /Circle className="h-4 w-4 fill-current" aria-hidden/);
});

test('Download/Export em português com aria-label', () => {
  const xml = readFileSync('src/components/fiscal/HistoricoImportacoesXML.jsx', 'utf8');
  const forn = readFileSync('src/components/compras/DetalhesFornecedor.jsx', 'utf8');
  const exportMenu = readFileSync('src/components/ui/ExportMenu.jsx', 'utf8');

  assert.match(xml, /aria-label="Baixar XML"/);
  assert.match(xml, /title="Baixar XML"/);
  assert.doesNotMatch(xml, /Download XML/);
  assert.match(forn, /aria-label=\{`Baixar documento/);
  assert.match(forn, /aria-label=\{`Remover documento/);
  assert.doesNotMatch(forn, /title="Download"/);
  assert.match(exportMenu, /aria-label=\{`Exportar \$\{title\}`\}/);
  assert.match(exportMenu, /Download className="w-4 h-4 mr-2" aria-hidden/);
});
