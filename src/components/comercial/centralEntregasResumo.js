/**
 * Data civil atual em America/Sao_Paulo (YYYY-MM-DD).
 * @param {Date} [now]
 * @returns {string}
 */
export function saoPauloCivilToday(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}
