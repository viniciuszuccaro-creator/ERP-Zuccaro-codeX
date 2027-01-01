/** Erros de digitação não devem ser convertidos no endereço de outra pessoa. */
export function normalizeInvitationEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || /[<>"'`;,\\\s\u0000-\u001f\u007f]/.test(email)) return null;
  return /^[^@]+@[^@]+\.[^@.]{2,}$/.test(email) ? email : null;
}
