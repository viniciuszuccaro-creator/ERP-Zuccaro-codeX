import assert from 'node:assert/strict';

const reviewedPresentation = [
    ['Sessão do portal alterada.', 'Sessao do portal alterada.'],
    ['Sessão do portal indisponível.', 'Sessao do portal indisponivel.'],
    ['Visualização da fatura bloqueada.', 'Visualizacao da fatura bloqueada.'],
    ['Usuário sem vínculo de cliente no portal.', 'Usuario sem vinculo de cliente no portal.'],
    [' aria-label="Abas de documentos do cliente"', ''],
    [' role="status" aria-live="polite" aria-busy="true">Carregando documentos do portal...', '>Carregando documentos do portal...'],
    [' role="status" aria-live="polite" aria-busy="true">Carregando notas fiscais...', '>Carregando notas fiscais...'],
    [' role="status" aria-live="polite" aria-busy="true">Carregando boletos...', '>Carregando boletos...'],
    [' role="status" aria-live="polite">Nenhuma nota fiscal encontrada', '>Nenhuma nota fiscal encontrada'],
    [' role="status" aria-live="polite">Nenhum boleto encontrado', '>Nenhum boleto encontrado'],
    ['w-5 h-5" aria-hidden />', 'w-5 h-5" />'],
    ['type="search"\n            autoComplete="off"\n            spellCheck={false}\n            aria-label="Buscar documentos do portal"\n            placeholder="Buscar documentos…"', 'placeholder="Buscar documentos..."'],
    ['\n            data-action="portal-documentos-busca"', ''],
    ['Código PIX copiado', 'Codigo PIX copiado'],
    ['XML não disponível', 'XML nao disponivel'],
    ["'PIX não disponível.'", "'PIX nao disponivel.'"],
    ["'PIX não disponível'", "'PIX nao disponivel'"],
  ];

export function portalDocumentsPresentationRemainder(source) {
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  for (const [current, previous] of reviewedPresentation) {
    const hunk = current.replaceAll('\n', newline);
    assert.equal(source.split(hunk).length, 2, current);
    source = source.replace(hunk, () => previous.replaceAll('\n', newline));
  }
  return source;
}
