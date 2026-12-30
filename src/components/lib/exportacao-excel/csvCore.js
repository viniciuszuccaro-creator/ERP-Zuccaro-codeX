/**
 * Núcleo CSV — conversão e download
 * Regra-Mãe 3: extraído de exportacaoExcel.jsx — comportamento preservado
 */

/** Serializa uma célula e mantém texto como texto ao abrir em planilhas. */
export function encodeCsvCell(value) {
  const text = String(value ?? '');
  const literal = typeof value === 'string' && /^\s*[=+@-]/.test(text)
    ? `'${text}`
    : text;
  return `"${literal.replace(/"/g, '""')}"`;
}

/**
 * Converte array de objetos para CSV
 * @param {array} dados - Array de objetos
 * @param {array} colunas - Array de {key, label}
 * @returns {string} - String CSV
 */
export function converterParaCSV(dados, colunas) {
  if (!dados || dados.length === 0) return '';

  // Cabeçalho
  const cabecalho = colunas.map(col => encodeCsvCell(col.label)).join(',');

  // Linhas
  const linhas = dados.map(row => {
    return colunas.map(col => {
      let valor = row[col.key];

      // Formatação especial
      if (valor === null || valor === undefined) {
        return '"-"';
      }

      // Datas
      if (col.tipo === 'date' && valor) {
        try {
          valor = new Date(valor).toLocaleDateString('pt-BR');
        } catch (e) {
          // data inválida: mantém o valor original
        }
      }

      // Números/Moeda
      if (col.tipo === 'moeda' && typeof valor === 'number') {
        valor = `R$ ${valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
      }

      if (col.tipo === 'numero' && typeof valor === 'number') {
        valor = valor.toLocaleString('pt-BR');
      }

      return encodeCsvCell(valor);
    }).join(',');
  }).join('\n');

  return `${cabecalho}\n${linhas}`;
}

/**
 * Faz download do CSV
 */
export function baixarCSV(nomeArquivo, conteudoCSV) {
  // BOM para UTF-8 (Excel reconhecer acentos)
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + conteudoCSV], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');

  if (link.download === undefined) return;

  const url = URL.createObjectURL(blob);
  try {
    link.href = url;
    link.download = nomeArquivo;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    // O navegador precisa iniciar o download antes de liberar a URL.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Gera nome de arquivo com sufixo de data (padrão das exportações)
 */
export function nomeArquivoComData(prefixo) {
  return `${prefixo}_${new Date().toISOString().split('T')[0]}.csv`;
}