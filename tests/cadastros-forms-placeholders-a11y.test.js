/**
 * Recorte 37 — placeholders tipográficos … em forms Cadastros (sem V24).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Gateway/Operador/Unidade: selects e campos com …', () => {
  const gateway = readFileSync('src/components/cadastros/GatewayPagamentoForm.jsx', 'utf8');
  const operador = readFileSync('src/components/cadastros/OperadorCaixaForm.jsx', 'utf8');
  const unidade = readFileSync('src/components/cadastros/UnidadeMedidaForm.jsx', 'utf8');
  assert.match(gateway, /placeholder="Selecione a empresa…"/);
  assert.match(gateway, /placeholder="pk_test_…"/);
  assert.match(gateway, /placeholder="Informações adicionais sobre este gateway…"/);
  assert.match(operador, /placeholder="Selecione o colaborador…"/);
  assert.match(operador, /placeholder="Observações sobre o operador…"/);
  assert.match(unidade, /placeholder="KG, MT, UN…"/);
  assert.match(unidade, /placeholder="Quilograma, Metro, Unidade…"/);
});

test('Empresa/Grupo/Representante/Centro: CNPJ e exemplos com …', () => {
  const empresa = readFileSync('src/components/cadastros/EmpresaForm.jsx', 'utf8');
  const grupo = readFileSync('src/components/cadastros/GrupoEmpresarialForm.jsx', 'utf8');
  const rep = readFileSync('src/components/cadastros/RepresentanteFormCompleto.jsx', 'utf8');
  const centro = readFileSync('src/components/cadastros/CentroOperacaoForm.jsx', 'utf8');
  assert.match(empresa, /placeholder="00\.000\.000\/0000-00…"/);
  assert.match(grupo, /placeholder="Ex\.: Grupo CPA…"/);
  assert.match(grupo, /placeholder="00\.000\.000\/0001-00…"/);
  assert.match(rep, /placeholder="00\.000\.000\/0000-00…"/);
  assert.match(rep, /placeholder="000\.000\.000-00…"/);
  assert.match(rep, /placeholder="\(00\) 00000-0000…"/);
  assert.match(centro, /placeholder="Ex\.: CD Guarulhos, Obra Cliente X…"/);
});

test('WhatsApp/Boletos/Integração/Moeda/Origem/Fiscal: placeholders …', () => {
  const wa = readFileSync('src/components/cadastros/ConfiguracaoWhatsAppForm.jsx', 'utf8');
  const bol = readFileSync('src/components/cadastros/ConfiguracaoBoletosForm.jsx', 'utf8');
  const integ = readFileSync('src/components/cadastros/ConfiguracaoIntegracaoForm.jsx', 'utf8');
  const moeda = readFileSync('src/components/cadastros/MoedaIndiceForm.jsx', 'utf8');
  const origem = readFileSync('src/components/cadastros/ParametroOrigemPedidoForm.jsx', 'utf8');
  const fiscal = readFileSync('src/components/cadastros/TabelaFiscalForm.jsx', 'utf8');
  const estoque = readFileSync('src/components/cadastros/produto/EstoqueAvancadoSection.jsx', 'utf8');
  const contabil = readFileSync('src/components/cadastros/produto/FiscalContabilSection.jsx', 'utf8');
  assert.match(wa, /placeholder="\(11\) 98765-4321…"/);
  assert.match(wa, /placeholder="Token de autenticação…"/);
  assert.match(bol, /placeholder="Insira a chave da API…"/);
  assert.match(integ, /placeholder="Ex\.: Mercado Livre, Amazon, Magalu…"/);
  assert.match(moeda, /placeholder="USD, EUR, IPCA…"/);
  assert.match(origem, /placeholder="Descreva como este canal funciona…"/);
  assert.match(fiscal, /placeholder="Referência à legislação…"/);
  assert.match(estoque, /placeholder="Selecione o local…"/);
  assert.match(contabil, /placeholder="Selecione a conta contábil…"/);
  assert.doesNotMatch(contabil, /contÃ¡bil/);
});

test('Recorte 37 não altera VisualizadorUniversalEntidadeV24', () => {
  const src = readFileSync('src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx', 'utf8');
  // reserved path: keep pre-existing ASCII Buscar... untouched by this lote
  assert.match(src, /placeholder="Buscar\.\.\."/);
});
