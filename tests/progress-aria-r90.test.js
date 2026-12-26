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

function findProgressOpenEnd(text, start) {
  let i = text.indexOf('Progress', start);
  if (i < 0) return -1;
  i += 'Progress'.length;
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

describe('Recorte 90 — Progress aria-label contextual', () => {
  test('amostras de Progress nomeados', () => {
    const samples = [
      ['src/components/comercial/WizardPedido.jsx', /aria-label="Progresso do assistente de pedido"/],
      ['src/components/financeiro/ValidacaoCredito.jsx', /aria-label="Percentual de crédito utilizado"/],
      ['src/components/chatbot/MonitorSLA.jsx', /aria-label="Progresso da meta de SLA"/],
      ['src/components/estoque/VisualizacaoInteligente.jsx', /aria-label="Percentual de estoque disponível"/],
      ['src/components/portal/PedidosCliente.jsx', /aria-label="Progresso do pedido"/],
      ['src/components/comercial/LimiteCreditoWidget.jsx', /aria-label="Progresso do limite de crédito"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('nenhum Progress operacional sem aria-label (exceto ui)', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      let i = 0;
      while (true) {
        const j = src.indexOf('<Progress', i);
        if (j < 0) break;
        const end = findProgressOpenEnd(src, j);
        if (end < 0) {
          i = j + 9;
          continue;
        }
        const openTag = src.slice(j, end + 1);
        i = end + 1;
        if (!/aria-label=/.test(openTag) && !/aria-labelledby=/.test(openTag)) {
          bad.push(f);
        }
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
