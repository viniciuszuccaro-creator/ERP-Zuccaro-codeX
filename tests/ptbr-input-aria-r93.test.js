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

function findOpenEnd(text, start, tag = 'Input') {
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

describe('Recorte 93 — pt-BR restante + Input/Checkbox aria', () => {
  test('amostras de textos e aria', () => {
    const samples = [
      ['src/components/financeiro/ReguaCobrancaIA.jsx', /régua de cobrança/],
      ['src/components/comercial/Top10ProdutosCliente.jsx', /Cliente sem histórico de compras/],
      ['src/components/cadastros/ConfiguracaoBoletosForm.jsx', /Configuração Boletos & PIX/],
      ['src/components/cadastros/ConfiguracaoBoletosForm.jsx', /<SelectItem value="Producao">Produção<\/SelectItem>/],
      ['src/components/financeiro/caixa-central/LiquidarReceberPagar.jsx', /Sem permissão para enviar títulos ao caixa/],
      ['src/components/expedicao/formulario-entrega/EntregaFormSections.jsx', /Informações adicionais sobre a entrega/],
      ['src/components/financeiro/ConciliacaoEmLote.jsx', /aria-label="Selecionar todos do grupo"/],
      ['src/components/estoque/InventarioForm.jsx', /aria-label="Status do inventário"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('Input sem id/Label próximo tem aria-label', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      let i = 0;
      while (true) {
        const j = src.indexOf('<Input', i);
        if (j < 0) break;
        const end = findOpenEnd(src, j);
        if (end < 0) {
          i = j + 6;
          continue;
        }
        const openTag = src.slice(j, end + 1);
        i = end + 1;
        if (/aria-label=/.test(openTag) || /aria-labelledby=/.test(openTag) || /\bid=/.test(openTag)) continue;
        if (/type="hidden"/.test(openTag)) continue;
        const prev = src.slice(Math.max(0, j - 250), j);
        if (/<Label\b[^>]*>|<label\b[^>]*>/i.test(prev)) continue;
        bad.push(f);
      }
    }
    assert.deepEqual(bad, []);
  });

  test('nenhum src com injeção aria-label em seta de handler', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      if (/\(\)\s*=\s*aria-label/.test(src) || /async\s*\(\)\s*=\s*aria-label/.test(src)) {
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
