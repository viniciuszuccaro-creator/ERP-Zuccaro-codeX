import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 82 — toasts/attrs pt-BR restantes', () => {
  test('amostras de toasts e aria com acentuação', () => {
    const samples = [
      ['src/components/financeiro/CaixaCentralLiquidacao.jsx', /Liquidação em Lote/],
      ['src/components/compras/CotacoesTab.jsx', /Cotação criada/],
      ['src/components/expedicao/SeparacaoConferenciaIA.jsx', /Separação concluída/],
      ['src/components/cadastros/ConfiguracaoNFeForm.jsx', /Configuração NF-e salva!/],
      ['src/components/integracoes/CentralIntegracoes.jsx', /Configuração de Boletos/],
      ['src/components/comercial/PedidosTab.jsx', /Automação - Pedido/],
      ['src/components/sistema/ConfiguracaoBackup.jsx', /Obrigatório para virada de produção/],
      ['src/components/sistema/CentralPerfisAcesso.jsx', /Comercial, Financeiro, Produção/],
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
