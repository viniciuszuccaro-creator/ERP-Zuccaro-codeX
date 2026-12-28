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

describe('Recorte 98 — extrato bancário + inventário pt-BR', () => {
  test('amostras de mensagens e rótulos acentuados', () => {
    const samples = [
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Extrato bancário/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Desfazer vínculo/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Abrir vínculo/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Não foi possível concluir a operação/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Analisar páginas com IA/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Conta bancária/],
      ['src/components/financeiro/CaixaCentralLiquidacao.jsx', /Liquidação de Títulos/],
      ['src/components/estoque/InventarioForm.jsx', /Permissão negada para salvar inventário/],
      ['src/components/estoque/InventarioForm.jsx', /Inventário precisa ser salvo antes da aprovação/],
      ['src/components/estoque/ControleEstoqueCompleto.jsx', /Não foi possível ajustar o inventário/],
      ['src/components/estoque/ControleEstoqueCompleto.jsx', /fazer inventário/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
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
