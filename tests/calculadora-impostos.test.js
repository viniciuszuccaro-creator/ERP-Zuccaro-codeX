import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

// Executa os seletores e o botão reais com estado local e motor injetado.
// Não carrega o cliente Base44 nem fixa alíquotas ou resultados tributários.
const source = readFileSync(new URL('../src/components/fiscal/CalculadoraImpostos.jsx', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  fileName: 'CalculadoraImpostos.jsx',
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
});

function renderCalculator(calcularImpostosItem) {
  const state = [];
  let index;
  const react = {
    default: { createElement: (type, props, ...children) => ({ type, props, children }) },
    useState(initial) {
      const slot = index++;
      if (!(slot in state)) state[slot] = initial;
      return [state[slot], (value) => { state[slot] = value; }];
    },
  };
  const exports = {};
  const load = (name) => {
    if (name === 'react') return react;
    if (name === '../lib/calculoImpostos') return { calcularImpostosItem };
    if (name === '../lib/validacoes') return { formatarMoeda: String, formatarPercentual: String };
    return new Proxy({}, { get: (_, key) => key });
  };
  new Function('exports', 'require', outputText)(exports, load);
  const results = [];
  function find(type, value) {
    index = 0;
    const tree = exports.default({ onCalculado: (result) => results.push(result) });
    const visit = (node) => {
      if (node?.type === type && (value === undefined || node.props?.value === value)) return node;
      return node?.children?.flat().map(visit).find(Boolean);
    };
    return visit(tree);
  }
  return { find, results };
}

test('calculadora envia as escolhas de regime e contribuinte no contrato do motor', async () => {
  const inputs = [];
  const result = {
    total_impostos: 0, difal: { valor: 0 }, icms: { valor: 0 }, ipi: { valor: 0 },
    pis: { valor: 0 }, cofins: { valor: 0 }, carga_tributaria_percentual: 0,
  };
  const { find, results } = renderCalculator(async (input) => {
    inputs.push(input);
    return result;
  });
  find('Select', 'Lucro Presumido').props.onValueChange('Lucro Real');
  find('Select', '1 - Contribuinte').props.onValueChange('9 - Não Contribuinte');
  await find('Button').props.onClick();
  assert.equal(inputs[0].regime_tributario_emitente, 'Lucro Real');
  assert.equal(inputs[0].tipo_contribuinte_destinatario, '9 - Não Contribuinte');
  assert.equal(inputs[0].valor_unitario, 1000);
  assert.deepEqual(results, [result]);
  assert.ok(find('TrendingUp'));
  find('Select', 'Lucro Real').props.onValueChange('MEI');
  assert.equal(find('TrendingUp'), undefined);
});

test('DIFAL negativo não vira resultado nem dispara onCalculado', async () => {
  const { find, results } = renderCalculator(async () => ({ total_impostos: 10, difal: { valor: -1 }, carga_tributaria_percentual: 1 }));
  await find('Button').props.onClick();
  assert.deepEqual(results, []);
  assert.equal(find('Alert').props.variant, 'destructive');
});

test('a calculadora repassa o resultado do motor local sem usar os padrões para outra seleção', async () => {
  const motor = readFileSync(new URL('../src/components/lib/calculoImpostos.jsx', import.meta.url), 'utf8');
  const exports = {};
  const { outputText: compiled } = ts.transpileModule(motor, {
    fileName: 'calculoImpostos.jsx',
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  new Function('exports', 'require', compiled)(exports, () => ({}));
  const { calcularImpostosItem } = exports;
  const { find, results } = renderCalculator(calcularImpostosItem);
  const inputs = {
    valor_unitario: 1000, quantidade: 1, ncm: '73089090', cfop: '5102',
    uf_emitente: 'SP', uf_destinatario: 'SP', incluir_ipi: false,
    regime_tributario_emitente: 'Lucro Presumido', tipo_contribuinte_destinatario: '1 - Contribuinte',
  };
  await find('Button').props.onClick();
  assert.deepEqual(results[0], await calcularImpostosItem(inputs));
  find('Select', '1 - Contribuinte').props.onValueChange('9 - Não Contribuinte');
  find('Select', 'SP').props.onValueChange('RJ');
  await find('Button').props.onClick();
  assert.deepEqual(results[1], await calcularImpostosItem({
    ...inputs, uf_emitente: 'RJ', tipo_contribuinte_destinatario: '9 - Não Contribuinte',
  }));
});

test('valor negativo e quantidade zero impedem o cálculo antes da chamada ao motor', async () => {
  for (const [initial, value] of [[1000, '-1'], [1, '0']]) {
    const { find, results } = renderCalculator(() => assert.fail('não deve calcular'));
    find('Input', initial).props.onChange({ target: { value } });
    await find('Button').props.onClick();
    assert.equal(find('Alert').props.variant, 'destructive');
    assert.deepEqual(results, []);
  }
});
