export const purchaseOrderPresentationHunks = [
    ['Auditoria obrigatória falhou para ordem de compra.', 'Auditoria obrigatoria falhou para ordem de compra.'],
    ...[
      'aprovar OC.', 'enviar OC ao fornecedor.', 'receber OC.',
      'receber', 'criar', 'aprovar', 'enviar', 'avaliar',
    ].map(action => ["'Sem permissão para " + action + "'", "'Sem permissao para " + action + "'"]),
    [' role="status" aria-live="polite">Nenhuma ordem de compra encontrada</p>', '>Nenhuma ordem de compra encontrada</p>'],
    ['type="number" inputMode="decimal"', 'type="number"'],
    ['type="number" inputMode="numeric"', 'type="number"'],
    ...['fornecedor', 'condicao_pagamento', 'forma_pagamento']
      .map(field => [' id="' + field + '">', '>']),
  ];
