import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 88 — Table aria-label (lote 1)', () => {
  test('amostras de tabelas nomeadas', () => {
    const samples = [
      ['src/components/financeiro/ConciliacaoBancaria.jsx', /aria-label="Tabela de conciliação bancária"/],
      ['src/components/comercial/OrcamentosTab.jsx', /aria-label="Tabela de orçamentos"/],
      ['src/components/estoque/ControleEstoqueCompleto.jsx', /aria-label="Tabela de controle de estoque"/],
      ['src/components/comercial/ComissoesTab.jsx', /aria-label="Tabela de comissões"/],
      ['src/components/sistema/GerenciamentoAcessosCompleto.jsx', /aria-label="Tabela de gerenciamento de acessos"/],
      ['src/components/producao/RelatoriosProducao.jsx', /aria-label="Tabela de relatórios de produção"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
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
