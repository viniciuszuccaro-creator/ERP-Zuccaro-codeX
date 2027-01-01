const sections = new Map([
  ['CaixaMovimento', 'Caixa'],
  ['ContaBancariaEmpresa', 'ContaBancariaEmpresa'],
  ['ExtratoBancario', 'conciliacao'],
  ['ConciliacaoBancaria', 'conciliacao'],
]);

export const bankEntityReadSection = (entityName) => sections.get(entityName);
