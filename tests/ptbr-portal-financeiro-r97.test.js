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

describe('Recorte 97 — portal/financeiro pt-BR fail-closed', () => {
  test('amostras de mensagens acentuadas', () => {
    const samples = [
      ['src/components/portal/HistoricoComprasCliente.jsx', /Operações indisponíveis/],
      ['src/components/portal/BoletosList.jsx', /PIX não disponível/],
      ['src/components/portal/UploadProjetos.jsx', /Cliente do portal não identificado/],
      ['src/components/financeiro/GerarCobrancaModal.jsx', /não permite gerar cobranças/],
      ['src/components/financeiro/GerarCobrancaModal.jsx', /Gateway de pagamento não configurado/],
      ['src/components/financeiro/ContasPagarTab.jsx', /Título não encontrado para pagamento/],
      ['src/components/financeiro/ContasReceberTab.jsx', /Título não encontrado para baixa/],
      ['src/components/financeiro/CaixaCentralLiquidacao.jsx', /Não definido/],
      ['src/components/ia/IAGovernancaCompliance.jsx', /Bloqueio por permissão/],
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
