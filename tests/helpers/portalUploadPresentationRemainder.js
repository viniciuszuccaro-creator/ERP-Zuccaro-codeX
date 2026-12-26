import assert from 'node:assert/strict';

const reviewedPresentation = [
  ["      if (!isPortalClienteIdentificado(clienteId)) throw new Error('Cliente do portal não identificado.');", "      if (!isPortalClienteIdentificado(clienteId)) throw new Error('Cliente do portal nao identificado.');"],
  ["  if (!isPortalClienteIdentificado(clienteId)) return <p role=\"status\">Cliente do portal não identificado. Operações indisponíveis.</p>;", "  if (!isPortalClienteIdentificado(clienteId)) return <p role=\"status\">Cliente do portal nao identificado. Operacoes indisponiveis.</p>;"],
  ["                    aria-label=\"Arquivo do Projeto\"\n", ""],
  ["              <Label htmlFor=\"uploadprojetos-descricao-do-projeto\">Descrição do Projeto</Label>\n              <Textarea id=\"uploadprojetos-descricao-do-projeto\"", "              <Label>Descrição do Projeto</Label>\n              <Textarea"],
  ["                placeholder=\"Descreva brevemente seu projeto (opcional)…\"", "                placeholder=\"Descreva brevemente seu projeto (opcional)...\""],
  ["              <p className=\"font-semibold\" role=\"status\" aria-live=\"polite\">Nenhum projeto enviado</p>", "              <p className=\"font-semibold\">Nenhum projeto enviado</p>"],
];

export function portalUploadPresentationRemainder(text) {
  let source = text.replace(/\r\n/g, '\n');
  for (const [current, previous] of reviewedPresentation) {
    assert.equal(source.split(current).length - 1, 1, current);
    source = source.replace(current, previous);
  }
  return source;
}
