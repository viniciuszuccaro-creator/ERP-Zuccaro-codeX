/**
 * Recorte 39 — placeholders … restantes Agenda/Comercial/Financeiro.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

test('Agenda + ProducaoMobile: placeholders … e filtro aria', () => {
  const agenda = readFileSync('src/pages/Agenda.jsx', 'utf8');
  const prod = readFileSync('src/pages/ProducaoMobile.jsx', 'utf8');
  assert.match(agenda, /placeholder="Selecione…"/);
  assert.match(agenda, /placeholder="https:\/\/meet\.google\.com\/…"/);
  assert.match(agenda, /aria-label="Filtrar agenda por usuário"/);
  assert.match(agenda, /placeholder="Filtrar por usuário…"/);
  assert.match(prod, /placeholder="Alguma observação sobre esta produção…"/);
});

test('Financeiro restantes: ContaReceber/Cobranca/Ordens …', () => {
  const receber = readFileSync('src/components/financeiro/ContaReceberDadosGerais.jsx', 'utf8');
  const cobranca = readFileSync('src/components/financeiro/ConfiguracaoCobranca.jsx', 'utf8');
  const ordens = readFileSync('src/components/financeiro/caixa-central/OrdensLiquidacaoPendentes.jsx', 'utf8');
  assert.doesNotMatch(receber, /placeholder="[^"]*\.\.\."/);
  assert.doesNotMatch(cobranca, /placeholder="[^"]*\.\.\."/);
  assert.doesNotMatch(ordens, /placeholder="[^"]*\.\.\."/);
  assert.match(receber, /…/);
});

test('Comercial wizard/fechamento/revenda: sem placeholder ASCII ...', () => {
  const files = [
    'src/components/comercial/FechamentoFinanceiroTab.jsx',
    'src/components/comercial/wizard/WizardEtapa1Cliente.jsx',
    'src/components/comercial/wizard/WizardEtapa3Financeiro.jsx',
    'src/components/comercial/AdicionarItemRevendaModal.jsx',
    'src/components/comercial/ComissaoForm.jsx',
    'src/components/comercial/FormasPagamentoPedido.jsx',
  ];
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    assert.doesNotMatch(src, /placeholder="[^"]*\.\.\."/, file);
  }
});

test('Escopo pages/financeiro/comercial/cadastros: zero placeholder ... (exceto V24)', () => {
  const roots = ['src/pages', 'src/components/financeiro', 'src/components/comercial', 'src/components/cadastros'];
  const offenders = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, name.name);
      if (name.isDirectory()) walk(p);
      else if (name.name.endsWith('.jsx') && name.name !== 'VisualizadorUniversalEntidadeV24.jsx') {
        const src = readFileSync(p, 'utf8');
        const re = /placeholder=(["'`])(.*?)\1/gs;
        let m;
        while ((m = re.exec(src))) {
          if (m[2].includes('...')) offenders.push(`${p} => ${m[2].slice(0, 60)}`);
        }
      }
    }
  };
  for (const r of roots) walk(r);
  assert.equal(offenders.length, 0, offenders.join('\n'));
});
