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

const mojiFiles = [
  'src/components/ia/IAPriceBrain.jsx',
  'src/components/producao/SeletorProdutosProducao.jsx',
  'src/components/financeiro/CaixaPDVCompleto.jsx',
  'src/components/financeiro/AdicionarMovimentoForm.jsx',
];

describe('Recorte 104 — mojibake/cobrança/sync/locais pt-BR', () => {
  test('amostras acentuadas e sem mojibake nos arquivos tocados', () => {
    const samples = [
      ['src/components/ia/IAPriceBrain.jsx', /Análise Inteligente de Preço/],
      ['src/components/producao/SeletorProdutosProducao.jsx', /Produtos Disponíveis para Produção/],
      ['src/components/producao/ApontamentoProducao.jsx', /OP obrigatória para registrar apontamento/],
      ['src/components/portal/ChamadosCliente.jsx', /obrigatório para abrir chamado/],
      ['src/components/financeiro/AdicionarMovimentoForm.jsx', /Ação bloqueada/],
      ['src/components/financeiro/CaixaPDVCompleto.jsx', /Liquidação cancelada pelo usuário/],
      ['src/components/financeiro/GerarCobrancaModal.jsx', /Gerar Cobrança/],
      ['src/components/financeiro/GerarCobrancaModal.jsx', /Geração cancelada pelo usuário/],
      ['src/components/integracoes/SincronizacaoMarketplacesAtiva.jsx', /Não foi possível buscar novos pedidos/],
      ['src/components/cadastros/ClienteLocaisRevisao.jsx', /Revisão não salva/],
      ['src/components/comercial/AprovacaoDescontosManager.jsx', /Aprovação bloqueada/],
    ];
    for (const [file, re] of samples) {
      const src = readFileSync(file, 'utf8');
      assert.match(src, re, file);
    }
    for (const file of mojiFiles) {
      const src = readFileSync(file, 'utf8');
      assert.equal(src.includes('Ã§'), false, `mojibake Ã§ em ${file}`);
      assert.equal(src.includes('Ã£'), false, `mojibake Ã£ em ${file}`);
      assert.equal(src.includes('Ã¡'), false, `mojibake Ã¡ em ${file}`);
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
