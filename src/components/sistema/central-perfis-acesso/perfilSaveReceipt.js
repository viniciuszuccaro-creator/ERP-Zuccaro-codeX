/** @param {{ id?: unknown } | null | undefined} resultado @param {unknown} [perfilId] */
export function confirmarPerfilSalvo(resultado, perfilId) {
  const id = resultado?.id;
  if (typeof id !== 'string' || !id.trim() || (perfilId != null && id !== perfilId)) {
    throw new Error('O servidor não confirmou o perfil salvo.');
  }
  return id;
}
