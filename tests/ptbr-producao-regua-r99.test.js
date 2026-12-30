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

describe('Recorte 99 — produção/régua/reposição pt-BR', () => {
  test('amostras de mensagens acentuadas', () => {
    const samples = [
      ['src/components/producao/KanbanProducao.jsx', /Kanban de produção/],
      ['src/components/producao/KanbanProducao.jsx', /liberar OP para expedição/],
      ['src/components/producao/KanbanProducaoInteligente.jsx', /liberar OP para expedição/],
      ['src/components/producao/FormularioOrdemProducao.jsx', /Sem permissão para concluir ou liberar OP/],
      ['src/components/producao/FormularioOrdemProducao.jsx', /descricao: "Tentativa de concluir\/liberar OP sem aprovacao\."/],
      ['src/components/producao/ApontamentoProducao.jsx', /apontamento de produção/],
      ['src/components/producao/SeletorProdutosProducao.jsx', /produto de produção/],
      ['src/components/estoque/IAReposicao.jsx', /previsão de reposição/],
      ['src/components/ia/IAVendasPreditivas.jsx', /previsão de recompra/],
      ['src/components/financeiro/ReguaCobrancaIA.jsx', /régua de cobrança/],
      ['src/components/financeiro/GerarCobrancaModal.jsx', /Título sem valor válido para cobrança/],
      ['src/components/financeiro/CartoesACompensar.jsx', /contexto ou permissão/],
      ['src/components/portal/AprovacaoComAssinatura.jsx', /alçada de aprovação/],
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

test('Produção separa a consulta de ordens por empresa, grupo, modo e usuário', () => {
  const source = readFileSync('src/pages/Producao.jsx', 'utf8');
  assert.match(source, /const contextKey = JSON\.stringify\(\[groupId, empresaId, scopeType, user\?\.id\]\)/);
  assert.match(source, /queryKey: \['ordens-producao', contextKey\]/);
  assert.match(source, /enabled: canSeeProducao && contextoValido && !loadingPermissions && !carregandoContexto/);
});
