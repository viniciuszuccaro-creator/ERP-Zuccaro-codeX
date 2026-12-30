/**
 * Recorte 34 — buscas Cadastros compartilhadas + Despesas selects a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('CadastrosTableUniversal: busca tipada + empty role=status', () => {
  const src = readFileSync('src/components/cadastros/CadastrosTableUniversal.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /aria-label=\{`Buscar registros de \$\{entityName\}`\}/);
  assert.match(src, /placeholder="Buscar…"/);
  assert.match(src, /<Search className="[^"]+"\s+aria-hidden\s*\/>/);
  assert.match(src, /role="status"/);
  assert.match(src, /Nenhum registro encontrado/);
});

test('CadastroEntitySelect: busca type=search + placeholder …', () => {
  const src = readFileSync('src/components/cadastros/CadastroEntitySelect.jsx', 'utf8');
  assert.match(src, /type="search"/);
  assert.match(src, /placeholder=\{`Buscar por código ou nome \(\$\{entityName\}\)…`\}/);
  assert.match(src, /aria-label=\{`Buscar em \$\{entityName\} por código ou descrição`\}/);
  assert.match(src, /<X className="[^"]+"\s+aria-hidden\s*\/>/);
});

test('GestorFormasPagamento + Despesas + Origem Pedido: buscas tipadas', () => {
  const formas = readFileSync('src/components/cadastros/GestorFormasPagamento.jsx', 'utf8');
  const despesas = readFileSync('src/components/cadastros/GestorDespesasRecorrentes.jsx', 'utf8');
  const origem = readFileSync('src/components/cadastros/ParametrosOrigemPedidoTab.jsx', 'utf8');
  assert.match(formas, /type="search"/);
  assert.match(formas, /aria-label="Buscar formas de pagamento por nome, tipo ou código"/);
  assert.match(formas, /placeholder="Buscar por nome, tipo ou código…"/);
  assert.match(formas, /aria-label="Filtrar status das formas de pagamento"/);
  assert.match(despesas, /type="search"/);
  assert.match(despesas, /aria-label="Buscar despesas recorrentes"/);
  assert.match(despesas, /placeholder="Buscar…"/);
  assert.match(origem, /type="search"/);
  assert.match(origem, /aria-label="Buscar parâmetros de origem por nome ou canal"/);
  assert.match(origem, /placeholder="Buscar por nome ou canal…"/);
});

test('ConfiguracaoDespesaRecorrenteForm: selects com …', () => {
  const src = readFileSync('src/components/cadastros/ConfiguracaoDespesaRecorrenteForm.jsx', 'utf8');
  assert.match(src, /placeholder="Selecione um tipo…"/);
  assert.match(src, /placeholder="Selecione a empresa…"/);
  assert.match(src, /placeholder="Selecione…"/);
  assert.match(src, /placeholder="Herda do Tipo ou selecione…"/);
  assert.doesNotMatch(src, /placeholder="Selecione\.\.\."/);
});

test('CadastrosTableUniversal: ordenação com botão nativo e estado no cabeçalho', () => {
  const src = readFileSync('src/components/cadastros/CadastrosTableUniversal.jsx', 'utf8');
  assert.match(src, /<th\s+key=\{col.field\}\s+scope="col"\s+aria-sort=/);
  assert.match(src, /<button\s+type="button"\s+className="[^"]*min-h-11[^"]*"\s+onClick=\{\(\) => handleSort\(col.field\)\}/);
});
