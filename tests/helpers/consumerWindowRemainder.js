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
    [
      "/**\n * Abertura única de Visualizador de Cadastros Gerais.\n * Usa uniqueKey do WindowManager para impedir duas janelas no mesmo clique\n * (Card + botão Abrir / duplo clique). Guard síncrono cobre race do setState.\n * Mede latencia real da abertura (primeira vs reabertura) para aceite HML -\n * openTimingMs = tempo ate openWindow retornar, nao o intervalo entre cliques.\n */\n\n/** @type {Set<string>} */\nconst pendingOpenKeys = new Set();\n\n/** @type {Map<string, { firstOpenAt: number, lastOpenAt: number, openCount: number, lastOpenTimingMs: number }>} */\nconst openTimingByKey = new Map();\n\nfunction nowMs() {\n  return typeof performance !== 'undefined' && typeof performance.now === 'function'\n    ? performance.now()\n    : Date.now();\n}\n\n/**\n * Inicia medição de abertura (marcador de ativação / clique Abrir).\n * @param {string} uniqueKey\n * @returns {{ kind: 'primeira'|'reabertura', openCount: number, startedAt: number }}\n */\nexport function beginCadastroOpenTiming(uniqueKey) {\n  const startedAt = nowMs();\n  const prev = openTimingByKey.get(uniqueKey);\n  if (!prev) {\n    return { kind: 'primeira', openCount: 1, startedAt };\n  }\n  return { kind: 'reabertura', openCount: prev.openCount + 1, startedAt };\n}\n\n/**\n * Fecha a medição no marco de janela criada (retorno de openWindow).\n * @param {string} uniqueKey\n * @param {{ kind: 'primeira'|'reabertura', openCount: number, startedAt: number }} begun\n * @returns {{ kind: 'primeira'|'reabertura', openTimingMs: number, openCount: number }}\n */\nexport function completeCadastroOpenTiming(uniqueKey, begun) {\n  const endedAt = nowMs();\n  const openTimingMs = Math.max(0, Math.round(endedAt - begun.startedAt));\n  const prev = openTimingByKey.get(uniqueKey);\n  openTimingByKey.set(uniqueKey, {\n    firstOpenAt: prev?.firstOpenAt ?? begun.startedAt,\n    lastOpenAt: endedAt,\n    openCount: begun.openCount,\n    lastOpenTimingMs: openTimingMs,\n  });\n  return { kind: begun.kind, openTimingMs, openCount: begun.openCount };\n}\n\n/**\n * Completa begin->complete no mesmo tick (latencia do proprio registro, ~0).\n * Preferir begin/complete em torno de openWindow na abertura real.\n */\nexport function recordCadastroOpenTiming(uniqueKey) {\n  const begun = beginCadastroOpenTiming(uniqueKey);\n  return completeCadastroOpenTiming(uniqueKey, begun);\n}\n\n/** @param {string} [uniqueKey] - se omitido, limpa tudo (testes). */\nexport function resetCadastroOpenTiming(uniqueKey) {\n  if (uniqueKey) openTimingByKey.delete(uniqueKey);\n  else openTimingByKey.clear();\n}\n\n/**\n * @param {(component: unknown, props?: object, options?: object) => string} openWindow\n * @param {object} args\n * @param {unknown} args.component\n * @param {string} args.entityName\n * @param {string} args.title\n * @param {object} [args.props]\n * @param {number} [args.width]\n * @param {number} [args.height]\n */\nexport function openCadastroEntityWindow(openWindow, {\n  component,\n  entityName,\n  title,\n  props = {},\n  width = 1400,\n  height = 800,\n}) {\n  if (component == null) throw new TypeError('Componente de cadastro obrigatorio.');\n  const entity = String(entityName || '').trim();\n  const uniqueKey = entity ? `Cadastros.${entity}.visualizador` : `Cadastros.${String(title || 'janela')}`;\n  const begun = beginCadastroOpenTiming(uniqueKey);\n  // Objeto mutável: openTimingMs é preenchido após openWindow, ainda no mesmo tick\n  // (antes do paint do setState), para refletir latência de criação/reuso da janela.\n  const mergedProps = {\n    ...props,\n    openTimingKind: begun.kind,\n    openTimingMs: 0,\n    openCount: begun.openCount,\n  };\n  const options = {\n    title: title || entity || 'Cadastro',\n    width,\n    height,\n    uniqueKey,\n    // Reabertura: WindowManager mantém props antigas sem este flag; a barra\n    // de status em Cadastros.jsx leria openTimingKind=primeira para sempre.\n    refreshPropsOnReuse: true,\n  };\n\n  const openWithLatency = () => {\n    const windowId = openWindow(component, mergedProps, options);\n    const timing = completeCadastroOpenTiming(uniqueKey, begun);\n    mergedProps.openTimingMs = timing.openTimingMs;\n    return windowId;\n  };\n\n  if (pendingOpenKeys.has(uniqueKey)) {\n    return openWithLatency();\n  }\n  pendingOpenKeys.add(uniqueKey);\n  try {\n    return openWithLatency();\n  } finally {\n    queueMicrotask(() => {\n      pendingOpenKeys.delete(uniqueKey);\n    });\n  }\n}\n",
      "/**\n * Abertura única de Visualizador de Cadastros Gerais.\n * Usa uniqueKey do WindowManager para impedir duas janelas no mesmo clique\n * (Card + botão Abrir / duplo clique). Guard síncrono cobre race do setState.\n */\n\n/** @type {Set<string>} */\nconst pendingOpenKeys = new Set();\n\n/**\n * @param {(component: unknown, props?: object, options?: object) => string} openWindow\n * @param {object} args\n * @param {unknown} args.component\n * @param {string} args.entityName\n * @param {string} args.title\n * @param {object} [args.props]\n * @param {number} [args.width]\n * @param {number} [args.height]\n */\nexport function openCadastroEntityWindow(openWindow, {\n  component,\n  entityName,\n  title,\n  props = {},\n  width = 1400,\n  height = 800,\n} = {}) {\n  const entity = String(entityName || '').trim();\n  const uniqueKey = entity ? `Cadastros.${entity}.visualizador` : `Cadastros.${String(title || 'janela')}`;\n  if (pendingOpenKeys.has(uniqueKey)) {\n    return openWindow(component, props, {\n      title: title || entity || 'Cadastro',\n      width,\n      height,\n      uniqueKey,\n    });\n  }\n  pendingOpenKeys.add(uniqueKey);\n  try {\n    return openWindow(component, props, {\n      title: title || entity || 'Cadastro',\n      width,\n      height,\n      uniqueKey,\n    });\n  } finally {\n    queueMicrotask(() => {\n      pendingOpenKeys.delete(uniqueKey);\n    });\n  }\n}\n",
    ],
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
