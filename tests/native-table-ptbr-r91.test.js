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

describe('Recorte 91 — native table aria + pt-BR restante', () => {
  test('amostras de tabelas nativas e textos', () => {
    const samples = [
      ['src/components/financeiro/CartoesACompensar.jsx', /aria-label="Tabela de cartões a compensar"/],
      ['src/components/financeiro/ExtratoBancarioImportDialog.jsx', /Não foi possível consultar as contas bancárias/],
      ['src/components/comercial/LogisticaEntregaTab.jsx', /Informações de Frete/],
      ['src/components/expedicao/SeparacaoConferenciaIA.jsx', /Finalizar Separação/],
      ['src/components/cadastros/ConfiguracaoIntegracaoForm.jsx', /Configuração de Integração/],
      ['src/components/comercial/AnalisePedidoAprovacao.jsx', /aria-label="Fechamento automático após aprovação"/],
      ['src/components/expedicao/DashboardLogistico.jsx', />Relatório</],
    ];
    for (const [file, re] of samples) {
      assert.match(readFileSync(file, 'utf8'), re, file);
    }
  });

  test('nenhuma table HTML operacional sem nome (exceto ui)', () => {
    const files = [...walk('src/components'), ...walk('src/pages')];
    const bad = [];
    for (const f of files) {
      if (f.includes('VisualizadorUniversalEntidadeV24')) continue;
      if (f.endsWith('/Relatorios.jsx') || f.endsWith('/Expedicao.jsx')) continue;
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/<table\b([^>]*)>/gi)) {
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
