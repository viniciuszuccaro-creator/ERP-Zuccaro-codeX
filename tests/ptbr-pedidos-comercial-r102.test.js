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

describe('Recorte 102 — PedidosTab/comercial pt-BR', () => {
  test('amostras de mensagens acentuadas e sem mojibake', () => {
    const samples = [
      ['src/components/comercial/PedidosTab.jsx', /Exclusão bloqueada/],
      ['src/components/comercial/PedidosTab.jsx', /Visualização de pedido bloqueada/],
      ['src/components/comercial/PedidosTab.jsx', /Edição de pedido bloqueada por RBAC ou aprovação pendente/],
      ['src/components/comercial/PedidosTab.jsx', /Central de Aprovações/],
      ['src/components/comercial/PedidosTab.jsx', /Ações Rápidas/],
      ['src/components/comercial/PedidosTab.jsx', /Analisar Aprovação/],
      ['src/components/comercial/PedidosTab.jsx', /Ordens Produção/],
      ['src/components/comercial/ComissoesTab.jsx', /aprovar comissão/],
      ['src/components/comercial/HistoricoProdutosCliente.jsx', /Sessão HTTP ausente para histórico/],
      ['src/components/comercial/HistoricoProdutosCliente.jsx', /contexto ou permissão ausente/],
      ['src/components/comercial/NotasFiscaisTab.jsx', /Auditoria obrigatória falhou para nota fiscal/],
    ];
    for (const [file, re] of samples) {
      const src = readFileSync(file, 'utf8');
      assert.match(src, re, file);
      assert.equal(src.includes('Ã§'), false, `mojibake Ã§ em ${file}`);
      assert.equal(src.includes('Ã£'), false, `mojibake Ã£ em ${file}`);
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
