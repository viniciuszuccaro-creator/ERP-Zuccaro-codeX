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

describe('Recorte 96 — pt-BR UI restante', () => {
  test('amostras de textos acentuados', () => {
    const samples = [
      ['src/components/cadastros/UsuarioForm.jsx', /Usuário Ativo/],
      ['src/components/sistema/gestao-usuarios/UserAccessFormSections.jsx', /Usuário piloto/],
      ['src/components/financeiro/GerarCobrancaModal.jsx', /Boleto bancário/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Lançamento bancário/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Próximos movimentos/],
      ['src/components/estoque/ControleEstoqueCompleto.jsx', /Erro no inventário/],
      ['src/components/comercial/notas-fiscais/NotasFiscaisTabView.jsx', /Limpar Seleção/],
      ['src/components/financeiro/CaixaCentralLiquidacao.jsx', /Fluxo de caixa diário/],
      ['src/components/producao/KanbanProducaoInteligente.jsx', /Sem permissão para liberar OP para expedição/],
      ['src/components/producao/KanbanProducaoInteligente.jsx', /usuario: user\?\.full_name \|\| user\?\.email \|\| "Usuario local"/],
      ['src/components/portal/DocumentosCliente.jsx', /Usuário sem vínculo de cliente no portal/],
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
