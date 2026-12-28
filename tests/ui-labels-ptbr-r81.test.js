import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 81 — labels/aria/title pt-BR', () => {
  test('amostras de labels e aria com acentuação', () => {
    const samples = [
      ['src/components/financeiro/GerarCobrancaModal.jsx', /Dispensar orientação de gateway/],
      ['src/components/cadastros/ConfiguracaoWhatsAppForm.jsx', /Configuração Ativa/],
      ['src/components/cadastros/ConfiguracaoNFeForm.jsx', /Autorizar emissão em produção/],
      ['src/components/logistica/RegistroOcorrenciaLogistica.jsx', /Ação Tomada \/ Resolução/],
      ['src/components/cadastros/produto/ProdutoRelationsDamSection.jsx', /Editar relação/],
      ['src/components/ia/IAVendasPreditivas.jsx', /Ação ainda não conectada/],
      ['src/components/integracoes/IntegrationConfigButtons.jsx', /Integração atualizada!/],
      ['src/components/expedicao/FormularioEntrega.jsx', /Não foi possível registrar a auditoria/],
    ];
    for (const [file, re] of samples) {
      const src = readFileSync(file, 'utf8');
      assert.match(src, re, file);
    }
  });

  test('lote não toca caminhos reservados', () => {
    const out = execSync('git diff --name-only HEAD', { encoding: 'utf8' });
    const files = out.split('\n').filter(Boolean);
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
