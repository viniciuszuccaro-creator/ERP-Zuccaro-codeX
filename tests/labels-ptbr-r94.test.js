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

describe('Recorte 94 — Labels Observações/Descrição pt-BR', () => {
  test('amostras de labels acentuados', () => {
    const samples = [
      ['src/components/cadastros/ConfiguracaoBoletosForm.jsx', />Observações</],
      ['src/components/comercial/notas-fiscais/NotasFiscaisTabView.jsx', /Observações/],
      ['src/components/logistica/ComprovanteEntregaDigital.jsx', /Observações da entrega/],
      ['src/components/expedicao/painel-logistico/OcorrenciasPanel.jsx', />Descrição</],
      ['src/components/expedicao/financeiro/LogisticaFinanceiroPanel.jsx', /Configuração necessária para gerar títulos/],
      ['src/components/comercial/LogisticaEntregaTab.jsx', /Tipo de Logística \*/],
      ['src/components/financeiro/caixa-central/LiquidarReceberPagar.jsx', /Liquidação de Contas a Receber/],
      ['src/components/expedicao/financeiro/ConfigFinanceiroLogistica.jsx', /Salvar Configuração/],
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
