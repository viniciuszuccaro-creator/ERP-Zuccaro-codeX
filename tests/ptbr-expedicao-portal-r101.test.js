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

describe('Recorte 101 — expedição/portal/pagamento pt-BR', () => {
  test('amostras de mensagens acentuadas', () => {
    const samples = [
      ['src/components/portal/DocumentosCliente.jsx', /Sessão do portal alterada/],
      ['src/components/portal/DocumentosCliente.jsx', /Visualização da fatura bloqueada/],
      ['src/components/portal/RastreamentoRealtime.jsx', /atualizações da entrega/],
      ['src/components/financeiro/GeradorLinkPagamento.jsx', /receberá notificação/],
      ['src/components/financeiro/GeradorLinkPagamento.jsx', /valor válido/],
      ['src/components/financeiro/GerarLinkPagamentoModal.jsx', /Link de pagamento inválido/],
      ['src/components/expedicao/SeparacaoConferenciaIA.jsx', /finalizar separação\/conferência/],
      ['src/components/expedicao/SeparacaoConferenciaIA.jsx', /Scanner de Código de Barras/],
      ['src/components/expedicao/FormularioEntrega.jsx', /calcular a previsão/],
      ['src/components/expedicao/ConfiguracaoExpedicao.jsx', /configurações de expedição/],
      ['src/components/integracoes/IAPrevisaoLogistica.jsx', /Gerar Previsão Logística/],
      ['src/components/integracoes/IAPrevisaoLogistica.jsx', /Aplicar Otimização Logística/],
      ['src/components/mobile/AppEntregasMotorista.jsx', /Não foi possível iniciar a entrega/],
      ['src/components/mobile/AppEntregasMotorista.jsx', /permissão obrigatória/],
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
