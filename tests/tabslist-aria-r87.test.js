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
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/<TabsList\b([^>]*)>/g)) {
        const attrs = m[1];
        if ('aria-label' in { _: 0 } || true) {
          if (!/aria-label=/.test(attrs) && !/aria-labelledby=/.test(attrs)) {
            bad.push(f);
          }
        }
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
