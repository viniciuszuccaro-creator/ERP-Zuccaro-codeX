import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (name === 'ui') continue;
      walk(p, acc);
    } else if (/\.(jsx|tsx)$/.test(name)) acc.push(p);
  }
  return acc;
}

function findOpenEnd(text, start, tag = 'SelectTrigger') {
  let i = text.indexOf(tag, start);
  if (i < 0) return -1;
  i += tag.length;
  let brace = 0;
  let quote = null;
  while (i < text.length) {
    const ch = text[i];
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') quote = null;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      i += 1;
      continue;
    }
    if (ch === '{') {
      brace += 1;
      i += 1;
      continue;
    }
    if (ch === '}') {
      brace = Math.max(0, brace - 1);
      i += 1;
      continue;
    }
    if (ch === '>' && brace === 0) return i;
    if (ch === '<' && brace === 0) return -1;
    i += 1;
  }
  return -1;
}

describe('Recorte 92 — SelectTrigger aria-label', () => {
  test('amostras de SelectTrigger nomeados', () => {
    const samples = [
      ['src/components/FiltroEmpresaContexto.jsx', /aria-label="Filtrar por empresa"/],
      ['src/components/FiltroEscopoMultiempresa.jsx', /aria-label="Escopo multiempresa"/],
      ['src/components/estoque/InventarioForm.jsx', /aria-label="Status do inventário"/],
      ['src/components/expedicao/EntregasListagem.jsx', /aria-label="Filtrar status das entregas"/],
      ['src/components/financeiro/VendasMulticanal.jsx', /aria-label="Filtro de vendas multicanal"/],
      ['src/components/cadastros/ImportarProdutosLote.jsx', /aria-label="Coluna da descrição do produto"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('SelectTrigger sem id/Label próximo tem aria-label', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      let i = 0;
      while (true) {
        const j = src.indexOf('<SelectTrigger', i);
        if (j < 0) break;
        const end = findOpenEnd(src, j);
        if (end < 0) {
          i = j + 14;
          continue;
        }
        const openTag = src.slice(j, end + 1);
        i = end + 1;
        if (/aria-label=/.test(openTag) || /aria-labelledby=/.test(openTag) || /\bid=/.test(openTag)) {
          continue;
        }
        const prev = src.slice(Math.max(0, j - 300), j);
        if (/<Label\b[^>]*>/.test(prev)) continue;
        bad.push(f);
      }
    }
    assert.deepEqual(bad, []);
  });

  test('lote não toca caminhos reservados', () => {
    const files = execSync('git diff --name-only HEAD', { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean);
    const banned = [
      /^server\//,
      /^src\/api\//,
      /VisualizadorUniversalEntidadeV24\.jsx$/,
      /\/Relatorios\.jsx$/,
      /\/Expedicao\.jsx$/,
    ];
    for (const f of files) {
      for (const re of banned) {
        assert.equal(re.test(f), false, `reservado tocado: ${f}`);
      }
    }
  });
});
