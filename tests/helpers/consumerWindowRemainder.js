import assert from 'node:assert/strict';
import {portalBankSourceRemainder} from './portalBankSourceRemainder.js';

export const consumerWindowHunks = {
  'src/components/sistema/ConfigCenter.jsx': [
    ['/** @param {{empresaId?: string, showIaConfigList?: boolean}} props */\nexport default function ConfigCenter', 'export default function ConfigCenter'],
  ],
  'src/components/administracao-sistema/configuracoes-gerais/IAPanel.jsx': [
    ['<ConfigCenter showIaConfigList={false} />', '<ConfigCenter scope="ia" showIaConfigList={false} />'],
  ],
  'src/components/governanca/PainelGovernanca.jsx': [
    ['/** @param {{empresaId?: string, grupoId?: string}} props */\nexport default function PainelGovernanca', 'export default function PainelGovernanca'],
  ],
  'src/components/integracoes/TesteGoogleMaps.jsx': [
    ['/** @param {{configuracao?: {integracao_maps?: {api_key?: string, ativa?: boolean}}, windowMode?: boolean}} props */\nexport default function TesteGoogleMaps', 'export default function TesteGoogleMaps'],
  ],
  'src/components/financeiro/contas-receber/TabelaReceber.jsx': [
    [
        "  onSimularPagamento,\n  podeSimularPagamento = undefined,\n  onBaixar,",
        "  onSimularPagamento,\n  onBaixar,"
    ],
    [
        "                )}\n                {podeSimularPagamento?.(r) && (\n                  <Button data-permission=\"Financeiro.ContasReceber.simular_pagamento\" variant=\"ghost\" size=\"sm\" onClick={() => onSimularPagamento(r)} className=\"justify-start h-6 px-2 text-xs text-green-600\">",
        "                )}\n                {r.status_cobranca === 'gerada_simulada' && (\n                  <Button data-permission=\"Financeiro.ContasReceber.simular_pagamento\" variant=\"ghost\" size=\"sm\" onClick={() => onSimularPagamento(r)} className=\"justify-start h-6 px-2 text-xs text-green-600\">"
    ],
    [
        "                )}\n                {(r.url_boleto_pdf || r.boleto_url) && (\n                  <Button variant=\"ghost\" size=\"sm\" onClick={() => onVerBoleto(r)} className=\"justify-start h-6 px-2 text-xs\">",
        "                )}\n                {r.boleto_url && (\n                  <Button variant=\"ghost\" size=\"sm\" onClick={() => onVerBoleto(r)} className=\"justify-start h-6 px-2 text-xs\">"
    ],
    [
        "                )}\n                {(r.url_boleto_pdf || r.boleto_url || r.pix_copia_cola) && (\n                  <Button data-permission=\"Financeiro.ContasReceber.enviar_cobranca_whatsapp\" variant=\"ghost\" size=\"sm\" onClick={() => onEnviarWhatsApp(r)} className=\"justify-start h-6 px-2 text-xs\">",
        "                )}\n                {(r.boleto_url || r.pix_copia_cola) && (\n                  <Button data-permission=\"Financeiro.ContasReceber.enviar_cobranca_whatsapp\" variant=\"ghost\" size=\"sm\" onClick={() => onEnviarWhatsApp(r)} className=\"justify-start h-6 px-2 text-xs\">"
    ],
    [
        "    }\n  ], [empresas, statusColors, configsCobranca, contasSelecionadas, onVerBoleto, onCopiarPix, onEnviarWhatsApp, podeSimularPagamento, onSimularPagamento]);\n",
        "    }\n  ], [empresas, statusColors, configsCobranca, contasSelecionadas]);\n"
    ],
    ['  sortField = undefined,\n  sortDirection = undefined,\n  onSortChange = undefined', '  sortField,\n  sortDirection,\n  onSortChange'],
  ],
  'src/components/cadastros/openCadastroWindow.js': [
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

export function consumerWindowPresentationRemainder(file, source) {
  if (file !== 'src/components/lib/exportacaoPDF.jsx') return source;
  for (const suffix of ['', ' (2)', ' (3)', ' (4)', ' (5)', ' (6)', ' (7)']) {
    const label = ` aria-label="Tabela do PDF exportado${suffix}"`;
    const table = suffix === ' (5)' ? '<table style="margin-top: 10px;"' : '<table';
    const accessibleTable = `${table}${label}>`;
    assert.equal(source.split(accessibleTable).length - 1, 1, accessibleTable);
    source = source.replace(accessibleTable, `${table}>`);
  }
  return source;
}
