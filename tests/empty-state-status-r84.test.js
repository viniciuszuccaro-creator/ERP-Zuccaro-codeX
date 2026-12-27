import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

describe('Recorte 84 — empty states role=status', () => {
  test('amostras de estados vazios anunciáveis', () => {
    const samples = [
      ['src/components/financeiro/CartoesACompensar.jsx', /role="status"[^>]*>\s*Nenhum cartão encontrado/],
      ['src/components/financeiro/ConciliacaoBancariaTab.jsx', /role="status"[^>]*>\s*Nenhuma conciliação encontrada/],
      ['src/components/expedicao/RoteirizacaoInteligente.jsx', /role="status"[^>]*>\s*Nenhuma rota gerada ainda/],
      ['src/components/fiscal/MotorFiscalInteligente.jsx', /role="status"[^>]*>\s*Nenhum pedido pronto para validação/],
      ['src/components/chatbot/TagsCategorizacao.jsx', /role="status"[^>]*>Nenhuma tag</],
      ['src/components/financeiro/AlertasFinanceirosEmpresa.jsx', /role="status"[^>]*aria-live="polite"/],
      ['src/components/producao/BitolasDisponiveis.jsx', /role="status"[^>]*>Nenhuma Bitola Cadastrada</],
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
