import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 86 — TabsList aria-label', () => {
  test('amostras de TabsList nomeadas', () => {
    const samples = [
      ['src/components/producao/RelatoriosProducao.jsx', /aria-label="Abas de relatórios de produção"/],
      ['src/components/financeiro/ConciliacaoBancaria.jsx', /aria-label="Abas de conciliação bancária"/],
      ['src/components/layout/ModuleTabs.jsx', /aria-label="Abas do módulo"/],
      ['src/components/comercial/NotaFiscalFormCompleto.jsx', /aria-label="Abas da nota fiscal"/],
      ['src/components/estoque/ControleEstoqueCompleto.jsx', /aria-label="Abas de controle de estoque"/],
      ['src/components/governanca/PainelGovernanca.jsx', /aria-label="Abas de governança e auditoria"/],
      ['src/components/portal/DocumentosCliente.jsx', /aria-label="Abas de documentos do cliente"/],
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
