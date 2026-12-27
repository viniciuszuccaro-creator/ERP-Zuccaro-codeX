import assert from 'node:assert/strict';

export function portalBoletosPresentationRemainder(source) {
  const reviewedMessages = [
    ['PIX não disponível.', 'PIX nao disponivel.'],
    ['Não foi possível copiar o PIX', 'Nao foi possivel copiar o PIX'],
  ];
  for (const [current, previous] of reviewedMessages) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, previous);
  }
  return source;
}
