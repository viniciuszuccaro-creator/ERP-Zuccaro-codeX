import assert from 'node:assert/strict';
import {portalBankSourceRemainder} from './portalBankSourceRemainder.js';

export const consumerWindowHunks = {
  'src/components/sistema/ConfigCenter.jsx': [
    ['/** @param {{empresaId?: string}} props */\nexport default function ConfigCenter', 'export default function ConfigCenter'],
  ],
  'src/components/administracao-sistema/configuracoes-gerais/IAPanel.jsx': [
    ['<ConfigCenter />', '<ConfigCenter scope="ia" />'],
  ],
  'src/components/governanca/PainelGovernanca.jsx': [
    ['/** @param {{empresaId?: string, grupoId?: string}} props */\nexport default function PainelGovernanca', 'export default function PainelGovernanca'],
  ],
  'src/components/integracoes/TesteGoogleMaps.jsx': [
    ['/** @param {{configuracao?: {integracao_maps?: {api_key?: string, ativa?: boolean}}, windowMode?: boolean}} props */\nexport default function TesteGoogleMaps', 'export default function TesteGoogleMaps'],
  ],
  'src/components/financeiro/contas-receber/TabelaReceber.jsx': [
    ['  sortField = undefined,\n  sortDirection = undefined,\n  onSortChange = undefined', '  sortField,\n  sortDirection,\n  onSortChange'],
  ],
  'src/components/cadastros/openCadastroWindow.js': [
    [' * Mede primeira abertura vs reabertura (openTimingMs) para aceite HML.\n', ''],
    [
      "\n/** @type {Map<string, { firstOpenAt: number, lastOpenAt: number, openCount: number }>} */\nconst openTimingByKey = new Map();\n\n/**\n * @param {string} uniqueKey\n * @returns {{ kind: 'primeira'|'reabertura', openTimingMs: number, openCount: number }}\n */\nexport function recordCadastroOpenTiming(uniqueKey) {\n  const now = typeof performance !== 'undefined' && typeof performance.now === 'function'\n    ? performance.now()\n    : Date.now();\n  const prev = openTimingByKey.get(uniqueKey);\n  if (!prev) {\n    openTimingByKey.set(uniqueKey, { firstOpenAt: now, lastOpenAt: now, openCount: 1 });\n    return { kind: 'primeira', openTimingMs: 0, openCount: 1 };\n  }\n  const openTimingMs = Math.max(0, Math.round(now - prev.lastOpenAt));\n  const openCount = prev.openCount + 1;\n  openTimingByKey.set(uniqueKey, {\n    firstOpenAt: prev.firstOpenAt,\n    lastOpenAt: now,\n    openCount,\n  });\n  return { kind: 'reabertura', openTimingMs, openCount };\n}\n\n/** @param {string} [uniqueKey] — se omitido, limpa tudo (testes). */\nexport function resetCadastroOpenTiming(uniqueKey) {\n  if (uniqueKey) openTimingByKey.delete(uniqueKey);\n  else openTimingByKey.clear();\n}\n",
      '',
    ],
    [
      "  const timing = recordCadastroOpenTiming(uniqueKey);\n  const mergedProps = {\n    ...props,\n    openTimingKind: timing.kind,\n    openTimingMs: timing.openTimingMs,\n    openCount: timing.openCount,\n  };\n  if (pendingOpenKeys.has(uniqueKey)) {\n    return openWindow(component, mergedProps, {\n      title: title || entity || 'Cadastro',\n      width,\n      height,\n      uniqueKey,\n    });\n  }\n  pendingOpenKeys.add(uniqueKey);\n  try {\n    return openWindow(component, mergedProps, {\n      title: title || entity || 'Cadastro',\n      width,\n      height,\n      uniqueKey,\n    });\n  } finally {\n    queueMicrotask(() => {\n      pendingOpenKeys.delete(uniqueKey);\n    });\n  }\n}",
      "  if (pendingOpenKeys.has(uniqueKey)) {\n    return openWindow(component, props, {\n      title: title || entity || 'Cadastro',\n      width,\n      height,\n      uniqueKey,\n    });\n  }\n  pendingOpenKeys.add(uniqueKey);\n  try {\n    return openWindow(component, props, {\n      title: title || entity || 'Cadastro',\n      width,\n      height,\n      uniqueKey,\n    });\n  } finally {\n    queueMicrotask(() => {\n      pendingOpenKeys.delete(uniqueKey);\n    });\n  }\n}",
    ],
    ["}) {\n  if (component == null) throw new TypeError('Componente de cadastro obrigatorio.');", '} = {}) {'],
  ],
  'src/components/lib/exportacaoPDF.jsx': [
    ['export function gerarPDFPedido(pedido, empresa = {}) {\n  if (!pedido) return false;', 'export function gerarPDFPedido(pedido, empresa = {}) {'],
    ["  // Abrir em nova janela e imprimir\n  const printWindow = window.open('', '_blank');\n  if (!printWindow) return false;\n  printWindow.opener = null;", "  // Abrir em nova janela e imprimir\n  const printWindow = window.open('', '_blank');"],
    ['  };\n  return true;\n}\n\n/**\n * Gera PDF de Romaneio', '  };\n}\n\n/**\n * Gera PDF de Romaneio'],
  ],
  'src/components/portal/DocumentosCliente.jsx': [
    ["                              onClick={() => {\n                                const url = conta.url_fatura;\n                                if (isSafeHttpUrl(url)) window.open(url, '_blank', 'noopener,noreferrer');\n                              }}", "                              onClick={() => window.open(conta.url_fatura, '_blank', 'noopener,noreferrer')}"],
  ],
};
export function consumerWindowRemainder(file, text) {
  const hunks = consumerWindowHunks[file];
  if (!hunks) return text;
  let source=portalBankSourceRemainder(file,text).replace(/\r\n/g,'\n');
  for (const [after,before] of hunks) {
    assert.equal(source.split(after).length,2,file+': exactly one approved consumer hunk');
    source=source.replace(after,before);
  }
  if(file==='src/components/administracao-sistema/configuracoes-gerais/IAPanel.jsx') {
    assert.ok(source.endsWith('\n')&&!source.endsWith('\n\n')); source=source.slice(0,-1);
  }
  return text.includes('\r\n') ? source.replace(/\n/g,'\r\n') : source;
}
