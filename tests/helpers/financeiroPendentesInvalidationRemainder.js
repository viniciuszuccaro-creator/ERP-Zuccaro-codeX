import assert from 'node:assert/strict';

const invalidateCall = [
  'invalidateCaixaOrdensLiquidacaoQueries(queryClient);',
  "queryClient.invalidateQueries({ queryKey: ['caixa-ordens-liquidacao'] });",
];
const invalidateCallDouble = [
  'invalidateCaixaOrdensLiquidacaoQueries(queryClient);',
  'queryClient.invalidateQueries({ queryKey: ["caixa-ordens-liquidacao"] });',
];

const ACCESS = 'src/components/financeiro/financeiroLaunchpadAccess.js';
const ACCESS_ANCESTRAL_TAIL = '  return { cancelledRoots, removedPrevious };\n}\n';

/**
 * Peels do lote Aprovações/Liquidações fail-closed: helper de invalidação +
 * exports de contagem no launchpad. Restaura bytes ancestrais para peels.
 */
export const financeiroPendentesInvalidationHunks = {
  'src/components/financeiro/ContasPagarTab.jsx': [
    [
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
  invalidateCaixaOrdensLiquidacaoQueries,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
    ],
    invalidateCall,
  ],
  'src/components/financeiro/ContasReceberTab.jsx': [
    [
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
  invalidateCaixaOrdensLiquidacaoQueries,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
      `import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
} from "@/components/financeiro/financeiroLaunchpadAccess";`,
    ],
    invalidateCall,
  ],
  'src/components/financeiro/SimularPagamentoModal.jsx': [
    [
      'import { invalidateCaixaOrdensLiquidacaoQueries } from "@/components/financeiro/financeiroLaunchpadAccess";\n',
      '',
    ],
    invalidateCall,
  ],
  'src/components/financeiro/EnviarParaCaixa.jsx': [
    [
      'import { invalidateCaixaOrdensLiquidacaoQueries } from "@/components/financeiro/financeiroLaunchpadAccess";\n',
      '',
    ],
    invalidateCall,
  ],
  'src/components/financeiro/caixa-central/OrdensLiquidacaoPendentes.jsx': [
    [
      "import { invalidateCaixaOrdensLiquidacaoQueries } from '@/components/financeiro/financeiroLaunchpadAccess';\n",
      '',
    ],
    [...invalidateCall, 2],
  ],
  'src/components/financeiro/caixa-central/LiquidarReceberPagar.jsx': [
    [
      'import { invalidateCaixaOrdensLiquidacaoQueries } from "@/components/financeiro/financeiroLaunchpadAccess";\n',
      '',
    ],
    invalidateCallDouble,
  ],
  [ACCESS]: [
    [
      `  'caixa-ordens-liquidacao',
  'caixa-ordens-liquidacao-pendentes',
  'pedidos-pendentes-aprovacao',
  'extratos',`,
      `  'caixa-ordens-liquidacao',
  'extratos',`,
    ],
  ],
};

export function financeiroPendentesInvalidationRemainder(file, text) {
  const hunks = financeiroPendentesInvalidationHunks[file];
  if (!hunks && file !== ACCESS) return text;
  let source = text.replace(/\r\n/g, '\n');
  for (const entry of hunks || []) {
    const [current, previous, count = 1] = entry;
    assert.equal(
      source.split(current).length - 1,
      count,
      `${file}: exact financeiro pendentes invalidation hunk`,
    );
    source = count === 1
      ? source.replace(current, previous)
      : source.split(current).join(previous);
  }
  if (file === ACCESS) {
    const cut = source.lastIndexOf(ACCESS_ANCESTRAL_TAIL);
    assert.ok(cut >= 0, `${ACCESS}: ancestral cancelFinanceiro tail`);
    assert.ok(
      source.length > cut + ACCESS_ANCESTRAL_TAIL.length,
      `${ACCESS}: pendentes helpers append present`,
    );
    source = source.slice(0, cut + ACCESS_ANCESTRAL_TAIL.length);
  }
  return text.includes('\r\n') ? source.replace(/\n/g, '\r\n') : source;
}
