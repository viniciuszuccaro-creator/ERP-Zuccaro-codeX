import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import ts from 'typescript';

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

describe('Recorte 87 — TabsList aria-label (lote restante)', () => {
  test('amostras de TabsList nomeadas', () => {
    const samples = [
      ['src/pages/Cadastros.jsx', /aria-label="Abas de cadastros"/],
      ['src/pages/DashboardCorporativo.jsx', /aria-label="Abas do dashboard corporativo"/],
      ['src/components/comercial/pedido/PedidoTabsNav.jsx', /aria-label="Abas do pedido"/],
      ['src/components/dashboard/DashboardTabsNav.jsx', /aria-label="Abas do dashboard"/],
      ['src/components/cadastros/ProdutoFormCompleto.jsx', /aria-label="Abas do cadastro de produto"/],
      ['src/components/sistema/ConfiguracaoSeguranca.jsx', /aria-label="Abas de configuração de segurança"/],
      ['src/components/expedicao/ConfiguracaoExpedicao.jsx', /aria-label="Abas de configuração de expedição"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('nenhum TabsList operacional sem nome (exceto ui)', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (['Relatorios.jsx', 'Expedicao.jsx'].includes(basename(f))) continue;
      const source = ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true);
      function inspect(node) {
        if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
            ts.isIdentifier(node.tagName) && node.tagName.text === 'TabsList') {
          const named = node.attributes.properties.some((attribute) =>
            ts.isJsxAttribute(attribute) &&
            ['aria-label', 'aria-labelledby'].includes(attribute.name.getText(source))
          );
          if (!named) bad.push(f);
        }
        ts.forEachChild(node, inspect);
      }
      inspect(source);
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
