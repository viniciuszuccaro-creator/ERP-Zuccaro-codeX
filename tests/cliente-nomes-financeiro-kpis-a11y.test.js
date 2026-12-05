/**
 * Recorte 31 — nomes Cliente Completo + KPIs/Header Financeiro a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('CadastroClienteCompleto: nome/razão/fantasia tipados + selects com …', () => {
  const src = readFileSync('src/components/cadastros/CadastroClienteCompleto.jsx', 'utf8');
  assert.match(src, /id="nome"[\s\S]{0,160}?autoComplete="name"/);
  assert.match(src, /placeholder=\{formData\.tipo === "Pessoa Jurídica" \? "Nome de exibição…" : "Nome completo…"\}/);
  assert.match(src, /id="razao_social"[\s\S]{0,160}?autoComplete="organization"/);
  assert.match(src, /placeholder="Razão social…"/);
  assert.match(src, /id="nome_fantasia"[\s\S]{0,160}?autoComplete="organization"/);
  assert.match(src, /placeholder="Nome fantasia…"/);
  assert.match(src, /placeholder="Selecione o tipo…"/);
  assert.match(src, /placeholder="Selecione a situação…"/);
  assert.match(src, /placeholder="Selecione…"/);
  assert.match(src, /placeholder="Selecione a região…"/);
  assert.doesNotMatch(src, /placeholder="Selecione\.\.\."/);
  assert.doesNotMatch(src, /placeholder="Selecione o tipo\.\.\."/);
});

test('HeaderFinanceiroCompacto: ícones decorativos aria-hidden + badge consolidada', () => {
  const src = readFileSync('src/components/financeiro/HeaderFinanceiroCompacto.jsx', 'utf8');
  assert.match(src, /<BarChart3 className="[^"]+"\s+aria-hidden\s*\/>/);
  assert.match(src, /aria-label="Visão consolidada do grupo"/);
  assert.match(src, /<Building2 className="[^"]+"\s+aria-hidden\s*\/>/);
});

test('KPIsFinanceiroLaunchpad: region + cards com aria-label + ícones aria-hidden', () => {
  const src = readFileSync('src/components/financeiro/KPIsFinanceiroLaunchpad.jsx', 'utf8');
  assert.match(src, /role="region"/);
  assert.match(src, /aria-label="Indicadores financeiros do launchpad"/);
  assert.match(src, /data-block="financeiro-kpis-launchpad"/);
  assert.match(src, /aria-label=\{`A receber: R\$ \$\{/);
  assert.match(src, /aria-label=\{`A pagar: R\$ \$\{/);
  assert.match(src, /aria-label=\{`Saldo previsto: R\$ \$\{/);
  assert.match(src, /aria-label=\{`Alertas: \$\{alertas\} títulos vencidos`\}/);
  assert.match(src, /<TrendingUp className="[^"]+"\s+aria-hidden\s*\/>/);
  assert.match(src, /<TrendingDown className="[^"]+"\s+aria-hidden\s*\/>/);
  assert.match(src, /<AlertCircle className="[^"]+"\s+aria-hidden\s*\/>/);
  assert.match(src, /<DollarSign className=\{`[\s\S]{0,120}?`\}\s+aria-hidden\s*\/>/);
});
