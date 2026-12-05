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

describe('Recorte 89 — Table aria-label (lote restante)', () => {
  test('amostras de tabelas nomeadas', () => {
    const samples = [
      ['src/components/estoque/MovimentacoesTab.jsx', /aria-label="Tabela de movimentações"/],
      ['src/components/expedicao/EntregasListagem.jsx', /aria-label="Tabela de listagem de entregas"/],
      ['src/components/rh/PontoTab.jsx', /aria-label="Tabela de ponto"/],
      ['src/components/sistema/HistoricoBackups.jsx', /aria-label="Tabela de histórico de backups"/],
      ['src/pages/Empresas.jsx', /aria-label="Tabela Empresas"/],
      ['src/components/portal/OrdersLegacySection.jsx', /aria-label="Tabela de pedidos legados do portal"/],
      ['src/components/compras/compras-launchpad/TabelaComprasCompacta.jsx', /aria-label="Tabela de compras compacta"/],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('nenhuma Table operacional sem nome (exceto ui)', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/<Table\b([^>]*)>/g)) {
        if (!/aria-label=/.test(m[1]) && !/aria-labelledby=/.test(m[1])) {
          bad.push(f);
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
