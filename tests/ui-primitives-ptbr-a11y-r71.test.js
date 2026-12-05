/**
 * Recorte 71 — a11y dos primitives UI em pt-BR.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('breadcrumb/carousel/pagination/sidebar em português', () => {
  const breadcrumb = readFileSync('src/components/ui/breadcrumb.jsx', 'utf8');
  const carousel = readFileSync('src/components/ui/carousel.jsx', 'utf8');
  const pagination = readFileSync('src/components/ui/pagination.jsx', 'utf8');
  const sidebar = readFileSync('src/components/ui/sidebar.jsx', 'utf8');

  assert.match(breadcrumb, /aria-label="Trilha de navegação"/);
  assert.match(breadcrumb, /sr-only">Mais</);
  assert.match(carousel, /sr-only">Slide anterior</);
  assert.match(carousel, /sr-only">Próximo slide</);
  assert.match(pagination, /aria-label="Paginação"/);
  assert.match(pagination, /aria-label="Ir para a página anterior"/);
  assert.match(pagination, /aria-label="Ir para a próxima página"/);
  assert.match(pagination, />Anterior</);
  assert.match(pagination, />Próxima</);
  assert.match(pagination, /sr-only">Mais páginas</);
  assert.match(sidebar, /sr-only">Alternar barra lateral</);
  assert.match(sidebar, /aria-label="Alternar barra lateral"/);
  assert.match(sidebar, /title="Alternar barra lateral"/);
});

test('não restam rótulos a11y em inglês nos primitives tocados', () => {
  const files = [
    'src/components/ui/breadcrumb.jsx',
    'src/components/ui/carousel.jsx',
    'src/components/ui/pagination.jsx',
    'src/components/ui/sidebar.jsx',
  ];
  const banned = [
    'Toggle Sidebar',
    'Previous slide',
    'Next slide',
    'More pages',
    'Go to previous page',
    'Go to next page',
    'aria-label="pagination"',
    'aria-label="breadcrumb"',
    '>Previous<',
    '>Next<',
    'sr-only">More<',
  ];
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    for (const needle of banned) {
      assert.equal(src.includes(needle), false, `${file} ainda contém ${needle}`);
    }
  }
});
