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

describe('Recorte 95 — alertas de permissão pt-BR', () => {
  test('amostras de alertas e toasts acentuados', () => {
    const samples = [
      ['src/components/financeiro/CartoesACompensar.jsx', /confirme permissão para visualizar cartões a compensar/],
      ['src/components/relatorios/DashboardInadimplencia.jsx', /confirme permissão para visualizar inadimplência/],
      ['src/components/relatorios/DashboardInadimplencia.jsx', /dashboard-inadimplencia/],
      ['src/components/expedicao/EntregasListagem.jsx', /não tem permissão para visualizar entregas/],
      ['src/components/comercial/Top10ProdutosCliente.jsx', /IA analisou o histórico/],
      ['src/components/sistema/GeradorRelatorios.jsx', /central de relatórios/],
      ['src/components/financeiro/RelatorioFinanceiro.jsx', /relatórios financeiros/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('queryKeys sem acento técnico', () => {
    const src = readFileSync('src/components/relatorios/DashboardInadimplencia.jsx', 'utf8');
    assert.doesNotMatch(src, /dashboard-inadimplência/);
    assert.match(src, /dashboard-inadimplencia/);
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
