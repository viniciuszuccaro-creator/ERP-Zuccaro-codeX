/** @param {Date} date */
export function formatAgendaDate(date) {
  if (!Number.isFinite(date.getTime())) return '';
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** @param {string} value */
export function parseAgendaDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(NaN);
  const date = new Date(`${value}T00:00:00`);
  return formatAgendaDate(date) === value ? date : new Date(NaN);
}

/** @param {string | null | undefined} value */
export function parseAgendaEventDate(value) {
  if (typeof value !== 'string' || !value.trim()) return new Date(NaN);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseAgendaDate(value) : new Date(value);
}
