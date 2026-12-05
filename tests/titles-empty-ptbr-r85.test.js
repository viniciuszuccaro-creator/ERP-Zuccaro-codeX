import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 85 — títulos pt-BR + empty status', () => {
  test('amostras de títulos e empty states', () => {
    const samples = [
      ['src/components/financeiro/PainelConciliacao.jsx', /role="status"[^>]*>[\s\S]*?Tudo conciliado!/],
      ['src/components/dashboard/DashboardTempoReal.jsx', /role="status"[^>]*>Nenhum dado recente/],
      ['src/components/sistema/StatusControleAcesso.jsx', /Homologação crítica pronta para virada/],
      ['src/components/expedicao/SeparacaoConferenciaIA.jsx', /Separação e Conferência IA/],
      ['src/components/expedicao/financeiro/ConfigFinanceiroLogistica.jsx', /Configuração Financeira de Logística/],
      ['src/components/expedicao/financeiro/RelatorioFinanceiroLogistica.jsx', /Relatório Financeiro da Logística/],
      ['src/components/expedicao/painel-logistico/OcorrenciasPanel.jsx', /Ocorrências Logísticas/],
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
