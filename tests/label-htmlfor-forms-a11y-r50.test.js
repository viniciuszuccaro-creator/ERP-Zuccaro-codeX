/**
 * Recorte 50 — Label htmlFor lote 2 (Produto, Empresa, Armado, etc.).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const FILES = [
  'src/components/comercial/ArmadoPadraoTab.jsx',
  'src/components/cadastros/ProdutoForm.jsx',
  'src/components/producao/FormularioArmadoCompleto.jsx',
  'src/components/comercial/GerenciarEnderecosCliente.jsx',
  'src/components/cadastros/produto/FiscalContabilSection.jsx',
  'src/components/chatbot/ConfiguracaoCanais.jsx',
  'src/components/financeiro/ConfiguracaoCobranca.jsx',
  'src/components/expedicao/SeletorEnderecoEntrega.jsx',
  'src/components/cadastros/EmpresaFormCompleto.jsx',
  'src/components/cadastros/FormaPagamentoFormCompleto.jsx',
  'src/components/cadastros/BancoForm.jsx',
  'src/components/sistema/ConfiguracaoBackup.jsx',
  'src/components/producao/ApontamentoProducao.jsx',
  'src/components/producao/ApontamentoProducaoAvancado.jsx',
  'src/components/compras/OrdemCompraForm.jsx',
];

test('R50: cada htmlFor tem id correspondente', () => {
  for (const file of FILES) {
    const src = readFileSync(file, 'utf8');
    const fors = [...src.matchAll(/htmlFor="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(fors.length > 0, `${file} sem htmlFor`);
    for (const id of fors) {
      assert.match(src, new RegExp(`id="${id}"`), `${file} falta id=${id}`);
    }
  }
});

test('R50 amostras Produto/Empresa/Armado', () => {
  const produto = readFileSync('src/components/cadastros/ProdutoForm.jsx', 'utf8');
  const empresa = readFileSync('src/components/cadastros/EmpresaFormCompleto.jsx', 'utf8');
  const armado = readFileSync('src/components/comercial/ArmadoPadraoTab.jsx', 'utf8');
  assert.doesNotMatch(produto, /CÃ³digo/);
  assert.match(produto, /htmlFor=/);
  assert.match(empresa, /htmlFor=/);
  assert.match(armado, /htmlFor=/);
});
