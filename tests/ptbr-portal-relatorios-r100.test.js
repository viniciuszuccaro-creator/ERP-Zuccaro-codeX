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

describe('Recorte 100 — portal/relatórios/chatbot pt-BR', () => {
  test('amostras de mensagens acentuadas', () => {
    const samples = [
      ['src/components/portal/DashboardClienteInterativo.jsx', /Sessão do portal indisponível/],
      ['src/components/portal/DocumentosCliente.jsx', /Sessão do portal indisponível/],
      ['src/components/portal/NotificacoesPortal.jsx', /indisponível para notificações/],
      ['src/components/portal/SolicitarOrcamento.jsx', /solicitar orçamento/],
      ['src/components/portal/AprovacaoComAssinatura.jsx', /solicitação de revisão/],
      ['src/components/ia/IAGovernancaCompliance.jsx', /análise de governança/],
      ['src/components/ia/IAChurnMonitoramento.jsx', /análise de churn/],
      ['src/components/chatbot/ChatbotWidget.jsx', /permissão insuficiente para usar o chatbot/],
      ['src/components/chatbot/RelatoriosAtendimento.jsx', /Exportação CSV de relatório de atendimento/],
      ['src/components/relatorios/RelatorioVendas.jsx', /Exportação CSV do relatório de vendas cancelada pelo usuário/],
      ['src/components/relatorios/FluxoCaixaProjetado.jsx', /Exportação do fluxo de caixa projetado bloqueada/],
      ['src/components/relatorios/AgendamentoRelatorios.jsx', /Salvamento do agendamento cancelado pelo usuário/],
      ['src/components/relatorios/AgendamentoRelatorios.jsx', /descricao: 'Agendamento de relatorios cancelado pelo usuario antes de salvar'/],
      ['src/components/financeiro/ContasPagarTab.jsx', /descricao: 'Exportacao de contas a pagar cancelada pelo usuario'/],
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
